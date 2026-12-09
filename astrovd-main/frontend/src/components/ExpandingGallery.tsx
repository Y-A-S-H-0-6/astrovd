'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { X, ChevronLeft, ChevronRight, Maximize2, ArrowUpRight } from 'lucide-react';
import './expanding-gallery.css';

export type Item = {
  id: string;
  src: string;
  alt: string;
  title: string;
  subtitle?: string;
  objectPosition?: string;
};

export interface ExpandingGalleryProps {
  items?: Item[];
  defaultActive?: number;
  height?: number;
  autoplay?: boolean;
  className?: string;
}

export const defaultExpandingItems: Item[] = [
  {
    id: 'exp-1',
    src: '/gallery/WhatsApp-Image-2024-02-01-at-2.28.35-PM-1024x768.jpeg',
    alt: 'Dr. Pandit Vishal Dubey receiving the Jyotishacharya National Award of Excellence at the National Astrological Conclave',
    title: 'National Jyotish Award',
    subtitle: 'Conferred with gold medal and national honours for lifelong dedication to Vedic Astrology',
    objectPosition: 'center 20%',
  },
  {
    id: 'exp-2',
    src: '/gallery/sacred-havan-single.jpg',
    alt: 'Dr. Pandit Vishal Dubey presiding over a consecrated Vedic Havan with sacred flame and oblations',
    title: 'Sacred Vedic Maha Havan',
    subtitle: 'Consecrated Vedic havans performed with authentic samidha and time-honoured mantras',
    objectPosition: 'center 40%',
  },
  {
    id: 'exp-3',
    src: '/gallery/WhatsApp-Image-2024-03-07-at-2.31.04-PM-1024x768.jpeg',
    alt: 'Dr. Pandit Vishal Dubey conducting sacred Griha Puja, peace mantras, and family havan',
    title: 'Sacred Griha Puja & Havan',
    subtitle: 'Consecrated home puja, planetary peace rituals, and family prosperity sankalp',
    objectPosition: 'center 35%',
  },
  {
    id: 'exp-4',
    src: '/gallery/WhatsApp-Image-2024-03-07-at-2.30.56-PM-1-1024x568.jpeg',
    alt: 'Dr. Pandit Vishal Dubey discussing planetary transits during live national TV broadcast on ETV Bharat',
    title: 'National Television Discourses',
    subtitle: 'Live astrological discussions, transit predictions, and remedial guidance on national news channels',
    objectPosition: 'center 25%',
  },
  {
    id: 'exp-5',
    src: '/gallery/WhatsApp-Image-2024-09-30-at-5.31.21-PM-2-1024x682.jpeg',
    alt: 'Dr. Pandit Vishal Dubey receiving Doctor of Astrological Philosophy PhD degree at convocation ceremony',
    title: 'PhD Convocation & Honors',
    subtitle: 'Conferred with Doctor of Astrological Philosophy (PhD) and prestigious academic citations',
    objectPosition: 'center 30%',
  },
  {
    id: 'exp-6',
    src: '/gallery/vastu-consultation-single.jpg',
    alt: 'Dr. Pandit Vishal Dubey performing on-site Vastu energy scan and architectural consultation',
    title: 'On-Site Vastu Consultation',
    subtitle: 'Comprehensive spatial energy auditing, structural alignment, and astro-vastu remedies',
    objectPosition: 'center 20%',
  },
  {
    id: 'exp-7',
    src: '/gallery/WhatsApp-Image-2024-02-08-at-3.31.41-PM-2-1024x768.jpeg',
    alt: 'Dr. Pandit Vishal Dubey with learned Acharyas and Vedic scholars at Shree Vidwat Parishad',
    title: 'Vedic Vidwat Parishad Conclave',
    subtitle: 'Collaborating with revered scholars and spiritual mentors across sacred Varanasi',
    objectPosition: 'center 25%',
  },
];

