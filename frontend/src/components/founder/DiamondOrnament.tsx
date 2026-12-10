'use client';

import React, { useId } from 'react';

interface DiamondOrnamentProps {
  className?: string;
  orientation?: 'vertical' | 'horizontal';
  size?: number;
}

export const DiamondOrnament: React.FC<DiamondOrnamentProps> = ({
  className = '',
  orientation = 'vertical',
  size = 28,
}) => {
  const uniqueId = useId().replace(/:/g, '');

  if (orientation === 'horizontal') {
    return (
      <svg
        width={size * 2}
        height={size}
        viewBox="0 0 60 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <line x1="0" y1="10" x2="22" y2="10" stroke="#B8803F" strokeWidth="1" opacity="0.65" />
        <circle cx="24" cy="10" r="1.5" fill="#B8803F" />
        <rect
          x="30"
          y="10"
          width="7"
          height="7"
          transform="translate(-3.5, -3.5) rotate(45 30 10)"
          stroke="#B8803F"
          strokeWidth="1.2"
          fill="transparent"
        />
        <circle cx="36" cy="10" r="1.5" fill="#B8803F" />
        <line x1="38" y1="10" x2="60" y2="10" stroke="#B8803F" strokeWidth="1" opacity="0.65" />
      </svg>
    );
  }

  // =========================================================================
  // VERTICAL ORNAMENTAL FLANKING LINE SPECIFICATION:
  // - Runs from y~265 to y~585 (height 320) and fades to transparent at both ends.
  // - Ornament centre at y=427 (rel y=161.5 in a 320px span).
  // - Small elongated lens diamond (10 x 18 px) at y=404 (rel y=139).
  // - Larger rotated-square diamond (23 px) at y=426 (rel y=161.5) with tiny gold dot (#D9A04A).
  // - Another small lens diamond at y=448 (rel y=183).
  // - Line: 1.5px #BB8045. Diamonds outline only (1.5px #BB8045, fill transparent).
  // =========================================================================
  return (
    <svg
      width={30}
      height={320}
      viewBox="0 0 30 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        {/* Linear gradient mask to fade both top and bottom ends to transparent */}
        <linearGradient
          id={`${uniqueId}-vert-fade`}
          x1="0%"
          y1="0%"
          x2="0%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="18%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="82%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        <mask id={`${uniqueId}-ornament-mask`}>
          <rect
            x="0"
            y="0"
            width="30"
            height="320"
            fill={`url(#${uniqueId}-vert-fade)`}
          />
        </mask>
      </defs>

      <g mask={`url(#${uniqueId}-ornament-mask)`} strokeLinejoin="round" strokeLinecap="round">
        {/* Vertical Backbone Line: 1.5px #BB8045 */}
        <line
          x1="15"
          y1="0"
          x2="15"
          y2="320"
          stroke="#BB8045"
          strokeWidth="1.5"
        />

        {/* 1. Small Top Elongated Lens Diamond (10 x 18 px) at rel y=139 (abs y=404) */}
        <path
          d="M 15 130 Q 20 139, 15 148 Q 10 139, 15 130 Z"
          fill="transparent"
          stroke="#BB8045"
          strokeWidth="1.5"
        />

        {/* 2. Large Central Rotated-Square Diamond (23 px) at rel y=161.5 (abs y=426) */}
        <path
          d="M 15 150 L 26.5 161.5 L 15 173 L 3.5 161.5 Z"
          fill="transparent"
          stroke="#BB8045"
          strokeWidth="1.5"
        />

        {/* Tiny Filled Gold Dot in Center (#D9A04A) */}
        <circle cx="15" cy="161.5" r="2.2" fill="#D9A04A" />

        {/* 3. Small Bottom Elongated Lens Diamond (10 x 18 px) at rel y=183 (abs y=448) */}
        <path
          d="M 15 174 Q 20 183, 15 192 Q 10 183, 15 174 Z"
          fill="transparent"
          stroke="#BB8045"
          strokeWidth="1.5"
        />
      </g>
    </svg>
  );
};
