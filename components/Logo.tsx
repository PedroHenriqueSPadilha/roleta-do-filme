// Ícone da Roleta do Filme: a Pipoca em miniatura, sem braços nem pernas.
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <g transform="translate(32 44) scale(0.46)">
        <defs>
          <radialGradient id="logop" cx="40%" cy="35%" r="70%">
            <stop offset="0" stopColor="#fffdf6" />
            <stop offset=".7" stopColor="#fff1cf" />
            <stop offset="1" stopColor="#fbe2a6" />
          </radialGradient>
          <linearGradient id="logov" x1="0" x2="1">
            <stop offset="0" stopColor="#000" stopOpacity=".22" />
            <stop offset=".25" stopColor="#000" stopOpacity="0" />
            <stop offset=".7" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity=".25" />
          </linearGradient>
          <clipPath id="logoc">
            <path d="M -47 -26 L 47 -26 L 38.2 28 Q 36.8 40 25 40 L -25 40 Q -36.8 40 -38.2 28 Z" />
          </clipPath>
        </defs>
        <circle
          cx="-34"
          cy="-40"
          r="17"
          fill="url(#logop)"
          stroke="#e0a53a"
          strokeWidth="3"
        />
        <circle
          cx="34"
          cy="-40"
          r="17"
          fill="url(#logop)"
          stroke="#e0a53a"
          strokeWidth="3"
        />
        <circle
          cx="-20"
          cy="-58"
          r="19"
          fill="url(#logop)"
          stroke="#e0a53a"
          strokeWidth="3"
        />
        <circle
          cx="20"
          cy="-58"
          r="19"
          fill="url(#logop)"
          stroke="#e0a53a"
          strokeWidth="3"
        />
        <circle
          cx="0"
          cy="-71"
          r="19"
          fill="url(#logop)"
          stroke="#e0a53a"
          strokeWidth="3"
        />
        <circle
          cx="0"
          cy="-48"
          r="20"
          fill="url(#logop)"
          stroke="#e0a53a"
          strokeWidth="3"
        />
        <circle
          cx="-17"
          cy="-36"
          r="15"
          fill="url(#logop)"
          stroke="#e0a53a"
          strokeWidth="3"
        />
        <circle
          cx="17"
          cy="-36"
          r="15"
          fill="url(#logop)"
          stroke="#e0a53a"
          strokeWidth="3"
        />
        <ellipse
          cx="-8"
          cy="-78"
          rx="6"
          ry="3.6"
          fill="#fff"
          transform="rotate(-25 -8 -78)"
        />
        <g clipPath="url(#logoc)">
          <rect x="-60" y="-30" width="120" height="80" fill="#fff4dc" />
          <polygon
            points="-48.0,-26 -28.2,-26 -22.2,40 -38.0,40"
            fill="#e8552d"
          />
          <polygon points="-10.4,-26 9.4,-26 7.4,40 -8.4,40" fill="#e8552d" />
          <polygon points="27.2,-26 47.0,-26 37.0,40 21.2,40" fill="#e8552d" />
          <rect x="-60" y="-30" width="120" height="80" fill="url(#logov)" />
        </g>
        <path
          d="M -47 -26 L 47 -26 L 38.2 28 Q 36.8 40 25 40 L -25 40 Q -36.8 40 -38.2 28 Z"
          fill="none"
          stroke="#b9411f"
          strokeWidth="3.2"
        />
        <rect
          x="-53"
          y="-34"
          width="106"
          height="14"
          rx="7"
          fill="#fff4dc"
          stroke="#b9411f"
          strokeWidth="3.2"
        />
        <ellipse
          cx="-24"
          cy="17"
          rx="7.5"
          ry="4.4"
          fill="#ff8a9a"
          opacity=".7"
        />
        <ellipse
          cx="24"
          cy="17"
          rx="7.5"
          ry="4.4"
          fill="#ff8a9a"
          opacity=".7"
        />
        <ellipse cx="-13.5" cy="5" rx="7.6" ry="9.4" fill="#2b2f38" />
        <circle cx="-10.9" cy="1" r="3.2" fill="#fff" />
        <circle cx="-15.8" cy="9.2" r="1.5" fill="#fff" />
        <ellipse cx="13.5" cy="5" rx="7.6" ry="9.4" fill="#2b2f38" />
        <circle cx="16.1" cy="1" r="3.2" fill="#fff" />
        <circle cx="11.2" cy="9.2" r="1.5" fill="#fff" />
        <path
          d="M -7 17 Q -3.5 22 0 17 Q 3.5 22 7 17"
          fill="none"
          stroke="#2b2f38"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
