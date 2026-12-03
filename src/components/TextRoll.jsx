// Center-out character timing follows Skiper UI's Text Roll (Skiper58).
// https://skiper-ui.com/v1/skiper58
function TextRoll({ text, className = '' }) {
  const characters = Array.from(text);
  const midpoint = (characters.length - 1) / 2;

  return (
    <span className={`text-roll ${className}`} aria-hidden="true">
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
  );
}

export default TextRoll;
