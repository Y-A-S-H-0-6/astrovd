'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, X, Maximize2 } from 'lucide-react';
import './coverflow-gallery.css';

export type Photo = {
  id: string;
  src: string;
  alt: string;
  title?: string;
  cutout?: string;
};

export interface CoverflowGalleryProps {
  photos?: Photo[];
  autoplay?: boolean;
  interval?: number;
  cardWidth?: number;
  cardHeight?: number;
  className?: string;
}

export const defaultCoverflowPhotos: Photo[] = [
  {
    id: 'cov-1',
    src: '/gallery/WhatsApp-Image-2024-02-01-at-2.28.35-PM-1024x768.jpeg',
    alt: 'Dr. Pandit Vishal Dubey receiving the Jyotishacharya National Award of Excellence',
    title: 'National Jyotish Award of Excellence',
  },
  {
    id: 'cov-2',
    src: '/gallery/sacred-havan-single.jpg',
    alt: 'Dr. Pandit Vishal Dubey presiding over a consecrated Vedic Havan with sacred flame',
    title: 'Consecrated Vedic Maha Yagya',
  },
  {
    id: 'cov-3',
    src: '/gallery/WhatsApp-Image-2024-02-01-at-2.28.36-PM-1-768x1024.jpeg',
    alt: 'Dr. Pandit Vishal Dubey in traditional Vedic attire at the National Astrological Convention',
    title: 'National Astrological Convention Conclave',
  },
  {
    id: 'cov-4',
    src: '/gallery/WhatsApp-Image-2024-03-07-at-2.31.04-PM-1024x768.jpeg',
    alt: 'Dr. Pandit Vishal Dubey conducting sacred Griha Puja, peace mantras, and family havan',
    title: 'Sacred Griha Puja & Havan',
  },
  {
    id: 'cov-5',
    src: '/gallery/WhatsApp-Image-2024-03-07-at-2.30.56-PM-1-1024x568.jpeg',
    alt: 'Dr. Pandit Vishal Dubey discussing planetary transits on ETV Bharat',
    title: 'National Television Discourses',
  },
  {
    id: 'cov-6',
    src: '/gallery/WhatsApp-Image-2024-02-08-at-8.30.46-PM-768x1024.jpeg',
    alt: 'Auspicious Vedic ceremony with sacred Kalash and coconut',
    title: 'Sacred Kalash Sthapana Ceremony',
  },
  {
    id: 'cov-7',
    src: '/gallery/WhatsApp-Image-2024-09-30-at-5.31.21-PM-2-1024x682.jpeg',
    alt: 'Dr. Pandit Vishal Dubey receiving Doctor of Astrological Philosophy PhD degree at convocation ceremony',
    title: 'PhD Convocation & Honors',
  },
  {
    id: 'cov-8',
    src: '/gallery/vastu-consultation-single.jpg',
    alt: 'Dr. Pandit Vishal Dubey performing on-site Vastu energy scan and architectural consultation',
    title: 'On-Site Vastu Consultation',
  },
  {
    id: 'cov-9',
    src: '/gallery/WhatsApp-Image-2024-02-08-at-3.31.41-PM-2-1024x768.jpeg',
    alt: 'Learned Acharyas and Vedic scholars at Shree Vidwat Parishad',
    title: 'Shree Vidwat Parishad Assembly',
  },
];

