'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ZoomIn, ArrowRight, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSocketEvent } from '../context/SocketContext';
import { ExpandingGallery } from './ExpandingGallery';
import { CoverflowGallery } from './CoverflowGallery';
import { MarqueeGallery } from './MarqueeGallery';
import './gallery-bento.css';

export interface BentoPhoto {
  id: string;
  src: string;
  alt: string;
  featured?: boolean;
  area: 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'i' | 'j' | 'k';
  objectPosition?: string;
}

export const photos: BentoPhoto[] = [
  {
    id: 'photo-a',
    src: '/gallery/sacred-havan-single.jpg',
    alt: 'Dr. Pandit Vishal Dubey presiding over a consecrated Vedic Havan with sacred flame and oblations',
    area: 'a',
    objectPosition: 'center 40%',
  },
  {
    id: 'photo-b',
    src: '/gallery/WhatsApp-Image-2024-02-01-at-2.28.36-PM-1-768x1024.jpeg',
    alt: 'Dr. Pandit Vishal Dubey in traditional Vedic attire at the National Astrological Convention',
    area: 'b',
    objectPosition: 'center 18%',
  },
  {
    id: 'photo-c',
    src: '/gallery/WhatsApp-Image-2024-03-07-at-2.30.56-PM-1-1024x568.jpeg',
    alt: 'Dr. Pandit Vishal Dubey discussing planetary transits during live national TV broadcast on ETV Bharat',
    area: 'c',
    objectPosition: 'center 22%',
  },
  {
    id: 'photo-d',
    src: '/gallery/vastu-consultation-single.jpg',
    alt: 'Dr. Pandit Vishal Dubey performing on-site Vastu energy scan and architectural consultation',
    area: 'd',
    objectPosition: 'center 20%',
  },
  {
    id: 'photo-e',
    src: '/gallery/WhatsApp-Image-2024-09-30-at-5.31.21-PM-2-1024x682.jpeg',
    alt: 'Dr. Pandit Vishal Dubey receiving Doctor of Astrological Philosophy PhD degree at convocation ceremony',
    area: 'e',
    objectPosition: 'center 30%',
  },
  {
    id: 'photo-f',
    src: '/gallery/IMG_2543.jpg',
    alt: 'Navgrah Shanti Havan with initiated Vedic pandits offering pure samidha and cow ghee oblations',
    area: 'f',
    objectPosition: 'center 25%',
  },
  {
    id: 'photo-g',
    src: '/gallery/WhatsApp-Image-2024-02-01-at-2.28.35-PM-1024x768.jpeg',
    alt: 'Dr. Pandit Vishal Dubey receiving the Jyotishacharya National Award of Excellence at the National Astrology Conclave',
    featured: true,
    area: 'g',
    objectPosition: 'center 20%',
  },
  {
    id: 'photo-h',
    src: '/gallery/WhatsApp-Image-2024-02-08-at-8.30.46-PM-768x1024.jpeg',
    alt: 'Dr. Pandit Vishal Dubey conducting an auspicious Vedic ceremony with sacred Kalash and coconut',
    area: 'h',
    objectPosition: 'center 20%',
  },
  {
    id: 'photo-i',
    src: '/gallery/WhatsApp-Image-2024-02-08-at-3.31.41-PM-2-1024x768.jpeg',
    alt: 'Dr. Pandit Vishal Dubey with learned Acharyas and Vedic scholars at Shree Vidwat Parishad',
    area: 'i',
    objectPosition: 'center 25%',
  },
  {
    id: 'photo-j',
    src: '/gallery/WhatsApp-Image-2024-03-07-at-2.31.04-PM-1024x768.jpeg',
    alt: 'Dr. Pandit Vishal Dubey conducting sacred Griha Puja, peace mantras, and family havan',
    area: 'j',
    objectPosition: 'center 35%',
  },
  {
    id: 'photo-k',
    src: '/gallery/IMG_2547.jpg',
    alt: 'Dr. Pandit Vishal Dubey applying consecrated bhasma and tilak blessings on devotees at the Yagyashala',
    area: 'k',
    objectPosition: 'center 20%',
  },
];

