"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useSession, useSessionDueCards } from "@/hooks/useSession";
import { reviewService } from "@/services/reviewService";
import { formatCardText } from "@/lib/formatCardText";
import { sessionKeys } from "@/hooks/useSession";
import { useDecks, useCategoryColor } from "@/hooks/useDeck";
import { Card } from "@/types";
import DeepDivePanel from "@/components/DeepDivePanel";
import IndexCardStage, { FiledCard } from "@/components/study/IndexCardStage";
import DrawerControls from "@/components/study/DrawerControls";
import ProgressTicks from "@/components/study/ProgressTicks";
import StudyEnd from "@/components/study/StudyEnd";
import StudySources from "@/components/study/StudySources";
import { RATINGS, ReviewResult } from "@/components/study/ratings";

export default function SessionStudyPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const router        = useRouter();
  const queryClient   = useQueryClient();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped]       = useState(false);
  // true once the answer has been shown for the current card; keeps ratings
  // available even if the user flips back to re-read the question
  const [hasRevealed, setHasRevealed]   = useState(false);
  const [startTime, setStartTime]       = useState(Date.now());
  const [sessionDone, setSessionDone]   = useState(false);
  // Copy of the due cards taken when the session starts. Each review refetches
  // the due list without the reviewed card; indexing into that shrinking list
  // would skip cards.
  const [cards, setCards]               = useState<Card[] | null>(null);
  // For the progress ticks and the end screen: each review's rating and next due date
  const [results, setResults]           = useState<ReviewResult[]>([]);
  // The card that was just rated, dropping into the drawer with its date stamp
  const [filed, setFiled]               = useState<FiledCard | null>(null);

  const { data: dueCards, isFetching, isError, refetch } = useSessionDueCards(sessionId);
  // A session mixes decks: the deck list gives each card's name/category/sources
  // to the deep-dive prompt. Optional — the panel works without it.
  const { data: decks } = useDecks();
  const categoryColor = useCategoryColor();
  // Only for the title; the page works without it
  const { data: session } = useSession(sessionId);

  // Wait for the fetch to finish so the copy never comes from an old cached list
  useEffect(() => {
    if (dueCards && !isFetching && cards === null) {
      setCards(dueCards);
    }
  }, [dueCards, isFetching, cards]);

  // What the index card shows: each card carries its own deck's name and category
  const cardContent = (c: Card) => {
    const deck = decks?.find((d) => d.id === c.deck_id);
    return {
      front: formatCardText(c.front),
      back: formatCardText(c.back),
      title: deck?.name ?? "",
      category: deck?.category || deck?.name || "Card",
      tabColor: categoryColor(deck?.category ?? ""),
    };
  };

  const reviewMutation = useMutation({
    mutationFn: ({ cardId, rating }: { cardId: string; rating: number }) =>
      reviewService.submitReview({ cardId, rating, responseMs: Date.now() - startTime }),
    onSuccess: (updated, { rating }) => {
      queryClient.invalidateQueries({ queryKey: sessionKeys.study(sessionId) });
      queryClient.invalidateQueries({ queryKey: ["due-cards"] });

      if (cards) {
        setResults((prev) => [...prev, { rating, dueAt: updated.due_at }]);
        setFiled({
          ...cardContent(cards[currentIndex]),
          id: Date.now(),
          showedBack: isFlipped,
          rating,
          dueAt: updated.due_at,
        });
      }

      const next = currentIndex + 1;
      if (cards && next >= cards.length) {
        setSessionDone(true);
      } else {
        setCurrentIndex(next);
        setIsFlipped(false);
        setHasRevealed(false);
        setStartTime(Date.now());
      }
    },
  });

  const toggleFlip = useCallback(() => {
    setIsFlipped((flipped) => !flipped);
    setHasRevealed(true);
  }, []);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.code === "Space") { e.preventDefault(); toggleFlip(); return; }
    // No ratings before the answer was seen, after the last card, or while
    // the previous rating is still being saved (it would rate the same card twice)
    if (!hasRevealed || sessionDone || reviewMutation.isPending) return;
    if (!cards || cards.length === 0) return;
    const rating = RATINGS.find((r) => r.key === e.key);
    if (rating) reviewMutation.mutate({ cardId: cards[currentIndex].id, rating: rating.value });
  }, [hasRevealed, sessionDone, cards, currentIndex, reviewMutation, toggleFlip]);

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => { setStartTime(Date.now()); }, [currentIndex]);

  if (isError && !cards) {
    return (
      <main className="max-w-[780px] w-full mx-auto px-[18px] sm:px-8 py-16 flex flex-col items-start gap-4">
        <p className="rc-error" role="alert">Could not load this study session.</p>
        <div className="flex gap-3">
          <button onClick={() => refetch()} className="rc-btn rc-btn-primary">Try again</button>
          <button onClick={() => router.push("/")} className="rc-btn">Back to your decks</button>
        </div>
      </main>
    );
  }

  if (!cards) {
    return (
      <div className="flex-1 flex items-center justify-center py-20">
        <div className="rc-loading" role="status">
          <div className="rc-loading-cards" aria-hidden="true"><i /><i /><i /></div>
          Opening the drawers...
        </div>
      </div>
    );
  }

  // Wait for the last card to drop into the drawer before closing it
  if ((sessionDone && !filed) || cards.length === 0) {
    return (
      <main className="max-w-[780px] w-full mx-auto px-[14px] sm:px-8 pt-1 sm:pt-2.5 pb-11">
        <StudyEnd
          results={results}
          where={session?.name ? `in ${session.name}` : "in this session"}
          emptyText="No cards are due in this session right now."
          onBack={() => router.push("/")}
        />
      </main>
    );
  }

  const card      = sessionDone ? null : cards[currentIndex];
  const deck      = card ? decks?.find((d) => d.id === card.deck_id) : undefined;

  return (
    <main className="max-w-[780px] w-full mx-auto px-[14px] sm:px-8 pt-1 sm:pt-2.5 pb-11">
      {/* Quit, title and count */}
      <div className="grid grid-cols-[1fr_auto] gap-x-5 gap-y-1 items-end">
        <button onClick={() => router.push("/")} className="rc-back col-span-full justify-self-start">
          <ArrowLeft size={18} />
          Quit study
        </button>
        <h1 className="min-w-0 [overflow-wrap:anywhere] font-medium text-[clamp(24px,4.4vw,32px)] tracking-[-0.02em] leading-[1.1]">
          {session?.name ?? "Study session"}
        </h1>
        <div className="text-mute whitespace-nowrap">
          Card <b className="text-ink font-semibold">{Math.min(currentIndex + 1, cards.length)}</b> of{" "}
          <b className="text-ink font-semibold">{cards.length}</b>
        </div>
      </div>

      <ProgressTicks total={cards.length} current={sessionDone ? cards.length : currentIndex} results={results} />

      {/* Card in the open drawer */}
      <div className="st-unit">
        <IndexCardStage
          card={card ? cardContent(card) : null}
          cardKey={card?.id ?? "done"}
          isFlipped={isFlipped}
          onFlip={toggleFlip}
          waiting={cards.length - currentIndex - 1}
          filed={filed}
          onFiled={() => setFiled(null)}
        />
        <DrawerControls
          hasRevealed={hasRevealed}
          isFlipped={isFlipped}
          disabled={reviewMutation.isPending || !card}
          onShow={toggleFlip}
          onRate={(rating) => card && reviewMutation.mutate({ cardId: card.id, rating })}
        />
      </div>

      {/* The current card's deck sources, and the AI deep dive once the answer was seen */}
      <div className="st-ref">
        <StudySources sources={deck?.sources} />
        {hasRevealed && card && <DeepDivePanel front={card.front} back={card.back} deck={deck} />}
      </div>
    </main>
  );
}
