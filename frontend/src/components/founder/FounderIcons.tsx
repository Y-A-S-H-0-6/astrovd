'use client';

import React, { useId } from 'react';

// =============================================================================
// ICON 1 (about 65 x 53 px):
// - Open book seen from the front.
// - Both pages lined with 4 text lines.
// - Small bookmark notch at the bottom centre.
// - Gold line-art with light gold fill gradient (#F3D9A4 to #D9A04A), 2px stroke #B07A32,
//   soft shadow 0 4px 6px rgba(176,122,50,.35).
// =============================================================================
export const BookOpenIcon: React.FC<{ className?: string }> = ({ className = 'w-[65px] h-[53px]' }) => {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      width={65}
      height={53}
      viewBox="0 0 65 53"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      style={{
        filter: 'drop-shadow(0 4px 6px rgba(176, 122, 50, 0.35))',
      }}
    >
      <defs>
        <linearGradient id={`${id}-book-grad`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F3D9A4" />
          <stop offset="100%" stopColor="#D9A04A" />
        </linearGradient>
      </defs>

      {/* Book Cover / Curved Pages Base */}
      <path
        d="M 32.5 11
           C 25 7, 13 7, 5 10
           L 5 44
           C 13 41, 25 41, 32.5 45
           C 40 41, 52 41, 60 44
           L 60 10
           C 52 7, 40 7, 32.5 11
           Z"
        fill={`url(#${id}-book-grad)`}
        stroke="#B07A32"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Book Spine Center Line */}
      <line
        x1="32.5"
        y1="11"
        x2="32.5"
        y2="45"
        stroke="#B07A32"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Small Bookmark Notch at the bottom center */}
      <path
        d="M 30.5 45 L 30.5 51.5 L 32.5 49.5 L 34.5 51.5 L 34.5 45 Z"
        fill="#A62436"
        stroke="#B07A32"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Left Page: 4 Text Lines */}
      <line x1="12" y1="18" x2="26" y2="19" stroke="#B07A32" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="12" y1="25" x2="26" y2="26" stroke="#B07A32" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="12" y1="32" x2="26" y2="33" stroke="#B07A32" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="12" y1="39" x2="22" y2="40" stroke="#B07A32" strokeWidth="1.8" strokeLinecap="round" />

      {/* Right Page: 4 Text Lines */}
      <line x1="39" y1="19" x2="53" y2="18" stroke="#B07A32" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="39" y1="26" x2="53" y2="25" stroke="#B07A32" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="39" y1="33" x2="53" y2="32" stroke="#B07A32" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="43" y1="40" x2="53" y2="39" stroke="#B07A32" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
};

