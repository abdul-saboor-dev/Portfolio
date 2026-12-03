// Center-out character timing follows Skiper UI's Text Roll (Skiper58).
// https://skiper-ui.com/v1/skiper58
import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

function TextRoll({ text, className = '' }) {
  const ready = useSyncExternalStore(subscribe, clientReady, serverReady);
  const characters = Array.from(text);
  const midpoint = (characters.length - 1) / 2;

  // The static first-paint shell uses plain labels. Match it during hydration.
  if (!ready) return <span className={className || undefined}>{text}</span>;

  return (
    <span className={`text-roll ${className}`}>
      <span className="visually-hidden">{text}</span>
      <span className="text-roll__visual" aria-hidden="true">
        {characters.map((character, index) => (
          <span
            className="text-roll__glyph"
            data-roll-index={index}
            style={{ '--roll-delay': `${0.035 * Math.abs(index - midpoint)}s` }}
            key={index}
          >
            <span className="text-roll__outgoing">{character}</span>
            <span className="text-roll__incoming">{character}</span>
          </span>
        ))}
      </span>
    </span>
  );
}

export default TextRoll;
