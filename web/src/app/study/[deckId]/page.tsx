"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink, Link } from "lucide-react";
import { useDueCards } from "@/hooks/useCards";
import { useSubmitReview } from "@/hooks/useReviews";
import { Card, Deck } from "@/types";
import api from "@/lib/api";
import { formatCardText } from "@/lib/formatCardText";
import DeepDivePanel from "@/components/DeepDivePanel";
import { useQuery } from "@tanstack/react-query";

const RATINGS = [
  { value: 1, label: "Again",  color: "bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 dark:text-rose-400 border border-rose-150 dark:border-rose-900/30",    key: "1" },
  { value: 3, label: "Hard",   color: "bg-amber-50 hover:bg-amber-100 text-amber-600 dark:bg-amber-950/20 dark:hover:bg-amber-950/40 dark:text-amber-400 border border-amber-150 dark:border-amber-900/30", key: "2" },
  { value: 4, label: "Good",   color: "bg-emerald-50 hover:bg-emerald-100 text-emerald-600 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-150 dark:border-emerald-900/30",  key: "3" },
  { value: 5, label: "Easy",   color: "bg-blue-50 hover:bg-blue-100 text-blue-600 dark:bg-blue-950/20 dark:hover:bg-blue-950/40 dark:text-blue-400 border border-blue-150 dark:border-blue-900/30",   key: "4" },
];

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

  const { data: dueCards, isLoading } = useDueCards(deckId);
  const { data: deck } = useQuery<Deck>({
    queryKey: ["deck", deckId],
    queryFn: () => api.get(`/decks/${deckId}`).then((r) => r.data),
    enabled: !!deckId,
  });
  const reviewMutation = useSubmitReview();

  useEffect(() => {
    if (dueCards && sessionCards === null) {
      setSessionCards(dueCards);
    }
  }, [dueCards, sessionCards]);

  const handleRating = useCallback(
    (cardId: string, rating: number) => {
      reviewMutation.mutate(
        {
          cardId,
          rating,
          responseMs: Date.now() - startTime,
        },
        {
          onSuccess: () => {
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
    [sessionCards, currentIndex, reviewMutation, startTime]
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
      if (!hasRevealed) return;
      const rating = RATINGS.find((r) => r.key === e.key);
      if (rating && sessionCards && sessionCards[currentIndex]) {
        handleRating(sessionCards[currentIndex].id, rating.value);
      }
    },
    [hasRevealed, sessionCards, currentIndex, handleRating, toggleFlip]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  // Reset start time when card changes
  useEffect(() => {
    setStartTime(Date.now());
  }, [currentIndex]);

  if (isLoading || !sessionCards) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-20 text-slate-400 dark:text-slate-500 gap-3">
        <div className="w-8 h-8 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
        <span className="text-sm font-medium">Loading session...</span>
      </div>
    );
  }

  if (sessionDone || sessionCards.length === 0 || currentIndex >= sessionCards.length) {
    return (
      <div className="flex-1 w-full flex items-center justify-center px-6 py-16">
        <div className="text-center py-12 px-6 bg-white dark:bg-[#222225] border border-slate-200/80 dark:border-slate-800/80 rounded-3xl max-w-md w-full shadow-sm">
          <p className="text-5xl mb-6">🎉</p>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">Session complete!</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-8 leading-relaxed">
            {sessionCards.length === 0
              ? "No cards due for this deck."
              : `You reviewed ${sessionCards.length} card${sessionCards.length > 1 ? "s" : ""}.`}
          </p>
          <button
            onClick={() => router.push("/")}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3.5 rounded-full text-xs transition-all shadow-md shadow-indigo-500/20 cursor-pointer"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const card = sessionCards[currentIndex];
  const progress = (currentIndex / sessionCards.length) * 100;
  const frontText = formatCardText(card.front);
  const backText = formatCardText(card.back);

  return (
    <div className="flex-1 w-full flex flex-col justify-start">
      <main className="max-w-2xl w-full mx-auto px-6 py-12 flex-1 flex flex-col justify-between">
        {/* Progress & Back Bar */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => router.push("/")}
              className="flex items-center gap-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <ArrowLeft size={14} />
              Quit Study
            </button>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {currentIndex + 1} / {sessionCards.length} Cards
            </span>
          </div>

          {/* Progress bar */}
          <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden mb-12">
            <div
              className="h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-500 rounded-full"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Sources — only shown when studying a specific deck */}
        {deck?.sources && deck.sources.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2 px-6 py-3">
            {deck.sources.map((source, idx) => (
              source.url ? (
                <a
                  key={idx}
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-indigo-400 transition-colors"
                >
                  <ExternalLink size={11} />
                  {source.label}
                </a>
              ) : (
                <span key={idx} className="text-xs text-gray-500">
                  {source.label}
                </span>
              )
            ))}
          </div>
        )}

        {/* Card Study Interface */}
        <div className="flex-1 flex flex-col items-center justify-center py-6">
          <div
            className="w-full bg-white dark:bg-[#222225] border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-8 flex items-center justify-center cursor-pointer select-none shadow-sm hover:shadow-md transition-all duration-300"
            style={{ perspective: "1000px" }}
            onClick={toggleFlip}
          >
            <div
              style={{
                transition: "transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)",
                transformStyle: "preserve-3d",
                transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
                position: "relative",
                width: "100%",
                height: "clamp(280px, 55vh, 520px)",
              }}
            >
              {/* Front */}
              <div
                style={{ backfaceVisibility: "hidden", pointerEvents: isFlipped ? "none" : "auto" }}
                className="absolute inset-0 flex flex-col overflow-y-auto p-4"
              >
                <p className={`my-auto whitespace-pre-line break-words font-extrabold text-slate-900 dark:text-white leading-relaxed ${frontText.includes("\n") ? "text-lg sm:text-xl text-left" : "text-2xl text-center"}`}>
                  {frontText}
                </p>
              </div>

              {/* Back */}
              <div
                style={{
                  backfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                  pointerEvents: isFlipped ? "auto" : "none",
                }}
                className="absolute inset-0 flex flex-col overflow-y-auto p-4"
              >
                <p className={`my-auto whitespace-pre-line break-words font-semibold text-indigo-900 dark:text-indigo-200 leading-relaxed ${backText.includes("\n") ? "text-lg sm:text-xl text-left" : "text-2xl text-center"}`}>
                  {backText}
                </p>
              </div>
            </div>
          </div>

          {/* Flip hint */}
          <p className="mt-6 text-slate-400 dark:text-slate-500 text-xs font-semibold flex items-center gap-1.5">
            <span>Click the card or press</span>
            <kbd className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded text-[10px] uppercase font-bold font-mono">Space</kbd>
            <span>{!hasRevealed ? "to reveal" : isFlipped ? "to see the question" : "to see the answer"}</span>
          </p>

          {/* Rating buttons */}
          {hasRevealed && (
            <div className="mt-8 flex flex-col sm:flex-row gap-3 w-full animate-fade-in">
              {RATINGS.map((rating) => (
                <button
                  key={rating.value}
                  onClick={() => handleRating(card.id, rating.value)}
                  disabled={reviewMutation.isPending}
                  className={`flex-1 ${rating.color} disabled:opacity-50 font-bold py-3.5 rounded-full transition-all text-xs cursor-pointer shadow-sm`}
                >
                  <span className="block text-sm">{rating.label}</span>
                  <span className="block text-[10px] opacity-60 mt-0.5 font-normal">Key [{rating.key}]</span>
                </button>
              ))}
            </div>
          )}

          {/* AI deep dive */}
          {hasRevealed && <DeepDivePanel front={card.front} back={card.back} deck={deck} />}
        </div>
      </main>
    </div>
  );
}