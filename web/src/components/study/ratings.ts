// The four answer buttons. `value` is what SM-2 receives (never change it:
// 1 / 3 / 4 / 5), `key` is the keyboard shortcut.
// `strip` is the colour on top of the metal handle. The handle is light metal
// in both modes, so the strip always uses the light-mode ink.
export const RATINGS = [
  { value: 1, label: "Again", key: "1", strip: "#a3283f" },
  { value: 3, label: "Hard",  key: "2", strip: "#b07a12" },
  { value: 4, label: "Good",  key: "3", strip: "#4c7a35" },
  { value: 5, label: "Easy",  key: "4", strip: "#33639a" },
] as const;

export type RatingValue = (typeof RATINGS)[number]["value"];

// One reviewed card, for the progress ticks and the end screen
export interface ReviewResult {
  rating: number;
  dueAt: string;
}

export const ratingLabel = (value: number) =>
  RATINGS.find((r) => r.value === value)?.label ?? "";

// "DEC 30", the way a date stamp prints it
export const stampDate = (iso: string) =>
  new Date(iso)
    .toLocaleDateString("en-US", { month: "short", day: "2-digit" })
    .toUpperCase();
