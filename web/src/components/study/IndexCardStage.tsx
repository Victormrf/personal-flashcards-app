"use client";

import { useEffect } from "react";
import { ratingLabel, stampDate } from "./ratings";
import "./study.css";

// One side of an index card: category tab, heading under a red line,
// ruled lines with the typed text.
function Face({
  side,
  heading,
  category,
  tabColor,
  text,
  hidden,
}: {
  side: "front" | "back";
  heading: string;
  category: string;
  tabColor: string;
  text: string;
  hidden?: boolean;
}) {
  return (
    // `inert` keeps the face that is turned away out of clicks, scrolling and focus
    <div className={`st-face ${side}`} inert={hidden}>
      <div className="st-tab" style={{ "--k": tabColor } as React.CSSProperties}>
        {category}
      </div>
      <div className="st-sheet">
        <header>
          <span>{heading}</span>
        </header>
        <div className={`st-txt ${text.includes("\n") ? "long" : ""}`}>
          <p>{text}</p>
        </div>
      </div>
    </div>
  );
}

export interface StudyCardContent {
  front: string;       // already passed through formatCardText
  back: string;
  title: string;       // heading on the question side (the deck name)
  category: string;    // label on the tab
  tabColor: string;
}

// The card that was just rated: it drops into the drawer with a date stamp
export interface FiledCard extends StudyCardContent {
  id: number;          // changes on every review, restarts the animation
  showedBack: boolean;
  rating: number;
  dueAt: string;
}

interface IndexCardStageProps {
  card: StudyCardContent | null; // null after the last card
  cardKey: string;
  isFlipped: boolean;
  onFlip: () => void;
  waiting: number;               // cards still behind this one
  filed: FiledCard | null;
  onFiled: () => void;           // the falling card has left the stage
}

// Matches the length of the st-fall animation in study.css
const FALL_MS = 850;

// The open drawer: the slot, the pile of cards still waiting, the current
// card (flips with a CSS 3D transform) and the card that was just filed.
export default function IndexCardStage({
  card,
  cardKey,
  isFlipped,
  onFlip,
  waiting,
  filed,
  onFiled,
}: IndexCardStageProps) {
  // A timer rather than `animationend`, so the card is also removed when
  // reduced motion turns the animation off.
  useEffect(() => {
    if (!filed) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(onFiled, reduced ? 0 : FALL_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart only for a new filed card
  }, [filed?.id]);

  const firstLine = (text: string) => text.split("\n")[0];

  return (
    <div className="st-stage">
      <div className="st-slot" />
      <div className="st-pile" aria-hidden="true">
        {card &&
          // up to three cards behind the current one, the furthest first
          Array.from({ length: Math.min(3, waiting) }, (_, i) => Math.min(3, waiting) - i).map((i) => (
              <i
                key={i}
                style={{ "--i": i, "--k": card.tabColor, "--x": `${[0, 34, 58, 80][i]}%` } as React.CSSProperties}
              />
            ))}
      </div>

      {card ? (
        <div
          key={cardKey}
          className="st-card"
          data-flipped={isFlipped}
          onClick={(e) => {
            if (!(e.target as HTMLElement).closest("a")) onFlip();
          }}
        >
          <div className="st-inner">
            <Face side="front" heading={card.title} category={card.category} tabColor={card.tabColor} text={card.front} hidden={isFlipped} />
            <Face side="back" heading={firstLine(card.front)} category={card.category} tabColor={card.tabColor} text={card.back} hidden={!isFlipped} />
          </div>
        </div>
      ) : (
        // keeps the stage its usual height while the last card falls
        <div style={{ height: "var(--h)" }} />
      )}

      {filed && (
        <div key={filed.id} className="st-fall" aria-hidden="true">
          {filed.showedBack ? (
            <Face side="back" heading={firstLine(filed.front)} category={filed.category} tabColor={filed.tabColor} text={filed.back} />
          ) : (
            <Face side="front" heading={filed.title} category={filed.category} tabColor={filed.tabColor} text={filed.front} />
          )}
          <div className="st-stamp" style={{ color: `var(--r${filed.rating})` }}>
            {stampDate(filed.dueAt)}
            <small>{ratingLabel(filed.rating)}</small>
          </div>
        </div>
      )}
    </div>
  );
}
