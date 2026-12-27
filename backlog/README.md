# Backlog

Phased roadmaps for features that are bigger than a single PR. Each file holds the
*design* of one initiative (why, phases, trade-offs) and the current status of each
phase, so the plan and its progress live next to the code they describe.

## Conventions

- One file per initiative: `NNN-kebab-case.md` (e.g. `001-card-deep-dive-prompt.md`).
  Numbers are sequential and never reused.
- Every phase/item has a status marker:
  - `[ ]` pending
  - `[~]` in progress (add the branch name)
  - `[x]` delivered (add the PR link, e.g. `#29`)
- **Update the file in the same PR that delivers the phase.** The git history then shows
  when each phase landed.
- New ideas go in the initiative's *Backlog* section with a short value/effort note,
  not straight into code.
- When an initiative is fully delivered, keep the file (it documents the decisions) and
  mark it as done in the index below.

## Index

| # | Initiative | Status |
|---|---|---|
| [001](001-card-deep-dive-prompt.md) | AI deep-dive prompt on the study screen | Phase 1 delivered (PR #__) |
| [002](002-bulk-add-cards-to-deck.md) | Bulk-add cards to an existing deck | Phase 1 in progress (`feature/bulk-add-cards`) |