// =============================================================================
// ICON 2 (about 72 x 70 px):
// - Small stepped temple: central dome with a finial, two small side domes,
//   an arched doorway, a wide base with 3 steps.
// - Gold line-art with light gold fill gradient (#F3D9A4 to #D9A04A), 2px stroke #B07A32,
//   soft shadow 0 4px 6px rgba(176,122,50,.35).
// =============================================================================
export const TempleIcon: React.FC<{ className?: string }> = ({ className = 'w-[72px] h-[70px]' }) => {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      width={72}
      height={72}
      viewBox="0 0 72 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      style={{
        filter: 'drop-shadow(0 4px 6px rgba(176, 122, 50, 0.35))',
      }}
    >
      <defs>
        <linearGradient id={`${id}-mandir-gold`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FCE9C8" />
          <stop offset="50%" stopColor="#E5B25D" />
          <stop offset="100%" stopColor="#C4882F" />
        </linearGradient>
      </defs>

      <g stroke="#B07A32" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
        {/* 1. Base Stepped Jagati (Temple Plinth) */}
        <rect x="5" y="65" width="62" height="4" rx="1" fill={`url(#${id}-mandir-gold)`} />
        <rect x="10" y="61" width="52" height="4" rx="0.8" fill={`url(#${id}-mandir-gold)`} />
        <rect x="15" y="57" width="42" height="4" rx="0.5" fill={`url(#${id}-mandir-gold)`} />

        {/* 2. Left Side Shrine (Urushringa) with Pointed Shikhara */}
        <rect x="9" y="44" width="12" height="13" fill={`url(#${id}-mandir-gold)`} />
        <path d="M7 44 L15 33 L23 44 Z" fill={`url(#${id}-mandir-gold)`} />
        <line x1="10" y1="40" x2="20" y2="40" stroke="#B07A32" strokeWidth="1.2" />
        <line x1="12" y1="37" x2="18" y2="37" stroke="#B07A32" strokeWidth="1.2" />
        {/* Left Kalash & Mini Spire */}
        <circle cx="15" cy="31.5" r="1.5" fill="#FFECC2" />
        <line x1="15" y1="30" x2="15" y2="28" stroke="#B07A32" strokeWidth="1.4" />

        {/* 3. Right Side Shrine (Urushringa) with Pointed Shikhara */}
        <rect x="51" y="44" width="12" height="13" fill={`url(#${id}-mandir-gold)`} />
        <path d="M49 44 L57 33 L65 44 Z" fill={`url(#${id}-mandir-gold)`} />
        <line x1="52" y1="40" x2="62" y2="40" stroke="#B07A32" strokeWidth="1.2" />
        <line x1="54" y1="37" x2="60" y2="37" stroke="#B07A32" strokeWidth="1.2" />
        {/* Right Kalash & Mini Spire */}
        <circle cx="57" cy="31.5" r="1.5" fill="#FFECC2" />
        <line x1="57" y1="30" x2="57" y2="28" stroke="#B07A32" strokeWidth="1.4" />

        {/* 4. Central Mandir Sanctum (Garbhagriha) Body */}
        <rect x="21" y="38" width="30" height="19" fill={`url(#${id}-mandir-gold)`} />

        {/* Sanctum Pillars (Stambha) */}
        <rect x="23" y="40" width="3.5" height="17" fill="#FCE9C8" stroke="#B07A32" strokeWidth="1.2" />
        <rect x="45.5" y="40" width="3.5" height="17" fill="#FCE9C8" stroke="#B07A32" strokeWidth="1.2" />

        {/* Arched Temple Entrance Doorway */}
        <path d="M29 57 V46 C29 41.5 43 41.5 43 46 V57 Z" fill="#6E1520" stroke="#B07A32" strokeWidth="1.4" />
        {/* Sacred Inner Mandir Diya Flame / Jyoti */}
        <ellipse cx="36" cy="51" rx="2" ry="3.5" fill="#F59E0B" />
        <circle cx="36" cy="50" r="1.2" fill="#FEF3C7" />

        {/* 5. Central Grand Shikhara (Tiered Vedic Temple Tower) */}
        {/* Tier 1 (Lowest Chhajja / Eaves) */}
        <path d="M18 38 L23 32 L49 32 L54 38 Z" fill={`url(#${id}-mandir-gold)`} />
        <line x1="21" y1="35" x2="51" y2="35" stroke="#B07A32" strokeWidth="1.2" />
        {/* Tier 2 */}
        <path d="M22 32 L26 26 L46 26 L50 32 Z" fill={`url(#${id}-mandir-gold)`} />
        <line x1="24.5" y1="29" x2="47.5" y2="29" stroke="#B07A32" strokeWidth="1.2" />
        {/* Tier 3 */}
        <path d="M25 26 L29 20 L43 20 L47 26 Z" fill={`url(#${id}-mandir-gold)`} />
        <line x1="27" y1="23" x2="45" y2="23" stroke="#B07A32" strokeWidth="1.2" />
        {/* Tier 4 (Top Spire) */}
        <path d="M28 20 L36 12 L44 20 Z" fill={`url(#${id}-mandir-gold)`} />
        <line x1="31" y1="17" x2="41" y2="17" stroke="#B07A32" strokeWidth="1.2" />

        {/* 6. Sacred Amalaka & Kalash on Shikhara Top */}
        <ellipse cx="36" cy="11.5" rx="4.5" ry="1.8" fill="#FFECC2" stroke="#B07A32" strokeWidth="1.4" />
        <circle cx="36" cy="8.5" r="2.2" fill="#FFECC2" stroke="#B07A32" strokeWidth="1.4" />
        <line x1="36" y1="7" x2="36" y2="1.5" stroke="#B07A32" strokeWidth="1.6" />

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
};

