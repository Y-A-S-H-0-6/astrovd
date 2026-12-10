import React from 'react';

interface OrnateCornerProps {
  className?: string;
  color?: string;
  size?: number | string;
}

/**
 * Authentic vintage ornate corner flourish matching Vedic luxury filigree aesthetic.
 * Symmetric across 45-degree diagonal with acanthus scrollwork, leaf tendrils, and floral crest.
 */
export const OrnateCorner: React.FC<OrnateCornerProps> = ({
  className = '',
  color = '#C5A059',
  size = 56,
}) => {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <g fill={color} stroke={color}>
        {/* Outer corner framing scroll lines */}
        <path
          d="M 6 88 C 6 46 10 22 22 14 C 30 9 50 6 92 6"
          fill="none"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M 12 80 C 12 46 16 26 26 18 C 34 13 52 11 84 11"
          fill="none"
          strokeWidth="1"
          strokeOpacity="0.8"
          strokeLinecap="round"
        />

        {/* Diagonal central floral leaf pointing inward */}
        <path
          d="M 24 24 C 32 30 40 38 48 48 C 44 42 40 36 36 30 C 42 34 48 40 52 48 C 47 43 42 38 38 34 C 44 38 49 45 52 52 C 48 48 42 44 37 39 C 40 43 45 50 47 55 C 43 50 39 46 34 42 C 30 38 26 32 24 24 Z"
          strokeWidth="0.5"
        />
        {/* Central Lotus / Fleur-de-lis bud */}
        <path
          d="M 28 28 C 34 22 42 24 45 30 C 47 36 39 40 34 37 C 31 34 30 30 28 28 Z"
          strokeWidth="0.5"
        />
        <circle cx="42" cy="42" r="2.2" strokeWidth="0" />
        <circle cx="50" cy="50" r="1.6" strokeWidth="0" />
        <circle cx="58" cy="58" r="1.2" strokeWidth="0" />

        {/* Top Horizontal Branch Flourishes */}
        <path
          d="M 30 14 C 38 10 50 12 58 8 C 66 4 74 12 68 16 C 62 20 54 14 46 18 C 40 21 36 18 30 14 Z"
          strokeWidth="0.5"
        />
        <path
          d="M 60 8 C 68 6 78 6 90 4 C 86 10 82 16 78 18 C 74 20 70 14 66 12 C 63 10 61 9 60 8 Z"
          strokeWidth="0.5"
        />
        {/* Top spiral coil and leaf buds */}
        <path
          d="M 78 4 C 82 2 88 2 92 4 C 94 6 92 10 88 10 C 84 10 82 6 85 4"
          fill="none"
          strokeWidth="1.2"
        />
        <circle cx="70" cy="5" r="1.4" strokeWidth="0" />
        <circle cx="80" cy="4" r="1.2" strokeWidth="0" />
        <circle cx="62" cy="20" r="1.4" strokeWidth="0" />
        <circle cx="51" cy="22" r="1.2" strokeWidth="0" />

        {/* Left Vertical Branch Flourishes (Symmetric to top) */}
        <path
          d="M 14 30 C 10 38 12 50 8 58 C 4 66 12 74 16 68 C 20 62 14 54 18 46 C 21 40 18 36 14 30 Z"
          strokeWidth="0.5"
        />
        <path
          d="M 8 60 C 6 68 6 78 4 90 C 10 86 16 82 18 78 C 20 74 14 70 12 66 C 10 63 9 61 8 60 Z"
          strokeWidth="0.5"
        />
        {/* Left spiral coil and leaf buds */}
        <path
          d="M 4 78 C 2 82 2 88 4 92 C 6 94 10 92 10 88 C 10 84 6 82 4 85"
          fill="none"
          strokeWidth="1.2"
        />
        <circle cx="5" cy="70" r="1.4" strokeWidth="0" />
        <circle cx="4" cy="80" r="1.2" strokeWidth="0" />
        <circle cx="20" cy="62" r="1.4" strokeWidth="0" />
        <circle cx="22" cy="51" r="1.2" strokeWidth="0" />

        {/* Delicate inner filigree spirals */}
        <path
          d="M 20 24 C 24 20 32 20 36 24 C 40 28 36 34 32 34 C 28 34 26 30 28 27 C 30 24 34 25 35 28"
          fill="none"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <path
          d="M 24 20 C 20 24 20 32 24 36 C 28 40 34 36 34 32 C 34 28 30 26 27 28 C 24 30 25 34 28 35"
          fill="none"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
};

interface OrnateCardFrameProps {
  children: React.ReactNode;
  className?: string;
  borderColor?: string;
  flourishColor?: string;
  flourishSize?: number;
}

/**
 * Wraps content in an exquisite ornate frame with filigree flourish in all 4 corners.
 */
export const OrnateCardFrame: React.FC<OrnateCardFrameProps> = ({
  children,
  className = '',
  borderColor = '#D4B98B',
  flourishColor = '#C5A059',
  flourishSize = 56,
}) => {
  return (
    <div
      className={`relative rounded-2xl sm:rounded-3xl border shadow-sm ${className}`}
      style={{ borderColor }}
    >
      {/* Top-Left Corner */}
      <div className="absolute top-1.5 left-1.5 pointer-events-none select-none z-10">
        <OrnateCorner size={flourishSize} color={flourishColor} />
      </div>

      {/* Top-Right Corner (Flipped Horizontally) */}
      <div className="absolute top-1.5 right-1.5 pointer-events-none select-none z-10 scale-x-[-1]">
        <OrnateCorner size={flourishSize} color={flourishColor} />
      </div>

      {/* Bottom-Left Corner (Flipped Vertically) */}
      <div className="absolute bottom-1.5 left-1.5 pointer-events-none select-none z-10 scale-y-[-1]">
        <OrnateCorner size={flourishSize} color={flourishColor} />
      </div>

      {/* Bottom-Right Corner (Flipped Both) */}
      <div className="absolute bottom-1.5 right-1.5 pointer-events-none select-none z-10 -scale-100">
        <OrnateCorner size={flourishSize} color={flourishColor} />
      </div>

      {children}
    </div>
  );
};
