"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Plus, Trash2, BookOpen, ArrowLeft, X } from "lucide-react";
import { useDeck, useDeleteDeck, useUpdateSources, useCategoryColor } from "@/hooks/useDeck";
import { useCards, useCreateCard, useDeleteCard } from "@/hooks/useCards";
import BulkAddCards from "@/components/BulkAddCards";
import { formatCardText } from "@/lib/formatCardText";

export default function DeckDetailPage() {
  const { deckId } = useParams<{ deckId: string }>();
  const router = useRouter();

  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [addMode, setAddMode] = useState<"single" | "bulk">("single");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showSourceForm, setShowSourceForm] = useState(false);
  const [sourceLabel, setSourceLabel]       = useState("");
  const [sourceURL, setSourceURL]           = useState("");

  const { data: deck, isError: deckError } = useDeck(deckId);
  const categoryColor = useCategoryColor();
  const { data: cards, isLoading, isError: cardsError } = useCards(deckId);
  const createCard = useCreateCard(deckId);
  const deleteCard = useDeleteCard(deckId);
  const deleteDeck = useDeleteDeck();
  const updateSources = useUpdateSources(deckId);

  const handleCreateCard = () => {
    if (!front.trim() || !back.trim()) return;
    createCard.mutate(
      { front, back },
      {
        onSuccess: () => {
          setFront("");
          setBack("");
          setShowForm(false);
        },
      }
    );
  };

  function handleAddSource() {
    if (!sourceLabel.trim()) return;
    const current = deck?.sources ?? [];
    const updated  = [...current, { label: sourceLabel.trim(), url: sourceURL.trim() }];
    updateSources.mutate(updated, {
      onSuccess: () => {
        setSourceLabel("");
        setSourceURL("");
        setShowSourceForm(false);
      },
    });
  }

  function handleRemoveSource(index: number) {
    const current = deck?.sources ?? [];
    const updated  = current.filter((_, i) => i !== index);
    updateSources.mutate(updated);
  }


  return (
    <div className="flex-1 w-full flex flex-col justify-start">
      <main className="max-w-[860px] w-full mx-auto px-[18px] sm:px-8 pt-1 pb-11 flex-1">

        {/* Navigation */}
        <button onClick={() => router.push("/")} className="rc-back mb-3">
          <ArrowLeft size={18} />
          Back to your decks
        </button>

        {deckError && (
          <p className="rc-error mb-6" role="alert">Could not load this deck. Please refresh the page.</p>
        )}

        {/* Deck title, study and actions */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8 pb-7 border-b border-line">
          <div className="min-w-0">
            {deck && (
              <p className="flex items-center gap-2 text-mute mb-2">
                <span className="w-3.5 h-3.5 rounded-[3px]" style={{ backgroundColor: categoryColor(deck.category) }} />
                {deck.category || "No category"}
              </p>
            )}
            <h1 className="font-medium text-[clamp(32px,5.5vw,46px)] tracking-[-0.03em] leading-[1.05] break-words">
              {deck?.name ?? "\u00a0"}
            </h1>
            {deck?.description ? (
              <p className="text-mute text-lg mt-2.5 leading-relaxed">
                {deck.description}
              </p>
            ) : (
              deck && (
                <p className="text-mute italic mt-2.5">
                  No description provided.
                </p>
              )
            )}
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
            {cards && cards.length > 0 && (
              <button
                onClick={() => router.push(`/study/${deckId}`)}
                className="rc-btn rc-btn-primary"
              >
                <BookOpen size={18} />
                Study now
              </button>
            )}
            <button
              onClick={() => setShowForm(!showForm)}
              className="rc-btn"
              aria-expanded={showForm}
            >
              {showForm ? <X size={18} /> : <Plus size={18} />}
              {showForm ? "Close form" : "Add cards"}
            </button>
            <button
              onClick={() => setShowDeleteModal(true)}
              className="rc-btn rc-btn-danger p-2.5"
              aria-label="Delete deck"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </div>

        {/* ── SOURCES ── */}
        <section className="mb-9">
          <div className="flex items-center gap-[18px] mb-3">
            <h2 className="text-lg font-semibold">Sources</h2>
            <button
              onClick={() => setShowSourceForm(!showSourceForm)}
              className="rc-link"
            >
              <Plus size={16} />
              Add source
            </button>
          </div>

          {deck?.sources && deck.sources.length > 0 ? (
            <ul className="flex flex-wrap gap-x-5 gap-y-2 mb-3">
              {deck.sources.map((source, idx) => (
                <li key={idx} className="flex items-center gap-1 group">
                  {source.url ? (
                    <a href={source.url} target="_blank" rel="noopener noreferrer" className="rc-ref">
                      {source.label}
                    </a>
                  ) : (
                    <span className="text-mute">{source.label}</span>
                  )}
                  <button
                    onClick={() => handleRemoveSource(idx)}
                    className="p-1 rounded-full text-mute hover:text-accent transition-all opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 cursor-pointer"
                    aria-label={`Remove source ${source.label}`}
                  >
                    <X size={15} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            !showSourceForm && (
              <p className="text-mute">
                No sources yet. Add the articles, videos or books behind this deck.
              </p>
            )
          )}

          {showSourceForm && (
            <div className="rc-card p-5 space-y-4 max-w-[560px]">
              <div>
                <label htmlFor="source-label" className="rc-label">
                  Label <small>required</small>
                </label>
                <input
                  id="source-label"
                  type="text"
                  value={sourceLabel}
                  onChange={(e) => setSourceLabel(e.target.value)}
                  className="rc-field"
                  placeholder="e.g. Redis docs, System Design Primer"
                />
              </div>
              <div>
                <label htmlFor="source-url" className="rc-label">
                  URL <small>optional</small>
                </label>
                <input
                  id="source-url"
                  type="url"
                  value={sourceURL}
                  onChange={(e) => setSourceURL(e.target.value)}
                  className="rc-field"
                  placeholder="https://..."
                />
              </div>
              {updateSources.isError && (
                <p className="rc-error" role="alert">Could not save the sources. Please try again.</p>
              )}
              <div className="flex gap-2 pt-1">
                <button onClick={handleAddSource} disabled={!sourceLabel.trim() || updateSources.isPending} className="rc-btn rc-btn-primary py-2">
                  {updateSources.isPending ? "Saving..." : "Add"}
                </button>
                <button onClick={() => { setShowSourceForm(false); setSourceLabel(""); setSourceURL(""); }} className="rc-btn rc-btn-ghost py-2">
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Add card form */}
        {showForm && (
          <div className="rc-card mb-9">
            <div className="rc-card-head flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-semibold text-lg">
                {addMode === "single" ? "New card" : "New cards"}
              </h3>
              <div className="flex gap-1.5" role="group" aria-label="How many cards">
                <button
                  onClick={() => setAddMode("single")}
                  aria-pressed={addMode === "single"}
                  className="rc-chip"
                >
                  One card
                </button>
                <button
                  onClick={() => setAddMode("bulk")}
                  aria-pressed={addMode === "bulk"}
                  className="rc-chip"
                >
                  Many cards
                </button>
              </div>
            </div>
            <div className="p-5 sm:p-6">
            {addMode === "bulk" ? (
              <BulkAddCards deckId={deckId} onCancel={() => setShowForm(false)} />
            ) : (
            <div className="space-y-4">
              <div>
                <label htmlFor="card-front" className="rc-label">Front</label>
                <textarea
                  id="card-front"
                  value={front}
                  onChange={(e) => setFront(e.target.value)}
                  rows={2}
                  className="rc-field resize-none"
                  placeholder="Question or prompt"
                />
              </div>
              <div>
                <label htmlFor="card-back" className="rc-label">Back</label>
                <textarea
                  id="card-back"
                  value={back}
                  onChange={(e) => setBack(e.target.value)}
                  rows={2}
                  className="rc-field resize-none"
                  placeholder="Answer or explanation"
                />
              </div>
              {createCard.isError && (
                <p className="rc-error" role="alert">Could not add the card. Please try again.</p>
              )}
              <div className="flex gap-2 pt-1">
                <button
                  onClick={handleCreateCard}
                  disabled={!front.trim() || !back.trim() || createCard.isPending}
                  className="rc-btn rc-btn-primary"
                >
                  {createCard.isPending ? "Adding..." : "Add card"}
                </button>
                <button
                  onClick={() => setShowForm(false)}
                  className="rc-btn rc-btn-ghost"
                >
                  Cancel
                </button>
              </div>
            </div>
            )}
            </div>
          </div>
        )}

        {/* Cards list */}
        <div className="flex items-baseline gap-3 mb-4">
          <h2 className="text-lg font-semibold">Cards</h2>
          {cards && cards.length > 0 && (
            <span className="text-mute">{cards.length} in this drawer</span>
          )}
        </div>

        {isLoading && (
          <div className="rc-loading py-10" role="status">
            <div className="rc-loading-cards" aria-hidden="true"><i /><i /><i /></div>
            Loading cards...
          </div>
        )}

        {cardsError && (
          <p className="rc-error" role="alert">Could not load the cards. Please refresh the page.</p>
        )}

        {cards?.length === 0 && !showForm && (
          <div className="rounded-[14px] border-2 border-dashed border-mute/40 px-6 py-12 text-center">
            <p className="font-semibold text-lg">No cards yet</p>
            <p className="text-mute mt-1">Add your first card, or paste many at once.</p>
            <button onClick={() => setShowForm(true)} className="rc-btn rc-btn-primary mt-5">
              <Plus size={18} />
              Add cards
            </button>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {cards?.map((card) => (
            <article
              key={card.id}
              className="rc-card flex flex-col min-w-0"
            >
              <div className="rc-card-head flex items-start gap-3 pr-3">
                <p className="flex-1 min-w-0 font-typed font-bold whitespace-pre-line break-words">
                  {formatCardText(card.front)}
                </p>
                <button
                  onClick={() => deleteCard.mutate(card.id)}
                  className="p-1.5 -mt-0.5 rounded-full text-card-mute hover:text-accent hover:bg-card-rule/50 transition-colors flex-shrink-0 cursor-pointer"
                  aria-label="Delete card"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <p className="px-6 py-3 font-typed text-card-mute whitespace-pre-line break-words">
                {formatCardText(card.back)}
              </p>
            </article>
          ))}
        </div>
      </main>

      {/* Delete deck confirmation modal */}
      {showDeleteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={() => setShowDeleteModal(false)}
        >
          {/* Backdrop */}
          <div className="rc-backdrop" />

          {/* Modal */}
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-deck-title"
            className="relative rc-card max-w-sm w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="delete-deck-title" className="rc-card-head text-xl font-semibold text-accent">
              Delete deck?
            </h2>
            <div className="p-6 pt-4">
              <p className="text-card-mute leading-relaxed">
                <span className="font-semibold text-card-ink">
                  {deck?.name}
                </span>{" "}
                and all its cards will be permanently deleted. This cannot be undone.
              </p>

              {/* Error */}
              {deleteDeck.isError && (
                <p className="rc-error mt-3" role="alert">
                  Failed to delete deck. Please try again.
                </p>
              )}

              {/* Buttons */}
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  disabled={deleteDeck.isPending}
                  className="rc-btn flex-1"
                >
                  Cancel
                </button>
                <button
                  onClick={() => deleteDeck.mutate(deckId)}
                  disabled={deleteDeck.isPending}
                  className="rc-btn rc-btn-primary flex-1"
                >
                  {deleteDeck.isPending ? "Deleting..." : "Yes, delete"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
