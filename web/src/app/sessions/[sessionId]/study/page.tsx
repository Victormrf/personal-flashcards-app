"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSessionDueCards } from "@/hooks/useSession";
import api from "@/lib/api";
import { formatCardText } from "@/lib/formatCardText";
import { sessionKeys } from "@/hooks/useSession";
import { useDecks } from "@/hooks/useDeck";
import { Card } from "@/types";
import DeepDivePanel from "@/components/DeepDivePanel";

const RATINGS = [
  { value: 1, label: "Again",  color: "bg-red-600 hover:bg-red-500",     key: "1" },
  { value: 3, label: "Hard",   color: "bg-orange-600 hover:bg-orange-500", key: "2" },
  { value: 4, label: "Good",   color: "bg-green-600 hover:bg-green-500",  key: "3" },
  { value: 5, label: "Easy",   color: "bg-blue-600 hover:bg-blue-500",    key: "4" },
];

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

  const { data: dueCards, isFetching, isError, refetch } = useSessionDueCards(sessionId);
  // A session mixes decks: the deck list gives each card's name/category/sources
  // to the deep-dive prompt. Optional — the panel works without it.
  const { data: decks } = useDecks();

  // Wait for the fetch to finish so the copy never comes from an old cached list
  useEffect(() => {
    if (dueCards && !isFetching && cards === null) {
      setCards(dueCards);
    }
  }, [dueCards, isFetching, cards]);

  const reviewMutation = useMutation({
    mutationFn: ({ cardId, rating }: { cardId: string; rating: number }) =>
      api.post(`/cards/${cardId}/review`, {
        rating,
        response_ms: Date.now() - startTime,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sessionKeys.study(sessionId) });
      queryClient.invalidateQueries({ queryKey: ["due-cards"] });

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
    if (!hasRevealed) return;
    if (!cards || cards.length === 0) return;
    const rating = RATINGS.find((r) => r.key === e.key);
    if (rating) reviewMutation.mutate({ cardId: cards[currentIndex].id, rating: rating.value });
  }, [hasRevealed, cards, currentIndex, reviewMutation, toggleFlip]);

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => { setStartTime(Date.now()); }, [currentIndex]);

  if (isError && !cards) {
    return (
      <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center gap-4 text-white">
        <p role="alert">Could not load this study session.</p>
        <button
          onClick={() => refetch()}
          className="bg-indigo-600 hover:bg-indigo-500 px-6 py-3 rounded-lg transition-colors"
        >
          Try again
        </button>
        <button onClick={() => router.push("/")} className="text-gray-400 hover:text-white transition-colors">
          Back to dashboard
        </button>
      </div>
    );
  }

  if (!cards) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (sessionDone || cards.length === 0) {
    const reviewedCount = cards.length;
    return (
      <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center gap-4">
        <p className="text-4xl">🎉</p>
        <h2 className="text-2xl font-bold text-white">Session complete!</h2>
        <p className="text-gray-400">
          {reviewedCount === 0
            ? "No cards due in this session."
            : `You reviewed ${reviewedCount} cards.`}
        </p>
        <button
          onClick={() => router.push("/")}
          className="mt-4 bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-lg font-medium transition-colors"
        >
          Back to dashboard
        </button>
      </div>
    );
  }

  const card     = cards[currentIndex];
  const progress = (currentIndex / cards.length) * 100;
  const frontText = formatCardText(card.front);
  const backText  = formatCardText(card.back);
  const deck      = decks?.find((d) => d.id === card.deck_id);

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">
      <header className="px-6 py-4 flex items-center justify-between border-b border-gray-800">
        <button onClick={() => router.push("/")} className="text-gray-400 hover:text-white transition-colors text-sm">
          ← Back
        </button>
        <span className="text-gray-400 text-sm">{currentIndex + 1} / {cards.length}</span>
      </header>

      <div className="h-1 bg-gray-800">
        <div className="h-1 bg-indigo-500 transition-all duration-500" style={{ width: `${progress}%` }} />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <div
          className="w-full max-w-2xl bg-gray-900 border border-gray-800 rounded-2xl p-4 sm:p-8 flex items-center justify-center cursor-pointer select-none"
          style={{ perspective: "1000px" }}
          onClick={toggleFlip}
        >
          <div
            style={{
              transition: "transform 0.5s",
              transformStyle: "preserve-3d",
              transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
              position: "relative",
              width: "100%",
              height: "clamp(280px, 55vh, 520px)",
            }}
          >
            <div style={{ backfaceVisibility: "hidden", pointerEvents: isFlipped ? "none" : "auto" }} className="absolute inset-0 flex flex-col overflow-y-auto p-2">
              <p className={`my-auto whitespace-pre-line break-words font-medium ${frontText.includes("\n") ? "text-base sm:text-lg text-left" : "text-xl text-center"}`}>{frontText}</p>
            </div>
            <div style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)", pointerEvents: isFlipped ? "auto" : "none" }} className="absolute inset-0 flex flex-col overflow-y-auto p-2">
              <p className={`my-auto whitespace-pre-line break-words text-gray-200 ${backText.includes("\n") ? "text-base sm:text-lg text-left" : "text-xl text-center"}`}>{backText}</p>
            </div>
          </div>
        </div>

        <p className="mt-6 text-gray-500 text-sm">
          Click or press <kbd className="bg-gray-800 px-2 py-0.5 rounded text-xs">Space</kbd>{" "}
          {!hasRevealed ? "to reveal" : isFlipped ? "to see the question" : "to see the answer"}
        </p>

        {hasRevealed && (
          <div className="mt-8 flex gap-3 w-full max-w-2xl">
            {RATINGS.map((rating) => (
              <button
                key={rating.value}
                onClick={() => reviewMutation.mutate({ cardId: card.id, rating: rating.value })}
                disabled={reviewMutation.isPending}
                className={`flex-1 ${rating.color} disabled:opacity-50 text-white font-medium py-3 rounded-xl transition-colors`}
              >
                <span className="block text-base">{rating.label}</span>
                <span className="block text-xs opacity-70 mt-0.5">[{rating.key}]</span>
              </button>
            ))}
          </div>
        )}

        {hasRevealed && (
          <div className="w-full max-w-2xl">
            <DeepDivePanel front={card.front} back={card.back} deck={deck} />
          </div>
        )}
      </div>
    </div>
  );
}
