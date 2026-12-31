import { ReviewResult } from "./ratings";

interface ProgressTicksProps {
  total: number;
  current: number;
  results: ReviewResult[];
}

// One tick per card in the round: reviewed ones take the colour of their
// rating, the current one stands taller.
export default function ProgressTicks({ total, current, results }: ProgressTicksProps) {
  return (
    <div
      className="st-ticks"
      role="progressbar"
      aria-label="Cards reviewed"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={current}
    >
      {Array.from({ length: total }, (_, i) => (
        <i
          key={i}
          className={i < current && results[i] ? `d${results[i].rating}` : i === current ? "on" : ""}
        />
      ))}
    </div>
  );
}
