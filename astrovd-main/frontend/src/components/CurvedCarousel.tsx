'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, X, Maximize2 } from 'lucide-react';
import './curved-carousel.css';

export type Photo = {
  id: string;
  src: string;
  alt: string;
  caption?: string;
};

export interface CurvedCarouselProps {
  photos?: Photo[];
  speed?: number; // seconds per full rotation, default 80
  panelWidth?: number; // default 340
  panelHeight?: number; // default 420
  gap?: number; // default 24
  curveSlices?: number; // default 6 (1 = flat)
  className?: string;
}

export const defaultCurvedPhotos: Photo[] = [
  {
    id: 'curve-1',
    src: '/gallery/WhatsApp-Image-2024-02-01-at-2.28.35-PM-1024x768.jpeg',
    alt: 'Dr. Pandit Vishal Dubey receiving the Jyotishacharya National Award of Excellence at the National Astrological Conclave',
    caption: 'Jyotishacharya National Award of Excellence • National Conclave',
  },
  {
    id: 'curve-2',
    src: '/gallery/sacred-havan-single.jpg',
    alt: 'Dr. Pandit Vishal Dubey presiding over a consecrated Vedic Havan with sacred flame and oblations',
    caption: 'Vedic Maha Yagya • Consecrated Samidha & Ghee Oblations',
  },
  {
    id: 'curve-3',
    src: '/gallery/WhatsApp-Image-2024-02-01-at-2.28.36-PM-1-768x1024.jpeg',
    alt: 'Dr. Pandit Vishal Dubey in traditional Vedic attire at the National Astrological Convention',
    caption: 'National Astrological Convention • Keynote Vedic Address',
  },
  {
    id: 'curve-4',
    src: '/gallery/WhatsApp-Image-2024-03-07-at-2.31.04-PM-1024x768.jpeg',
    alt: 'Dr. Pandit Vishal Dubey conducting sacred Griha Puja, peace mantras, and family havan',
    caption: 'Sacred Griha Puja & Havan • Consecrated Family Rituals',
  },
  {
    id: 'curve-5',
    src: '/gallery/WhatsApp-Image-2024-03-07-at-2.30.56-PM-1-1024x568.jpeg',
    alt: 'Dr. Pandit Vishal Dubey discussing planetary transits during live national TV broadcast on ETV Bharat',
    caption: 'National Television Discourses • ETV Bharat Broadcast',
  },
  {
    id: 'curve-6',
    src: '/gallery/WhatsApp-Image-2024-02-08-at-8.30.46-PM-768x1024.jpeg',
    alt: 'Dr. Pandit Vishal Dubey conducting an auspicious Vedic ceremony with sacred Kalash and coconut',
    caption: 'Sacred Kalash Sthapana • Auspicious Vedic Abhishek',
  },
  {
    id: 'curve-7',
    src: '/gallery/WhatsApp-Image-2024-09-30-at-5.31.21-PM-2-1024x682.jpeg',
    alt: 'Dr. Pandit Vishal Dubey receiving Doctor of Astrological Philosophy PhD degree at convocation ceremony',
    caption: 'PhD Convocation & Honors • Vedic Astrology Doctorate',
  },
  {
    id: 'curve-8',
    src: '/gallery/vastu-consultation-single.jpg',
    alt: 'Dr. Pandit Vishal Dubey performing on-site Vastu energy scan and architectural consultation',
    caption: 'On-Site Vastu Consultation • Energy & Directional Scan',
  },
  {
    id: 'curve-9',
    src: '/gallery/WhatsApp-Image-2024-02-08-at-3.31.41-PM-2-1024x768.jpeg',
    alt: 'Dr. Pandit Vishal Dubey with learned Acharyas and Vedic scholars at Shree Vidwat Parishad',
    caption: 'Shree Vidwat Parishad • Vedic Scholars Assembly',
  },
  {
    id: 'curve-10',
    src: '/gallery/IMG_2543.jpg',
    alt: 'Navgrah Shanti Havan with initiated Vedic pandits offering pure samidha and cow ghee oblations',
    caption: 'Navgrah Shanti Havan • 9 Planetary Peace Invocations',
  },
];

