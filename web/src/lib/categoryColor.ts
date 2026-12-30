// Deterministic colour per category: the same name always gets the same
// colour, on every page and for every user.
//
// The colour is picked from a short curated list, not from any hue on the
// wheel: free hues clashed with the catalogue palette and were often too
// light to read. Each of these is an ink you could find on an old index-card
// tab, reads in light and dark mode, and keeps white text at 4.5:1 or more
// (the study card's category tab uses white text).

const PALETTE = [
  "#2a6f7a", // teal
  "#9a6410", // ochre
  "#a8432b", // brick
  "#74467f", // plum
  "#546f30", // olive
  "#3a5f99", // blue
  "#4d6470", // slate
] as const;

// Decks without a category
const UNCATEGORISED = "#5f6e66";

export function categoryColor(category: string): string {
  if (!category) return UNCATEGORISED;

  // djb2 hash
  let hash = 5381;
  for (let i = 0; i < category.length; i++) {
    hash = ((hash << 5) + hash) + category.charCodeAt(i);
    hash = hash & hash;
  }

  return PALETTE[Math.abs(hash) % PALETTE.length];
}
