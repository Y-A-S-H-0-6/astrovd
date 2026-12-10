'use client';

import React from 'react';

// =============================================================================
// PRECOMPUTED GEOMETRY & DATA
// Center of SVG coordinate system is (0, 0) with viewBox="-420 -420 840 840".
// Outer radius is 405.
// =============================================================================

// 1. Sunburst Rays: 24 radial lines out to r~180 with leaf/arrowhead tips
const SUNBURST_RAYS = Array.from({ length: 24 }, (_, i) => i * 15);

// 2. Gap band scatter (between r=180 and r=262):
// - 12 small 4-pointed stars at r=221
const SCATTER_STARS = Array.from({ length: 12 }, (_, i) => i * 30 + 15);

// - 24 tiny diamonds (rotated squares ~5px) at alternating radii (r=202 & r=240)
const SCATTER_DIAMONDS = Array.from({ length: 24 }, (_, i) => ({
  deg: i * 15,
  r: i % 2 === 0 ? 202 : 240,
}));

// - 24 tiny dots at r=212 and r=230
const SCATTER_DOTS = Array.from({ length: 24 }, (_, i) => ({
  deg: i * 15 + 7.5,
  r: i % 2 === 0 ? 212 : 230,
}));

// 3. Sector lines across glyph band (r=262 to r=330) every 30 degrees with 7px tiny circles
const SECTOR_LINES = Array.from({ length: 12 }, (_, i) => i * 30);

// 4. 12 Zodiac Glyphs (Aries to Pisces), one per 30 degrees, each about 55px tall,
// drawn in an engraved/outlined style and rotated to face outward at radius ~296
const ZODIAC_GLYPHS = [
  { symbol: '♈\uFE0E', name: 'Aries', deg: 15 },
  { symbol: '♉\uFE0E', name: 'Taurus', deg: 45 },
  { symbol: '♊\uFE0E', name: 'Gemini', deg: 75 },
  { symbol: '♋\uFE0E', name: 'Cancer', deg: 105 },
  { symbol: '♌\uFE0E', name: 'Leo', deg: 135 },
  { symbol: '♍\uFE0E', name: 'Virgo', deg: 165 },
  { symbol: '♎\uFE0E', name: 'Libra', deg: 195 },
  { symbol: '♏\uFE0E', name: 'Scorpio', deg: 225 },
  { symbol: '♐\uFE0E', name: 'Sagittarius', deg: 255 },
  { symbol: '♑\uFE0E', name: 'Capricorn', deg: 285 },
  { symbol: '♒\uFE0E', name: 'Aquarius', deg: 315 },
  { symbol: '♓\uFE0E', name: 'Pisces', deg: 345 },
];

// 5. Fine tick marks between the double outer rings (r=385 to r=405), 144 ticks (every 2.5 degrees)
const DEGREE_TICKS = Array.from({ length: 144 }, (_, i) => {
  const deg = i * 2.5;
  const isMajor = deg % 30 === 0;
  const isMedium = deg % 10 === 0;
  const innerR = isMajor ? 385 : isMedium ? 391 : 397;
  const width = isMajor ? 1.5 : isMedium ? 1.2 : 0.8;
  return { deg, innerR, width };
});

// =============================================================================
// SECONDARY ENGRAVED WHEEL (partly cropped by left edge, radii: 22, 45, 105, 155, 205)
// =============================================================================
const SECONDARY_RADIALS = Array.from({ length: 24 }, (_, i) => i * 15);
const SECONDARY_SECTORS = Array.from({ length: 12 }, (_, i) => i * 30);
const SECONDARY_GLYPHS = [
  { symbol: '☉\uFE0E', deg: 15 },
  { symbol: '☽\uFE0E', deg: 45 },
  { symbol: '♂\uFE0E', deg: 75 },
  { symbol: '☿\uFE0E', deg: 105 },
  { symbol: '♃\uFE0E', deg: 135 },
  { symbol: '♀\uFE0E', deg: 165 },
  { symbol: '♄\uFE0E', deg: 195 },
  { symbol: '☊\uFE0E', deg: 225 },
  { symbol: '☋\uFE0E', deg: 255 },
  { symbol: 'ॐ', deg: 285 },
  { symbol: '♈\uFE0E', deg: 315 },
  { symbol: '♎\uFE0E', deg: 345 },
];
const SECONDARY_TICKS = Array.from({ length: 72 }, (_, i) => i * 5);

interface ZodiacWheelProps {
  className?: string;
  variant?: 'astrolabe' | 'zodiac';
}

