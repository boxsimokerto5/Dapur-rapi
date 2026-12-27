export function HammerIcon({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <g transform="rotate(-35 32 32)">
        <rect x="27" y="26" width="10" height="31" rx="5" fill="#9A531C" stroke="#5A2A08" strokeWidth="2.5" />
        <rect x="13" y="10" width="38" height="22" rx="7" fill="#EF4444" stroke="#7F1D1D" strokeWidth="2.5" />
        <rect x="13" y="10" width="10" height="22" rx="4" fill="#FDE047" stroke="#854D0E" strokeWidth="2" />
        <rect x="41" y="10" width="10" height="22" rx="4" fill="#FDE047" stroke="#854D0E" strokeWidth="2" />
        <path d="M31 15L27 21H32L29 27L37 19H32L35 15H31Z" fill="#FFF7ED" />
      </g>
    </svg>
  );
}

export function PinwheelIcon({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect x="29.5" y="28" width="5" height="28" rx="2.5" fill="#EA580C" stroke="#7C2D12" strokeWidth="2" />
      <g transform="translate(32 26)">
        <path d="M0 0C-2 -14 8 -22 18 -14C14 -4 8 -1 0 0Z" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
        <path d="M0 0C14 -2 22 8 14 18C4 14 1 8 0 0Z" fill="#F59E0B" stroke="#78350F" strokeWidth="2" />
        <path d="M0 0C2 14 -8 22 -18 14C-14 4 -8 1 0 0Z" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="2" />
        <path d="M0 0C-14 2 -22 -8 -14 -18C-4 -14 -1 -8 0 0Z" fill="#EF4444" stroke="#7F1D1D" strokeWidth="2" />
        <circle cx="0" cy="0" r="5" fill="#FDE047" stroke="#78350F" strokeWidth="2" />
      </g>
    </svg>
  );
}

export function PadlockIcon({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path
        d="M20 28V20C20 13.37 25.37 8 32 8C38.63 8 44 13.37 44 20V28"
        stroke="#FFF7ED"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <rect x="13" y="26" width="38" height="29" rx="7" fill="#FFF7ED" stroke="#C2410C" strokeWidth="2.5" />
      <circle cx="32" cy="39" r="4.5" fill="#EA580C" />
      <path d="M30 41L29 49H35L34 41H30Z" fill="#EA580C" />
    </svg>
  );
}

export function MagicWandIcon({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect x="16" y="34" width="36" height="8" rx="4" transform="rotate(-45 16 34)" fill="#7C3AED" stroke="#3B0764" strokeWidth="2.2" />
      <path
        d="M44 12L46.8 18.2L53 21L46.8 23.8L44 30L41.2 23.8L35 21L41.2 18.2L44 12Z"
        fill="#FDE047"
        stroke="#854D0E"
        strokeWidth="2"
      />
      <circle cx="22" cy="18" r="3" fill="#FFF7ED" />
      <circle cx="52" cy="38" r="2.6" fill="#67E8F9" />
    </svg>
  );
}

export function StarIcon({ filled, className = 'w-8 h-8' }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <path
        d="M20 4L24.8 13.8L35.6 15.4L27.8 23L29.6 33.8L20 28.7L10.4 33.8L12.2 23L4.4 15.4L15.2 13.8L20 4Z"
        fill={filled ? '#FACC15' : '#E8DEC0'}
        stroke={filled ? '#8C4718' : '#BBA680'}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TitleLockup() {
  return (
    <svg viewBox="0 0 460 132" className="w-full max-w-[390px] sm:max-w-[440px] h-auto drop-shadow-[0_8px_18px_rgba(24,8,66,0.55)]" role="img" aria-label="Dapur Rapi 3D">
      <defs>
        <linearGradient id="goldTitle" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF7CC" />
          <stop offset="52%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id="creamTitle" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E0E7FF" />
        </linearGradient>
      </defs>
      <text
        x="230"
        y="66"
        textAnchor="middle"
        fontFamily="Fredoka, Plus Jakarta Sans, sans-serif"
        fontSize="62"
        fontWeight="700"
        fill="url(#goldTitle)"
        stroke="#6B310B"
        strokeWidth="12"
        paintOrder="stroke fill"
        strokeLinejoin="round"
      >
        Dapur Rapi
      </text>
      <text
        x="230"
        y="112"
        textAnchor="middle"
        fontFamily="Fredoka, Plus Jakarta Sans, sans-serif"
        fontSize="30"
        fontWeight="700"
        fill="url(#creamTitle)"
        stroke="#1C6B9E"
        strokeWidth="8"
        paintOrder="stroke fill"
        strokeLinejoin="round"
        letterSpacing="4"
      >
        SUSUN 3D
      </text>
    </svg>
  );
}
