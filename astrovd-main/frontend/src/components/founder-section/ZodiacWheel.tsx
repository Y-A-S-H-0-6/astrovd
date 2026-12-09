// ZodiacWheel.tsx: engraved zodiac chakra, drawn in currentColor. Used twice (top-right, top-left).
// Position/size/opacity come from .fs-wheel--tr / .fs-wheel--tl in the CSS.
import * as React from 'react';

const GLYPHS = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
const RINGS = [100, 95, 81.5, 64.7, 44.4];

export function ZodiacWheel({ className }: { className?: string }) {
  const rays = Array.from({ length: 36 }, (_, i) => i * 10);
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);
  return (
    <div className={className} aria-hidden="true">
      <svg viewBox="-100 -100 200 200" fill="none" stroke="currentColor" strokeWidth=".45">
        <g className="fs-wheel__spin" style={{ transformOrigin: 'center', transformBox: 'fill-box' }}>
          {RINGS.map((r, i) => (
            <circle key={r} cx="0" cy="0" r={r} strokeWidth={i === 0 ? 0.8 : 0.5} />
          ))}
          {/* tick marks between outer rings */}
          {ticks.map((a) => (
            <line key={a} x1="0" y1={-95} x2="0" y2={-97.5} transform={`rotate(${a})`} strokeWidth=".3" />
          ))}
          {/* sector dividers across the glyph band */}
          {GLYPHS.map((_, i) => (
            <line key={i} x1="0" y1="-64.7" x2="0" y2="-81.5" transform={`rotate(${i * 30})`} />
          ))}
          {/* glyphs */}
          {GLYPHS.map((g, i) => (
            <text
              key={g}
              x="0"
              y="-70.5"
              textAnchor="middle"
              fontSize="9"
              fill="currentColor"
              stroke="none"
              transform={`rotate(${i * 30 + 15})`}
              style={{ fontFamily: 'system-ui, "Segoe UI Symbol", "Noto Sans Symbols", sans-serif' }}
            >
              {g}&#xFE0E;
            </text>
          ))}
          {/* sunburst inside the inner ring */}
          {rays.map((a, i) => (
            <path
              key={a}
              d={i % 2 ? 'M0 -12L1.8 -43 0 -44 -1.8 -43Z' : 'M0 -6L1 -43 0 -44 -1 -43Z'}
              transform={`rotate(${a})`}
              strokeWidth=".3"
            />
          ))}
          <circle cx="0" cy="0" r="6" />
          <circle cx="0" cy="0" r="2.5" fill="currentColor" stroke="none" />
        </g>
      </svg>
    </div>
  );
}
