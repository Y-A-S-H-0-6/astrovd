'use client';

import React, { useId } from 'react';
import { DiamondOrnament } from './DiamondOrnament';

interface ArchFrameProps {
  image?: string;
  alt?: string;
  className?: string;
}

export const ArchFrame: React.FC<ArchFrameProps> = ({
  image = '/images/guruji-portrait.png',
  alt = 'Dr. Pandit Vishal Dubey',
  className = '',
}) => {
  const uniqueId = useId().replace(/:/g, '');

  // =========================================================================
  // CUSPED TEMPLE ARCH SPECIFICATION (viewBox: 0 0 468 710)
  // Mughal/mehrab arch:
  // - Vertical straight sides from y~300 down to flat bottom at y=700.
  // - Sweeps up & inward in a convex curve to a notch (cusp) at (85, 87) & (383, 87).
  // - Rises in a smooth convex curve to a pointed apex with a tiny finial tip.
  // =========================================================================
  const outerFramePath = `
    M 2 700
    L 2 300
    C 2 210, 38 150, 85 87
    C 130 70, 190 40, 222 12
    Q 234 2, 246 12
    C 278 40, 338 70, 383 87
    C 430 150, 466 210, 466 300
    L 466 700
    Z
  `;

  // =========================================================================
  // PORTRAIT WINDOW (Inset ~11px from outer edge, flat bottom band ~12px tall)
  // - Inset left: x = 13, Inset right: x = 455
  // - Flat bottom: y = 688, with bottom corners rounded ~6px
  // - Inset cusps at (94, 96) & (374, 96), inset apex at (234, 21)
  // =========================================================================
  const innerWindowPath = `
    M 13 682
    L 13 300
    C 13 214, 48 156, 94 96
    C 137 78, 194 49, 224 21
    Q 234 11, 244 21
    C 274 49, 331 78, 374 96
    C 420 156, 455 214, 455 300
    L 455 682
    Q 455 688, 449 688
    L 19 688
    Q 13 688, 13 682
    Z
  `;

  // =========================================================================
  // GOLDEN LOTUS SPECIFICATION:
  // - Centre x=234, spans y=662 to 704 (height 42, width 69)
  // - Five visible petals: tall center, 2 mid leaning out, 2 low outer spread
  // - Pointed petal tips, small overlaps
  // =========================================================================
  // 1. Low outer left petal (almost horizontal spread) - tip at (199.5, 688)
  const petalOuterLeft = `
    M 233 703
    C 220 702, 206 695, 199.5 688
    C 208 682, 222 688, 233 698
    Z
  `;

  // 2. Low outer right petal (almost horizontal spread) - tip at (268.5, 688)
  const petalOuterRight = `
    M 235 703
    C 248 702, 262 695, 268.5 688
    C 260 682, 246 688, 235 698
    Z
  `;

  // 3. Mid-left petal (leaning out) - tip at (213, 670)
  const petalMidLeft = `
    M 232 703
    C 224 694, 214 682, 213 670
    C 223 672, 230 686, 234 701
    Z
  `;

  // 4. Mid-right petal (leaning out) - tip at (255, 670)
  const petalMidRight = `
    M 236 703
    C 244 694, 254 682, 255 670
    C 245 672, 238 686, 234 701
    Z
  `;

  // 5. Tall center petal - pointed tip at (234, 662)
  const petalCenter = `
    M 226 702
    C 224 686, 228 672, 234 662
    C 240 672, 244 686, 242 702
    Z
  `;

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      {/* Left Flanking Ornamental Line (x=110, 30px left of arch, centered at y=427, hidden below 1024px) */}
      <div className="absolute -left-[30px] top-[61%] -translate-y-1/2 hidden lg:block pointer-events-none select-none">
        <DiamondOrnament orientation="vertical" />
      </div>

      {/* Right Flanking Ornamental Line (x=637, 30px right of arch, centered at y=427, hidden below 1024px) */}
      <div className="absolute -right-[30px] top-[61%] -translate-y-1/2 hidden lg:block pointer-events-none select-none">
        <DiamondOrnament orientation="vertical" />
      </div>

      {/* Main Arch Frame Container with Soft Drop Shadow: 0 20px 30px rgba(140,90,40,.22) */}
      <div
        className="relative w-[280px] sm:w-[320px] lg:w-[340px] xl:w-[420px] aspect-[468/710] mx-auto"
        style={{
          filter: 'drop-shadow(0px 20px 30px rgba(140, 90, 40, 0.22))',
        }}
      >
        <svg
          viewBox="0 0 468 710"
          className="w-full h-full block overflow-visible"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label={alt}
        >
          <defs>
            {/* 1. Portrait Window Clip Path */}
            <clipPath id={`${uniqueId}-window-clip`}>
              <path d={innerWindowPath} />
            </clipPath>

            {/* 2. Soft Bevel Cream Fill for 11px Band: Light edge top-left, darker bottom-right */}
            <linearGradient
              id={`${uniqueId}-bevel-cream`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#FFF4E6" />
              <stop offset="30%" stopColor="#F8DFBE" />
              <stop offset="70%" stopColor="#F6D7B1" />
              <stop offset="100%" stopColor="#E4B785" />
            </linearGradient>

            {/* 3. Subtle Inner Vignette (transparent to rgba(50,25,10,.25)) */}
            <radialGradient
              id={`${uniqueId}-vignette`}
              cx="50%"
              cy="42%"
              r="58%"
              fx="50%"
              fy="40%"
            >
              <stop offset="42%" stopColor="#32190A" stopOpacity="0" />
              <stop offset="82%" stopColor="#32190A" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#32190A" stopOpacity="0.25" />
            </radialGradient>

            {/* 4. Golden Lotus Vertical Fill Gradient: #F0C878 (top) to #D9A04A (bottom) */}
            <linearGradient
              id={`${uniqueId}-lotus-grad`}
              x1="0%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#F0C878" />
              <stop offset="100%" stopColor="#D9A04A" />
            </linearGradient>

            {/* 5. Lotus Soft Drop Shadow: 0 3px 4px rgba(140,90,40,.3) */}
            <filter
              id={`${uniqueId}-lotus-shadow`}
              x="-30%"
              y="-30%"
              width="160%"
              height="160%"
            >
              <feDropShadow dx="0" dy="3" stdDeviation="2" floodColor="rgba(140, 90, 40, 0.3)" />
            </filter>
          </defs>

          {/* ================================================================= */}
          {/* LAYER 1 & 2: Outer 2.5px stroke #C99A55 + 11px Cream Bevel Fill #F6D7B1 */}
          {/* ================================================================= */}
          <path
            d={outerFramePath}
            fill={`url(#${uniqueId}-bevel-cream)`}
            stroke="#C99A55"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* ================================================================= */}
          {/* LAYER 4 & PORTRAIT: <image> inside clipPath with xMidYMin slice */}
          {/* ================================================================= */}
          <g clipPath={`url(#${uniqueId}-window-clip)`}>
            <image
              href={image}
              x="13"
              y="10"
              width="442"
              height="678"
              preserveAspectRatio="xMidYMin slice"
            />
            {/* Mottled Backdrop Inner Vignette Overlay */}
            <rect
              x="13"
              y="10"
              width="442"
              height="678"
              fill={`url(#${uniqueId}-vignette)`}
              pointerEvents="none"
            />
          </g>

          {/* ================================================================= */}
          {/* LAYER 3: Inner 1.5px stroke #D9A85F at 60% framing portrait window */}
          {/* ================================================================= */}
          <path
            d={innerWindowPath}
            fill="none"
            stroke="#D9A85F"
            strokeWidth="1.5"
            strokeOpacity="0.6"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* ================================================================= */}
          {/* GOLDEN LOTUS: sitting on bottom edge of the frame, in front of portrait */}
          {/* Five visible petals, fill gradient #F0C878 to #D9A04A, 1.5px outline #A8742F, */}
          {/* tiny inner lines #B07A32 40%, soft shadow 0 3px 4px rgba(140,90,40,.3) */}
          {/* ================================================================= */}
          <g
            id={`${uniqueId}-golden-lotus`}
            filter={`url(#${uniqueId}-lotus-shadow)`}
            strokeLinejoin="round"
            strokeLinecap="round"
            className="select-none pointer-events-none"
          >
            {/* 1. Low outer left petal */}
            <path
              d={petalOuterLeft}
              fill={`url(#${uniqueId}-lotus-grad)`}
              stroke="#A8742F"
              strokeWidth="1.5"
            />
            <path
              d="M 226 697 C 218 693, 208 690, 204 689"
              fill="none"
              stroke="#B07A32"
              strokeWidth="1"
              strokeOpacity="0.4"
            />

            {/* 2. Low outer right petal */}
            <path
              d={petalOuterRight}
              fill={`url(#${uniqueId}-lotus-grad)`}
              stroke="#A8742F"
              strokeWidth="1.5"
            />
            <path
              d="M 242 697 C 250 693, 260 690, 264 689"
              fill="none"
              stroke="#B07A32"
              strokeWidth="1"
              strokeOpacity="0.4"
            />

            {/* 3. Mid-left petal */}
            <path
              d={petalMidLeft}
              fill={`url(#${uniqueId}-lotus-grad)`}
              stroke="#A8742F"
              strokeWidth="1.5"
            />
            <path
              d="M 230 697 C 224 688, 218 679, 216 673"
              fill="none"
              stroke="#B07A32"
              strokeWidth="1"
              strokeOpacity="0.4"
            />

            {/* 4. Mid-right petal */}
            <path
              d={petalMidRight}
              fill={`url(#${uniqueId}-lotus-grad)`}
              stroke="#A8742F"
              strokeWidth="1.5"
            />
            <path
              d="M 238 697 C 244 688, 250 679, 252 673"
              fill="none"
              stroke="#B07A32"
              strokeWidth="1"
              strokeOpacity="0.4"
            />

            {/* 5. Tall center petal */}
            <path
              d={petalCenter}
              fill={`url(#${uniqueId}-lotus-grad)`}
              stroke="#A8742F"
              strokeWidth="1.5"
            />
            <path
              d="M 234 699 L 234 668"
              fill="none"
              stroke="#B07A32"
              strokeWidth="1"
              strokeOpacity="0.4"
            />

            {/* Lotus Calyx Cradle Base Arc */}
            <path
              d="M 224 702 Q 234 706 244 702"
              fill="none"
              stroke="#A8742F"
              strokeWidth="1.5"
            />
          </g>
        </svg>
      </div>
    </div>
  );
};