export const GallerySection: React.FC = () => {
  const { t, language } = useLanguage();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [liveGalleryItems, setLiveGalleryItems] = useState<Array<{
    id: string;
    src: string;
    alt: string;
    title: string;
    subtitle?: string;
    label?: string;
  }>>([]);

  const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');

  const fetchHomeGallery = useCallback(async () => {
    try {
      const res = await fetch(`${backendUrl}/api/content/gallery?page=1&limit=30`, {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();
      const rawItems = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : [];
      const published = rawItems.filter((item: any) => item && item.isPublished !== false && item.image);
      if (published.length > 0) {
        setLiveGalleryItems(
          published.map((item: any) => {
            const rawImg = item.image || '';
            const src = rawImg.startsWith('/api') ? `${backendUrl}${rawImg}` : rawImg;
            return {
              id: String(item.id),
              src,
              alt: item.description || item.title || 'AstroVD Sacred Gallery Moment',
              title: language === 'hi' && item.titleHi ? item.titleHi : item.title || 'Sacred Moment',
              subtitle: language === 'hi' && item.descriptionHi ? item.descriptionHi : item.description || item.location || '',
              label: language === 'hi' && item.titleHi ? item.titleHi : item.title || '',
            };
          })
        );
      }
    } catch {
      // Keep default gallery items if backend is unavailable
    }
  }, [backendUrl, language]);

  useEffect(() => {
    fetchHomeGallery();
  }, [fetchHomeGallery]);

  useSocketEvent('gallery:changed', () => {
    fetchHomeGallery();
  });

  const gridRef = useRef<HTMLDivElement>(null);
  const tileRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeTriggerRef = useRef<HTMLButtonElement | null>(null);
  const lightboxRef = useRef<HTMLDivElement>(null);

  // Reveal on scroll once using IntersectionObserver (disabled if prefers-reduced-motion)
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setIsRevealed(true);
      return;
    }

    const node = gridRef.current;
    if (!node) {
      setIsRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setIsRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const openLightbox = useCallback((index: number, btnEl: HTMLButtonElement | null) => {
    activeTriggerRef.current = btnEl;
    setLightboxIndex(index);
  }, []);

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
    // Restore focus to triggering tile button
    setTimeout(() => {
      activeTriggerRef.current?.focus();
    }, 10);
  }, []);

  const goToNext = useCallback(() => {
    setLightboxIndex((prev) => (prev !== null ? (prev + 1) % photos.length : 0));
  }, []);

  const goToPrev = useCallback(() => {
    setLightboxIndex((prev) => (prev !== null ? (prev - 1 + photos.length) % photos.length : 0));
  }, []);

  // Preload next and previous images for instant navigation
  useEffect(() => {
    if (lightboxIndex === null || typeof window === 'undefined') return;
    const prevIdx = (lightboxIndex - 1 + photos.length) % photos.length;
    const nextIdx = (lightboxIndex + 1) % photos.length;

    [photos[prevIdx].src, photos[nextIdx].src].forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });
  }, [lightboxIndex]);

  // Lock body scroll while lightbox is open
  useEffect(() => {
    if (lightboxIndex === null) return;
    const origOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = origOverflow;
    };
  }, [lightboxIndex]);

  // Keyboard navigation: Esc closes, left/right navigate
  useEffect(() => {
    if (lightboxIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToPrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, closeLightbox, goToNext, goToPrev]);

  // Trap focus inside lightbox modal
  useEffect(() => {
    if (lightboxIndex === null) return;
    const container = lightboxRef.current;
    if (!container) return;

    const focusable = container.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (focusable.length > 0) {
      focusable[0].focus();
    }

    const handleTabKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const elements = container.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (elements.length === 0) return;
      const firstEl = elements[0];
      const lastEl = elements[elements.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === firstEl) {
          lastEl.focus();
          e.preventDefault();
        }
      } else {
        if (document.activeElement === lastEl) {
          firstEl.focus();
          e.preventDefault();
        }
      }
    };

    window.addEventListener('keydown', handleTabKey);
    return () => window.removeEventListener('keydown', handleTabKey);
  }, [lightboxIndex]);

  // Touch swipe support (left = next, right = prev)
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    const deltaY = e.changedTouches[0].clientY - (touchStartY.current || 0);

    if (Math.abs(deltaX) > 42 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < 0) {
        goToNext();
      } else {
        goToPrev();
      }
    }

    touchStartX.current = null;
    touchStartY.current = null;
  };

  return (
    <section
      id="gallery"
      className="relative pt-16 md:pt-24 pb-10 sm:pb-12 bg-gradient-to-b from-[#FFF8EE] via-[#FFF3D6] to-[#FFF8EE] overflow-hidden selection:bg-[#B77A2C]/20"
    >
      {/* Rotating Saffron & Pink Astrological Mandalas matching the site theme */}
      <div
        className="mandala-saffron-pink animate-spin-slow absolute top-12 -left-28 w-80 sm:w-96 h-80 sm:h-96 pointer-events-none select-none z-0"
        style={{ opacity: 0.18 }}
        aria-hidden="true"
      />
      <div
        className="yantra-saffron-pink animate-spin-slow-reverse absolute bottom-12 -right-28 w-80 sm:w-96 h-80 sm:h-96 pointer-events-none select-none z-0"
        style={{ opacity: 0.16 }}
        aria-hidden="true"
      />

      <div className="w-full relative z-10">
        {/* Section Header (Unchanged) */}
        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12 px-4 sm:px-6">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-[#7A1F3D] leading-tight mb-4 underline underline-offset-8 decoration-2 decoration-[#7A1F3D]">
            {t('Gallery', 'गैलरी')}
          </h2>

          <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
            {t(
              'Photos and special moments from our poojas, events, and TV sessions.',
              'हमारे पूजन, अनुष्ठान और आयोजनों की प्रमुख तस्वीरें एवं झलकियां।'
            )}
          </p>
        </div>

        {/* Expanding Strips Accordion Gallery */}
        <div className="mt-2 sm:mt-4">
          <ExpandingGallery
            autoplay={true}
            items={liveGalleryItems.length >= 4 ? liveGalleryItems.slice(0, 7) : undefined}
          />
        </div>

        {/* 3D Coverflow Carousel Gallery */}
        <div className="mt-10 sm:mt-16">
          <CoverflowGallery
            photos={liveGalleryItems.length >= 5 ? liveGalleryItems.slice(0, 9) : undefined}
          />
        </div>

        {/* Infinite Auto-Scrolling Marquee Gallery */}
        <div className="mt-8 sm:mt-12">
          <MarqueeGallery
            photos={liveGalleryItems.length >= 6 ? liveGalleryItems.slice(0, 18) : undefined}
          />
        </div>

        {/* CTA: Explore Complete Gallery */}
        <div className="mt-8 sm:mt-10 text-center px-4">
          <Link
            href="/gallery"
            className="shine shine-lg inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] font-bold text-sm sm:text-base shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] hover:scale-105 transition-all duration-300 cursor-pointer"
          >
            <span className="text-shiny-gold">
              {t('Explore Complete Sacred Gallery (50+ Moments)', 'सम्पूर्ण पावन दीर्घा देखें (50+ स्मृतियाँ)')}
            </span>
            <ArrowRight className="w-4 h-4 text-[#F5C252] stroke-[2.2]" />
          </Link>
        </div>
      </div>

      {/* Lightbox Modal Dialog */}
      {lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={photos[lightboxIndex].alt}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 animate-fadeIn"
          style={{ backgroundColor: 'rgba(30, 10, 14, 0.9)' }}
          onClick={closeLightbox}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Modal Container */}
          <div
            ref={lightboxRef}
            className="relative max-w-6xl w-full max-h-[92vh] flex flex-col items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Controls Bar: Counter & Close */}
            <div className="w-full flex items-center justify-between pb-3 px-2 text-white">
              <span className="text-xs sm:text-sm font-semibold tracking-wider text-[#F5C252] bg-white/10 px-3.5 py-1 rounded-full backdrop-blur-xs">
                {lightboxIndex + 1} / {photos.length}
              </span>

              <button
                type="button"
                onClick={closeLightbox}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C252]"
                aria-label="Close Lightbox (Esc)"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Main Contained Image (object-fit: contain, max 90vw / 85vh, rounded 16px) */}
            <div className="relative flex items-center justify-center w-full max-w-[90vw] max-h-[76vh] sm:max-h-[82vh] overflow-hidden rounded-[16px] shadow-2xl bg-black/40">
              <img
                src={photos[lightboxIndex].src}
                alt={photos[lightboxIndex].alt}
                className="max-w-[90vw] max-h-[74vh] sm:max-h-[80vh] w-auto h-auto object-contain rounded-[16px]"
              />
            </div>

            {/* Alt Description Below Image */}
            <div className="w-full text-center pt-3 px-4">
              <p className="text-white/90 text-xs sm:text-sm max-w-3xl mx-auto line-clamp-2">
                {photos[lightboxIndex].alt}
              </p>
            </div>

            {/* Previous Arrow */}
            <button
              type="button"
              onClick={goToPrev}
              className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center transition-all cursor-pointer shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C252]"
              aria-label="Previous Photo (Left Arrow)"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            {/* Next Arrow */}
            <button
              type="button"
              onClick={goToNext}
              className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center transition-all cursor-pointer shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C252]"
              aria-label="Next Photo (Right Arrow)"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
