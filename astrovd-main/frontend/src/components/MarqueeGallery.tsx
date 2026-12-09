'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Image from 'next/image';
import { X, ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';
import './marquee-gallery.css';

export type Photo = {
  id: string;
  src: string;
  alt: string;
  caption?: string;
  orientation?: 'portrait' | 'landscape';
};

export interface MarqueeGalleryProps {
  photos?: Photo[];
  speed?: number; // seconds for one full loop, default 90 (or calculated)
  height?: number; // default 280
  gap?: number; // default 16
  pauseOnHover?: boolean; // default true
  secondRow?: boolean; // default false
  className?: string;
}

export const defaultMarqueePhotos: Photo[] = [
  {
    id: 'marq-1',
    src: '/gallery/WhatsApp-Image-2024-02-01-at-2.28.35-PM-1024x768.jpeg',
    alt: 'Dr. Pandit Vishal Dubey receiving the Jyotishacharya National Award of Excellence at the National Astrological Conclave',
    caption: 'Jyotishacharya National Award of Excellence',
    orientation: 'landscape',
  },
  {
    id: 'marq-2',
    src: '/gallery/IMG_2542.jpg',
    alt: 'Dr. Pandit Vishal Dubey presiding over a consecrated Vedic Havan with sacred flame and oblations',
    caption: 'Vedic Maha Yagya & Sacred Flame Oblations',
    orientation: 'landscape',
  },
  {
    id: 'marq-3',
    src: '/gallery/WhatsApp-Image-2024-02-01-at-2.28.36-PM-1-768x1024.jpeg',
    alt: 'Dr. Pandit Vishal Dubey in traditional Vedic attire at the National Astrological Convention',
    caption: 'National Astrological Convention Conclave',
    orientation: 'portrait',
  },
  {
    id: 'marq-4',
    src: '/gallery/WhatsApp-Image-2024-03-07-at-2.31.04-PM-1024x768.jpeg',
    alt: 'Devotees gathering for holy Maha Aarti and Vedic consecration at Dashashwamedh Ghat Varanasi',
    caption: 'Varanasi Ghats Divine Maha Aarti & Sankalp',
    orientation: 'landscape',
  },
  {
    id: 'marq-5',
    src: '/gallery/IMG_2537.jpg',
    alt: 'Dr. Pandit Vishal Dubey discussing planetary transits during live national TV broadcast on ETV Bharat',
    caption: 'Live National Broadcast on ETV Bharat',
    orientation: 'landscape',
  },
  {
    id: 'marq-6',
    src: '/gallery/WhatsApp-Image-2024-02-08-at-8.30.46-PM-768x1024.jpeg',
    alt: 'Dr. Pandit Vishal Dubey conducting an auspicious Vedic ceremony with sacred Kalash and coconut',
    caption: 'Sacred Kalash Sthapana & Vedic Abhishek',
    orientation: 'portrait',
  },
  {
    id: 'marq-7',
    src: '/gallery/WhatsApp-Image-2024-09-30-at-5.31.21-PM-2-1024x682.jpeg',
    alt: 'Grand temple anushthan and sacred Rudrabhishek archana at Sacred Temple corridor sanctum',
    caption: 'Sacred Temple Corridor Anushthan',
    orientation: 'landscape',
  },
  {
    id: 'marq-8',
    src: '/gallery/IMG_2549.jpg',
    alt: 'Dr. Pandit Vishal Dubey providing in-person Janam Kundli and horoscope guidance to devotees',
    caption: 'Personalized Janam Kundli & Dasha Guidance',
    orientation: 'portrait',
  },
  {
    id: 'marq-9',
    src: '/gallery/WhatsApp-Image-2024-02-08-at-3.31.41-PM-2-1024x768.jpeg',
    alt: 'Dr. Pandit Vishal Dubey with learned Acharyas and Vedic scholars at Shree Vidwat Parishad',
    caption: 'Shree Vidwat Parishad Assembly',
    orientation: 'landscape',
  },
  {
    id: 'marq-10',
    src: '/gallery/IMG_2543.jpg',
    alt: 'Navgrah Shanti Havan with initiated Vedic pandits offering pure samidha and cow ghee oblations',
    caption: 'Navgrah Shanti Havan & Samidha Offerings',
    orientation: 'landscape',
  },
  {
    id: 'marq-11',
    src: '/gallery/IMG_2547.jpg',
    alt: 'Dr. Pandit Vishal Dubey applying consecrated bhasma and tilak blessings on devotees at the Yagyashala',
    caption: 'Consecrated Bhasma & Tilak Blessings',
    orientation: 'portrait',
  },
];

export const MarqueeGallery: React.FC<MarqueeGalleryProps> = ({
  photos = defaultMarqueePhotos,
  speed,
  height,
  gap,
  pauseOnHover = true,
  secondRow = false,
  className = '',
}) => {
  // Speed calculation: duration = photos.length * 8s, min 60s, unless speed prop passed
  const calculatedSpeed = useMemo(() => {
    if (typeof speed === 'number' && speed > 0) return speed;
    return Math.max(60, photos.length * 8);
  }, [speed, photos.length]);

  const reverseSpeed = useMemo(() => {
    return Math.round(calculatedSpeed * 1.15);
  }, [calculatedSpeed]);

  // Shuffled / reversed copy for optional second row
  const secondRowPhotos = useMemo(() => {
    if (!secondRow) return [];
    return [...photos].reverse();
  }, [secondRow, photos]);

  const [isTouchPaused, setIsTouchPaused] = useState<boolean>(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const touchTimerRef = useRef<NodeJS.Timeout | null>(null);
  const triggerButtonRef = useRef<HTMLButtonElement | null>(null);
  const lightboxModalRef = useRef<HTMLDivElement | null>(null);

  // Handle pointer down (pause on touch device, resume after 2s)
  const handlePointerDown = () => {
    setIsTouchPaused(true);
    if (touchTimerRef.current) clearTimeout(touchTimerRef.current);
    touchTimerRef.current = setTimeout(() => {
      setIsTouchPaused(false);
    }, 2000);
  };

  useEffect(() => {
    return () => {
      if (touchTimerRef.current) clearTimeout(touchTimerRef.current);
    };
  }, []);

  // Open Lightbox
  const openLightbox = (index: number, e: React.MouseEvent<HTMLButtonElement>) => {
    triggerButtonRef.current = e.currentTarget;
    setLightboxIndex(index);
  };

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
    if (triggerButtonRef.current) {
      setTimeout(() => {
        triggerButtonRef.current?.focus();
      }, 10);
    }
  }, []);

  const nextLightbox = useCallback(() => {
    setLightboxIndex((prev) => (prev !== null ? (prev + 1) % photos.length : 0));
  }, [photos.length]);

  const prevLightbox = useCallback(() => {
    setLightboxIndex((prev) => (prev !== null ? (prev - 1 + photos.length) % photos.length : 0));
  }, [photos.length]);

  // Lightbox keyboard controls & focus trap
  useEffect(() => {
    if (lightboxIndex === null) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeLightbox();
      } else if (e.key === 'ArrowRight') {
        nextLightbox();
      } else if (e.key === 'ArrowLeft') {
        prevLightbox();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    // Focus trap
    const modalEl = lightboxModalRef.current;
    if (modalEl) {
      const focusable = modalEl.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length > 0) focusable[0].focus();
    }

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [lightboxIndex, closeLightbox, nextLightbox, prevLightbox]);

  const activePhoto = lightboxIndex !== null ? photos[lightboxIndex] : null;

  // Custom inline styles for height and gap if passed
  const customVariables: React.CSSProperties = {
    ...(height ? ({ '--marquee-h': `${height}px` } as React.CSSProperties) : {}),
    ...(gap ? ({ '--marquee-gap': `${gap}px` } as React.CSSProperties) : {}),
    ...( { '--marquee-speed': `${calculatedSpeed}s` } as React.CSSProperties),
    ...( { '--marquee-speed-reverse': `${reverseSpeed}s` } as React.CSSProperties),
  };

  const isPaused = lightboxIndex !== null;

  return (
    <section
      className={`marquee-gallery-section ${isPaused ? 'is-paused' : ''} ${isTouchPaused ? 'is-touch-paused' : ''} ${className}`}
      role="region"
      aria-label="Photo gallery, moving"
      style={customVariables}
      onPointerDown={handlePointerDown}
    >
      {/* Edge Fade Mask Container */}
      <div className="marquee-mask-container">
        <div className="marquee-rows-wrapper">
          {/* Row 1: Right to Left (Forward) */}
          <div
            className={`marquee-track marquee-track-forward ${pauseOnHover ? 'pause-on-hover' : ''}`}
            aria-label="Scrolling photos row 1"
          >
            {/* First Set: Interactive */}
            {photos.map((photo, idx) => {
              const orientation = photo.orientation || 'portrait';
              return (
                <button
                  key={`${photo.id}-first`}
                  type="button"
                  onClick={(e) => openLightbox(idx, e)}
                  className={`marquee-tile ${orientation}`}
                  aria-label={`View photo: ${photo.alt}`}
                >
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes="(max-width: 640px) 60vw, 25vw"
                    priority={idx < 4}
                    loading={idx < 4 ? 'eager' : 'lazy'}
                    className="marquee-tile-img"
                    style={{ objectPosition: 'center 25%' }}
                  />

                  {/* Soft bottom gradient overlay on hover */}
                  <div className="marquee-tile-overlay" aria-hidden="true">
                    <p className="marquee-tile-caption">
                      {photo.caption || photo.alt}
                    </p>
                  </div>
                </button>
              );
            })}

            {/* Second Set: Duplicated Clone for Seamless Loop */}
            {photos.map((photo, idx) => {
              const orientation = photo.orientation || 'portrait';
              return (
                <div
                  key={`${photo.id}-clone`}
                  className={`marquee-tile ${orientation}`}
                  aria-hidden="true"
                  tabIndex={-1}
                >
                  <Image
                    src={photo.src}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 60vw, 25vw"
                    loading="lazy"
                    className="marquee-tile-img"
                    style={{ objectPosition: 'center 25%' }}
                  />

                  <div className="marquee-tile-overlay" aria-hidden="true">
                    <p className="marquee-tile-caption">
                      {photo.caption || photo.alt}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Row 2: Optional Left to Right (Reverse) */}
          {secondRow && (
            <div
              className={`marquee-track marquee-track-reverse ${pauseOnHover ? 'pause-on-hover' : ''}`}
              aria-label="Scrolling photos row 2"
            >
              {/* First Set */}
              {secondRowPhotos.map((photo, idx) => {
                const orientation = photo.orientation || 'portrait';
                const originalIndex = photos.findIndex((p) => p.id === photo.id);
                return (
                  <button
                    key={`${photo.id}-row2-first`}
                    type="button"
                    onClick={(e) => openLightbox(originalIndex >= 0 ? originalIndex : 0, e)}
                    className={`marquee-tile ${orientation}`}
                    aria-label={`View photo: ${photo.alt}`}
                  >
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      fill
                      sizes="(max-width: 640px) 60vw, 25vw"
                      loading="lazy"
                      className="marquee-tile-img"
                      style={{ objectPosition: 'center 25%' }}
                    />

                    <div className="marquee-tile-overlay" aria-hidden="true">
                      <p className="marquee-tile-caption">
                        {photo.caption || photo.alt}
                      </p>
                    </div>
                  </button>
                );
              })}

              {/* Second Set: Clone */}
              {secondRowPhotos.map((photo) => {
                const orientation = photo.orientation || 'portrait';
                return (
                  <div
                    key={`${photo.id}-row2-clone`}
                    className={`marquee-tile ${orientation}`}
                    aria-hidden="true"
                    tabIndex={-1}
                  >
                    <Image
                      src={photo.src}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 60vw, 25vw"
                      loading="lazy"
                      className="marquee-tile-img"
                      style={{ objectPosition: 'center 25%' }}
                    />

                    <div className="marquee-tile-overlay" aria-hidden="true">
                      <p className="marquee-tile-caption">
                        {photo.caption || photo.alt}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Accessible Lightbox Modal */}
      {lightboxIndex !== null && activePhoto && (
        <div
          ref={lightboxModalRef}
          role="dialog"
          aria-modal="true"
          aria-label={`Enlarged view: ${activePhoto.caption || activePhoto.alt}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-8"
          style={{ backgroundColor: 'rgba(30, 10, 14, 0.92)', backdropFilter: 'blur(8px)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeLightbox();
          }}
        >
          {/* Top Bar Controls */}
          <div className="absolute top-4 sm:top-6 left-4 sm:left-6 right-4 sm:right-6 flex items-center justify-between text-white z-20 pointer-events-none">
            <div className="px-3.5 py-1.5 rounded-full bg-[#1A060B]/70 border border-[#D9A04A]/30 text-xs sm:text-sm font-semibold tracking-wider text-[#E3B56C] shadow-lg pointer-events-auto">
              {lightboxIndex + 1} / {photos.length}
            </div>

            <button
              type="button"
              onClick={closeLightbox}
              className="p-2.5 rounded-full bg-[#1A060B]/80 hover:bg-[#6E1520] border border-[#D9A04A]/40 text-[#D9A04A] hover:text-white shadow-xl transition-all cursor-pointer pointer-events-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9A04A]"
              aria-label="Close photo viewer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Left Arrow */}
          <button
            type="button"
            onClick={prevLightbox}
            className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 p-3 sm:p-3.5 rounded-full bg-[#1A060B]/80 hover:bg-[#6E1520] border border-[#D9A04A]/40 text-[#D9A04A] hover:text-white shadow-xl transition-all cursor-pointer z-20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9A04A]"
            aria-label="Previous image"
          >
            <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          {/* Right Arrow */}
          <button
            type="button"
            onClick={nextLightbox}
            className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 p-3 sm:p-3.5 rounded-full bg-[#1A060B]/80 hover:bg-[#6E1520] border border-[#D9A04A]/40 text-[#D9A04A] hover:text-white shadow-xl transition-all cursor-pointer z-20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9A04A]"
            aria-label="Next image"
          >
            <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          {/* Centered Image Container */}
          <div className="relative max-w-[90vw] max-h-[85vh] w-auto h-auto flex flex-col items-center justify-center">
            <div className="relative w-auto h-auto max-w-[90vw] max-h-[75vh] rounded-2xl overflow-hidden shadow-2xl border border-[#D9A04A]/30 bg-[#1C080E]">
              <img
                src={activePhoto.src}
                alt={activePhoto.alt}
                className="max-w-[90vw] max-h-[75vh] object-contain rounded-2xl"
              />
            </div>

            {/* Bottom Caption */}
            {activePhoto.caption && (
              <div className="mt-3 text-center max-w-xl px-4">
                <p className="font-serif text-base sm:text-lg font-bold text-white tracking-wide">
                  {activePhoto.caption}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default MarqueeGallery;
