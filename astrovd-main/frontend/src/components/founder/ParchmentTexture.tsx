'use client';

import React from 'react';

export const ParchmentTexture: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={`absolute inset-0 pointer-events-none select-none overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {/* =====================================================================
          1. BASE AGED PARCHMENT CSS GRADIENTS:
          - Centre: #FCEDDC
          - Left side: #FCE2C2
          - Bottom-right corner: #F2D2B6
          - Bottom-left corner: #FCE2C2 to #F2D2B6
          ===================================================================== */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(ellipse at 50% 48%, #FCEDDC 0%, #FCE7D0 50%, #F5DEC4 80%, #ECCBB0 100%)
          `,
        }}
      />

      {/* 2. Asymmetric Corner Shading: Left side #FCE2C2, bottom-right #F2D2B6, bottom-left #F2D2B6 */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            linear-gradient(90deg, rgba(252, 226, 194, 0.7) 0%, transparent 40%),
            radial-gradient(ellipse at 100% 100%, #F2D2B6 0%, transparent 50%),
            radial-gradient(ellipse at 0% 100%, #F2D2B6 0%, rgba(252, 226, 194, 0.4) 35%, transparent 60%)
          `,
        }}
      />

      {/* 3. Soft Radial Lighter Area behind the paragraph (Right column at ~65% X, 38% Y) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 65% 38%, rgba(255, 250, 242, 0.65) 0%, rgba(252, 237, 220, 0) 55%)',
        }}
      />

      {/* 4. Very faint blotchy stains (3-4 large radial gradients at 4-6% opacity in #E8C9A0) */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(circle at 18% 28%, rgba(232, 201, 160, 0.05) 0%, rgba(232, 201, 160, 0.04) 40%, transparent 70%),
            radial-gradient(circle at 82% 22%, rgba(232, 201, 160, 0.06) 0%, rgba(232, 201, 160, 0.03) 45%, transparent 75%),
            radial-gradient(circle at 35% 82%, rgba(232, 201, 160, 0.05) 0%, rgba(232, 201, 160, 0.03) 38%, transparent 68%),
            radial-gradient(circle at 74% 78%, rgba(232, 201, 160, 0.06) 0%, rgba(232, 201, 160, 0.04) 42%, transparent 72%)
          `,
        }}
      />

      {/* =====================================================================
          5. HAIRLINE CRACK / FIBRE LINES (SVG feTurbulence baseFrequency .7,
             feDisplacement scale 2, stroke-only look, opacity .05-.07, mix-blend multiply)
          ===================================================================== */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        style={{
          opacity: 0.06,
          mixBlendMode: 'multiply',
        }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id="parchment-hairline-fiber" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.7"
            numOctaves="3"
            result="noise"
            stitchTiles="stitch"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="2"
            xChannelSelector="R"
            yChannelSelector="G"
            result="displaced"
          />
          {/* Stroke-only hairline look */}
          <feConvolveMatrix
            order="3"
            kernelMatrix="1 -1 1 -1 0 -1 1 -1 1"
            divisor="1"
            in="noise"
            result="crackFibers"
          />
          <feColorMatrix
            type="matrix"
            values="0.4 0 0 0 0.45
                    0 0.35 0 0 0.38
                    0 0 0.28 0 0.28
                    0 0 0 1 0"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#parchment-hairline-fiber)" fill="#8A5A2B" />
      </svg>
    </div>
  );
};
