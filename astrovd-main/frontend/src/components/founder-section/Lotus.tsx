// Lotus.tsx: Consecrated Golden Lotus emblem matching exact shape & size from portrait arch specification
import * as React from 'react';

type LotusProps = {
  className?: string;
  size?: number;
};

export function Lotus({ className = 'fs-arch__lotus', size }: LotusProps) {
  const rawId = React.useId();
  const id = rawId.replace(/[^a-zA-Z0-9-_]/g, '');

  return (
    <svg
      viewBox="0 0 76 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={size ? { width: size, height: 'auto' } : undefined}
      role="img"
      aria-label="Golden Lotus"
    >
      <defs>
        {/* Golden Lotus Vertical Fill Gradient */}
        <linearGradient id={`${id}-lotus-grad`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F0C878" />
          <stop offset="100%" stopColor="#D9A04A" />
        </linearGradient>

        {/* Lotus Soft Drop Shadow */}
        <filter id={`${id}-lotus-shadow`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="2.5" stdDeviation="2" floodColor="rgba(140, 90, 40, 0.35)" />
        </filter>
      </defs>

      <g filter={`url(#${id}-lotus-shadow)`} strokeLinejoin="round" strokeLinecap="round">
        {/* 1. Low outer left petal */}
        <path
          d="M 37 45 C 24 44, 10 37, 3.5 30 C 12 24, 26 30, 37 40 Z"
          fill={`url(#${id}-lotus-grad)`}
          stroke="#A8742F"
          strokeWidth="1.5"
        />
        <path
          d="M 30 39 C 22 35, 12 32, 8 31"
          fill="none"
          stroke="#B07A32"
          strokeWidth="1"
          strokeOpacity="0.4"
        />

        {/* 2. Low outer right petal */}
        <path
          d="M 39 45 C 52 44, 66 37, 72.5 30 C 64 24, 50 30, 39 40 Z"
          fill={`url(#${id}-lotus-grad)`}
          stroke="#A8742F"
          strokeWidth="1.5"
        />
        <path
          d="M 46 39 C 54 35, 64 32, 68 31"
          fill="none"
          stroke="#B07A32"
          strokeWidth="1"
          strokeOpacity="0.4"
        />

        {/* 3. Mid-left petal */}
        <path
          d="M 36 45 C 28 36, 18 24, 17 12 C 27 14, 34 28, 38 43 Z"
          fill={`url(#${id}-lotus-grad)`}
          stroke="#A8742F"
          strokeWidth="1.5"
        />
        <path
          d="M 34 39 C 28 30, 22 21, 20 15"
          fill="none"
          stroke="#B07A32"
          strokeWidth="1"
          strokeOpacity="0.4"
        />

        {/* 4. Mid-right petal */}
        <path
          d="M 40 45 C 48 36, 58 24, 59 12 C 49 14, 42 28, 38 43 Z"
          fill={`url(#${id}-lotus-grad)`}
          stroke="#A8742F"
          strokeWidth="1.5"
        />
        <path
          d="M 42 39 C 48 30, 54 21, 56 15"
          fill="none"
          stroke="#B07A32"
          strokeWidth="1"
          strokeOpacity="0.4"
        />

        {/* 5. Tall center petal */}
        <path
          d="M 30 44 C 28 28, 32 14, 38 4 C 44 14, 48 28, 46 44 Z"
          fill={`url(#${id}-lotus-grad)`}
          stroke="#A8742F"
          strokeWidth="1.5"
        />
        <path
          d="M 38 41 L 38 10"
          fill="none"
          stroke="#B07A32"
          strokeWidth="1"
          strokeOpacity="0.4"
        />

        {/* Lotus Calyx Cradle Base Arc */}
        <path
          d="M 28 44 Q 38 48 48 44"
          fill="none"
          stroke="#A8742F"
          strokeWidth="1.5"
        />
      </g>
    </svg>
  );
}

export default Lotus;
