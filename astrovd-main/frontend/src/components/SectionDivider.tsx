'use client';

import React from 'react';

interface SectionDividerProps {
  className?: string;
  bg?: string;
}

export const SectionDivider: React.FC<SectionDividerProps> = ({ className = '', bg }) => {
  return (
    <div
      className={`w-full flex items-center justify-center py-1 sm:py-2 px-4 overflow-hidden pointer-events-none select-none relative z-20 ${className}`}
      style={{
        background: bg || 'transparent',
      }}
    >
      <img
        src="/ornaments/section_divider.png"
        alt="Sacred Vedic Section Divider"
        className="w-full max-w-[280px] sm:max-w-[380px] md:max-w-[460px] h-auto object-contain"
        style={{
          filter:
            'brightness(0.55) contrast(1.4) saturate(2.2) drop-shadow(0 1px 2px rgba(110, 30, 20, 0.22))',
        }}
      />
    </div>
  );
};
