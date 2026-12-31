"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDecks, useCategoryColor } from "@/hooks/useDeck";
import { useCreateSession } from "@/hooks/useSession";
import { ArrowLeft, Check } from "lucide-react";

export default function NewSessionPage() {
  const router = useRouter();
  const [name, setName]           = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const { data: decks, isLoading } = useDecks();
  const categoryColor = useCategoryColor();
  const createSession = useCreateSession();

  function toggleDeck(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function handleCreate() {
    if (!name.trim() || selectedIds.size === 0) return;
    createSession.mutate({
      name: name.trim(),
      deck_ids: Array.from(selectedIds),
    });
  }

  return (
    <div className="flex-1 w-full flex flex-col justify-start">
      <main className="max-w-[640px] w-full mx-auto px-[18px] sm:px-8 pt-1 pb-11">
        <button onClick={() => router.push("/")} className="rc-back mb-3">
          <ArrowLeft size={18} />
          Back to your decks
        </button>

        <h1 className="font-medium text-[clamp(34px,5.5vw,46px)] tracking-[-0.03em] leading-none">New study session</h1>
        <p className="text-mute text-lg mt-2.5 mb-6">
          Select the decks you want to study together.
        </p>

        <div className="rc-card">
          <div className="rc-card-head font-typed text-card-mute truncate">
            {name.trim() || "Untitled session"}
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Session name */}
            <div>
              <label htmlFor="session-name" className="rc-label">
                Session name <small>required</small>
              </label>
              <input
                id="session-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rc-field"
                placeholder="e.g. Interview prep, Backend fundamentals"
              />
            </div>

            {/* Deck selection */}
            <div>
              <p className="rc-label">
                Decks <small>at least one{selectedIds.size > 0 && ` · ${selectedIds.size} selected`}</small>
              </p>

              {isLoading && (
                <div className="rc-loading py-4" role="status">
                  <div className="rc-loading-cards" aria-hidden="true"><i /><i /><i /></div>
                  Loading decks...
                </div>
              )}

              {decks?.length === 0 && (
                <p className="rc-hint">You have no decks yet. Create one first.</p>
              )}

              <div className="space-y-2 max-h-80 overflow-y-auto p-0.5">
                {decks?.map((deck) => {
                  const selected = selectedIds.has(deck.id);
                  return (
                    <button
                      key={deck.id}
                      type="button"
                      onClick={() => toggleDeck(deck.id)}
                      aria-pressed={selected}
                      className="rc-pick"
                      style={{ "--k": categoryColor(deck.category) } as React.CSSProperties}
                    >
                      <span className="flex-1 min-w-0">
                        <span className="block font-typed font-bold truncate">{deck.name}</span>
                        {deck.category && (
                          <span className="block text-[14.5px] text-card-mute mt-0.5">{deck.category}</span>
                        )}
                      </span>
                      <span className="rc-check" aria-hidden="true">
                        {selected && <Check size={14} strokeWidth={3} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {createSession.isError && (
              <p className="rc-error" role="alert">
                Could not start the session. Check the dashboard before trying again.
              </p>
            )}

            <button
              onClick={handleCreate}
              disabled={!name.trim() || selectedIds.size === 0 || createSession.isPending}
              className="rc-btn rc-btn-primary w-full py-3 text-[17px]"
            >
              {createSession.isPending
                ? "Creating..."
                : `Start session with ${selectedIds.size} deck${selectedIds.size !== 1 ? "s" : ""}`}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
