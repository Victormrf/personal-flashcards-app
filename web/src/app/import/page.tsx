"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { parseAnkiFile, ParsedCard } from "@/lib/parseAnkiFile";
import { ArrowLeft, Upload, FileText, AlertCircle, Plus, X } from "lucide-react";
import { useCategories, useImportDeck, useCategoryColor } from "@/hooks/useDeck";
import { DeckSource } from "@/types";

type Step = "upload" | "preview" | "importing" | "done";

export default function ImportPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>("upload");
  const [deckName, setDeckName] = useState("");
  const [category, setCategory] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [parsedCards, setParsedCards] = useState<ParsedCard[]>([]);
  const [skipped, setSkipped] = useState(0);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");

  const [sources, setSources]             = useState<DeckSource[]>([]);
  const [showSourceForm, setShowSourceForm] = useState(false);
  const [sourceLabel, setSourceLabel]     = useState("");
  const [sourceURL, setSourceURL]         = useState("");

  const { data: categories } = useCategories();
  const categoryColor = useCategoryColor();
  const importMutation = useImportDeck();

  const filteredSuggestions = categories?.filter(
    (c) => c.toLowerCase().includes(category.toLowerCase()) && c !== category
  ) ?? [];

  const color = categoryColor(category);

  // Step 1 — parse the file on selection
  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setDeckName(file.name.replace(/\.[^.]+$/, "")); // use filename as default deck name

    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      const result = parseAnkiFile(content);

      if (result.cards.length === 0) {
        setError("No valid cards found. Make sure each line has a front and back separated by a tab, semicolon, or comma.");
        return;
      }

      setParsedCards(result.cards);
      setSkipped(result.skipped);
      setError("");
      setStep("preview");
    };
    reader.readAsText(file);
  }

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

  // Step 2 — create deck then batch create cards using useImportDeck
  const handleImport = () => {
    importMutation.mutate(
      {
        name: deckName,
        category,
        fileName,
        sources,
        cards: parsedCards.map((c) => ({ front: c.front, back: c.back })),
      },
      {
        onSuccess: () => {
          setStep("done");
        },
        onError: () => {
          setError("Import failed. Please try again.");
        },
      }
    );
  };

  return (
    <div className="flex-1 w-full flex flex-col justify-start">
      <main className="max-w-[720px] w-full mx-auto px-[18px] sm:px-8 pt-1 pb-11">
        <button onClick={() => router.push("/")} className="rc-back mb-3">
          <ArrowLeft size={18} />
          Back to your decks
        </button>

          {/* ── STEP: UPLOAD ── */}
          {step === "upload" && (
            <div className="space-y-6">
              <div>
                <h1 className="font-medium text-[clamp(34px,5.5vw,46px)] tracking-[-0.03em] leading-none">
                  Import a deck
                </h1>
                <p className="text-mute text-lg mt-2.5">
                  Import cards from an Anki export file (.txt, .csv, .tsv)
                </p>
              </div>

              {/* File drop zone */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full rounded-[14px] border-2 border-dashed border-mute/45 bg-panel hover:border-ink px-6 py-12 flex flex-col items-center gap-3 transition-colors group cursor-pointer"
              >
                <span className="w-14 h-14 rounded-full bg-room grid place-items-center text-mute group-hover:text-accent transition-colors">
                  <Upload size={24} />
                </span>
                <span className="text-center">
                  <span className="block text-lg font-semibold">Click to select a file</span>
                  <span className="block text-mute mt-1">
                    .txt, .csv, .tsv: tab, semicolon or comma separated
                  </span>
                </span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.csv,.tsv"
                className="hidden"
                onChange={handleFileChange}
              />

              {error && (
                <div className="rc-error" role="alert">
                  <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
                  <p>{error}</p>
                </div>
              )}

              {/* Format hint */}
              <div className="rc-card">
                <div className="rc-card-head font-semibold">Expected format</div>
                <pre className="px-6 pt-3 pb-1 font-typed text-[15px] leading-[30px] overflow-x-auto bg-[repeating-linear-gradient(transparent_0_29px,var(--card-rule)_29px_30px)]">
{`What does defer do in Go?\tRuns at end of function scope
What is a goroutine?\tA lightweight thread managed by Go
What is an interface?\tA set of method signatures`}
                </pre>
                <p className="rc-hint px-6 pb-4 pt-1">
                  Lines starting with # are treated as comments and skipped.
                </p>
              </div>
            </div>
          )}

          {/* ── STEP: PREVIEW ── */}
          {step === "preview" && (
            <div className="space-y-6">
              <div>
                <h1 className="font-medium text-[clamp(34px,5.5vw,46px)] tracking-[-0.03em] leading-none">
                  Preview import
                </h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 text-mute">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <FileText size={16} className="flex-shrink-0" />
                    <span className="truncate">{fileName}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-ok">
                    {parsedCards.length} cards found
                  </span>
                  {skipped > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{skipped} skipped</span>
                    </>
                  )}
                </div>
              </div>

              <div className="rc-card rc-tabbed mt-12" style={{ "--k": color } as React.CSSProperties}>
                <div className="rc-card-tab">{category || "No category"}</div>
                <div className="rc-card-head font-typed text-card-mute truncate">
                  {deckName.trim() || "Untitled deck"}
                </div>

                <div className="p-5 sm:p-6 space-y-5">
                  {/* Deck name */}
                  <div>
                    <label htmlFor="import-name" className="rc-label">
                      Deck name <small>required</small>
                    </label>
                    <input
                      id="import-name"
                      type="text"
                      value={deckName}
                      onChange={(e) => setDeckName(e.target.value)}
                      className="rc-field"
                    />
                  </div>

                  {/* Category combobox */}
                  <div className="relative">
                    <label htmlFor="import-category" className="rc-label">
                      Category <small>optional</small>
                    </label>
                    <input
                      id="import-category"
                      type="text"
                      value={category}
                      onChange={(e) => {
                        setCategory(e.target.value);
                        setShowSuggestions(true);
                      }}
                      onFocus={() => setShowSuggestions(true)}
                      onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                      className="rc-field"
                      placeholder="e.g. Go, System Design, Frontend"
                    />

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

                  {/* Card preview table */}
                  <div>
                    <p className="rc-label">First 5 cards</p>
                    <table className="rc-table">
                      <thead>
                        <tr>
                          <th>Front</th>
                          <th>Back</th>
                        </tr>
                      </thead>
                      <tbody>
                        {parsedCards.slice(0, 5).map((card, i) => (
                          <tr key={i}>
                            <td>{card.front}</td>
                            <td>{card.back}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {parsedCards.length > 5 && (
                      <p className="rc-hint mt-2 text-center">
                        and {parsedCards.length - 5} more cards
                      </p>
                    )}
                  </div>

                  {error && (
                    <div className="rc-error" role="alert">
                      <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
                      <p>{error}</p>
                    </div>
                  )}

                  <div className="flex flex-col-reverse sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={() => setStep("upload")}
                      className="rc-btn flex-1 py-3"
                    >
                      Choose different file
                    </button>
                    <button
                      type="button"
                      onClick={handleImport}
                      disabled={!deckName.trim() || importMutation.isPending}
                      className="rc-btn rc-btn-primary flex-1 py-3"
                    >
                      {importMutation.isPending
                        ? `Importing ${parsedCards.length} cards...`
                        : `Import ${parsedCards.length} cards`}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP: DONE ── */}
          {step === "done" && (
            <div className="rc-card mt-4 px-6 py-10 flex flex-col items-center gap-5 text-center">
              <span className="rc-stamp text-ok">FILED</span>
              <div>
                <h2 className="text-[28px] font-medium tracking-[-0.02em]">
                  Import complete
                </h2>
                <p className="text-card-mute mt-1.5">
                  {parsedCards.length} cards imported into <span className="font-semibold text-card-ink">{deckName}</span>
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    setStep("upload");
                    setParsedCards([]);
                    setDeckName("");
                    setCategory("");
                    setFileName("");
                  }}
                  className="rc-btn"
                >
                  Import another
                </button>
                <button
                  type="button"
                  onClick={() => router.push("/")}
                  className="rc-btn rc-btn-primary"
                >
                  Go to your decks
                </button>
              </div>
            </div>
          )}
      </main>
    </div>
  );
}
