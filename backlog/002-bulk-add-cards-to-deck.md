# 002 — Bulk-add cards to an existing deck

## Context

Today the deck page (`web/src/app/decks/[deckId]/page.tsx`) only offers a Front/Back form,
so cards are added one request at a time. `/import` can add many cards at once, but it
always **creates a new deck**. The goal is to paste or upload many cards straight into a
deck that already exists.

**What already exists (so most of the work is wiring, not new infrastructure)**
- **Backend:** `POST /decks/{id}/cards/batch` → `CardHandler.CreateMany` →
  `CardService.CreateMany` → `CreateManyCards` (`unnest`, a single `INSERT`). It works for
  *any* deck ID, not only freshly imported ones. **No backend change is required for
  Phase 1.**
- **Frontend service:** `cardService.batchCreate(deckId, cards)` already exists in
  `web/src/services/cardService.ts` but nothing calls it (`deckService.import` posts to the
  batch endpoint itself).
- **Parser:** `parseAnkiFile(content)` in `web/src/lib/parseAnkiFile.ts` is a pure
  function over a string. It doesn't care whether the string came from a file or from a
  textarea, so it also covers pasted text.

**Why it has value**
- Removes the main friction when growing a deck: you usually write or generate cards
  in batches (notes, AI output, the "related cards" prompt from [001](001-card-deep-dive-prompt.md)).
- Reuses the import format, so users learn one format (`front<TAB|;|,>back`, `#` comments).

**Risks**
- **Duplicates:** pasting the same list twice creates the cards twice (no uniqueness on
  `front` per deck). Phase 1 accepts this. See Backlog.
- **Limit mismatch:** `CLAUDE.md` documents a 500-card limit, but `CardHandler.CreateMany`
  currently rejects at **1500**. Pick one value and show it in the UI.
- **Stale "study all" cache:** new cards are due immediately (`due_at = NOW()`), but
  creating cards doesn't invalidate `due_cards:{userID}` in Redis. The dashboard's
  all-decks study list can miss them for up to 5 min. Per-deck study (`?deck_id=`) isn't
  cached, so it isn't affected. This already happens with single-card creation.

## Phase 1 — bulk-add panel on the deck page (frontend only)

