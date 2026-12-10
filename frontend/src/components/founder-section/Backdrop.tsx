// Backdrop.tsx: shared SVG gradient defs, paper grain, and the soft stain layer.
import * as React from 'react';

/** Render ONCE inside the section. Icons, lotus and arch reference #fs-gold-grad. */
export function GoldDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="fs-gold-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F3D9A4" />
          <stop offset="1" stopColor="#D9A04A" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** Subtle paper grain (multiply blend, 7% opacity via CSS). */
export function PaperTexture() {
  return (
    <svg className="fs__paper" aria-hidden="true" focusable="false">
      <filter id="fs-grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" stitchTiles="stitch" />
        <feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.3  0 0 0 0 0.15  0 0 0 0.9 0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#fs-grain)" />
    </svg>
  );
}

export function Stains() {
  return <div className="fs__stains" aria-hidden="true" />;
}
