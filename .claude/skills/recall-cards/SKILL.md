---
name: recall-cards
description: Generate interview-prep flashcards for the Recall flashcards app as an importable .txt file (one "front;back" card per line, optional multiple-choice cards). Use when the user asks for flashcards, cards, a deck or interview questions about a technical topic to import into Recall / the flashcards app.
---

# Recall cards — interview-prep flashcard generator

Generates flashcards about one topic, for **technical interview preparation**, in the
exact text format the Recall app imports (`/import` for a new deck, or **Many cards**
on an existing deck page).

Every batch covers three scenarios:
1. **Concept**: what it is, what it's for.
2. **Real-world scenarios**: where and why it's used in practice.
3. **Challenges**: a problem the user has to solve, to test whether they can come up
   with a good solution.

## Workflow

Follow these steps in order. Don't skip step 3.

### 1. Understand the request
Identify the **topic**. Optional: subtopics to focus on, seniority level
(junior / mid / senior, default mid) and language. Cards are in **English** unless the
user asks for another language.

### 2. Assess how common the topic is in interviews
Classify the topic and give a one-line justification:

| Interview relevance | Examples | Cards |
|---|---|---|
| **Hot**: asked in most interviews for the role | caching, SQL indexes, REST, React state, concurrency | 15–20 |
| **Common**: comes up regularly | message queues, OAuth, Docker basics | 9–14 |
| **Niche**: rarely asked, or very specialised | CRDTs, specific library internals | 6–9 |

- **Never generate more than 20 cards**, even if asked for more. Say so and suggest
  splitting the topic into several batches.
- Every scenario gets **at least 2 cards**. Weight them roughly 40% concept, 30%
  scenarios, 30% challenges, and adjust to the topic.

### 3. Ask the multiple-choice question (always, before generating)
In **one** message, show the assessment and the planned split, then ask:

> **Topic:** <topic> — **<Hot/Common/Niche>** in interviews: <one-line reason>.
> **Plan:** <N> cards (<a> concept · <b> scenarios · <c> challenges).
>
> How should I handle multiple-choice cards?
> 1. No multiple-choice cards
> 2. Some multiple-choice cards
> 3. All cards as multiple choice

Wait for the answer. Ask this every time, even for a follow-up batch. The user can
also change the card count in their reply.

### 4. Write the cards
Follow the **format rules** and the **content rules** below. See
[references/examples.md](references/examples.md) for a complete example.

### 5. Self-check (silently, before delivering)
- [ ] Every card is **one line**: `front;back`. No line breaks inside a card.
- [ ] **No `;` in any front.** (The back may contain `;`, but avoid it anyway.)
- [ ] The card count matches the plan and is ≤ 20, with all 3 scenarios present.
- [ ] Every multiple-choice front has options `A)` to `D)`, separated by ` | `.
- [ ] Every multiple-choice back starts with the correct letter.
- [ ] No duplicated questions, and no answer given away in its own front.

### 6. Deliver
- Output the file in **one** ```` ```text ```` code block, ready to copy.
- If you can write files, also save it as `<topic-kebab-case>.txt` and give the path.
- End with one line on importing it: "Import it in Recall via `/import` (new deck) or
  **Add Card → Many cards** on an existing deck. Paste the text or upload the file."

## Format rules (from the app's parser, don't change)

These come from `web/src/lib/parseAnkiFile.ts` and `web/src/lib/formatCardText.ts`.

- **One card per line:** `front;back`. Use `;` as the separator on every line. The
  parser picks the separator from the first card line, and only the **first** `;`
  splits front from back.
- **Line breaks inside a card:** write `<br>`. The study screen turns it into a new
  line. Use it for lists and multi-step answers in the back.
- **Comments:** lines starting with `#` are skipped. Use exactly these three section
  headers:
  ```text
  # 1. Concept
  # 2. Real-world scenarios
  # 3. Challenges
  ```
  Optionally add a first line `# <Topic> — <N> cards — <level>`.
- **Multiple choice:** options go in the **front**, each preceded by ` | ` and an
  uppercase letter with `)`:
  `Question? | A) option | B) option | C) option | D) option`
  The back starts with the correct option, then a short reason:
  `B) option<br>Why: ...<br>Not A/C/D: ...`
- No HTML other than `<br>`. No Markdown (`**`, backticks) inside cards, because the app
  shows it as plain text.
- Length: front ≤ 200 characters (multiple choice ≤ 300, options included). Back ≤ 400
  characters (challenges ≤ 600).

## Content rules

**General**
- Write as an interviewer would ask, and answer as a strong candidate would: precise,
  no filler.
- One idea per card. Split compound questions.
- Prefer "why / when / trade-off" over trivia. Name the trade-offs explicitly.

**1. Concept cards**
- "What is X?", "What problem does X solve?", "X vs Y?"
- Back: a 1–2 sentence definition, plus the key property or trade-off.

**2. Real-world scenario cards**
- Front: a concrete, realistic situation ("An e-commerce product page gets 50k
  reads/s..."), then ask what to use, why, or what goes wrong.
- Back: the choice, the reason, and the main risk or caveat.

**3. Challenge cards**
- Front: a problem to solve, with constraints (scale, latency, consistency, budget).
  Start with `Challenge:`.
- Back: the key points of a good solution, as `<br>`-separated steps, plus at least one
  trade-off and one common mistake. It's a model answer, not the only answer.

**Multiple choice**
- 4 options (A–D), exactly **one** correct.
- Wrong options must be plausible: common misconceptions, near-miss answers, options
  that are correct in a *different* situation. No joke options, and no "all of the above".
- Vary the position of the correct letter across cards.
- **Option 2 (some):** make about a third to half of the cards multiple choice, mostly
  concept and scenario cards. Keep challenges open-ended.
- **Option 3 (all):** every card is multiple choice. Write challenges as "Which approach
  best solves ...?", with the trade-offs explained in the back.
