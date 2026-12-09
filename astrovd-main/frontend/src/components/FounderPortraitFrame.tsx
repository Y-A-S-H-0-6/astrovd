'use client';

import React, { useId } from 'react';
import './FounderPortraitFrame.css';

interface FounderPortraitFrameProps {
  image?: string;
  alt?: string;
  className?: string;
  designationText?: string;
  priority?: boolean;
}

const FounderPortraitFrame: React.FC<FounderPortraitFrameProps> = ({
  image = '/guruji-in-frame.png',
  alt = 'Dr. Pandit Vishal Dubey',
  className = '',
}) => {
  const uniqueId = useId().replace(/:/g, '');

  // Traditional Multi-Cusped Architectural Temple Arch Silhouette (Outer frame contour)
  const framePath = `
    M 220 36
    C 198 50, 180 64, 170 82
    C 152 93, 128 116, 115 146
    C 94 180, 50 196, 38 228
    L 38 620
    Q 38 628 46 628
    L 394 628
    Q 402 628 402 620
    L 402 228
    C 390 196, 346 180, 325 146
    C 312 116, 288 93, 270 82
    C 260 64, 242 50, 220 36
    Z
  `;

  // Inner image clipping shape (precise offset inside the outer arch)
  const imagePath = `
    M 220 45
    C 199 58, 182 71, 173 88
    C 156 99, 134 121, 122 149
    C 103 181, 60 196, 48 226
    L 48 618
    Q 48 622 54 622
    L 386 622
    Q 392 622 392 618
    L 392 226
    C 380 196, 337 181, 318 149
    C 306 121, 284 99, 267 88
    C 258 71, 241 58, 220 45
    Z
  `;

  return (
    <div className={`founder-frame-wrapper ${className}`}>
      <svg
        className="founder-portrait-svg"
        viewBox="0 0 440 680"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={alt}
      >
        <defs>
          {/* Clip photograph to traditional temple arch */}
          <clipPath id={`${uniqueId}-portrait-clip`}>
            <path d={imagePath} />
          </clipPath>

          {/* Soft architectural depth shadow */}
          <filter
            id={`${uniqueId}-frame-shadow`}
            x="-15%"
            y="-10%"
            width="130%"
            height="130%"
          >
            <feGaussianBlur in="SourceAlpha" stdDeviation="6" />
            <feOffset dx="0" dy="5" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.14" />
            </feComponentTransfer>
            <feMerge>
              <feMergeNode />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Antique Gold Gradient for Frames */}
          <linearGradient
            id={`${uniqueId}-gold-outer`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#E8C18B" />
            <stop offset="35%" stopColor="#C9944B" />
            <stop offset="70%" stopColor="#B77A2C" />
            <stop offset="100%" stopColor="#D8AC68" />
          </linearGradient>

          {/* Subtle Warm Inner Frame Fill */}
          <linearGradient
            id={`${uniqueId}-card-bg`}
            x1="0%"
            y1="0%"
            x2="0%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#FFF9F1" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#F9EFE2" stopOpacity="0.9" />
          </linearGradient>
        </defs>

        {/* Outer Card Enclosure with Rounded Corners */}
        <rect
          x="18"
          y="14"
          width="404"
          height="628"
          rx="18"
          fill="url(#${uniqueId}-card-bg)"
          stroke="#DDB77F"
          strokeWidth="1.2"
        />

        {/* Inner Card Inset Accent Line */}
        <rect
          x="23"
          y="19"
          width="394"
          height="618"
          rx="14"
          fill="none"
          stroke="#EBD6B9"
          strokeWidth="0.8"
          strokeDasharray="4 3"
        />

        {/* Architectural Arch Silhouette Shadow */}
        <path
          d={framePath}
          fill="#4B291B"
          opacity="0.1"
          filter={`url(#${uniqueId}-frame-shadow)`}
        />

        {/* Founder Photograph clipped inside the temple arch */}
        <image
          href={image}
          x="30"
          y="28"
          width="380"
          height="600"
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${uniqueId}-portrait-clip)`}
        />

        {/* Outer Gold Arch Border */}
        <path
          d={framePath}
          fill="none"
          stroke={`url(#${uniqueId}-gold-outer)`}
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Inner Delicate Gold Arch Border */}
        <path
          d={imagePath}
          fill="none"
          stroke="#F2D6A7"
          strokeWidth="1.2"
          opacity="0.9"
        />

        {/* Traditional Apex Crown Finial Detail */}
        <path
          d="M 206 48 Q 220 32 234 48"
          fill="none"
          stroke="#E8C18B"
          strokeWidth="1"
          opacity="0.8"
        />

      </svg>
    </div>
  );
};

export default FounderPortraitFrame;
export { FounderPortraitFrame };