Status: `[x]` delivered (PR #34, `feature/bulk-add-cards`)

Step by step, following the page → hooks → services layering:

1. `[x]` **Hook: `useBatchCreateCards(deckId)`** in `web/src/hooks/useCards.ts`.
   - `mutationFn` calls the existing `cardService.batchCreate(deckId, cards)`. Don't add a
     new service method or call `api.post` from the page.
   - `onSuccess` invalidates `cardKeys.deck(deckId)` (the deck's card list) and
     `cardKeys.due()` (prefix `["due-cards"]`, so both the all-decks and per-deck study
     queries refetch). Reuse `cardKeys`, don't inline new strings.
   - Optional tidy-up in the same PR: type the `batchCreate` return value as
     `Promise<{ created: number }>` to match what the handler actually returns.
2. `[x]` **Component: `web/src/components/BulkAddCards.tsx`.** Keep the new UI in its own
   component so the deck page gets a small diff, not a rewritten `return` (avoids the
   unclosed-`div` problem).
   - Props: `deckId` and `onCancel()` (the page closes the form with it).
   - Local state (`useState` only): `rawText`, `fileName` and `addedCount`. The parse
     result is **not** state. It's derived from `rawText` during render (see "Parse on
     change"). Errors come from the mutation (`isError`, cleared with `reset()` when
     the text changes), so they don't need their own state either.
   - **Two inputs feeding the same string:**
     - a `<textarea>` for pasted lines;
     - an "Upload file" button with a hidden `<input type="file" accept=".txt,.csv,.tsv">`.
       Its `FileReader` result is written into `rawText`, so the user can still review
       and edit it before saving.
   - **Parse on change:** run `parseAnkiFile(rawText)` on every change (it's cheap and
     pure, so no `useEffect` is needed; compute it during render or with `useMemo`).
     Show "N cards found · M skipped".
   - **Preview:** first 5 rows (Front | Back) like `/import`. Copy the table markup; don't
     extract a shared component yet (see Backlog).
   - **Format hint:** a one-line hint under the textarea plus an example placeholder
     (more compact than the `Expected format` block in `/import`).
   - **Limit guard:** if `cards.length` exceeds `MAX_BATCH_CARDS` (see Decisions), disable
     submit and show a message asking to split the list.
   - **Submit:** `mutate(parsed.cards)`. Button text from `isPending`
     (`Adding N cards...`), `disabled:opacity-50`. On success, clear the text and show
     "N cards added" using the server's `created` count. The panel **stays open** so the
     message is visible and you can paste another batch; Cancel turns into Done. On
     error, show the red error box used in `/import`.
   - States to handle: empty input (submit disabled), 0 valid cards (error hint),
     loading, error, success.
   - Styling: Tailwind with `dark:` variants, `rounded-2xl/3xl` container, rounded-full
     buttons, `bg-indigo-600 hover:bg-indigo-500` primary, works at 375px (textarea
     `w-full`, table cells `truncate`).
3. `[x]` **Deck page: mode switch inside the existing "Add card" panel**
   (`web/src/app/decks/[deckId]/page.tsx`).
   - Add one piece of state: `addMode: "single" | "bulk"` (default `"single"`).
   - At the top of the existing `showForm` panel, add two pill buttons: **One card** /
     **Many cards**.
   - `single` renders the current Front/Back form **unchanged**; `bulk` renders
     `<BulkAddCards deckId={deckId} onCancel={() => setShowForm(false)} />`.
   - Don't change `handleCreateCard`, the sources block, the cards list or the delete
     modal.
   - Optional: update the empty-state copy ("Add your first card, or paste many at once").
4. `[x]` **Manual test checklist**
   - Paste 3 tab-separated lines → preview shows 3 → submit → list updates without reload.
   - Paste `;` and `,` separated lines; lines with `#` comments; a line without a
     delimiter (counted as skipped).
   - Upload an Anki `.txt` export → text appears in the textarea → submit.
   - Windows line endings (`\r\n`) parse correctly (`parseAnkiFile` trims each line).
   - Over-limit input → submit disabled with a message.
   - Open `/study/{deckId}` right after → the new cards are due.
   - Light/dark mode, 375px width, keyboard-only use (Tab/Enter).
5. `[x]` **Checks:** `npx tsc --noEmit` and `npm run build` in `web/`. `go build ./...` isn't
   needed unless the limit constant is changed.
6. `[x]` **Docs:** fix the batch limit in `CLAUDE.md` if it changes, and mark this phase
   `[x]` with the PR number in this file and in the index.

Branch: `feature/bulk-add-cards`. This backlog file goes in the same branch and PR as
the implementation, because the phase is small. Suggested commits:
`docs(backlog): add 002 bulk-add cards` + `feat(web): bulk-add cards to an existing deck`.

## Backlog

Rough value/effort and dependencies for each item.

- `[ ]` **Invalidate `due_cards:{userID}` when cards are created.** *Medium value, low
  effort, backend.* Inject the Redis cache (or a small `DueCardsInvalidator` interface,
  which is easier to fake in tests) into `CardService`, and delete the key in `Create`
  and `CreateMany`. That needs the `userID` from the JWT context, passed in by the
  handler. Keeps invalidation in the service layer, as the caching rules require. Fixes
  the stale "study all" list for single-card creation too.
- `[ ]` **Check deck ownership on card creation.** *High value (security), low effort,
  backend.* `CardService.Create/CreateMany` only check that the deck *exists*, not that
  it belongs to the caller, so any logged-in user can add cards to any deck ID they know.
  Compare `deck.UserID` with the JWT user and return an `apperror` (404 is safest, so
  other users' deck IDs aren't revealed). The same gap exists in other deck/card
  endpoints, so this is probably worth its own initiative. Also, "deck not found" is
  currently a plain `fmt.Errorf`, which maps to 500 instead of 404.
- `[ ]` **Chunk large batches client-side.** *Low value, low effort.* Split into requests
  of `limit` cards (sequential, with progress "200 / 900") instead of rejecting. Useful
  for big Anki exports, and could be shared by `/import`.
- `[ ]` **Skip duplicates.** *Medium value, medium effort.* Front-end: mark preview rows
  whose `front` already exists in `useCards(deckId)` and offer "skip duplicates".
  A DB-level `UNIQUE (deck_id, front)` would need a migration plus a policy for existing
  duplicates, so ask before doing that.
- `[ ]` **Shared `CardImportPreview` component.** *Refactor; low value, low effort.* Once
  both `/import` and `BulkAddCards` render the same preview table and format hint,
  extract them. Also make `deckService.import` reuse `cardService.batchCreate`.
- `[ ]` **Editable preview.** *Low value, medium effort.* Edit or remove individual parsed
  rows before submitting.
- `[ ]` **Covers 001's "Import from pasted text" partially.** The textarea gives pasted
  import for *existing* decks. `/import` (new deck) would still need its own textarea.
  It can reuse `BulkAddCards`'s parsing approach.

## Decisions

- **No new endpoint.** `POST /decks/{id}/cards/batch` already does exactly this. Adding
  `/decks/{id}/cards/bulk` or similar would duplicate it and change the API contract for
  nothing.
- **Paste-first, file second, one parser.** Both inputs write into the same textarea
  string, which goes through `parseAnkiFile`. That gives one code path, one format, and
  the user always sees what will be saved.
- **New component instead of growing the page.** The deck page is already long and
  still has older patterns. A self-contained `BulkAddCards` keeps the page diff to a mode
  switch, and makes the later shared-preview refactor easy.
- **Batch limit: one source of truth.** Choose 500 (as documented) or 1500 (as coded) and
  keep the handler, the UI guard and `CLAUDE.md` in sync. **Chosen: 1500**, the value
  the handler already enforces. That needs no backend change or API contract change, so
  only the docs were wrong. `MAX_BATCH_CARDS` in `cardService.ts` mirrors it.
