// SideOrnament.tsx: the thin vertical gold line with the diamond ornament that flanks the arch.
// Position it with the .fs-side--l / .fs-side--r classes (see ArchFrame.tsx).
import * as React from 'react';

const GOLD = '#B8803F';

export function SideOrnament({ className }: { className?: string }) {
  return (
    <div className={className} aria-hidden="true">
      <svg viewBox="0 0 24 320" preserveAspectRatio="xMidYMid meet" fill="none">
        <defs>
          <linearGradient id="fs-side-fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="320">
            <stop offset="0" stopColor={GOLD} stopOpacity="0" />
            <stop offset=".16" stopColor={GOLD} />
            <stop offset=".84" stopColor={GOLD} />
            <stop offset="1" stopColor={GOLD} stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect x="11.25" y="0" width="1.5" height="320" fill="url(#fs-side-fade)" />
        {/* small lens diamonds above and below */}
        <path d="M12 128c4 6 4 14 0 20-4-6-4-14 0-20Z" fill="#FCEBD7" stroke={GOLD} strokeWidth="1.4" />
        <path d="M12 172c4 6 4 14 0 20-4-6-4-14 0-20Z" fill="#FCEBD7" stroke={GOLD} strokeWidth="1.4" />
        {/* large square diamond with centre dot */}
        <path d="M12 147l12 13-12 13L0 160l12-13Z" fill="#FCEBD7" stroke={GOLD} strokeWidth="1.5" />
        <circle cx="12" cy="160" r="2.6" fill="#D9A04A" />
      </svg>
    </div>
  );
}
