"use client";

import { useRef, useState } from "react";
import { AlertCircle, CheckCircle, FileText, Upload } from "lucide-react";
import { parseAnkiFile } from "@/lib/parseAnkiFile";
import { useBatchCreateCards } from "@/hooks/useCards";
import { MAX_BATCH_CARDS } from "@/services/cardService";

interface BulkAddCardsProps {
  deckId: string;
  onCancel: () => void;
}

function cardsLabel(n: number) {
  return `${n} ${n === 1 ? "card" : "cards"}`;
}

export default function BulkAddCards({ deckId, onCancel }: BulkAddCardsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [rawText, setRawText] = useState("");
  const [fileName, setFileName] = useState("");
  const [addedCount, setAddedCount] = useState<number | null>(null);

  const batchCreate = useBatchCreateCards(deckId);

  // Derived from rawText during render, not stored in state: it always matches
  // the textarea and needs no useEffect. parseAnkiFile is pure and cheap.
  const parsed = parseAnkiFile(rawText);
  const count = parsed.cards.length;
  const hasText = rawText.trim().length > 0;
  const overLimit = count > MAX_BATCH_CARDS;
  const canSubmit = count > 0 && !overLimit && !batchCreate.isPending;

  function updateText(value: string) {
    setRawText(value);
    setAddedCount(null);
    batchCreate.reset();
  }

  // Reading a file is a user event, so it lives in the handler, not in an effect.
  // The file content goes into the textarea, so the user can review it before saving.
  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      setFileName(file.name);
      updateText(ev.target?.result as string);
    };
    reader.readAsText(file);

    // Allow choosing the same file again after editing or clearing the text.
    e.target.value = "";
  }

  function handleSubmit() {
    if (!canSubmit) return;
    batchCreate.mutate(parsed.cards, {
      onSuccess: (res) => {
        setAddedCount(res.created);
        setRawText("");
        setFileName("");
      },
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <label htmlFor="bulk-cards" className="rc-label mb-0">
            Cards, one per line
          </label>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="rc-link"
          >
            <Upload size={16} />
            Upload file
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.csv,.tsv"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        <textarea
          id="bulk-cards"
          value={rawText}
          onChange={(e) => updateText(e.target.value)}
          rows={8}
          className="rc-field resize-y text-[15px]"
          placeholder={`What does defer do in Go?;Runs at the end of the function\nWhat is a goroutine?;A lightweight thread managed by Go`}
        />

        <p className="rc-hint mt-1.5">
          Separate front and back with a tab, semicolon or comma. Lines starting with # are skipped.
        </p>
      </div>

      {hasText && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {fileName && (
            <>
              <span className="flex items-center gap-1.5 text-card-mute min-w-0">
                <FileText size={16} className="flex-shrink-0" />
                <span className="truncate">{fileName}</span>
              </span>
              <span className="text-card-mute" aria-hidden="true">·</span>
            </>
          )}
          <span className="font-semibold text-ok">
            {cardsLabel(count)} found
          </span>
          {parsed.skipped > 0 && (
            <>
              <span className="text-card-mute" aria-hidden="true">·</span>
              <span className="text-card-mute">{parsed.skipped} skipped</span>
            </>
          )}
        </div>
      )}

      {count > 0 && (
        <div>
          <p className="rc-label">
            {count > 5 ? "First 5 cards" : "Preview"}
          </p>
          <table className="rc-table">
            <thead>
              <tr>
                <th>Front</th>
                <th>Back</th>
              </tr>
            </thead>
            <tbody>
              {parsed.cards.slice(0, 5).map((card, i) => (
                <tr key={i}>
                  <td>{card.front}</td>
                  <td>{card.back}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {count > 5 && (
            <p className="rc-hint mt-2 text-center">
              and {cardsLabel(count - 5)} more
            </p>
          )}
        </div>
      )}

      {hasText && count === 0 && (
        <div className="rc-error" role="alert">
          <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
          <p>
            No valid cards found. Each line needs a front and a back separated by a tab, semicolon or comma.
          </p>
        </div>
      )}

      {overLimit && (
        <div className="rc-error" role="alert">
          <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
          <p>
            You can add up to {MAX_BATCH_CARDS} cards at a time. Split the list and add it in parts.
          </p>
        </div>
      )}

      {batchCreate.isError && (
        <div className="rc-error" role="alert">
          <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
          <p>Couldn&apos;t add the cards. Please try again.</p>
        </div>
      )}

      {addedCount !== null && (
        <div className="rc-success" role="status">
          <CheckCircle size={18} className="flex-shrink-0 mt-0.5" />
          <p>
            {cardsLabel(addedCount)} added to this deck.
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-2 pt-1">
        <button
          onClick={handleSubmit}
          disabled={!canSubmit}
          className="rc-btn rc-btn-primary"
        >
          {batchCreate.isPending
            ? `Adding ${cardsLabel(count)}...`
            : count > 0 ? `Add ${cardsLabel(count)}` : "Add cards"}
        </button>
        <button
          onClick={onCancel}
          className="rc-btn rc-btn-ghost"
        >
          {addedCount !== null ? "Done" : "Cancel"}
        </button>
      </div>
    </div>
  );
}
