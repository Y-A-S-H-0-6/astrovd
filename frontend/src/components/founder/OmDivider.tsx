'use client';

import React from 'react';

/**
 * Sacred Vedic Divine Divider:
 * Features prominent tapered golden lines on both ends flanking the sacred golden ॐ (Om)
 * emblem with its radiant 12-rayed Vedic Surya halo and traditional diamond-and-bead accents.
 */
export const OmDivider: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={`w-full max-w-[460px] flex items-center justify-start gap-2.5 sm:gap-3.5 select-none pointer-events-none ${className}`}
      aria-hidden="true"
    >
      {/* Left Golden Line */}
      <span
        className="flex-1 h-[1.5px] min-w-[50px] rounded-full"
        style={{
          background: 'linear-gradient(to right, transparent 0%, #BB8045 15%, #BB8045 100%)',
        }}
      />

      {/* Left Accent Beads & Diamond */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="w-1 h-1 rounded-full bg-[#B07A32]" />
        <span className="w-2 h-2 rotate-45 border-[1.2px] border-[#B07A32] bg-transparent" />
        <span className="w-1.5 h-1.5 rounded-full bg-[#B07A32]" />
      </div>

      {/* Center Sacred Golden ॐ with 12-Rayed Vedic Surya Halo */}
      <div className="relative flex items-center justify-center shrink-0 w-8 h-8">
        <svg
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-8 h-8 overflow-visible"
        >
          <defs>
            <linearGradient id="om-divider-gold-text" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFF2D6" />
              <stop offset="45%" stopColor="#F5C252" />
              <stop offset="100%" stopColor="#B37C22" />
            </linearGradient>
            <radialGradient id="om-divider-gold-aura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FDE7BD" stopOpacity="0.5" />
              <stop offset="70%" stopColor="#E7BA6D" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#BF8837" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Aura */}
          <circle cx="16" cy="16" r="14" fill="url(#om-divider-gold-aura)" />

          {/* 12 Radiant Vedic Rays (Representing the 12 Rashis / Solar Houses) */}
          <line x1="16" y1="3" x2="16" y2="1" stroke="#C89238" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
          <line x1="22.5" y1="4.7" x2="23.9" y2="3.3" stroke="#C89238" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
          <line x1="27.3" y1="9.5" x2="29.2" y2="8.6" stroke="#C89238" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
          <line x1="29" y1="16" x2="31" y2="16" stroke="#C89238" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
          <line x1="27.3" y1="22.5" x2="29.2" y2="23.4" stroke="#C89238" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
          <line x1="22.5" y1="27.3" x2="23.9" y2="28.7" stroke="#C89238" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
          <line x1="16" y1="29" x2="16" y2="31" stroke="#C89238" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
          <line x1="9.5" y1="27.3" x2="8.1" y2="28.7" stroke="#C89238" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
          <line x1="4.7" y1="22.5" x2="2.8" y2="23.4" stroke="#C89238" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
          <line x1="3" y1="16" x2="1" y2="16" stroke="#C89238" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
          <line x1="4.7" y1="9.5" x2="2.8" y2="8.6" stroke="#C89238" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
          <line x1="9.5" y1="4.7" x2="8.1" y2="3.3" stroke="#C89238" strokeWidth="1" strokeLinecap="round" opacity="0.85" />

          {/* Delicate inner solar ring */}
          <circle cx="16" cy="16" r="11" stroke="#D9A04A" strokeWidth="0.8" strokeDasharray="1.5 2" fill="none" opacity="0.75" />

          {/* Sacred Devanagari ॐ Glyph */}
          <text
            x="16"
            y="21.5"
            textAnchor="middle"
            fill="url(#om-divider-gold-text)"
            stroke="#8E5B1D"
            strokeWidth="0.35"
            style={{
              fontFamily: "'Nirmala UI', 'Mangal', 'Noto Serif Devanagari', 'Kohinoor Devanagari', Georgia, serif",
              fontSize: '17px',
              fontWeight: 700,
              userSelect: 'none',
            }}
          >
            ॐ
          </text>
        </svg>
      </div>

      {/* Right Accent Beads & Diamond */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="w-1.5 h-1.5 rounded-full bg-[#B07A32]" />
        <span className="w-2 h-2 rotate-45 border-[1.2px] border-[#B07A32] bg-transparent" />
        <span className="w-1 h-1 rounded-full bg-[#B07A32]" />
      </div>

      {/* Right Golden Line */}
      <span
        className="flex-1 h-[1.5px] min-w-[50px] rounded-full"
        style={{
          background: 'linear-gradient(to left, transparent 0%, #BB8045 15%, #BB8045 100%)',
        }}
      />
    </div>
  );
};
