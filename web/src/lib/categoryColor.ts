// A colour per category, from a short curated list: free hues clashed with
// the catalogue palette and were often too light to read. Each colour reads
// in light and dark mode and keeps white text at 4.5:1 or more (the study
// card's category tab uses white text).
//
// Colours are handed out in the order categories were first used (the
// oldest deck in each), so the first 9 categories never share a colour.
// A new category gets the next free colour and the existing ones keep
// theirs. Only removing every deck of an older category moves the colours
// of the categories created after it. From the 10th category on, the list
// starts again.
//
// Pure function: the hook `useCategoryColor` (hooks/useDeck.ts) feeds it
// the user's decks.

import { Deck } from "@/types";

const PALETTE = [
  "#2a6f7a", // teal
  "#9a6410", // ochre
  "#a8432b", // brick
  "#74467f", // plum
  "#546f30", // olive
  "#3a5f99", // blue
  "#4d6470", // slate
  "#2e6a4f", // pine
  "#8c3b62", // mulberry
] as const;

// Decks without a category: a warm grey, apart from the slate above
const UNCATEGORISED = "#6b6358";

export type CategoryColorFn = (category: string) => string;

export function categoryColors(decks: Pick<Deck, "category" | "created_at">[]): CategoryColorFn {
  // When each category was first used. Compared as numbers: Go writes a
  // varying number of fractional digits, so ISO strings don't sort reliably.
  const firstUse = new Map<string, number>();
  for (const deck of decks) {
    if (!deck.category) continue;
    const time = Date.parse(deck.created_at);
    const seen = firstUse.get(deck.category);
    if (seen === undefined || time < seen) firstUse.set(deck.category, time);
  }

  const order = [...firstUse.entries()]
    .sort(([nameA, a], [nameB, b]) => a - b || nameA.localeCompare(nameB))
    .map(([name]) => name);
  const index = new Map(order.map((name, i) => [name, i]));

  return (category: string) => {
    if (!category) return UNCATEGORISED;
    // A category with no deck yet (typed in the new-deck form) previews
    // the colour it will get once it exists: the next one
    const i = index.get(category) ?? order.length;
    return PALETTE[i % PALETTE.length];
  };
}
