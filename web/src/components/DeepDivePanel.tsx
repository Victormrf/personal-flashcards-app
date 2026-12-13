"use client";

import { useState } from "react";
import { Copy, ExternalLink, Sparkles } from "lucide-react";
import { Deck } from "@/types";
import {
  AI_PROVIDERS,
  DEEP_DIVE_TYPES,
  DeepDiveType,
  buildDeepDivePrompt,
} from "@/lib/deepDivePrompt";

// Shown on both study screens once the answer is revealed. It only holds
// client state (selected prompt type + copy feedback), so it's a plain
// component and not a hook/service.

interface DeepDivePanelProps {
  front: string;
  back: string;
  deck?: Pick<Deck, "name" | "category" | "sources">;
}

type CopyStatus = "idle" | "copied" | "error";

export default function DeepDivePanel({ front, back, deck }: DeepDivePanelProps) {
  const [type, setType]             = useState<DeepDiveType>("why");
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");

  const prompt = buildDeepDivePrompt(
    { front, back, deckName: deck?.name, category: deck?.category, sources: deck?.sources },
    type
  );

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("error");
    }
    setTimeout(() => setCopyStatus("idle"), 2500);
  };

  const chipClass = (selected: boolean) =>
    `px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
      selected
        ? "bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-600"
        : "bg-white hover:bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
    }`;

  const actionClass =
    "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border bg-white hover:bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-slate-900 dark:hover:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-900/50";

  return (
    <div className="mt-6 w-full rounded-3xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3">
      <p className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
        <Sparkles size={14} />
        Go deeper with AI
      </p>

      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Prompt type">
        {DEEP_DIVE_TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={type === t.id}
            onClick={() => setType(t.id)}
            className={chipClass(type === t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {AI_PROVIDERS.map((provider) => (
          <a
            key={provider.id}
            href={provider.buildUrl(prompt)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={copyPrompt}
            className={actionClass}
          >
            <ExternalLink size={12} />
            {provider.label}
          </a>
        ))}
        <button type="button" onClick={copyPrompt} className={actionClass}>
          <Copy size={12} />
          Copy
        </button>
      </div>

      <p className="text-[11px] text-slate-400 dark:text-slate-500 min-h-4" aria-live="polite">
        {copyStatus === "copied" && "Prompt copied — paste it with Ctrl+V if it isn't already in the chat."}
        {copyStatus === "error" && "Couldn't copy the prompt. Your browser blocked clipboard access."}
        {copyStatus === "idle" && "The prompt is also copied to your clipboard (Gemini needs a paste)."}
      </p>
    </div>
  );
}