export const CoverflowGallery: React.FC<CoverflowGalleryProps> = ({
  photos = defaultCoverflowPhotos,
  autoplay = true,
  interval = 2800,
  cardWidth: customCardWidth,
  cardHeight: customCardHeight,
  className = '',
}) => {
  const n = photos.length;
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isVisible, setIsVisible] = useState<boolean>(true);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Responsive dimensions
  const [windowWidth, setWindowWidth] = useState<number>(1200);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    if (typeof window !== 'undefined') {
      setWindowWidth(window.innerWidth);
      window.addEventListener('resize', handleResize);
    }
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isMobile = windowWidth < 640;
  const isTablet = windowWidth >= 640 && windowWidth < 1024;

  const cardWidth = useMemo(() => {
    if (customCardWidth) return customCardWidth;
    if (isMobile) return 300;
    if (isTablet) return 400;
    return 520;
  }, [customCardWidth, isMobile, isTablet]);

  const cardHeight = useMemo(() => {
    if (customCardHeight) return customCardHeight;
    if (isMobile) return 215;
    if (isTablet) return 280;
    return 360;
  }, [customCardHeight, isMobile, isTablet]);

  // Stage height = cardHeight + 80px (optimized for larger cards with balanced vertical spacing)
  const stageHeight = cardHeight + 80;

  // Reduced motion preference
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      setPrefersReducedMotion(mediaQuery.matches);
      const listener = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
      mediaQuery.addEventListener('change', listener);
      return () => mediaQuery.removeEventListener('change', listener);
    }
  }, []);

  // IntersectionObserver to pause when completely off-screen
  const containerRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof window === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) {
          setIsVisible(entries[0].isIntersecting);
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(el);

    const handleVisibilityChange = () => {
      setIsVisible(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Step movement helper with wrap-around
  const goToNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % n);
  }, [n]);

  const goToPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + n) % n);
  }, [n]);

  // Continuous Auto-Scroll timer (advances smoothly every interval, resets on manual change)
  useEffect(() => {
    if (!autoplay || n <= 1 || prefersReducedMotion) return;
    if (isDragging || lightboxIndex !== null || !isVisible) return;

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % n);
    }, interval);

    return () => clearInterval(timer);
  }, [autoplay, interval, n, activeIndex, prefersReducedMotion, isDragging, lightboxIndex, isVisible]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goToNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goToPrev();
    }
  };

  // Drag / swipe handling with velocity flick
  const dragStartXRef = useRef<number>(0);
  const dragStartTimeRef = useRef<number>(0);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (lightboxIndex !== null) return;
    setIsDragging(true);
    dragStartXRef.current = e.clientX;
    dragStartTimeRef.current = performance.now();
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setIsDragging(false);

    const deltaX = e.clientX - dragStartXRef.current;
    const duration = performance.now() - dragStartTimeRef.current;
    const velocity = Math.abs(deltaX) / Math.max(1, duration); // px per ms

    // Velocity flick or threshold > 60px
    if (Math.abs(deltaX) > 60 || velocity > 0.6) {
      const steps = velocity > 1.2 ? 2 : 1;
      if (deltaX < 0) {
        // Dragged left -> move forward
        setActiveIndex((prev) => (prev + steps) % n);
      } else {
        // Dragged right -> move backward
        setActiveIndex((prev) => (prev - steps + n) % n);
      }
    }
  };

  // Shortest signed distance in a loop
  const getOffset = useCallback(
    (index: number) => {
      let diff = index - activeIndex;
      while (diff > n / 2) diff -= n;
      while (diff < -n / 2) diff += n;
      return diff;
    },
    [activeIndex, n]
  );

  // Card click handler
  const handleCardClick = (index: number) => {
    const o = getOffset(index);
    if (o === 0) {
      // Clicking active card opens lightbox
      setLightboxIndex(index);
    } else {
      // Clicking side card makes it active
      setActiveIndex(index);
    }
  };

  // Lightbox close & controls
  const closeLightbox = () => {
    setLightboxIndex(null);
  };

  const nextLightbox = () => {
    setLightboxIndex((prev) => (prev !== null ? (prev + 1) % n : null));
  };

  const prevLightbox = () => {
    setLightboxIndex((prev) => (prev !== null ? (prev - 1 + n) % n : null));
  };

  const activePhoto = photos[activeIndex];
  const lightboxPhoto = lightboxIndex !== null ? photos[lightboxIndex] : null;

  return (
    <section
      ref={containerRef}
      className={`coverflow-wrapper ${className}`}
      role="region"
      aria-roledescription="carousel"
      aria-label="Photo gallery"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      {/* Visually hidden screen reader announcement */}
      <div className="sr-only" aria-live="polite">
        Photo {activeIndex + 1} of {n}: {activePhoto?.title || activePhoto?.alt}
      </div>

      {/* 3D Stage */}
      <div
        className={`coverflow-stage ${isDragging ? 'is-dragging' : ''}`}
        style={{ height: `${stageHeight}px` }}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {photos.map((photo, idx) => {
          const o = getOffset(idx);
          const absO = Math.abs(o);
          const isActive = o === 0;

          // Responsive transform factors
          const txFactor = isMobile ? 0.60 : isTablet ? 0.68 : 0.72;
          const rotationDeg = isMobile ? 10 : 16;
          const maxVisibleOffset = isMobile ? 1 : isTablet ? 2 : 3;

          const isVisibleCard = absO <= maxVisibleOffset;

          // Transform calculation
          const translateX = o * txFactor * cardWidth;
          const translateZ = -absO * 130;
          const rotateY = o * -rotationDeg;
          const scale = 1 - absO * 0.12;

          const transformStyle = `translate(-50%, -50%) translateX(${translateX}px) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`;
          const zIndex = 100 - absO * 10;

          // Opacity & filter
          let opacity = 0;
          let filter = 'none';

          if (isVisibleCard) {
            if (isActive) {
              opacity = 1;
              filter = 'none';
            } else if (absO === 1) {
              opacity = 0.65;
              filter = 'saturate(0.8) brightness(0.95)';
            } else if (absO === 2) {
              opacity = 0.4;
              filter = 'saturate(0.8) brightness(0.95)';
            } else {
              opacity = 0.2;
              filter = 'saturate(0.8) brightness(0.95)';
            }
          }

          return (
            <button
              key={photo.id}
              type="button"
              onClick={() => handleCardClick(idx)}
              className={`coverflow-card ${isActive ? 'is-active' : ''}`}
              aria-label={photo.alt}
              aria-current={isActive ? 'true' : undefined}
              aria-hidden={!isVisibleCard}
              tabIndex={isVisibleCard ? 0 : -1}
              style={{
                width: `${cardWidth}px`,
                height: `${cardHeight}px`,
                transform: transformStyle,
                zIndex,
                opacity,
                filter,
                pointerEvents: isVisibleCard ? 'auto' : 'none',
              }}
            >
              {/* Inner container with rounded border and shadow */}
              <div className="coverflow-card-inner">
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes={`${cardWidth}px`}
                  priority={idx < 3}
                  loading={idx < 3 ? 'eager' : 'lazy'}
                  className="object-cover"
                  style={{ objectPosition: 'center 25%' }}
                />

                {/* Subtle View Hint on Active Card */}
                {isActive && (
                  <div className="absolute bottom-2.5 right-2.5 z-20 px-2 py-1 rounded-full bg-black/60 text-[#F5C252] backdrop-blur-xs text-[10px] font-semibold flex items-center gap-1 opacity-90 shadow-sm pointer-events-none">
                    <Maximize2 className="w-3 h-3" />
                    <span>View</span>
                  </div>
                )}
              </div>

              {/* Pop-Out Cutout (Only when cutout is provided and card is active) */}
              {photo.cutout && isActive && (
                <div
                  className="coverflow-cutout pop-enter"
                  style={{
                    bottom: 0,
                    top: '-18%', // Rises about 18% above the card's top edge
                  }}
                  aria-hidden="true"
                >
                  <img
                    src={photo.cutout}
                    alt=""
                    className="w-full h-full object-contain pointer-events-none select-none"
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Below Center Card: 2 Round Arrow Buttons */}
      <div className="coverflow-controls">
        <button
          type="button"
          onClick={goToPrev}
          className="coverflow-btn"
          aria-label="Previous photo"
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
        </button>

        <button
          type="button"
          onClick={goToNext}
          className="coverflow-btn"
          aria-label="Next photo"
        >
          <ChevronRight className="w-5 h-5 stroke-[2.2]" />
        </button>
      </div>

      {/* Accessible Lightbox Modal */}
      {lightboxIndex !== null && lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Enlarged view: ${lightboxPhoto.title || lightboxPhoto.alt}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-8"
          style={{ backgroundColor: 'rgba(30, 10, 14, 0.92)', backdropFilter: 'blur(8px)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeLightbox();
          }}
        >
          {/* Top Bar Controls */}
          <div className="absolute top-4 sm:top-6 left-4 sm:left-6 right-4 sm:right-6 flex items-center justify-between text-white z-20 pointer-events-none">
            <div className="px-3.5 py-1.5 rounded-full bg-[#1A060B]/70 border border-[#D9A04A]/30 text-xs sm:text-sm font-semibold tracking-wider text-[#E3B56C] shadow-lg pointer-events-auto">
              {lightboxIndex + 1} / {n}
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
                src={lightboxPhoto.src}
                alt={lightboxPhoto.alt}
                className="max-w-[90vw] max-h-[75vh] object-contain rounded-2xl"
              />
            </div>

            {/* Bottom Caption */}
            {lightboxPhoto.title && (
              <div className="mt-3 text-center max-w-xl px-4">
                <p className="font-serif text-base sm:text-lg font-bold text-white tracking-wide">
                  {lightboxPhoto.title}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default CoverflowGallery;
