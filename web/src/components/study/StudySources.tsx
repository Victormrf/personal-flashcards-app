import { DeckSource } from "@/types";

// The deck's sources under the study card
export default function StudySources({ sources }: { sources?: DeckSource[] }) {
  if (!sources || sources.length === 0) return null;
  return (
    <div className="st-row">
      <h2>Sources</h2>
      {sources.map((source, idx) =>
        source.url ? (
          <a key={idx} href={source.url} target="_blank" rel="noopener noreferrer" className="rc-ref">
            {source.label}
          </a>
        ) : (
          <span key={idx} className="text-mute">
            {source.label}
          </span>
        )
      )}
    </div>
  );
}
