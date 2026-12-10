'use client';

import React from 'react';

/**
 * Thin gold line with a centred diamond:
 * - Position: y=720, spanning x 750 to 1600; diamond centred at (1181, 720).
 * - 1.5px line with horizontal gradient: transparent, #BB8045 from about 8% to 92%, then transparent.
 * - Gap of about 20px each side of the diamond.
 * - Diamond: hollow rotated square (about 14px), 1.5px stroke #BB8045.
 */
export const ThinDiamondDivider: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={`w-full flex items-center justify-center gap-[10px] sm:gap-[14px] select-none pointer-events-none ${className}`}
      aria-hidden="true"
    >
      {/* Left 1.5px line: transparent -> #BB8045 from ~8% to 100% of left half */}
      <span
        className="flex-1 h-[1.5px]"
        style={{
          background: 'linear-gradient(to right, transparent 0%, #BB8045 16%, #BB8045 100%)',
        }}
      />

      {/* Hollow rotated square (10px), 1.5px stroke #BB8045 */}
      <span
        className="w-[10px] h-[10px] rotate-45 border-[1.5px] border-[#BB8045] bg-transparent shrink-0"
        style={{ boxSizing: 'border-box' }}
      />

      {/* Right 1.5px line: #BB8045 -> transparent from 0% to ~92% of right half */}
      <span
        className="flex-1 h-[1.5px]"
        style={{
          background: 'linear-gradient(to left, transparent 0%, #BB8045 16%, #BB8045 100%)',
        }}
      />
    </div>
  );
};
