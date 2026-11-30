// Ícone da Roleta do Filme: a Pipoca em miniatura.
export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <clipPath id="logo-balde">
          <path d="M13 30 L51 30 L46.8 56.5 Q46.4 59 43.8 59 L20.2 59 Q17.6 59 17.2 56.5 Z" />
        </clipPath>
      </defs>
      <g stroke="#e9b44c" strokeWidth={1.6} fill="#fff4dc">
        <circle cx="18" cy="24" r="7.5" />
        <circle cx="46" cy="24" r="7.5" />
        <circle cx="25" cy="16.5" r="8.5" />
        <circle cx="39" cy="16.5" r="8.5" />
        <circle cx="32" cy="11" r="8.5" />
        <circle cx="32" cy="22" r="8" />
      </g>
      <circle cx="29" cy="7.5" r="1.8" fill="#fff" opacity={0.85} />
      <g clipPath="url(#logo-balde)">
        <rect x="0" y="28" width="64" height="40" fill="#fff4dc" />
        <polygon points="13,30 20.6,30 23.3,59 17.2,59" fill="#e4572e" />
        <polygon points="28.2,30 35.8,30 34.9,59 29.1,59" fill="#e4572e" />
        <polygon points="43.4,30 51,30 46.8,59 40.7,59" fill="#e4572e" />
      </g>
      <rect x="10.5" y="26.5" width="43" height="6" rx="3" fill="#fff4dc" stroke="#d24a24" strokeWidth={1.4} />
      <rect x="21" y="36" width="22" height="17" rx="8" fill="#fff4dc" stroke="#e9b44c" strokeWidth={1.2} />
      <circle cx="27" cy="43" r="2.4" fill="#2d313a" />
      <circle cx="37" cy="43" r="2.4" fill="#2d313a" />
      <circle cx="27.8" cy="42.2" r="0.8" fill="#fff" />
      <circle cx="37.8" cy="42.2" r="0.8" fill="#fff" />
      <path d="M29 47.2 Q32 50.2 35 47.2" fill="none" stroke="#2d313a" strokeWidth={1.6} strokeLinecap="round" />
      <circle cx="24" cy="47" r="1.8" fill="#f28b74" opacity={0.6} />
      <circle cx="40" cy="47" r="1.8" fill="#f28b74" opacity={0.6} />
    </svg>
  );
}
