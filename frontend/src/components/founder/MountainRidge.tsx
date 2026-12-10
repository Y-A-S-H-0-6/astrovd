'use client';

import React, { useId } from 'react';

/**
 * Layered mountain ridges along the bottom:
 * - Position:
 *   - Left cluster: large peak with apex at about (90, 812), sloping right to bottom edge by x~340;
 *     second lower ridge peaking near (190, 835) to x~380.
 *   - Third, much fainter ridge spanning x 1000 to 1774 at y 810 to 887.
 * - Look: fill #F1D1AE at 55% with contour-line texture (fine wavy lines at 15% opacity, built as an SVG pattern).
 *   Edges soft and fading toward the centre of the section.
 */
export const MountainRidge: React.FC<{ className?: string }> = ({ className = '' }) => {
  const id = useId().replace(/:/g, '');

  return (
    <svg
      viewBox="0 805 1920 90"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none pointer-events-none ${className}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        {/* Fine wavy contour-line texture pattern at 15% opacity */}
        <pattern
          id={`${id}-contour`}
          width="80"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 0 4 Q 20 1, 40 4 T 80 4
               M 0 10 Q 20 7, 40 10 T 80 10
               M 0 15 Q 20 12, 40 15 T 80 15"
            fill="none"
            stroke="#B8803F"
            strokeWidth="0.8"
            strokeOpacity="0.15"
          />
        </pattern>

        {/* Mask for left cluster fading toward the centre (x~380) and soft at top */}
        <linearGradient id={`${id}-left-fade`} x1="0" y1="0" x2="380" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="65%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="85%" stopColor="#ffffff" stopOpacity="0.50" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}-mask-left`}>
          <rect x="0" y="805" width="400" height="90" fill={`url(#${id}-left-fade)`} />
        </mask>

        {/* Mask for third ridge fading toward the centre (x~1000) and soft at right */}
        <linearGradient id={`${id}-right-fade`} x1="1000" y1="0" x2="1774" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#000000" stopOpacity="0" />
          <stop offset="15%" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0.80" />
          <stop offset="85%" stopColor="#ffffff" stopOpacity="0.70" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.25" />
        </linearGradient>
        <mask id={`${id}-mask-right`}>
          <rect x="1000" y="805" width="774" height="90" fill={`url(#${id}-right-fade)`} />
        </mask>
      </defs>

      {/* ================= 1. LEFT CLUSTER ================= */}
      <g mask={`url(#${id}-mask-left)`}>
        {/* Layer 1: Large peak with apex at about (90, 812), sloping right to bottom by x~340 */}
        <path
          d="M 0 850 Q 40 828, 90 812 Q 150 825, 230 855 Q 290 878, 340 895 L 0 895 Z"
          fill="#F1D1AE"
          fillOpacity="0.55"
        />
        {/* Contour-line texture overlay */}
        <path
          d="M 0 850 Q 40 828, 90 812 Q 150 825, 230 855 Q 290 878, 340 895 L 0 895 Z"
          fill={`url(#${id}-contour)`}
        />
        {/* Soft edge ridge contour line */}
        <path
          d="M 0 850 Q 40 828, 90 812 Q 150 825, 230 855 Q 290 878, 340 895"
          stroke="#E5BA8A"
          strokeWidth="1.2"
          strokeOpacity="0.45"
        />

        {/* Layer 2: Second lower ridge peaking near (190, 835) to x~380 */}
        <path
          d="M 60 895 Q 120 860, 190 835 Q 260 855, 330 880 Q 360 890, 380 895 L 60 895 Z"
          fill="#F1D1AE"
          fillOpacity="0.55"
        />
        {/* Contour-line texture overlay */}
        <path
          d="M 60 895 Q 120 860, 190 835 Q 260 855, 330 880 Q 360 890, 380 895 L 60 895 Z"
          fill={`url(#${id}-contour)`}
        />
        {/* Soft edge ridge contour line */}
        <path
          d="M 60 895 Q 120 860, 190 835 Q 260 855, 330 880 Q 360 890, 380 895"
          stroke="#E5BA8A"
          strokeWidth="1.2"
          strokeOpacity="0.45"
        />
      </g>

      {/* ================= 2. THIRD, MUCH FAINTER RIDGE (x 1000 to 1774 at y 810 to 887) ================= */}
      <g mask={`url(#${id}-mask-right)`}>
        <path
          d="M 1000 887 Q 1150 840, 1380 810 Q 1580 825, 1774 887 L 1774 895 L 1000 895 Z"
          fill="#F1D1AE"
          fillOpacity="0.32"
        />
        {/* Contour-line texture overlay */}
        <path
          d="M 1000 887 Q 1150 840, 1380 810 Q 1580 825, 1774 887 L 1774 895 L 1000 895 Z"
          fill={`url(#${id}-contour)`}
        />
        {/* Soft crest line */}
        <path
          d="M 1000 887 Q 1150 840, 1380 810 Q 1580 825, 1774 887"
          stroke="#E5BA8A"
          strokeWidth="1"
          strokeOpacity="0.30"
        />
      </g>
    </svg>
  );
};
