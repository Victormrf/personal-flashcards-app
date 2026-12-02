// Builds a ready-to-paste prompt asking an AI chat to go deeper into a card,
// and the links that open that chat with the prompt already filled in.
//
// Pure functions only: no React, no clipboard, no network. The panel that
// uses them lives in components/DeepDivePanel.tsx.

import { DeckSource } from "@/types";
import { formatCardText } from "@/lib/formatCardText";

export type DeepDiveType = "why" | "analogy" | "beginner" | "related-cards";

export const DEEP_DIVE_TYPES: { id: DeepDiveType; label: string }[] = [
  { id: "why",           label: "Explain why" },
  { id: "analogy",       label: "Analogy" },
  { id: "beginner",      label: "For beginners" },
  { id: "related-cards", label: "Related cards" },
];

export interface DeepDiveInput {
  front: string;
  back: string;
  deckName?: string;
  category?: string;
  sources?: DeckSource[];
}

const INSTRUCTIONS: Record<DeepDiveType, string> = {
  why: [
    "Explain in more depth why this answer is the right one for this question. Structure your reply as:",
    "1. A short, direct explanation.",
    "2. Why it is true: the underlying concept or mechanism.",
    "3. A concrete example.",
    "4. Common misconceptions about this topic.",
    "5. 2-3 questions I can use to test my understanding (answers at the end).",
  ].join("\n"),
  analogy: [
    "Help me understand why this answer is right using an everyday analogy.",
    "Map each part of the analogy to the concept, then tell me where the analogy breaks down.",
  ].join("\n"),
  beginner: [
    "Explain why this answer is right as if I were a complete beginner in this subject.",
    "Avoid jargon (or define it when unavoidable) and go step by step.",
  ].join("\n"),
  "related-cards": [
    "Create 5-10 new flashcards that deepen my understanding of this topic",
    "(prerequisites, consequences, edge cases, related concepts).",
    "Output ONLY the cards, one per line, in the format: front;back",
    "Do not add a header, numbering, blank lines or extra text, and do not use ';' inside the front.",
    "I will save the output as a .txt file and import it into my flashcard app.",
  ].join("\n"),
};

// formatCardText puts each option on its own line ("A) ..." or "(A) ..."),
// so a card is multiple choice when both an A and a B option line exist.
function isMultipleChoice(text: string): boolean {
  return /^\(?A\)/m.test(text) && /^\(?B\)/m.test(text);
}

export function buildDeepDivePrompt(input: DeepDiveInput, type: DeepDiveType): string {
  const front = formatCardText(input.front);
  const back  = formatCardText(input.back);

  const context: string[] = [];
  if (input.deckName) context.push(`Deck: ${input.deckName}`);
  if (input.category) context.push(`Category: ${input.category}`);
  if (input.sources && input.sources.length > 0) {
    const list = input.sources
      .map((s) => (s.url ? `- ${s.label} (${s.url})` : `- ${s.label}`))
      .join("\n");
    context.push(`Study sources:\n${list}`);
  }

  const parts = [
    "I'm studying with spaced-repetition flashcards. Here is one of my cards.",
    context.length > 0 ? context.join("\n") : null,
    `QUESTION:\n${front}`,
    `ANSWER:\n${back}`,
    INSTRUCTIONS[type],
    isMultipleChoice(front) && type !== "related-cards"
      ? "This is a multiple-choice question: also explain why each of the other options is wrong."
      : null,
    context.some((c) => c.startsWith("Study sources"))
      ? "When relevant, relate your explanation to my study sources."
      : null,
    "Answer in the same language as the card.",
  ];

  return parts.filter(Boolean).join("\n\n");
}

// ── AI chat links ───────────────────────────────────────────────
// The `?q=` prefill parameters are not official APIs and may change, so the
// panel always copies the prompt to the clipboard as well (worst case: Ctrl+V).

// Long prompts can exceed what browsers/servers accept in a URL; past this
// size we open the chat without the prompt and rely on the clipboard.
const MAX_URL_LENGTH = 6000;

export interface AiProvider {
  id: "claude" | "chatgpt" | "gemini";
  label: string;
  prefills: boolean;
  buildUrl: (prompt: string) => string;
}

function withQuery(base: string, prompt: string): string {
  const url = `${base}?q=${encodeURIComponent(prompt)}`;
  return url.length <= MAX_URL_LENGTH ? url : base;
}

export const AI_PROVIDERS: AiProvider[] = [
  { id: "claude",  label: "Claude",  prefills: true,  buildUrl: (p) => withQuery("https://claude.ai/new", p) },
  { id: "chatgpt", label: "ChatGPT", prefills: true,  buildUrl: (p) => withQuery("https://chatgpt.com/", p) },
  // Gemini has no reliable prefill parameter: it opens empty and the user pastes.
  { id: "gemini",  label: "Gemini",  prefills: false, buildUrl: () => "https://gemini.google.com/app" },
];
