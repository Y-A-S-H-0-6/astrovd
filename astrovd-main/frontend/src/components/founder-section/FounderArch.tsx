'use client';

import React, { useId } from 'react';

interface FounderArchProps {
  portraitSrc?: string;
  alt?: string;
  className?: string;
}

export const FounderArch: React.FC<FounderArchProps> = ({
  portraitSrc = '/guruji.jpg',
  alt = 'Dr. Pandit Vishal Dubey',
  className = 'fs-arch__svg',
}) => {
  const uniqueId = useId().replace(/:/g, '');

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

  const petalOuterLeft = `
    M 216 699
    C 200 695, 186 688, 178 684
    C 188 676, 204 676, 219 686
    Z
  `;
  const petalOuterRight = `
    M 252 699
    C 268 695, 282 688, 290 684
    C 280 676, 264 676, 249 686
    Z
  `;
  const petalMidLeft = `
    M 224 700
    C 212 688, 198 672, 198 656
    C 214 657, 226 673, 230 689
    Z
  `;
  const petalMidRight = `
    M 244 700
    C 256 688, 270 672, 270 656
    C 254 657, 242 673, 238 689
    Z
  `;
  const petalCenter = `
    M 228 701
    C 226 680, 226 658, 234 644
    C 242 658, 242 680, 240 701
    Z
  `;

  return (
    <svg
      viewBox="0 0 468 710"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={alt}
    >
      <defs>
        {/* 1. Portrait Window Clip Path */}
        <clipPath id={`${uniqueId}-window-clip`}>
          <path d={innerWindowPath} />
        </clipPath>

        {/* 2. Soft Bevel Cream Fill */}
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

        {/* 3. Subtle Inner Vignette */}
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

        {/* 4. Golden Lotus Vertical Fill Gradient */}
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

        {/* 5. Lotus Soft Drop Shadow */}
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

      {/* Layer 1 & 2: Outer 2.5px stroke #C99A55 + 11px Cream Bevel */}
      <path
        d={outerFramePath}
        fill={`url(#${uniqueId}-bevel-cream)`}
        stroke="#C99A55"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* Portrait Image inside Clip Path */}
      <g clipPath={`url(#${uniqueId}-window-clip)`}>
        <image
          href={portraitSrc}
          x="13"
          y="10"
          width="442"
          height="678"
          preserveAspectRatio="xMidYMin slice"
        />
        {/* Inner Vignette Overlay */}
        <rect
          x="13"
          y="10"
          width="442"
          height="678"
          fill={`url(#${uniqueId}-vignette)`}
          pointerEvents="none"
        />
      </g>

      {/* Layer 3: Inner 1.5px stroke #D9A85F at 60% */}
      <path
        d={innerWindowPath}
        fill="none"
        stroke="#D9A85F"
        strokeWidth="1.5"
        strokeOpacity="0.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* Golden Lotus in front of portrait */}
      <g
        filter={`url(#${uniqueId}-lotus-shadow)`}
        strokeLinejoin="round"
        strokeLinecap="round"
        className="select-none pointer-events-none"
      >
        <path d={petalOuterLeft} fill={`url(#${uniqueId}-lotus-grad)`} stroke="#A8742F" strokeWidth="1.5" />
        <path d="M 226 697 C 218 693, 208 690, 204 689" fill="none" stroke="#B07A32" strokeWidth="1" strokeOpacity="0.4" />

        <path d={petalOuterRight} fill={`url(#${uniqueId}-lotus-grad)`} stroke="#A8742F" strokeWidth="1.5" />
        <path d="M 242 697 C 250 693, 260 690, 264 689" fill="none" stroke="#B07A32" strokeWidth="1" strokeOpacity="0.4" />

        <path d={petalMidLeft} fill={`url(#${uniqueId}-lotus-grad)`} stroke="#A8742F" strokeWidth="1.5" />
        <path d="M 230 697 C 224 688, 218 679, 216 673" fill="none" stroke="#B07A32" strokeWidth="1" strokeOpacity="0.4" />

        <path d={petalMidRight} fill={`url(#${uniqueId}-lotus-grad)`} stroke="#A8742F" strokeWidth="1.5" />
        <path d="M 238 697 C 244 688, 250 679, 252 673" fill="none" stroke="#B07A32" strokeWidth="1" strokeOpacity="0.4" />

        <path d={petalCenter} fill={`url(#${uniqueId}-lotus-grad)`} stroke="#A8742F" strokeWidth="1.5" />
        <path d="M 234 699 L 234 668" fill="none" stroke="#B07A32" strokeWidth="1" strokeOpacity="0.4" />

        <path d="M 224 702 Q 234 706 244 702" fill="none" stroke="#A8742F" strokeWidth="1.5" />
      </g>
    </svg>
  );
};