export const PeopleIcon: React.FC<{ className?: string }> = ({ className = 'w-[55px] h-[43px]' }) => {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      width={55}
      height={43}
      viewBox="0 0 55 43"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      style={{
        filter: 'drop-shadow(0 4px 6px rgba(176, 122, 50, 0.35))',
      }}
    >
      <defs>
        <linearGradient id={`${id}-people-grad`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F3D9A4" />
          <stop offset="100%" stopColor="#D9A04A" />
        </linearGradient>
      </defs>

      {/* Left Bust (Smaller) */}
      <circle
        cx="13"
        cy="16"
        r="5"
        fill={`url(#${id}-people-grad)`}
        stroke="#B07A32"
        strokeWidth="2"
      />
      <path
        d="M 3 39 C 3 31.5, 7.5 27, 14 27 C 18 27, 21 28.8, 22.5 32"
        fill={`url(#${id}-people-grad)`}
        stroke="#B07A32"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Right Bust (Smaller) */}
      <circle
        cx="42"
        cy="16"
        r="5"
        fill={`url(#${id}-people-grad)`}
        stroke="#B07A32"
        strokeWidth="2"
      />
      <path
        d="M 32.5 32 C 34 28.8, 37 27, 41 27 C 47.5 27, 52 31.5, 52 39"
        fill={`url(#${id}-people-grad)`}
        stroke="#B07A32"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Center Bust (Larger, in front) */}
      <circle
        cx="27.5"
        cy="13"
        r="7"
        fill={`url(#${id}-people-grad)`}
        stroke="#B07A32"
        strokeWidth="2"
      />
      <path
        d="M 15 39 C 15 30, 20.5 25.5, 27.5 25.5 C 34.5 25.5, 40 30, 40 39 Z"
        fill={`url(#${id}-people-grad)`}
        stroke="#B07A32"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const StarIcon: React.FC<{ className?: string }> = ({ className = 'w-[50px] h-[47px]' }) => {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      width={50}
      height={47}
      viewBox="0 0 50 47"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      style={{
        filter: 'drop-shadow(0 4px 6px rgba(176, 122, 50, 0.35))',
      }}
    >
      <defs>
        {/* Darker gold gradient for one facet side */}
        <linearGradient id={`${id}-star-grad`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F3D9A4" />
          <stop offset="100%" stopColor="#D9A04A" />
        </linearGradient>
        {/* Lighter gold gradient for opposite facet side */}
        <linearGradient id={`${id}-star-light`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFF4E0" />
          <stop offset="100%" stopColor="#F7DEB4" />
        </linearGradient>
      </defs>

      {/* Two-tone Faceted Triangles */}
      {/* Arm 0 (Top): Left facet (light), Right facet (dark) */}
      <polygon points="25,23.5 25,4 20,17" fill={`url(#${id}-star-light)`} />
      <polygon points="25,23.5 25,4 30,17" fill={`url(#${id}-star-grad)`} />

      {/* Arm 1 (Top-Right): Left facet (light), Right facet (dark) */}
      <polygon points="25,23.5 44,18 30,17" fill={`url(#${id}-star-light)`} />
      <polygon points="25,23.5 44,18 33,26" fill={`url(#${id}-star-grad)`} />

      {/* Arm 2 (Bottom-Right): Left facet (light), Right facet (dark) */}
      <polygon points="25,23.5 37,40 33,26" fill={`url(#${id}-star-light)`} />
      <polygon points="25,23.5 37,40 25,32.5" fill={`url(#${id}-star-grad)`} />

      {/* Arm 3 (Bottom-Left): Left facet (light), Right facet (dark) */}
      <polygon points="25,23.5 13,40 25,32.5" fill={`url(#${id}-star-light)`} />
      <polygon points="25,23.5 13,40 17,26" fill={`url(#${id}-star-grad)`} />

      {/* Arm 4 (Top-Left): Left facet (light), Right facet (dark) */}
      <polygon points="25,23.5 6,18 17,26" fill={`url(#${id}-star-light)`} />
      <polygon points="25,23.5 6,18 20,17" fill={`url(#${id}-star-grad)`} />

      {/* Outer 5-pointed star boundary outline */}
      <polygon
        points="25,4 30,17 44,18 33,26 37,40 25,32.5 13,40 17,26 6,18 20,17"
        fill="none"
        stroke="#B07A32"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Internal crease lines radiating from center */}
      <line x1="25" y1="23.5" x2="25" y2="4" stroke="#B07A32" strokeWidth="1" strokeLinecap="round" />
      <line x1="25" y1="23.5" x2="44" y2="18" stroke="#B07A32" strokeWidth="1" strokeLinecap="round" />
      <line x1="25" y1="23.5" x2="37" y2="40" stroke="#B07A32" strokeWidth="1" strokeLinecap="round" />
      <line x1="25" y1="23.5" x2="13" y2="40" stroke="#B07A32" strokeWidth="1" strokeLinecap="round" />
      <line x1="25" y1="23.5" x2="6" y2="18" stroke="#B07A32" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
};
