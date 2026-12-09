import React from 'react';

export interface CornerOrnamentProps {
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Reusable corner filigree ornament inline SVG in warm heritage gold (#A8742F by default).
 */
export const CornerOrnament: React.FC<CornerOrnamentProps> = ({
  className = '',
  style,
}) => {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`text-[#A8742F] ${className}`.trim()}
      style={style}
    >
      <path d="M4 60V22c0-9 7-16 16-16h38" />
      <path d="M10 54V24c0-7 6-12 13-12h31" opacity=".55" />
      <path d="M14 14c8 0 12 5 12 10s-5 8-9 6-3-7 1-7" />
      <path d="M30 8c4 3 8 3 12 0M8 30c3 4 3 8 0 12" />
      <path d="M30 14c5-1 9 1 11 5-5 1-9-1-11-5Z" fill="currentColor" opacity=".35" />
      <path d="M14 30c-1 5 1 9 5 11 1-5-1-9-5-11Z" fill="currentColor" opacity=".35" />
      <circle cx="14" cy="14" r="1.8" fill="currentColor" />
    </svg>
  );
};
