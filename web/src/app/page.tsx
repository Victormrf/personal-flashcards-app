"use client";

import { useState } from "react";
import Link from "next/link";
import { useDecks, useCategories, useCategoryColor } from "@/hooks/useDeck";
import { useDueCounts } from "@/hooks/useCards";
import { ChevronDown, Plus, Upload, X } from "lucide-react";
import { useSessions, useDeleteSession } from "@/hooks/useSession";
import "./dashboard.css";

// A study round has at most 20 cards (the limit in the API's GetDueCards),
// so bigger backlogs are shown as "20+"
const STUDY_ROUND_SIZE = 20;

const formatDue = (due: number) =>
  due > STUDY_ROUND_SIZE ? `${STUDY_ROUND_SIZE}+ due` : `${due} due`;

// Small stable number per deck, so its cards' tabs keep their place
const seed = (id: string) => [...id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);

// Rows on the "Date due" slip before it is opened
const SLIP_ROWS = 5;

// The due-date stamps on the slip are slightly crooked, like real ones
const STAMP_TILT = [-5, 3, -2, 6, -4, 2];

export default function DashboardPage() {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const { data: decks, isLoading, isError } = useDecks();
  const { data: dueCounts, isError: dueCountsError } = useDueCounts();
  const { data: categories } = useCategories();
  const categoryColor = useCategoryColor();

  const { data: sessions, isLoading: sessionsLoading, isError: sessionsError } = useSessions();
  const deleteSession = useDeleteSession();

  const totalDue = Object.values(dueCounts ?? {}).reduce((sum, n) => sum + n, 0);

  const filteredDecks = activeCategory
    ? decks?.filter((d) => d.category === activeCategory)
    : decks;

  // The slip lists the decks with cards due, most first
  const dueDecks = dueCounts
    ? (decks ?? [])
        .filter((d) => (dueCounts[d.id] ?? 0) > 0)
        .sort((a, b) => dueCounts[b.id] - dueCounts[a.id])
    : [];

  // The slip shows the first SLIP_ROWS decks until it is opened
  const [slipOpen, setSlipOpen] = useState(false);
  const canExpandSlip = dueDecks.length > SLIP_ROWS;

  const deckCategory = (deckId: string) => decks?.find((d) => d.id === deckId)?.category ?? "";

  return (
    <div className="flex-1 w-full flex flex-col justify-start">
      <main className="max-w-[1160px] w-full mx-auto px-[18px] sm:px-8 pt-3 sm:pt-[18px] pb-11 flex-1">

        {/* Header: title, actions and study sessions */}
        <div>
          <div>
            <h1 className="font-medium text-[clamp(38px,6vw,56px)] tracking-[-0.03em] leading-none">
              Your decks
            </h1>
            <p className="text-mute text-lg mt-2.5 mb-5">
              {dueCounts
                ? totalDue === 0
                  ? "Nothing is due today."
                  : `${totalDue} card${totalDue !== 1 ? "s are" : " is"} due today.`
                : dueCountsError
                  ? "Couldn't count the cards due today."
                  : "Counting the cards due today..."}
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Link href="/decks/new" className="rc-btn rc-btn-primary">
                <Plus size={18} />
                New deck
              </Link>
              <Link href="/import" className="rc-btn">
                <Upload size={18} />
                Import deck
              </Link>
            </div>

            {/* Study Sessions */}
            <div className="flex items-center gap-[18px] mt-8 mb-5">
              <h2 className="text-lg font-semibold">Study sessions</h2>
              <Link href="/sessions/new" className="rc-link text-[15.5px]">
                <Plus size={17} />
                New session
              </Link>
            </div>
            {sessionsLoading && (
              <p className="text-mute">Loading study sessions...</p>
            )}
            {sessionsError && (
              <p className="rc-error" role="alert">
                Could not load study sessions. Please refresh the page.
              </p>
            )}
            {sessions && sessions.length === 0 && (
              <p className="text-mute">
                No sessions yet. A session lets you study several decks together.
              </p>
            )}
            {sessions && sessions.length > 0 && (
              <div className="flex flex-wrap gap-x-3 gap-y-5 pt-2">
                {sessions.map((session) => (
                  <div
                    key={session.id}
                    className="rc-folder group pr-9 max-w-full [overflow-wrap:anywhere]"
                    style={{ "--k": categoryColor(deckCategory(session.deck_ids[0] ?? "")) } as React.CSSProperties}
                  >
                    <Link href={`/sessions/${session.id}`} className="block after:absolute after:inset-0">
                      {session.name}
                      <small className="block text-paper-mute text-[14.5px] font-normal mt-0.5">
                        {session.deck_ids.length} deck{session.deck_ids.length !== 1 ? "s" : ""}
                      </small>
                    </Link>
                    <button
                      onClick={() => deleteSession.mutate(session.id)}
                      className="absolute z-10 top-1.5 right-1.5 p-1.5 rounded-full text-paper-mute hover:text-stamp hover:bg-[rgba(163,40,63,0.08)] transition-all cursor-pointer opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                      aria-label={`Delete session ${session.name}`}
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Date due slip, between the sessions and the cabinet. Shows the first
            SLIP_ROWS decks; a click on the slip (or the button) opens the rest. */}
        <aside
          className={`rc-slip db-slip mt-10 mb-[34px] ${canExpandSlip ? "cursor-pointer" : ""}`}
          onClick={(e) => {
            // rows are links to the study page: let those through
            if (canExpandSlip && !(e.target as HTMLElement).closest("a, button")) setSlipOpen((open) => !open);
          }}
        >
          <h2 className="rc-slip-title">Date due</h2>
          {dueCounts === undefined ? (
            <p className="text-paper-mute">
              {dueCountsError ? "Due counts are not available right now." : "Checking the drawers..."}
            </p>
          ) : dueDecks.length === 0 ? (
            <p className="text-paper-mute">Nothing due. Every drawer is up to date.</p>
          ) : (
            <>
              {(slipOpen ? dueDecks : dueDecks.slice(0, SLIP_ROWS)).map((deck, i) => (
                <Link key={deck.id} href={`/study/${deck.id}`} className="rc-slip-row">
                  <span>{deck.name}</span>
                  <b className="rc-slip-date">
                    <i style={{ "--r": `${STAMP_TILT[i % STAMP_TILT.length]}deg` } as React.CSSProperties}>
                      {formatDue(dueCounts[deck.id])}
                    </i>
                  </b>
                </Link>
              ))}
              {canExpandSlip && (
                <button
                  type="button"
                  onClick={() => setSlipOpen((open) => !open)}
                  aria-expanded={slipOpen}
                  className="db-slip-more"
                >
                  {slipOpen ? "Show the first 5" : `Show all ${dueDecks.length} decks`}
                  <ChevronDown size={17} className={slipOpen ? "rotate-180" : ""} />
                </button>
              )}
            </>
          )}
        </aside>

        {/* Category tabs */}
        {categories && categories.length > 0 && (
          <div className="db-tabs" role="group" aria-label="Filter by category">
            <button onClick={() => setActiveCategory(null)} aria-pressed={activeCategory === null}>
              All
            </button>
            {categories.map((cat) => {
              const isActive = activeCategory === cat;
              return (
                <button key={cat} onClick={() => setActiveCategory(isActive ? null : cat)} aria-pressed={isActive}>
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        {/* The cabinet: one drawer per deck */}
        <div className="db-cabinet min-[520px]:grid-cols-2 min-[760px]:grid-cols-3">
          {isLoading && (
            <div className="db-note">
              <div className="rc-loading" role="status">
                <div className="rc-loading-cards" aria-hidden="true"><i /><i /><i /></div>
                Loading decks...
              </div>
            </div>
          )}

          {isError && (
            <p className="db-note" role="alert">
              Could not load your decks. Please refresh the page.
            </p>
          )}

          {/* Empty state */}
          {filteredDecks?.length === 0 && !isLoading && (
            <div className="db-note">
              <h3 className="text-lg font-semibold">
                {activeCategory ? `No decks in "${activeCategory}"` : "No decks yet"}
              </h3>
              <p className="text-mute mt-1">
                {activeCategory
                  ? "Try a different category or clear the filter."
                  : "Create your first deck, or import one from Anki."}
              </p>
            </div>
          )}

          {filteredDecks?.map((deck) => {
            const color = categoryColor(deck.category);
            // undefined while loading or after an error — that is not the same as 0
            const due = dueCounts && (dueCounts[deck.id] ?? 0);
            // Due cards sticking out of the drawer: one per ~2.4 due, at most 5
            const sticking = due ? Math.min(5, Math.ceil(due / 2.4)) : 0;
            const s = seed(deck.id);
            return (
              <article key={deck.id} className="db-drawer">
                {Array.from({ length: sticking }, (_, i) => (
                  <div
                    key={i}
                    aria-hidden="true"
                    className={`db-card ${i === 0 || i === 2 ? "tab" : ""}`}
                    style={{
                      "--y": `${22 - (sticking - 1 - i) * 3.4}px`,
                      "--i": sticking - i,
                      "--x": `${((s * 37 + i * 31) % 62) + 4}%`,
                      "--k": color,
                    } as React.CSSProperties}
                  />
                ))}
                <div className="db-front rc-drawer-front">
                  <Link href={`/decks/${deck.id}`} className="rc-holder" aria-label={`Open ${deck.name}`}>
                    <span className="rc-holder-slip" style={{ "--k": color } as React.CSSProperties}>
                      <small>{deck.category || "No category"}</small>
                      <strong>{deck.name}</strong>
                    </span>
                  </Link>
                  <Link
                    href={`/study/${deck.id}`}
                    className={`rc-handle ${due === 0 ? "rc-handle-empty" : ""}`}
                  >
                    {due === undefined ? "Study deck" : due > 0 ? `Study ${formatDue(due)}` : "All caught up"}
                  </Link>
                </div>
              </article>
            );
          })}

          {!isLoading && !isError && (
            <Link href="/decks/new" className="db-drawer db-new">
              <div className="db-front rc-drawer-front">
                <Plus size={26} />
                New deck
              </div>
            </Link>
          )}
        </div>
      </main>
    </div>
  );
}