export const CurvedCarousel: React.FC<CurvedCarouselProps> = ({
  photos = defaultCurvedPhotos,
  speed = 80,
  panelWidth: customWidth,
  panelHeight: customHeight,
  gap: customGap = 24,
  curveSlices = 6,
  className = '',
}) => {
  const n = photos.length;
  const step = 360 / n;

  // Responsive panel dimensions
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

  const pw = useMemo(() => {
    if (customWidth) return customWidth;
    if (isMobile) return 220;
    if (isTablet) return 280;
    return 340;
  }, [customWidth, isMobile, isTablet]);

  const ph = useMemo(() => {
    if (customHeight) return customHeight;
    if (isMobile) return 290;
    if (isTablet) return 350;
    return 420;
  }, [customHeight, isMobile, isTablet]);

  const gap = useMemo(() => {
    if (customGap !== undefined) return customGap;
    if (isMobile) return 16;
    return 24;
  }, [customGap, isMobile]);

  // Cylinder radius R: R = (panelWidth + gap) / (2 * tan(PI / n))
  const R = useMemo(() => {
    const angleRad = Math.PI / n;
    return Math.round((pw + gap) / (2 * Math.tan(angleRad)));
  }, [pw, gap, n]);

  // Ring rotation angle & animation state
  const ringRef = useRef<HTMLDivElement | null>(null);
  const currentAngleRef = useRef<number>(0);
  const targetAngleRef = useRef<number>(0);
  const isInterpolatingRef = useRef<boolean>(false);
  const lastTimeRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);

  const [frontIndex, setFrontIndex] = useState<number>(0);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const [isManuallyPaused, setIsManuallyPaused] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isVisible, setIsVisible] = useState<boolean>(true);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const pointerStartXRef = useRef<number>(0);
  const dragStartAngleRef = useRef<number>(0);
  const resumeTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lightboxModalRef = useRef<HTMLDivElement | null>(null);
  const panelRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Check prefers-reduced-motion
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

  // IntersectionObserver to pause when off-screen
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof window === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        setIsVisible(entries[0].isIntersecting);
      },
      { threshold: 0.1 }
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

  // Continuous 60fps render loop
  const updateRing = useCallback(
    (time: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = time;
      const dt = Math.min(100, time - lastTimeRef.current);
      lastTimeRef.current = time;

      const shouldAutoRotate =
        !isHovered &&
        !isFocused &&
        !isManuallyPaused &&
        !isDragging &&
        lightboxIndex === null &&
        isVisible &&
        !prefersReducedMotion;

      if (isInterpolatingRef.current) {
        // Smoothly glide towards target angle (e.g. from arrow clicks)
        const diff = targetAngleRef.current - currentAngleRef.current;
        if (Math.abs(diff) < 0.05) {
          currentAngleRef.current = targetAngleRef.current;
          isInterpolatingRef.current = false;
        } else {
          currentAngleRef.current += diff * 0.12;
        }
      } else if (shouldAutoRotate) {
        // Auto-rotation from right to left
        const degPerSec = 360 / Math.max(20, speed);
        currentAngleRef.current -= degPerSec * (dt / 1000);
      }

      // Keep angle in range
      currentAngleRef.current = ((currentAngleRef.current % 360) + 360) % 360;

      // Apply transform to ring
      if (ringRef.current) {
        ringRef.current.style.transform = `rotateY(${currentAngleRef.current}deg)`;
      }

      // Update panels depth & opacity based on angle from front
      let closestIdx = 0;
      let minAngleFromFront = 999;

      panelRefs.current.forEach((panelEl, idx) => {
        if (!panelEl) return;
        const panelAngle = idx * step;
        const worldAngle = ((panelAngle + currentAngleRef.current) % 360 + 360) % 360;
        const angleFromFront = worldAngle > 180 ? 360 - worldAngle : worldAngle;

        if (angleFromFront < minAngleFromFront) {
          minAngleFromFront = angleFromFront;
          closestIdx = idx;
        }

        // Depth fading
        const maxVisibleAngle = isMobile ? 55 : 105;
        const fadeThreshold = isMobile ? 35 : 70;

        if (angleFromFront > maxVisibleAngle) {
          panelEl.style.opacity = '0';
          panelEl.style.pointerEvents = 'none';
          panelEl.classList.remove('is-front');
        } else if (angleFromFront > fadeThreshold) {
          const ratio = (maxVisibleAngle - angleFromFront) / (maxVisibleAngle - fadeThreshold);
          const op = 0.35 * Math.max(0, ratio);
          panelEl.style.opacity = String(op.toFixed(2));
          panelEl.style.pointerEvents = 'none';
          panelEl.classList.remove('is-front');
        } else {
          // Near front
          const isFront = angleFromFront < 18;
          panelEl.style.opacity = isFront ? '1' : '0.85';
          panelEl.style.pointerEvents = 'auto';
          if (isFront) {
            panelEl.classList.add('is-front');
          } else {
            panelEl.classList.remove('is-front');
          }
        }
      });

      setFrontIndex((prev) => (prev !== closestIdx ? closestIdx : prev));

      animFrameRef.current = requestAnimationFrame(updateRing);
    },
    [isHovered, isFocused, isManuallyPaused, isDragging, lightboxIndex, isVisible, prefersReducedMotion, speed, step, isMobile]
  );

  useEffect(() => {
    animFrameRef.current = requestAnimationFrame(updateRing);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [updateRing]);

  // Pointer drag/swipe handling
  const handlePointerDown = (e: React.PointerEvent) => {
    if (lightboxIndex !== null) return;
    setIsDragging(true);
    pointerStartXRef.current = e.clientX;
    dragStartAngleRef.current = currentAngleRef.current;
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const deltaX = e.clientX - pointerStartXRef.current;
    // Sensitivity factor
    const degPerPixel = 360 / (pw * 3.5);
    currentAngleRef.current = dragStartAngleRef.current + deltaX * degPerPixel;
    targetAngleRef.current = currentAngleRef.current;
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    // Pause briefly then resume auto-rotation after 2 seconds
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      // Re-enable auto-rotation smoothly
    }, 2000);
  };

  // Step rotation via Left/Right arrows
  const rotateStep = (direction: 'left' | 'right') => {
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    isInterpolatingRef.current = true;
    const delta = direction === 'left' ? step : -step;
    targetAngleRef.current = Math.round((currentAngleRef.current + delta) / step) * step;
    resumeTimerRef.current = setTimeout(() => {
      isInterpolatingRef.current = false;
    }, 2000);
  };

  // Lightbox handlers
  const openLightbox = (index: number) => {
    setLightboxIndex(index);
  };

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
  }, []);

  const nextLightbox = useCallback(() => {
    setLightboxIndex((prev) => (prev !== null ? (prev + 1) % photos.length : 0));
  }, [photos.length]);

  const prevLightbox = useCallback(() => {
    setLightboxIndex((prev) => (prev !== null ? (prev - 1 + photos.length) % photos.length : 0));
  }, [photos.length]);

  // Lightbox focus trap & Esc close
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

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [lightboxIndex, closeLightbox, nextLightbox, prevLightbox]);

  const activePhoto = lightboxIndex !== null ? photos[lightboxIndex] : null;
  const frontPhoto = photos[frontIndex] || photos[0];

  return (
    <section
      ref={containerRef}
      className={`curved-carousel-section ${className}`}
      role="region"
      aria-label="Photo gallery, 3D curved cylinder"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        handlePointerUp();
      }}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      style={
        {
          '--pw': `${pw}px`,
          '--ph': `${ph}px`,
          '--R': `${R}px`,
          '--speed': `${speed}s`,
        } as React.CSSProperties
      }
    >
      {/* 3D Scene Viewport */}
      <div
        className={`curved-carousel-scene ${isDragging ? 'is-dragging' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div ref={ringRef} className="curved-carousel-ring">
          {photos.map((photo, idx) => {
            const panelAngle = idx * step;
            const isPriority = idx < 4;

            return (
              <button
                key={photo.id}
                ref={(el) => {
                  panelRefs.current[idx] = el;
                }}
                type="button"
                onClick={() => openLightbox(idx)}
                className="curved-carousel-panel"
                aria-label={`View photo: ${photo.caption || photo.alt}`}
                style={{
                  transform: `rotateY(${panelAngle}deg) translateZ(-${R}px)`,
                }}
              >
                {/* Curved Slices for true cylindrical arc */}
                {curveSlices > 1 ? (
                  <div className="curved-slices-wrapper">
                    {Array.from({ length: curveSlices }).map((_, sIdx) => {
                      const sliceWidthPct = 100 / curveSlices;
                      const slicePosX = (sIdx / (curveSlices - 1)) * 100;
                      const sliceAngleOffset =
                        (step / curveSlices) * (sIdx - (curveSlices - 1) / 2) * 0.45;

                      return (
                        <div
                          key={`slice-${sIdx}`}
                          className="curved-slice"
                          style={{
                            width: `${sliceWidthPct}%`,
                            backgroundImage: `url(${photo.src})`,
                            backgroundSize: `${curveSlices * 100}% 100%`,
                            backgroundPosition: `${slicePosX}% 25%`,
                            transform: `rotateY(${sliceAngleOffset}deg)`,
                          }}
                        />
                      );
                    })}
                  </div>
                ) : (
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes={`${pw}px`}
                    priority={isPriority}
                    loading={isPriority ? 'eager' : 'lazy'}
                    className="curved-panel-img"
                    style={{ objectPosition: 'center 25%' }}
                  />
                )}

                {/* Subtle Glass Sheen */}
                <div className="curved-panel-sheen" aria-hidden="true" />

                {/* Corner Enlarge Badge */}
                <div className="absolute bottom-2.5 right-2.5 z-10 px-2 py-1 rounded-full bg-black/60 text-[#F5C252] backdrop-blur-xs text-[10px] font-semibold flex items-center gap-1 opacity-0 hover:opacity-100 transition-opacity">
                  <Maximize2 className="w-3 h-3" />
                  <span>Enlarge</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Front Photo Caption Below Ring */}
      <div className="curved-caption-box max-w-xl mx-auto mt-4 px-4 text-center">
        {frontPhoto && (
          <div className="animate-fadeIn">
            <div className="inline-block h-0.5 w-8 bg-[#D9A04A] rounded-full mb-2" />
            <p className="font-serif text-sm sm:text-base font-bold text-[#6E1520] tracking-wide leading-snug">
              {frontPhoto.caption || frontPhoto.alt}
            </p>
          </div>
        )}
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
          {/* Top Controls */}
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

export default CurvedCarousel;
