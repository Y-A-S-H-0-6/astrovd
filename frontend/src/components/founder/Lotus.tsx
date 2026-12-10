'use client';

import React from 'react';

export const Lotus: React.FC<{ className?: string; size?: number }> = ({
  className = '',
  size = 48,
}) => {
  return (
    <svg
      width={size}
      height={Math.round((size * 32) / 48)}
      viewBox="0 0 48 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <g stroke="#B77A2C" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round">
        {/* Base lotus calyx cradle */}
        <path d="M12 26C18 29 30 29 36 26" strokeWidth="1.2" fill="#D8AA64" fillOpacity="0.8" />

        {/* Outer Far-Left Petal */}
        <path
          d="M24 25C17 21 8 18 3 13C8 23 16 28 24 27Z"
          fill="#EAC88E"
          fillOpacity="0.75"
          strokeWidth="1.1"
        />

        {/* Outer Far-Right Petal */}
        <path
          d="M24 25C31 21 40 18 45 13C40 23 32 28 24 27Z"
          fill="#EAC88E"
          fillOpacity="0.75"
          strokeWidth="1.1"
        />

        {/* Mid-Left Petal */}
        <path
          d="M24 25C16 19 11 10 13 4C20 10 23 19 24 25Z"
          fill="#E2BC7E"
          fillOpacity="0.85"
          strokeWidth="1.1"
        />

        {/* Mid-Right Petal */}
        <path
          d="M24 25C32 19 37 10 35 4C28 10 25 19 24 25Z"
          fill="#E2BC7E"
          fillOpacity="0.85"
          strokeWidth="1.1"
        />

        {/* Central Crown Petal */}
        <path
          d="M24 25C21 16 20 7 24 2C28 7 27 16 24 25Z"
          fill="#F2D59E"
          fillOpacity="0.9"
          strokeWidth="1.2"
        />

        {/* Internal sacred petal vein lines */}
        <path d="M24 25L24 7" stroke="#B77A2C" strokeWidth="0.8" opacity="0.6" />
        <path d="M24 25C20 19 17 12 17 8" stroke="#B77A2C" strokeWidth="0.8" opacity="0.5" />
        <path d="M24 25C28 19 31 12 31 8" stroke="#B77A2C" strokeWidth="0.8" opacity="0.5" />
      </g>
    </svg>
  );
};
