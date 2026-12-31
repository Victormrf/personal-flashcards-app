"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  useSession,
  useUpdateSessionName,
  useReplaceSessionDecks,
  useDeleteSession,
} from "@/hooks/useSession";
import { useDecks, useCategoryColor } from "@/hooks/useDeck";
import {
  ArrowLeft,
  BookOpen,
  Check,
  Pencil,
  Trash2,
  X,
} from "lucide-react";

export default function SessionDetailPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const router        = useRouter();

  const { data: session, isLoading: sessionLoading } = useSession(sessionId);
  const { data: allDecks,  isLoading: decksLoading  } = useDecks();
  const categoryColor = useCategoryColor();

  // Editing session name
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput]     = useState("");
  const updateName = useUpdateSessionName(sessionId);

  // Deck selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const replaceDecks = useReplaceSessionDecks(sessionId);

  // Delete modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const deleteSession = useDeleteSession();

  // Initialise selectedIds from the loaded session
  useEffect(() => {
    if (session?.deck_ids) {
      setSelectedIds(new Set(session.deck_ids));
    }
  }, [session]);

  function handleStartNameEdit() {
    setNameInput(session?.name ?? "");
    setEditingName(true);
  }

  function handleSaveName() {
    if (!nameInput.trim() || nameInput === session?.name) {
      setEditingName(false);
      return;
    }
    updateName.mutate(nameInput.trim(), {
      onSuccess: () => setEditingName(false),
    });
  }

  function toggleDeck(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function handleSaveDecks() {
    replaceDecks.mutate(Array.from(selectedIds));
  }

  const hasUnsavedChanges =
    session &&
    JSON.stringify(Array.from(selectedIds).sort()) !==
      JSON.stringify([...session.deck_ids].sort());

  if (sessionLoading || decksLoading) {
    return (
      <div className="flex-1 w-full flex items-center justify-center py-20">
        <div className="rc-loading" role="status">
          <div className="rc-loading-cards" aria-hidden="true"><i /><i /><i /></div>
          Loading session...
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex-1 w-full flex flex-col items-center justify-center gap-4 py-20">
        <p className="text-mute text-lg">Session not found.</p>
        <button onClick={() => router.push("/")} className="rc-btn">Back to your decks</button>
      </div>
    );
  }

  return (
    <div className="flex-1 w-full flex flex-col justify-start">
      <main className="max-w-[720px] w-full mx-auto px-[18px] sm:px-8 pt-1 pb-11">

        {/* Back */}
        <button onClick={() => router.push("/")} className="rc-back mb-3">
          <ArrowLeft size={18} />
          Back to your decks
        </button>

        {/* Session name + actions */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div className="flex-1 min-w-0">
            {editingName ? (
              <div className="flex items-center gap-2">
                <input
                  autoFocus
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSaveName();
                    if (e.key === "Escape") setEditingName(false);
                  }}
                  className="rc-field text-xl font-bold"
                  aria-label="Session name"
                />
                <button
                  onClick={handleSaveName}
                  disabled={updateName.isPending}
                  className="rc-btn rc-btn-primary p-2.5"
                  aria-label="Save name"
                >
                  <Check size={18} />
                </button>
                <button
                  onClick={() => setEditingName(false)}
                  className="rc-btn p-2.5"
                  aria-label="Cancel renaming"
                >
                  <X size={18} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h1 className="font-medium text-[clamp(30px,5vw,42px)] tracking-[-0.03em] leading-[1.05] truncate">
                  {session.name}
                </h1>
                <button
                  onClick={handleStartNameEdit}
                  className="rc-icon-btn flex-shrink-0"
                  aria-label="Edit session name"
                >
                  <Pencil size={17} />
                </button>
              </div>
            )}
            <p className="text-mute mt-1.5">
              {session.deck_ids.length} deck{session.deck_ids.length !== 1 ? "s" : ""} · {selectedIds.size} selected
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => router.push(`/sessions/${sessionId}/study`)}
              className="rc-btn rc-btn-primary"
            >
              <BookOpen size={18} />
              Study session
            </button>
            <button
              onClick={() => setShowDeleteModal(true)}
              className="rc-btn rc-btn-danger p-2.5"
              aria-label="Delete session"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </div>

        {/* Deck selection */}
        <div className="rc-card">
          <div className="rc-card-head flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold">Decks in this session</h2>
            {hasUnsavedChanges && (
              <button
                onClick={handleSaveDecks}
                disabled={selectedIds.size === 0 || replaceDecks.isPending}
                className="rc-btn rc-btn-primary py-1.5 px-4"
              >
                {replaceDecks.isPending ? "Saving..." : "Save changes"}
              </button>
            )}
          </div>

          <div className="p-5 sm:p-6 space-y-3">
            {selectedIds.size === 0 && (
              <p className="rc-error" role="alert">
                A session must have at least one deck.
              </p>
            )}

            <div className="space-y-2 max-h-96 overflow-y-auto p-0.5">
              {allDecks?.map((deck) => {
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
                      <span className="block font-typed font-bold truncate">
                        {deck.name}
                      </span>
                      {deck.category && (
                        <span className="block text-[14.5px] text-card-mute mt-0.5">
                          {deck.category}
                        </span>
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
        </div>
      </main>

      {/* Delete confirmation modal */}
      {showDeleteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={() => setShowDeleteModal(false)}
        >
          <div className="rc-backdrop" />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-session-title"
            className="relative rc-card max-w-sm w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="delete-session-title" className="rc-card-head text-xl font-semibold text-accent">
              Delete session?
            </h2>
            <div className="p-6 pt-4">
              <p className="text-card-mute leading-relaxed">
                <span className="font-semibold text-card-ink">
                  {session.name}
                </span>{" "}
                will be permanently deleted. Your decks and cards are not affected.
              </p>
              {deleteSession.isError && (
                <p className="rc-error mt-3" role="alert">
                  Failed to delete. Please try again.
                </p>
              )}
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  disabled={deleteSession.isPending}
                  className="rc-btn flex-1"
                >
                  Cancel
                </button>
                <button
                  onClick={() =>
                    deleteSession.mutate(sessionId, {
                      onSuccess: () => router.push("/"),
                    })
                  }
                  disabled={deleteSession.isPending}
                  className="rc-btn rc-btn-primary flex-1"
                >
                  {deleteSession.isPending ? "Deleting..." : "Yes, delete"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
