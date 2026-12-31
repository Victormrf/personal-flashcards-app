"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, X } from "lucide-react";
import { useCategories, useCreateDeck, useCategoryColor } from "@/hooks/useDeck";
import { DeckSource } from "@/types";

export default function NewDeckPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [sources, setSources]           = useState<DeckSource[]>([]);
  const [showSourceForm, setShowSourceForm] = useState(false);
  const [sourceLabel, setSourceLabel]   = useState("");
  const [sourceURL, setSourceURL]       = useState("");

  const { data: categories } = useCategories();
  const categoryColor = useCategoryColor();
  const createDeck = useCreateDeck();

  const filteredSuggestions = categories?.filter(
    (c) => c.toLowerCase().includes(category.toLowerCase()) && c !== category
  ) ?? [];

  function handleAddSource() {
    if (!sourceLabel.trim()) return;
    setSources((prev) => [...prev, { label: sourceLabel.trim(), url: sourceURL.trim() }]);
    setSourceLabel("");
    setSourceURL("");
    setShowSourceForm(false);
  }

  function handleRemoveSource(index: number) {
    setSources((prev) => prev.filter((_, i) => i !== index));
  }

  const color = categoryColor(category);

  return (
    <div className="flex-1 w-full flex flex-col justify-start">
      <main className="max-w-[640px] w-full mx-auto px-[18px] sm:px-8 pt-1 pb-11">
        <button onClick={() => router.push("/")} className="rc-back mb-3">
          <ArrowLeft size={18} />
          Back to your decks
        </button>

        <h1 className="font-medium text-[clamp(34px,5.5vw,46px)] tracking-[-0.03em] leading-none">New deck</h1>
        <p className="text-mute text-lg mt-2.5 mb-6">
          Create a new collection of flashcards to study.
        </p>

        {/* The form is the deck's catalogue card: the tab and heading preview the category and name */}
        <div className="rc-card rc-tabbed mt-12" style={{ "--k": color } as React.CSSProperties}>
          <div className="rc-card-tab">{category || "No category"}</div>
          <div className="rc-card-head font-typed text-card-mute truncate">
            {name.trim() || "Untitled deck"}
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Name */}
            <div>
              <label htmlFor="deck-name" className="rc-label">
                Name <small>required</small>
              </label>
              <input
                id="deck-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rc-field"
                placeholder="e.g. Go fundamentals"
              />
            </div>

            {/* Description */}
            <div>
              <label htmlFor="deck-description" className="rc-label">Description</label>
              <textarea
                id="deck-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="rc-field resize-none"
                placeholder="What is this deck about?"
              />
            </div>

            {/* Category combobox */}
            <div className="relative">
              <label htmlFor="deck-category" className="rc-label">
                Category <small>optional</small>
              </label>
              <input
                id="deck-category"
                type="text"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                className="rc-field"
                placeholder="e.g. Backend, Go, System Design"
              />

              {/* Existing category suggestions */}
              {showSuggestions && filteredSuggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 rc-card overflow-hidden z-10 py-1">
                  {filteredSuggestions.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onMouseDown={() => {
                        setCategory(cat);
                        setShowSuggestions(false);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2 hover:bg-card-rule/60 transition-colors text-left font-typed cursor-pointer"
                    >
                      <span className="w-3 h-3 rounded-[2px] flex-shrink-0" style={{ backgroundColor: categoryColor(cat) }} />
                      {cat}
                    </button>
                  ))}
                </div>
              )}
              <p className="rc-hint mt-1.5">The tab above shows the colour this category gets.</p>
            </div>

            {/* Sources */}
            <div>
              <span className="rc-label">
                Sources <small>optional</small>
              </span>

              {sources.length > 0 && (
                <ul className="mb-3 font-typed">
                  {sources.map((source, idx) => (
                    <li key={idx} className="flex items-center justify-between gap-3 py-1.5 border-b border-card-rule">
                      {source.url ? (
                        <a href={source.url} target="_blank" rel="noopener noreferrer" className="rc-ref min-w-0 truncate">
                          {source.label}
                        </a>
                      ) : (
                        <span className="min-w-0 truncate">{source.label}</span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveSource(idx)}
                        className="p-1 rounded-full text-card-mute hover:text-accent transition-colors cursor-pointer"
                        aria-label={`Remove source ${source.label}`}
                      >
                        <X size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {showSourceForm ? (
                <div className="space-y-3 rounded-[8px] p-4 border border-dashed border-card-mute/50">
                  <input
                    type="text"
                    value={sourceLabel}
                    onChange={(e) => setSourceLabel(e.target.value)}
                    className="rc-field"
                    placeholder="Label, e.g. Redis docs, Clean Code ch.3"
                    aria-label="Source label"
                  />
                  <input
                    type="url"
                    value={sourceURL}
                    onChange={(e) => setSourceURL(e.target.value)}
                    className="rc-field"
                    placeholder="URL (optional), https://..."
                    aria-label="Source URL"
                  />
                  <div className="flex gap-2">
                    <button type="button" onClick={handleAddSource} disabled={!sourceLabel.trim()} className="rc-btn rc-btn-primary py-2">
                      Add
                    </button>
                    <button type="button" onClick={() => { setShowSourceForm(false); setSourceLabel(""); setSourceURL(""); }} className="rc-btn rc-btn-ghost py-2">
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => setShowSourceForm(true)} className="rc-link">
                  <Plus size={16} />
                  Add source
                </button>
              )}
            </div>

            {createDeck.isError && (
              <p className="rc-error" role="alert">
                Failed to create deck. Please try again.
              </p>
            )}

            <button
              onClick={() => createDeck.mutate({ name, description, category, sources })}
              disabled={!name.trim() || createDeck.isPending}
              className="rc-btn rc-btn-primary w-full py-3 text-[17px]"
            >
              {createDeck.isPending ? "Creating..." : "Create deck"}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
