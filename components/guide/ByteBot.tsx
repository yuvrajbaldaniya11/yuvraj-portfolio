/**
 * Byte, the site's guide: a small phone-shaped robot in the accent colour (the
 * same bot that runs in App Dash). Pure SVG; moods and eye direction come from
 * data attributes and CSS variables on the wrapper (see robot-guide.css).
 */
export type ByteMood = "idle" | "talk" | "happy" | "fly" | "sleep";

export function ByteBot({ mood }: { mood: ByteMood }) {
  return (
    <svg viewBox="0 0 80 84" className="byte-svg" data-mood={mood} aria-hidden="true">
      <ellipse className="byte-shadow" cx="40" cy="80" rx="18" ry="3" />
      <g className="byte-body">
        {/* Antenna */}
        <line x1="40" y1="12" x2="40" y2="5" className="byte-ink" strokeWidth="2" strokeLinecap="round" />
        <circle cx="40" cy="4.5" r="3.2" className="byte-bulb" />
        {/* Arms */}
        <rect x="9" y="38" width="8" height="18" rx="4" className="byte-arm byte-arm-l" />
        <rect x="63" y="38" width="8" height="18" rx="4" className="byte-arm byte-arm-r" />
        {/* Feet */}
        <rect x="27" y="68" width="9" height="7" rx="3" className="byte-ink-fill" />
        <rect x="44" y="68" width="9" height="7" rx="3" className="byte-ink-fill" />
        {/* Phone body */}
        <rect x="15" y="12" width="50" height="58" rx="13" className="byte-shell" />
        <rect x="15" y="12" width="50" height="58" rx="13" className="byte-shine" />
        {/* Screen face */}
        <rect x="21" y="19" width="38" height="30" rx="8" className="byte-screen" />
        <g className="byte-eyes">
          <g className="byte-eye-open">
            <rect x="29" y="27" width="6" height="10" rx="3" className="byte-eye" />
            <rect x="45" y="27" width="6" height="10" rx="3" className="byte-eye" />
          </g>
          <g className="byte-eye-happy">
            <path d="M28 34 q4 -6 8 0" className="byte-eye-line" />
            <path d="M44 34 q4 -6 8 0" className="byte-eye-line" />
          </g>
          <g className="byte-eye-sleep">
            <path d="M28 32 h8" className="byte-eye-line" />
            <path d="M44 32 h8" className="byte-eye-line" />
          </g>
        </g>
        <path d="M35 42 q5 4 10 0" className="byte-mouth" />
        <ellipse cx="26" cy="41" rx="3" ry="1.8" className="byte-blush" />
        <ellipse cx="54" cy="41" rx="3" ry="1.8" className="byte-blush" />
        {/* Home button */}
        <circle cx="40" cy="60" r="3.5" className="byte-button" />
      </g>
      <g className="byte-hearts">
        <path d="M62 14 c0 -3 4 -3 4 0 c0 -3 4 -3 4 0 c0 3 -4 5 -4 7 c0 -2 -4 -4 -4 -7z" />
        <path d="M8 22 c0 -2.4 3.2 -2.4 3.2 0 c0 -2.4 3.2 -2.4 3.2 0 c0 2.4 -3.2 4 -3.2 5.6 c0 -1.6 -3.2 -3.2 -3.2 -5.6z" />
      </g>
    </svg>
  );
}
