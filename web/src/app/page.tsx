"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { categoryColor } from "@/lib/categoryColor";
import { useDecks, useCategories } from "@/hooks/useDeck";
import { useDueCounts } from "@/hooks/useCards";
import { BookOpen, Plus, Upload } from "lucide-react";
import { useSessions, useDeleteSession } from "@/hooks/useSession";
import { StudySession } from "@/types";
import { Layers, Trash2 } from "lucide-react";

// A study round has at most 20 cards (the limit in the API's GetDueCards),
// so bigger backlogs are shown as "20+"
const STUDY_ROUND_SIZE = 20;

const formatDue = (due: number) =>
  due > STUDY_ROUND_SIZE ? `${STUDY_ROUND_SIZE}+ due` : `${due} due`;

export default function DashboardPage() {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const { data: decks, isLoading } = useDecks();
  const { data: dueCounts } = useDueCounts();
  const { data: categories } = useCategories();

  const { data: sessions, isLoading: sessionsLoading, isError: sessionsError } = useSessions();
const deleteSession = useDeleteSession();

  const totalDue = Object.values(dueCounts ?? {}).reduce((sum, n) => sum + n, 0);

  const filteredDecks = activeCategory
    ? decks?.filter((d) => d.category === activeCategory)
    : decks;

  return (
    <div className="flex-1 w-full flex flex-col justify-start">
      <main className="max-w-6xl w-full mx-auto px-6 py-12 flex-1">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Your Decks
              </h1>
              {totalDue > 0 && (
                <span className="bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 text-xs px-3 py-1 rounded-full font-bold shadow-sm">
                  {totalDue} due
                </span>
              )}
            </div>
            <p className="text-slate-500 dark:text-slate-400 mt-2 text-sm">
              Master your knowledge, one card at a time.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/import"
              className="inline-flex items-center gap-2 border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/50 dark:bg-indigo-950/30 hover:bg-indigo-100/80 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-bold py-3 px-5 rounded-full text-xs transition-all cursor-pointer shadow-sm"
            >
              <Upload size={14} className="text-indigo-600 dark:text-indigo-400" />
              Import external deck
            </Link>
            <Link
              href="/decks/new"
              className="inline-flex items-center gap-2 bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white font-bold py-3 px-6 rounded-full text-xs transition-all shadow-md shadow-slate-900/10 dark:shadow-indigo-500/10 cursor-pointer"
            >
              <Plus size={14} />
              New Deck
            </Link>
            <Link
              href="/sessions/new"
              className="inline-flex items-center gap-2 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 font-bold py-3 px-5 rounded-full text-xs transition-all cursor-pointer"
            >
              <Layers size={14} />
              New Session
            </Link>
          </div>
        </div>

        {/* Category filter bar */}
        {categories && categories.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-8">
            <button
              onClick={() => setActiveCategory(null)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-200 ${
                activeCategory === null
                  ? "bg-slate-900 dark:bg-indigo-600 text-white shadow-md"
                  : "bg-slate-100 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
              }`}
            >
              All
            </button>
            {categories.map((cat) => {
              const colors = categoryColor(cat);
              const isActive = activeCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(isActive ? null : cat)}
                  style={isActive ? {
                    backgroundColor: colors.bg,
                    color: colors.text,
                    borderColor: colors.border,
                  } : undefined}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-all duration-200 ${
                    isActive
                      ? "border shadow-sm"
                      : "border-transparent bg-slate-100 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 dark:text-slate-500 gap-3">
            <div className="w-8 h-8 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
            <span className="text-sm font-medium">Loading decks...</span>
          </div>
        )}

        {/* Empty state */}
        {filteredDecks?.length === 0 && !isLoading && (
          <div className="text-center py-20 px-6 bg-white dark:bg-[#222225]/60 border border-slate-200/60 dark:border-slate-800/60 rounded-3xl max-w-md mx-auto shadow-sm">
            <div className="w-16 h-16 rounded-full bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mx-auto mb-6">
              <BookOpen size={30} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">
              {activeCategory ? `No decks in "${activeCategory}"` : "No decks yet"}
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-8 leading-relaxed">
              {activeCategory
                ? "Try a different category or clear the filter."
                : "Create your first deck of flashcards and start mastering your studies today."}
            </p>
            {!activeCategory && (
              <Link
                href="/decks/new"
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-full text-sm font-bold transition-all duration-200 shadow-lg shadow-indigo-500/25"
              >
                <Plus size={16} />
                Create First Deck
              </Link>
            )}
          </div>
        )}

        {/* Study Sessions */}
        {sessionsLoading && (
          <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">Loading study sessions...</p>
        )}
        {sessionsError && (
          <p className="mb-6 text-sm text-red-600 dark:text-red-400" role="alert">
            Could not load study sessions. Please refresh the page.
          </p>
        )}
        {sessions && sessions.length > 0 && (
          <div className="mb-10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-2">
                <Layers size={13} />
                Study Sessions
              </h2>
              <Link
                href="/sessions/new"
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 transition-colors flex items-center gap-1"
              >
                <Plus size={12} />
                New session
              </Link>
            </div>
            <div className="flex flex-wrap gap-3">
              {sessions.map((session) => (
                <div
                  key={session.id}
                  className="flex items-center gap-3 bg-white dark:bg-[#0d1527] border border-slate-200 dark:border-slate-800 rounded-full pl-4 pr-2 py-2 group"
                >
                  <Link
                    href={`/sessions/${session.id}`}
                    className="text-sm font-semibold text-slate-800 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                  >
                    {session.name}
                  </Link>
                  <span className="text-xs text-slate-400 dark:text-slate-600">
                    {session.deck_ids.length} deck{session.deck_ids.length !== 1 ? "s" : ""}
                  </span>
                  <button
                    onClick={() => deleteSession.mutate(session.id)}
                    className="text-slate-300 dark:text-slate-700 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 cursor-pointer p-1 rounded-full"
                    aria-label="Delete session"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Deck grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {filteredDecks?.map((deck) => {
            const colors = categoryColor(deck.category);
            // undefined while loading or after an error — that is not the same as 0
            const due = dueCounts && (dueCounts[deck.id] ?? 0);
            return (
              <div
                key={deck.id}
                onClick={() => router.push(`/decks/${deck.id}`)}
                className={`relative overflow-hidden bg-white dark:bg-[#222225] border border-slate-200/50 dark:border-slate-800/60 rounded-[32px] p-8 transition-all duration-300 ease-out hover:scale-[1.05] hover:-translate-y-2 cursor-pointer flex flex-col justify-between min-h-[240px]`}
                style={{
                  boxShadow: `2px 2px 0px ${colors.bg}`,
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLDivElement).style.boxShadow = `10px 10px 0px ${colors.bg}`;
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLDivElement).style.boxShadow = `2px 2px 0px ${colors.bg}`;
                }}
              >
                <div>
                  {/* Category dot — hash-colored, replaces index-based dot */}
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center mb-5"
                    style={{ backgroundColor: colors.bg }}
                  >
                    <div
                      className="w-4 h-4 rounded-full shadow-sm"
                      style={{ backgroundColor: colors.dot }}
                    />
                  </div>

                  {/* Deck name */}
                  <h3 className="font-extrabold text-xl text-slate-800 dark:text-slate-100 leading-snug mb-1 line-clamp-2">
                    {deck.name}
                  </h3>

                  {/* Category badge — only shown if category is set */}
                  {deck.category && (
                    <span
                      className="inline-block mt-2 text-[10px] tracking-wider font-bold uppercase px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor: colors.bg,
                        color: colors.text,
                      }}
                    >
                      {deck.category}
                    </span>
                  )}
                </div>

                {/* Study button */}
                <div className="mt-6">
                  <Link
                    href={`/study/${deck.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full py-2.5 rounded-full text-xs font-bold transition-all duration-200 flex items-center justify-center gap-2 shadow-sm"
                    style={{
                      backgroundColor: colors.bg,
                      color: colors.text,
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLAnchorElement).style.opacity = "0.85";
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLAnchorElement).style.opacity = "1";
                    }}
                  >
                    {due === undefined ? "Study deck" : due > 0 ? `Study · ${formatDue(due)}` : "All caught up"}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
