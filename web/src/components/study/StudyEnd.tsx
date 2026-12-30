import { RATINGS, ReviewResult, stampDate } from "./ratings";
import "./study.css";

interface StudyEndProps {
  results: ReviewResult[];
  where: string;          // "in Go basics", "in this session"
  emptyText: string;      // shown when nothing was due
  onBack: () => void;
}

// Local calendar day, so cards due later today and tomorrow group correctly
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const SLIP_TILT = [-4, 3, -2, 5, -3];

// "Drawer closed": how the round went (one bar per rating) and a slip with
// the dates the reviewed cards come back.
export default function StudyEnd({ results, where, emptyText, onBack }: StudyEndProps) {
  const n = results.length;

  if (n === 0) {
    return (
      <div className="pt-[26px] max-w-[520px]">
        <h1 className="font-medium text-[clamp(36px,7vw,52px)] tracking-[-0.03em] leading-[1.02]">Nothing due</h1>
        <p className="text-mute text-lg mt-3 mb-[22px]">{emptyText}</p>
        <button type="button" onClick={onBack} className="rc-btn rc-btn-primary text-[17px] px-[22px] py-3">
          Back to your decks
        </button>
      </div>
    );
  }

  // Group the next due dates by day, earliest first
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const groups = new Map<string, { date: string; count: number; time: number }>();
  for (const r of results) {
    const d = new Date(r.dueAt);
    const key = dayKey(d);
    const g = groups.get(key);
    if (g) g.count++;
    else groups.set(key, { date: r.dueAt, count: 1, time: d.getTime() });
  }
  const days = [...groups.entries()].sort((a, b) => a[1].time - b[1].time);

  return (
    <div className="st-end">
      <div>
        <h1 className="font-medium text-[clamp(36px,7vw,52px)] tracking-[-0.03em] leading-[1.02] [text-wrap:balance]">
          Drawer closed
        </h1>
        <p className="text-mute text-lg mt-3 mb-[22px] [overflow-wrap:anywhere]">
          You reviewed {n} card{n !== 1 ? "s" : ""} {where}.
        </p>
        <div className="st-tally">
          {RATINGS.map((rating) => {
            const k = results.filter((r) => r.rating === rating.value).length;
            return (
              <div key={rating.value} style={{ "--c": `var(--r${rating.value})`, "--w": `${(k / n) * 100}%` } as React.CSSProperties}>
                <span>{rating.label}</span>
                <u />
                <b>{k}</b>
              </div>
            );
          })}
        </div>
        <button type="button" onClick={onBack} className="rc-btn rc-btn-primary text-[17px] px-[22px] py-3">
          Back to your decks
        </button>
      </div>

      <aside className="rc-slip st-slip">
        <h2 className="rc-slip-title">When they come back</h2>
        {days.map(([key, g], i) => (
          <div key={key} className="rc-slip-row">
            <b className="rc-slip-date">
              <i style={{ "--r": `${SLIP_TILT[i % SLIP_TILT.length]}deg` } as React.CSSProperties}>{stampDate(g.date)}</i>
            </b>
            <span>
              {g.count} card{g.count > 1 ? "s" : ""}
              {key === dayKey(tomorrow) ? ", tomorrow" : key === dayKey(today) ? ", later today" : ""}
            </span>
          </div>
        ))}
      </aside>
    </div>
  );
}