export const ExpandingGallery: React.FC<ExpandingGalleryProps> = ({
  items = defaultExpandingItems,
  defaultActive = 0,
  height,
  autoplay = true,
  className = '',
}) => {
  const [activeIndex, setActiveIndex] = useState<number>(() => {
    if (defaultActive >= 0 && defaultActive < items.length) return defaultActive;
    return 0;
  });

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isFocused, setIsFocused] = useState<boolean>(false);

  // Intent timer for mouseenter on desktop (80ms debounce so rapid hover doesn't flicker)
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const stripRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lightboxModalRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Helper to safely activate strip
  const activateStrip = useCallback((index: number) => {
    setActiveIndex(index);
  }, []);

  // Handle Mouse Enter with 80ms intent delay
  const handleMouseEnter = (index: number) => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    // Only apply intent delay on desktop (window width >= 1024)
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      hoverTimeoutRef.current = setTimeout(() => {
        activateStrip(index);
      }, 80);
    }
  };

  const handleMouseLeave = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
  };

  // Handle Strip Click: If already active, open lightbox; otherwise activate strip
  const handleStripClick = (index: number) => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }

    if (activeIndex === index) {
      // Clicking already-active strip opens lightbox
      previousFocusRef.current = stripRefs.current[index];
      setLightboxIndex(index);
    } else {
      activateStrip(index);
    }
  };

  // Keyboard navigation for strips
  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown': {
        e.preventDefault();
        const nextIndex = (index + 1) % items.length;
        activateStrip(nextIndex);
        stripRefs.current[nextIndex]?.focus();
        break;
      }
      case 'ArrowLeft':
      case 'ArrowUp': {
        e.preventDefault();
        const prevIndex = (index - 1 + items.length) % items.length;
        activateStrip(prevIndex);
        stripRefs.current[prevIndex]?.focus();
        break;
      }
      case 'Home': {
        e.preventDefault();
        activateStrip(0);
        stripRefs.current[0]?.focus();
        break;
      }
      case 'End': {
        e.preventDefault();
        const lastIndex = items.length - 1;
        activateStrip(lastIndex);
        stripRefs.current[lastIndex]?.focus();
        break;
      }
      case 'Enter':
      case ' ': {
        e.preventDefault();
        handleStripClick(index);
        break;
      }
      default:
        break;
    }
  };

  // Optional Autoplay (every 4s, pauses on hover, focus, tab hidden, and reduced motion)
  useEffect(() => {
    if (!autoplay || items.length <= 1) return;

    // Check prefers-reduced-motion
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    if (isHovered || isFocused || lightboxIndex !== null) return;

    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [autoplay, isHovered, isFocused, lightboxIndex, items.length]);

  // Clean up hover timer on unmount
  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    };
  }, []);

  // Body scroll lock & focus trap for Lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Trap focus inside lightbox
    const modalEl = lightboxModalRef.current;
    if (modalEl) {
      const focusable = modalEl.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length > 0) focusable[0].focus();
    }

    const handleLightboxKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeLightbox();
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev !== null ? (prev + 1) % items.length : null));
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) => (prev !== null ? (prev - 1 + items.length) % items.length : null));
      }
    };

    window.addEventListener('keydown', handleLightboxKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleLightboxKeyDown);
    };
  }, [lightboxIndex, items.length]);

  const closeLightbox = () => {
    setLightboxIndex(null);
    if (previousFocusRef.current) {
      previousFocusRef.current.focus();
    }
  };

  const nextLightbox = () => {
    setLightboxIndex((prev) => (prev !== null ? (prev + 1) % items.length : null));
  };

  const prevLightbox = () => {
    setLightboxIndex((prev) => (prev !== null ? (prev - 1 + items.length) % items.length : null));
  };

  // Preload URLs for previous and next lightbox items
  const activeLightboxItem = lightboxIndex !== null ? items[lightboxIndex] : null;
  const prevLightboxItem = lightboxIndex !== null ? items[(lightboxIndex - 1 + items.length) % items.length] : null;
  const nextLightboxItem = lightboxIndex !== null ? items[(lightboxIndex + 1) % items.length] : null;

  return (
    <section
      className={`expanding-gallery-wrapper ${className}`}
      role="group"
      aria-label="Photo gallery"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        handleMouseLeave();
      }}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
    >
      <div
        className="expanding-gallery-container"
        style={height ? { height: `${height}px` } : undefined}
      >
        {items.map((item, idx) => {
          const isActive = idx === activeIndex;
          const formattedNumber = String(idx + 1).padStart(2, '0');

          return (
            <button
              key={item.id}
              ref={(el) => {
                stripRefs.current[idx] = el;
              }}
              type="button"
              className={`expanding-gallery-strip ${isActive ? 'is-active' : ''}`}
              aria-expanded={isActive}
              aria-label={`${item.title} - ${item.subtitle || item.alt}${isActive ? ' (Click to expand in full lightbox)' : ''}`}
              onClick={() => handleStripClick(idx)}
              onMouseEnter={() => handleMouseEnter(idx)}
              onMouseLeave={handleMouseLeave}
              onKeyDown={(e) => handleKeyDown(e, idx)}
            >
              {/* Image */}
              <div className="absolute inset-0 w-full h-full">
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  priority={idx === 0}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  className="expanding-gallery-img"
                  style={{
                    objectFit: 'cover',
                    objectPosition: item.objectPosition || 'center 25%',
                  }}
                />
              </div>

              {/* Collapsed Dim Overlay */}
              <div className="expanding-gallery-dim-overlay" />

              {/* Active Bottom Gradient Overlay */}
              <div className="expanding-gallery-active-gradient" />

              {/* Desktop Collapsed: Top Gold Number */}
              <span
                className="expanding-gallery-number-top"
                style={{ opacity: isActive ? 0 : 1 }}
                aria-hidden="true"
              >
                {formattedNumber}
              </span>

              {/* Desktop Collapsed: Bottom Vertical Title */}
              <span
                className="expanding-gallery-vertical-title"
                style={{ opacity: isActive ? 0 : 1 }}
                aria-hidden="true"
              >
                {item.title}
              </span>

              {/* Mobile Collapsed: Horizontal Bar */}
              <div
                className="expanding-gallery-mobile-collapsed-bar"
                aria-hidden="true"
              >
                <span className="expanding-gallery-mobile-title">{item.title}</span>
                <span className="expanding-gallery-mobile-number">{formattedNumber}</span>
              </div>

              {/* Active Caption Block */}
              <div
                className="expanding-gallery-caption"
                aria-hidden={!isActive}
              >
                <div className="expanding-gallery-gold-line" aria-hidden="true" />
                <h3 className="expanding-gallery-caption-title">{item.title}</h3>
                {item.subtitle && (
                  <p className="expanding-gallery-caption-subtitle">{item.subtitle}</p>
                )}
                {/* Click-to-Enlarge Action Pill on active strip */}
                <div className="mt-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#140407]/80 border border-[#FDE68A]/45 text-[#FDE68A] text-[11px] font-semibold tracking-wider uppercase backdrop-blur-md shadow-[0_2px_12px_rgba(0,0,0,0.6)] transition-all">
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#FDE68A]" />
                  <span>Click to view full image</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Accessible Lightbox Modal */}
      {lightboxIndex !== null && activeLightboxItem && (
        <div
          ref={lightboxModalRef}
          role="dialog"
          aria-modal="true"
          aria-label={`Enlarged photo: ${activeLightboxItem.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-8"
          style={{ backgroundColor: 'rgba(30, 10, 14, 0.92)', backdropFilter: 'blur(8px)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeLightbox();
          }}
        >
          {/* Preload adjacent images */}
          {prevLightboxItem && (
            <link rel="prefetch" as="image" href={prevLightboxItem.src} />
          )}
          {nextLightboxItem && (
            <link rel="prefetch" as="image" href={nextLightboxItem.src} />
          )}

          {/* Top Controls Bar */}
          <div className="absolute top-4 sm:top-6 left-4 sm:left-6 right-4 sm:right-6 flex items-center justify-between text-white z-20 pointer-events-none">
            {/* Counter */}
            <div className="px-3.5 py-1.5 rounded-full bg-[#1A060B]/70 border border-[#D9A04A]/30 text-xs sm:text-sm font-semibold tracking-wider text-[#E3B56C] shadow-lg pointer-events-auto">
              {lightboxIndex + 1} / {items.length}
            </div>

            {/* Close Button */}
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
                src={activeLightboxItem.src}
                alt={activeLightboxItem.alt}
                className="max-w-[90vw] max-h-[75vh] object-contain rounded-2xl"
              />
            </div>

            {/* Bottom Caption in Lightbox */}
            <div className="mt-3 text-center max-w-xl px-4">
              <h4 className="font-serif text-lg sm:text-xl font-bold text-white tracking-wide">
                {activeLightboxItem.title}
              </h4>
              {activeLightboxItem.subtitle && (
                <p className="text-xs sm:text-sm text-stone-300 mt-1">
                  {activeLightboxItem.subtitle}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default ExpandingGallery;