export const ZodiacWheel: React.FC<ZodiacWheelProps> = ({
  className = '',
  variant = 'zodiac',
}) => {
  if (variant === 'astrolabe') {
    // Second engraved wheel, partly cropped by left edge
    // Centre about (45, 68); radii 22, 45, 105, 155, 205 (outermost arc reaches y~400 on left edge).
    // Strokes #EBC8A3 at 45% opacity, 1.2px, static (no animation).
    return (
      <svg
        viewBox="-350 -350 700 700"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`w-full h-full overflow-visible select-none pointer-events-none ${className}`}
        aria-hidden="true"
      >
        {/* 1. Centre tiny dot & double ring (r 22 and r 45, like a small sun) */}
        <circle cx="0" cy="0" r="3" fill="#EBC8A3" opacity="0.45" />
        <circle cx="0" cy="0" r="22" stroke="#EBC8A3" strokeWidth="1.2" strokeOpacity="0.45" />
        <circle cx="0" cy="0" r="45" stroke="#EBC8A3" strokeWidth="1.2" strokeOpacity="0.45" />

        {/* 2. Radial lines every 15 degrees from r 45 to 105 */}
        {SECONDARY_RADIALS.map((deg) => (
          <line
            key={`sec-rad-${deg}`}
            x1="0"
            y1="45"
            x2="0"
            y2="105"
            transform={`rotate(${deg})`}
            stroke="#EBC8A3"
            strokeWidth="1.2"
            strokeOpacity="0.45"
          />
        ))}

        {/* 3. Ring at r 105 */}
        <circle cx="0" cy="0" r="105" stroke="#EBC8A3" strokeWidth="1.2" strokeOpacity="0.45" />

        {/* 4. Glyph band between r 105 and 155 with 12 astrological/planetary glyphs (~30px) */}
        {SECONDARY_SECTORS.map((deg) => (
          <line
            key={`sec-sec-${deg}`}
            x1="0"
            y1="105"
            x2="0"
            y2="155"
            transform={`rotate(${deg})`}
            stroke="#EBC8A3"
            strokeWidth="1.2"
            strokeOpacity="0.45"
          />
        ))}

        {SECONDARY_GLYPHS.map((g, i) => (
          <g key={`sec-glyph-${i}`} transform={`rotate(${g.deg}) translate(0, 130) rotate(180)`}>
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="28"
              fill="none"
              stroke="#EBC8A3"
              strokeWidth="1.2"
              strokeOpacity="0.45"
              style={{
                fontFamily: "'Segoe UI Symbol', 'Noto Sans Symbols 2', 'Apple Symbols', sans-serif",
                userSelect: 'none',
              }}
            >
              {g.symbol}
            </text>
          </g>
        ))}

        {/* 5. Ring at r 155 */}
        <circle cx="0" cy="0" r="155" stroke="#EBC8A3" strokeWidth="1.2" strokeOpacity="0.45" />

        {/* 6. Outer rings at r 205 (with fine tick marks) */}
        <circle cx="0" cy="0" r="195" stroke="#EBC8A3" strokeWidth="1.2" strokeOpacity="0.45" />
        <circle cx="0" cy="0" r="205" stroke="#EBC8A3" strokeWidth="1.2" strokeOpacity="0.45" />

        {/* Fine tick marks between r 195 and r 205 */}
        {SECONDARY_TICKS.map((deg) => (
          <line
            key={`sec-tick-${deg}`}
            x1="0"
            y1={deg % 30 === 0 ? 190 : 197}
            x2="0"
            y2="205"
            transform={`rotate(${deg})`}
            stroke="#EBC8A3"
            strokeWidth={deg % 30 === 0 ? 1.2 : 0.8}
            strokeOpacity="0.45"
          />
        ))}

        {/* 7. Outermost arc reaching y~400 on the left edge (radius ~335 from centre (45, 68)) */}
        <circle cx="0" cy="0" r="270" stroke="#EBC8A3" strokeWidth="0.8" strokeOpacity="0.25" strokeDasharray="4 6" />
        <circle cx="0" cy="0" r="335" stroke="#EBC8A3" strokeWidth="1.2" strokeOpacity="0.45" />
        <circle cx="0" cy="0" r="340" stroke="#EBC8A3" strokeWidth="0.8" strokeOpacity="0.25" strokeDasharray="3 4" />
      </svg>
    );
  }

  // Large engraved zodiac / astrology wheel (viewBox centered at 0, 0 with outer radius 405)
  return (
    <div className={`relative w-full h-full select-none pointer-events-none ${className}`} aria-hidden="true">
      <style>{`
        @keyframes zodiac-linear-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .zodiac-wheel-spin {
          transform-origin: 0 0;
          animation: zodiac-linear-spin 240s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .zodiac-wheel-spin {
            animation: none !important;
          }
        }
      `}</style>
      <svg
        viewBox="-420 -420 840 840"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <g className="zodiac-wheel-spin">
          {/* ================= 1. CENTRAL SUNBURST & HUB ================= */}
          <circle cx="0" cy="0" r="8" fill="#EBC8A3" opacity="0.55" />
          <circle cx="0" cy="0" r="26" stroke="#EBC8A3" strokeWidth="1.5" strokeOpacity="0.55" />

          {/* 24 Sunburst fine radial lines with small leaf / arrowhead tips out to r~180 */}
          {SUNBURST_RAYS.map((deg) => (
            <g key={`sunburst-${deg}`} transform={`rotate(${deg})`}>
              <line
                x1="0"
                y1="26"
                x2="0"
                y2="164"
                stroke="#EBC8A3"
                strokeWidth="1.5"
                strokeOpacity="0.55"
              />
              {/* Leaf / arrowhead tip from r=164 to r=180 */}
              <path
                d="M 0 180 L -4 167 L 0 163 L 4 167 Z"
                fill="none"
                stroke="#EBC8A3"
                strokeWidth="1.5"
                strokeOpacity="0.55"
                strokeLinejoin="round"
              />
            </g>
          ))}

          {/* ================= 2. RING AT r=180 ================= */}
          <circle cx="0" cy="0" r="180" stroke="#EBC8A3" strokeWidth="1.5" strokeOpacity="0.55" />

          {/* ================= 3. GAP BAND (r=180 to r=262) WITH STARS, DOTS & DIAMONDS ================= */}
          {/* 12 Small 4-pointed stars at r=221 */}
          {SCATTER_STARS.map((deg) => (
            <g key={`star-${deg}`} transform={`rotate(${deg}) translate(0, 221)`}>
              <path
                d="M 0 -6.5 Q 0 0 6.5 0 Q 0 0 0 6.5 Q 0 0 -6.5 0 Q 0 0 0 -6.5 Z"
                fill="none"
                stroke="#EBC8A3"
                strokeWidth="1.2"
                strokeOpacity="0.55"
              />
            </g>
          ))}

          {/* 24 Tiny diamonds (rotated squares ~5px) */}
          {SCATTER_DIAMONDS.map(({ deg, r }) => (
            <g key={`diamond-${deg}-${r}`} transform={`rotate(${deg}) translate(0, ${r})`}>
              <rect
                x="-2.5"
                y="-2.5"
                width="5"
                height="5"
                transform="rotate(45)"
                fill="none"
                stroke="#EBC8A3"
                strokeWidth="1.2"
                strokeOpacity="0.55"
              />
            </g>
          ))}

          {/* 24 Tiny dots */}
          {SCATTER_DOTS.map(({ deg, r }) => (
            <circle
              key={`dot-${deg}-${r}`}
              cx={0}
              cy={r}
              r={1.6}
              transform={`rotate(${deg})`}
              fill="#EBC8A3"
              opacity="0.55"
            />
          ))}

          {/* ================= 4. RING AT r=262 ================= */}
          <circle cx="0" cy="0" r="262" stroke="#EBC8A3" strokeWidth="1.5" strokeOpacity="0.55" />

          {/* ================= 5. GLYPH BAND (r=262 to r=330) ================= */}
          {/* 12 Radial sector lines every 30 degrees with 7px tiny circles */}
          {SECTOR_LINES.map((deg) => (
            <g key={`sector-${deg}`} transform={`rotate(${deg})`}>
              <line
                x1="0"
                y1="262"
                x2="0"
                y2="330"
                stroke="#EBC8A3"
                strokeWidth="1.5"
                strokeOpacity="0.55"
              />
              {/* Tiny circle on the sector line (about 7px diameter, r=3.5) */}
              <circle
                cx="0"
                cy="296"
                r="3.5"
                fill="none"
                stroke="#EBC8A3"
                strokeWidth="1.5"
                strokeOpacity="0.55"
              />
            </g>
          ))}

          {/* 12 Zodiac Glyphs (Aries to Pisces), one per 30 deg, ~55px tall, engraved/outline, facing outward */}
          {ZODIAC_GLYPHS.map((glyph) => (
            <g
              key={glyph.name}
              transform={`rotate(${glyph.deg}) translate(0, 296) rotate(180)`}
            >
              <text
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="52"
                fill="none"
                stroke="#EBC8A3"
                strokeWidth="1.5"
                strokeOpacity="0.40"
                style={{
                  fontFamily: "'Segoe UI Symbol', 'Noto Sans Symbols 2', 'Apple Symbols', sans-serif",
                  userSelect: 'none',
                }}
              >
                {glyph.symbol}
              </text>
            </g>
          ))}

          {/* ================= 6. RING AT r=330 ================= */}
          <circle cx="0" cy="0" r="330" stroke="#EBC8A3" strokeWidth="1.5" strokeOpacity="0.55" />

          {/* ================= 7. DOUBLE LINE RING (r=385 and r=405) ================= */}
          <circle cx="0" cy="0" r="385" stroke="#EBC8A3" strokeWidth="1.5" strokeOpacity="0.55" />
          <circle cx="0" cy="0" r="405" stroke="#EBC8A3" strokeWidth="1.5" strokeOpacity="0.55" />

          {/* ================= 8. FINE TICK MARKS (r=385 to r=405) ================= */}
          {DEGREE_TICKS.map(({ deg, innerR, width }) => (
            <line
              key={`tick-${deg}`}
              x1="0"
              y1={innerR}
              x2="0"
              y2="405"
              transform={`rotate(${deg})`}
              stroke="#EBC8A3"
              strokeWidth={width}
              strokeOpacity="0.55"
            />
          ))}
        </g>
      </svg>
    </div>
  );
};
