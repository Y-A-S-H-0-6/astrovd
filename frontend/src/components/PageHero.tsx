'use client';

import React from 'react';
import Image from 'next/image';

export interface PageHeroProps {
  /** Eyebrow label above the H1. Multi-part strings separated by " • " wrap only at bullets without leading/trailing bullets. */
  eyebrow: string | string[];
  /** Main page H1 title. */
  title: React.ReactNode;
  /** Supporting description paragraph. */
  description: React.ReactNode;
  /** Desktop hero image path (e.g. "/images/products-banner.webp"). */
  imageDesktop: string;
  /** Optional mobile hero image path (used below 768px when provided). */
  imageMobile?: string;
  /** Optional CSS object-position override (e.g. "35% center" or "right center"). */
  objectPosition?: string;
  /** Visual color theme matching existing page palettes ("light" for Products, "dark" for Services). */
  theme?: 'light' | 'dark';
  /** Optional custom Tailwind classes for the eyebrow label. */
  eyebrowClassName?: string;
  /** Optional decorative bottom element (e.g. curved wave divider). */
  bottomElement?: React.ReactNode;
  /** Hide hero text and use a compact image-only header on mobile (< 768px). */
  hideTextOnMobile?: boolean;
}

export const PageHero: React.FC<PageHeroProps> = ({
  eyebrow,
  title,
  description,
  imageDesktop,
  imageMobile,
  objectPosition,
  theme = 'light',
  eyebrowClassName,
  bottomElement,
  hideTextOnMobile = false,
}) => {
  const eyebrowParts = Array.isArray(eyebrow)
    ? eyebrow
    : eyebrow
        .split('•')
        .map((part) => part.trim())
        .filter(Boolean);

  const isMultiPartEyebrow = eyebrowParts.length > 1;
  const isDark = theme === 'dark';

  const heroStyle: React.CSSProperties = objectPosition
    ? ({
        '--hero-obj-pos-laptop': objectPosition,
        '--hero-obj-pos-desktop': objectPosition,
      } as React.CSSProperties)
    : {};

  return (
    <section
      style={heroStyle}
      className={`astro-page-hero ${isDark ? 'astro-page-hero--dark' : ''} ${
        imageMobile ? 'astro-page-hero--has-mobile' : ''
      } ${hideTextOnMobile ? 'max-md:!min-h-[210px] max-md:!h-[210px] max-md:!pt-0 max-md:!pb-0' : ''}`}
    >
      {/* Layer 3 (on mobile: stacked first; on md+: z-index 2 text column) */}
      <div className={`astro-page-hero__content ${hideTextOnMobile ? 'hidden md:block' : ''}`}>
        <div
          className={`astro-page-hero__eyebrow ${
            eyebrowClassName || (isDark ? 'text-[#D8B28A] drop-shadow-sm' : 'text-[#C95E00]')
          }`}
        >
          <div
            className={`astro-page-hero__eyebrow-track ${
              isMultiPartEyebrow ? 'astro-page-hero__eyebrow-track--multi' : ''
            }`}
          >
            {eyebrowParts.map((part, idx) => (
              <span
                key={`${part}-${idx}`}
                className={`astro-page-hero__eyebrow-part ${
                  isMultiPartEyebrow ? 'astro-page-hero__eyebrow-part--bulleted' : ''
                }`}
              >
                {part}
              </span>
            ))}
          </div>
        </div>

        <h1
          className={`astro-page-hero__title font-serif ${
            isDark ? 'text-[#FFFDFB] drop-shadow-md' : 'text-[#7A1F3D]'
          }`}
        >
          {title}
        </h1>

        <p
          className={`astro-page-hero__desc ${
            isDark ? 'text-[#D7C4BD] drop-shadow-sm font-normal' : 'text-[#5A2B33] font-medium'
          }`}
        >
          {description}
        </p>
      </div>

      {/* Layer 1 & 2 (on mobile: 220px image band below text with soft top fade; on md+: full-bleed z-0 + z-1 gradient) */}
      <div className="astro-page-hero__media">
        <Image
          src={imageDesktop}
          alt=""
          role="presentation"
          fill
          priority
          sizes="100vw"
          quality={100}
          unoptimized
          className="astro-page-hero__img-desktop"
        />
        {imageMobile && (
          <Image
            src={imageMobile}
            alt=""
            role="presentation"
            fill
            priority
            sizes="100vw"
            quality={100}
            unoptimized
            className="astro-page-hero__img-mobile"
          />
        )}
        <div className="astro-page-hero__gradient" aria-hidden="true" />
      </div>

      {bottomElement}
    </section>
  );
};
