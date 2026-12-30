"use client";

import { useState } from "react";
import { Deck } from "@/types";
import {
  AI_PROVIDERS,
  DEEP_DIVE_TYPES,
  DeepDiveType,
  buildDeepDivePrompt,
} from "@/lib/deepDivePrompt";
import "./study/study.css";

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

  return (
    <div className="border-t border-line pt-4 grid gap-3">
      <div className="st-row gap-2" role="radiogroup" aria-label="Prompt type">
        <h2 className="mr-2.5">Go deeper with AI</h2>
        {DEEP_DIVE_TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={type === t.id}
            onClick={() => setType(t.id)}
            className="rc-chip"
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="st-row gap-x-[18px] gap-y-1.5">
        <h2>Open in</h2>
        {AI_PROVIDERS.map((provider) => (
          <a
            key={provider.id}
            href={provider.buildUrl(prompt)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={copyPrompt}
            className="rc-ref"
          >
            {provider.label}
          </a>
        ))}
        <button type="button" onClick={copyPrompt} className="rc-ref cursor-pointer">
          Copy prompt
        </button>
      </div>

      <p className="text-[15px] text-mute min-h-5" aria-live="polite">
        {copyStatus === "copied" && "Prompt copied. Paste it with Ctrl+V if it isn't already in the chat."}
        {copyStatus === "error" && "Couldn't copy the prompt. Your browser blocked clipboard access."}
        {copyStatus === "idle" && "The prompt is also copied to your clipboard (Gemini needs a paste)."}
      </p>
    </div>
  );
}
