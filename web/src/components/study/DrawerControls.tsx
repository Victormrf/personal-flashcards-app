import { RATINGS } from "./ratings";

interface DrawerControlsProps {
  hasRevealed: boolean;
  isFlipped: boolean;
  disabled: boolean;
  onShow: () => void;
  onRate: (rating: number) => void;
}

// The drawer front under the card: one "Show answer" handle, then the four
// rating handles once the answer has been seen.
export default function DrawerControls({ hasRevealed, isFlipped, disabled, onShow, onRate }: DrawerControlsProps) {
  return (
    <>
      <div className="st-front">
        {hasRevealed ? (
          <div className="st-rate">
            {RATINGS.map((rating) => (
              <button
                key={rating.value}
                type="button"
                onClick={() => onRate(rating.value)}
                disabled={disabled}
                className="rc-handle"
                style={{ "--c": rating.strip } as React.CSSProperties}
              >
                {rating.label}
                <kbd className="rc-kbd">{rating.key}</kbd>
              </button>
            ))}
          </div>
        ) : (
          <button type="button" onClick={onShow} className="rc-handle st-show">
            Show answer
            <kbd className="rc-kbd">Space</kbd>
          </button>
        )}
      </div>
      <p className="st-hint">
        {hasRevealed ? (
          <>
            <kbd className="rc-kbd">Space</kbd> {isFlipped ? "to see the question" : "to see the answer"}
          </>
        ) : (
          "or click the card"
        )}
      </p>
    </>
  );
}
