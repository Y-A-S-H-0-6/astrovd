// Icons.tsx: gold line-art icons. They fill with the shared gradient #fs-gold-grad,
// which is defined once by <GoldDefs /> (see Backdrop.tsx).
import * as React from 'react';

type IconProps = { className?: string };

const STROKE = '#B07A32';

export function BookIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 72 60" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M36 12C28 7 16 6 4 8v40c12-2 24-1 32 4V12Z"
        fill="url(#fs-gold-grad)"
        stroke={STROKE}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M36 12c8-5 20-6 32-4v40c-12-2-24-1-32 4V12Z"
        fill="url(#fs-gold-grad)"
        stroke={STROKE}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <g stroke={STROKE} strokeWidth="1.3" strokeLinecap="round" opacity=".75">
        <path d="M9 18c6-1 12-1 22 2M9 25c6-1 12-1 22 2M9 32c6-1 12-1 22 2M9 39c6-1 12-1 22 2" />
        <path d="M41 20c10-3 16-3 22-2M41 27c10-3 16-3 22-2M41 34c10-3 16-3 22-2M41 41c10-3 16-3 22-2" />
      </g>
      <path d="M32 52l4 7 4-7" fill="#C0392B" stroke={STROKE} strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

export function TempleIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 72 72" fill="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="mandir-gold-grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FCE9C8" />
          <stop offset="50%" stopColor="#E5B25D" />
          <stop offset="100%" stopColor="#C4882F" />
        </linearGradient>
      </defs>

      <g stroke={STROKE} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
        {/* 1. Base Stepped Jagati (Temple Plinth) */}
        <rect x="5" y="65" width="62" height="4" rx="1" fill="url(#mandir-gold-grad)" />
        <rect x="10" y="61" width="52" height="4" rx="0.8" fill="url(#mandir-gold-grad)" />
        <rect x="15" y="57" width="42" height="4" rx="0.5" fill="url(#mandir-gold-grad)" />

        {/* 2. Left Side Shrine (Urushringa) with Pointed Shikhara */}
        <rect x="9" y="44" width="12" height="13" fill="url(#mandir-gold-grad)" />
        <path d="M7 44 L15 33 L23 44 Z" fill="url(#mandir-gold-grad)" />
        <line x1="10" y1="40" x2="20" y2="40" stroke={STROKE} strokeWidth="1.2" />
        <line x1="12" y1="37" x2="18" y2="37" stroke={STROKE} strokeWidth="1.2" />
        {/* Left Kalash & Mini Spire */}
        <circle cx="15" cy="31.5" r="1.5" fill="#FFECC2" />
        <line x1="15" y1="30" x2="15" y2="28" stroke={STROKE} strokeWidth="1.4" />

        {/* 3. Right Side Shrine (Urushringa) with Pointed Shikhara */}
        <rect x="51" y="44" width="12" height="13" fill="url(#mandir-gold-grad)" />
        <path d="M49 44 L57 33 L65 44 Z" fill="url(#mandir-gold-grad)" />
        <line x1="52" y1="40" x2="62" y2="40" stroke={STROKE} strokeWidth="1.2" />
        <line x1="54" y1="37" x2="60" y2="37" stroke={STROKE} strokeWidth="1.2" />
        {/* Right Kalash & Mini Spire */}
        <circle cx="57" cy="31.5" r="1.5" fill="#FFECC2" />
        <line x1="57" y1="30" x2="57" y2="28" stroke={STROKE} strokeWidth="1.4" />

        {/* 4. Central Mandir Sanctum (Garbhagriha) Body */}
        <rect x="21" y="38" width="30" height="19" fill="url(#mandir-gold-grad)" />

        {/* Sanctum Pillars (Stambha) */}
        <rect x="23" y="40" width="3.5" height="17" fill="#FCE9C8" stroke={STROKE} strokeWidth="1.2" />
        <rect x="45.5" y="40" width="3.5" height="17" fill="#FCE9C8" stroke={STROKE} strokeWidth="1.2" />

        {/* Arched Temple Entrance Doorway */}
        <path d="M29 57 V46 C29 41.5 43 41.5 43 46 V57 Z" fill="#6E1520" stroke={STROKE} strokeWidth="1.4" />
        {/* Sacred Inner Mandir Diya Flame / Jyoti */}
        <ellipse cx="36" cy="51" rx="2" ry="3.5" fill="#F59E0B" />
        <circle cx="36" cy="50" r="1.2" fill="#FEF3C7" />

        {/* 5. Central Grand Shikhara (Tiered Vedic Temple Tower) */}
        {/* Tier 1 (Lowest Chhajja / Eaves) */}
        <path d="M18 38 L23 32 L49 32 L54 38 Z" fill="url(#mandir-gold-grad)" />
        <line x1="21" y1="35" x2="51" y2="35" stroke={STROKE} strokeWidth="1.2" />
        {/* Tier 2 */}
        <path d="M22 32 L26 26 L46 26 L50 32 Z" fill="url(#mandir-gold-grad)" />
        <line x1="24.5" y1="29" x2="47.5" y2="29" stroke={STROKE} strokeWidth="1.2" />
        {/* Tier 3 */}
        <path d="M25 26 L29 20 L43 20 L47 26 Z" fill="url(#mandir-gold-grad)" />
        <line x1="27" y1="23" x2="45" y2="23" stroke={STROKE} strokeWidth="1.2" />
        {/* Tier 4 (Top Spire) */}
        <path d="M28 20 L36 12 L44 20 Z" fill="url(#mandir-gold-grad)" />
        <line x1="31" y1="17" x2="41" y2="17" stroke={STROKE} strokeWidth="1.2" />

        {/* 6. Sacred Amalaka & Kalash on Shikhara Top */}
        <ellipse cx="36" cy="11.5" rx="4.5" ry="1.8" fill="#FFECC2" stroke={STROKE} strokeWidth="1.4" />
        <circle cx="36" cy="8.5" r="2.2" fill="#FFECC2" stroke={STROKE} strokeWidth="1.4" />
        <line x1="36" y1="7" x2="36" y2="1.5" stroke={STROKE} strokeWidth="1.6" />

        {/* 7. Sacred Mandir Dhwaja / Pataka (Saffron Temple Flag) */}
        <path
          d="M36 2 L46 6 L36 9.5 Z"
          fill="#EA580C"
          stroke="#9A3412"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function PeopleIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 64 48" fill="none" aria-hidden="true" focusable="false">
      <g stroke={STROKE} strokeWidth="2" strokeLinejoin="round">
        <circle cx="12" cy="19" r="6" fill="url(#fs-gold-grad)" />
        <path d="M2 44c0-10 4-15 11-15 2 0 4 1 6 2-3 3-4 8-4 13Z" fill="url(#fs-gold-grad)" />
        <circle cx="52" cy="19" r="6" fill="url(#fs-gold-grad)" />
        <path d="M62 44c0-10-4-15-11-15-2 0-4 1-6 2 3 3 4 8 4 13Z" fill="url(#fs-gold-grad)" />
        <circle cx="32" cy="12" r="8" fill="url(#fs-gold-grad)" />
        <path d="M17 45c0-12 6-19 15-19s15 7 15 19Z" fill="url(#fs-gold-grad)" />
      </g>
    </svg>
  );
}

export function StarIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 56 54" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M28 3l7.4 17.2 18.6 1.5-14.2 12.2 4.4 18.1L28 42l-16.2 10 4.4-18.1L2 21.7l18.6-1.5L28 3Z"
        fill="url(#fs-gold-grad)"
        stroke={STROKE}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M28 14l4 9.6 10.4.9-7.9 6.8 2.4 10.1L28 35.7l-8.9 5.7 2.4-10.1-7.9-6.8 10.4-.9L28 14Z"
        fill="#FFF0C8"
        opacity=".7"
      />
    </svg>
  );
}

export function ArrowIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 28 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3 12h22M17 4l8 8-8 8" />
    </svg>
  );
}
