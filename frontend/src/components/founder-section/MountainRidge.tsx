// MountainRidge.tsx: layered engraved mountain ridges along the bottom-left edge.
import * as React from 'react';

export function MountainRidge() {
  return (
    <svg
      className="fs-mount"
      viewBox="0 0 1200 190"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <g style={{ opacity: 0.55 }} strokeWidth="1.4">
        <path d="M0 150L70 96 120 128 200 56 270 112 340 84 430 140 520 100 610 150 700 124 800 160 900 140 1000 168 1200 150" />
        <path d="M0 170L90 126 170 150 260 100 340 146 430 124 520 164 640 140 760 172 900 160 1200 178" />
      </g>
      <g style={{ opacity: 0.35 }} strokeWidth="1">
        <path d="M200 56L214 90 236 84 252 106M200 56l-10 36 -22 6M340 84l12 22 -14 8" />
        <path d="M0 184L120 160 240 176 380 154 520 178 700 164 900 182 1200 172" />
      </g>
    </svg>
  );
}
