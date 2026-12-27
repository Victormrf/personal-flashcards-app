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
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <label
            htmlFor="bulk-cards"
            className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500"
          >
            Cards, one per line
          </label>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 transition-colors cursor-pointer"
          >
            <Upload size={12} />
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
          className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800/80 rounded-xl px-4 py-3 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 resize-y transition-colors text-sm font-mono"
          placeholder={`What does defer do in Go?;Runs at the end of the function\nWhat is a goroutine?;A lightweight thread managed by Go`}
        />

        <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
          Separate front and back with a tab, semicolon or comma. Lines starting with # are skipped.
        </p>
      </div>

      {hasText && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          {fileName && (
            <>
              <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <FileText size={14} />
                {fileName}
              </span>
              <span className="text-slate-300 dark:text-slate-600">·</span>
            </>
          )}
          <span className="font-bold text-emerald-600 dark:text-emerald-400">
            {cardsLabel(count)} found
          </span>
          {parsed.skipped > 0 && (
            <>
              <span className="text-slate-300 dark:text-slate-600">·</span>
              <span className="text-slate-400 dark:text-slate-500">{parsed.skipped} skipped</span>
            </>
          )}
        </div>
      )}

      {count > 0 && (
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3">
            {count > 5 ? "First 5 cards" : "Preview"}
          </p>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
                  <th className="text-left px-4 py-2.5 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider w-1/2">Front</th>
                  <th className="text-left px-4 py-2.5 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider w-1/2">Back</th>
                </tr>
              </thead>
              <tbody>
                {parsed.cards.slice(0, 5).map((card, i) => (
                  <tr key={i} className="border-b border-slate-100 dark:border-slate-800/60 last:border-0">
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300 truncate max-w-0">
                      <span className="block truncate">{card.front}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 truncate max-w-0">
                      <span className="block truncate">{card.back}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {count > 5 && (
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-2 text-center">
              and {cardsLabel(count - 5)} more
            </p>
          )}
        </div>
      )}

      {hasText && count === 0 && (
        <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl">
          <AlertCircle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-600 dark:text-red-400">
            No valid cards found. Each line needs a front and a back separated by a tab, semicolon or comma.
          </p>
        </div>
      )}

      {overLimit && (
        <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl">
          <AlertCircle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-600 dark:text-red-400">
            You can add up to {MAX_BATCH_CARDS} cards at a time. Split the list and add it in parts.
          </p>
        </div>
      )}

      {batchCreate.isError && (
        <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl">
          <AlertCircle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-600 dark:text-red-400">Couldn&apos;t add the cards. Please try again.</p>
        </div>
      )}

      {addedCount !== null && (
        <div className="flex items-start gap-3 p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-xl">
          <CheckCircle size={16} className="text-emerald-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-emerald-700 dark:text-emerald-400">
            {cardsLabel(addedCount)} added to this deck.
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-3 pt-2">
        <button
          onClick={handleSubmit}
          disabled={!canSubmit}
          className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold px-6 py-2.5 rounded-full transition-all cursor-pointer"
        >
          {batchCreate.isPending
            ? `Adding ${cardsLabel(count)}...`
            : count > 0 ? `Add ${cardsLabel(count)}` : "Add cards"}
        </button>
        <button
          onClick={onCancel}
          className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white text-xs font-bold px-4 py-2.5 transition-colors cursor-pointer"
        >
          {addedCount !== null ? "Done" : "Cancel"}
        </button>
      </div>
    </div>
  );
}
