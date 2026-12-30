"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useDueCards } from "@/hooks/useCards";
import { useDeck, useCategoryColor } from "@/hooks/useDeck";
import { useSubmitReview } from "@/hooks/useReviews";
import { Card } from "@/types";
import { formatCardText } from "@/lib/formatCardText";
import DeepDivePanel from "@/components/DeepDivePanel";
import IndexCardStage, { FiledCard } from "@/components/study/IndexCardStage";
import DrawerControls from "@/components/study/DrawerControls";
import ProgressTicks from "@/components/study/ProgressTicks";
import StudyEnd from "@/components/study/StudyEnd";
import StudySources from "@/components/study/StudySources";
import { RATINGS, ReviewResult } from "@/components/study/ratings";

export default function StudyPage() {
  const { deckId } = useParams<{ deckId: string }>();
  const router = useRouter();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  // true once the answer has been shown for the current card; keeps ratings
  // available even if the user flips back to re-read the question
  const [hasRevealed, setHasRevealed] = useState(false);
  const [startTime, setStartTime] = useState(Date.now());
  const [sessionDone, setSessionDone] = useState(false);
  const [sessionCards, setSessionCards] = useState<Card[] | null>(null);
  // For the progress ticks and the end screen: each review's rating and next due date
  const [results, setResults] = useState<ReviewResult[]>([]);
  // The card that was just rated, dropping into the drawer with its date stamp
  const [filed, setFiled] = useState<FiledCard | null>(null);

  const { data: dueCards, isLoading, isError, refetch } = useDueCards(deckId);
  const { data: deck } = useDeck(deckId);
  const categoryColor = useCategoryColor();
  const reviewMutation = useSubmitReview();

  useEffect(() => {
    if (dueCards && sessionCards === null) {
      setSessionCards(dueCards);
    }
  }, [dueCards, sessionCards]);

  // What the index card shows for a card of this deck
  const cardContent = (c: Card) => ({
    front: formatCardText(c.front),
    back: formatCardText(c.back),
    title: deck?.name ?? "",
    category: deck?.category || "Uncategorised",
    tabColor: categoryColor(deck?.category ?? ""),
  });

  const handleRating = useCallback(
    (cardId: string, rating: number) => {
      reviewMutation.mutate(
        {
          cardId,
          rating,
          responseMs: Date.now() - startTime,
        },
        {
          onSuccess: (updated) => {
            if (sessionCards) {
              const reviewed = sessionCards[currentIndex];
              setResults((prev) => [...prev, { rating, dueAt: updated.due_at }]);
              setFiled({
                ...cardContent(reviewed),
                id: Date.now(),
                showedBack: isFlipped,
                rating,
                dueAt: updated.due_at,
              });
            }
            const next = currentIndex + 1;
            if (sessionCards && next >= sessionCards.length) {
              setSessionDone(true);
            } else {
              setCurrentIndex(next);
              setIsFlipped(false);
              setHasRevealed(false);
              setStartTime(Date.now());
            }
          },
        }
      );
    },
    // cardContent is rebuilt every render from the deck; leaving it out is safe
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sessionCards, currentIndex, reviewMutation, startTime, isFlipped]
  );

  const toggleFlip = useCallback(() => {
    setIsFlipped((flipped) => !flipped);
    setHasRevealed(true);
  }, []);

  // Keyboard shortcuts
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        toggleFlip();
        return;
      }
      // No ratings before the answer was seen, after the last card, or while
      // the previous rating is still being saved (it would rate the same card twice)
      if (!hasRevealed || sessionDone || reviewMutation.isPending) return;
      const rating = RATINGS.find((r) => r.key === e.key);
      if (rating && sessionCards && sessionCards[currentIndex]) {
        handleRating(sessionCards[currentIndex].id, rating.value);
      }
    },
    [hasRevealed, sessionDone, reviewMutation.isPending, sessionCards, currentIndex, handleRating, toggleFlip]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  // Reset start time when card changes
  useEffect(() => {
    setStartTime(Date.now());
  }, [currentIndex]);

  if (isError && !sessionCards) {
    return (
      <main className="max-w-[780px] w-full mx-auto px-[18px] sm:px-8 py-16 flex flex-col items-start gap-4">
        <p className="rc-error" role="alert">Could not load the cards for this deck.</p>
        <div className="flex gap-3">
          <button onClick={() => refetch()} className="rc-btn rc-btn-primary">Try again</button>
          <button onClick={() => router.push("/")} className="rc-btn">Back to your decks</button>
        </div>
      </main>
    );
  }

  if (isLoading || !sessionCards) {
    return (
      <div className="flex-1 flex items-center justify-center py-20">
        <div className="rc-loading" role="status">
          <div className="rc-loading-cards" aria-hidden="true"><i /><i /><i /></div>
          Opening the drawer...
        </div>
      </div>
    );
  }

  // Wait for the last card to drop into the drawer before closing it
  if ((sessionDone && !filed) || sessionCards.length === 0) {
    return (
      <main className="max-w-[780px] w-full mx-auto px-[14px] sm:px-8 pt-1 sm:pt-2.5 pb-11">
        <StudyEnd
          results={results}
          where={deck?.name ? `in ${deck.name}` : "in this deck"}
          emptyText="No cards are due in this deck right now."
          onBack={() => router.push("/")}
        />
      </main>
    );
  }

  const card = sessionDone ? null : sessionCards[currentIndex];

  return (
    <main className="max-w-[780px] w-full mx-auto px-[14px] sm:px-8 pt-1 sm:pt-2.5 pb-11">
      {/* Quit, title and count */}
      <div className="grid grid-cols-[1fr_auto] gap-x-5 gap-y-1 items-end">
        <button onClick={() => router.push("/")} className="rc-back col-span-full justify-self-start">
          <ArrowLeft size={18} />
          Quit study
        </button>
        <h1 className="min-w-0 [overflow-wrap:anywhere] font-medium text-[clamp(24px,4.4vw,32px)] tracking-[-0.02em] leading-[1.1]">
          {deck?.name ?? "Study"}
        </h1>
        <div className="text-mute whitespace-nowrap">
          Card <b className="text-ink font-semibold">{Math.min(currentIndex + 1, sessionCards.length)}</b> of{" "}
          <b className="text-ink font-semibold">{sessionCards.length}</b>
        </div>
      </div>

      <ProgressTicks total={sessionCards.length} current={sessionDone ? sessionCards.length : currentIndex} results={results} />

      {/* Card in the open drawer */}
      <div className="st-unit">
        <IndexCardStage
          card={card ? cardContent(card) : null}
          cardKey={card?.id ?? "done"}
          isFlipped={isFlipped}
          onFlip={toggleFlip}
          waiting={sessionCards.length - currentIndex - 1}
          filed={filed}
          onFiled={() => setFiled(null)}
        />
        <DrawerControls
          hasRevealed={hasRevealed}
          isFlipped={isFlipped}
          disabled={reviewMutation.isPending || !card}
          onShow={toggleFlip}
          onRate={(rating) => card && handleRating(card.id, rating)}
        />
      </div>

      {/* Sources, and the AI deep dive once the answer was seen */}
      <div className="st-ref">
        <StudySources sources={deck?.sources} />
        {hasRevealed && card && <DeepDivePanel front={card.front} back={card.back} deck={deck} />}
      </div>
    </main>
  );
}
