'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { Cormorant_Garamond, DM_Sans } from 'next/font/google';
import { Calendar, ShoppingBag, Flame, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const cormorantGaramond = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

/* ==========================================================================
   CONFIGURABLE TIMING CONSTANTS
   ========================================================================== */
const SLIDE_DURATION_MS = 4000;
const TEXT_EXIT_MS = 300;
const RESUME_DELAY_MS = 2000;
const SWIPE_THRESHOLD_PX = 45;

/* ==========================================================================
   SLIDES DATA ARRAY
   Desktop images: Slide 1 uses /hero_bg.png; Slides 2 & 3 live in /public/images/
   (hero-2.webp, hero-3.webp). Mobile portraits (hero-1-m.webp .. hero-3-m.webp)
   can be placed in /public/images/ and wired to `mobileImage`; until then, mobile
   cleanly falls back to the desktop image with object-[75%_center] & soft gradient.
   ========================================================================== */
export interface HeroSlide {
  id: string;
  image: string;
  mobileImage?: string;
  alt: string;
  altHi: string;
  headlineEn: [string, string, string];
  headlineHi: [string, string, string?];
  paragraphEn: string;
  paragraphHi: string;
  ctaLabelEn: string;
  ctaLabelHi: string;
  href: string;
  icon: 'calendar' | 'shopping-bag' | 'flame';
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'astrologer-consultation',
    image: '/hero_bg.png',
    alt: 'Vedic astrologer greeting with folded hands at his desk with an open astrology book and brass lamps',
    altHi: 'खुली ज्योतिष पुस्तक और पीतल के दीपों के साथ हाथ जोड़कर अभिवादन करते वैदिक ज्योतिषाचार्य',
    headlineEn: ['Guidance from the', 'Stars, Grounded in', 'Truth.'],
    headlineHi: ['सितारों का मार्गदर्शन,', 'सत्य की नींव पर'],
    paragraphEn:
      "Discover clarity for career, love, and life's turning points through authentic Vedic horoscope reading, planetary alignment, and time-tested spiritual remedies.",
    paragraphHi:
      'करियर, प्रेम और जीवन के मोड़ों पर स्पष्टता पाएँ, प्रामाणिक वैदिक कुंडली विश्लेषण, ग्रहों की गणना और समय-परीक्षित आध्यात्मिक उपायों के साथ।',
    ctaLabelEn: 'Book Consultation',
    ctaLabelHi: 'परामर्श बुक करें',
    href: '/appointment',
    icon: 'calendar',
  },
  {
    id: 'gemstones-products',
    image: '/images/hero-2.webp',
    alt: 'Natural gemstones on a brass plate with a rudraksha mala, marigold flowers, a diya and incense on a wooden table',
    altHi: 'लकड़ी की मेज पर रुद्राक्ष माला, गेंदे के फूल, दीपक और धूप के साथ पीतल की थाली में प्राकृतिक रत्न',
    headlineEn: ['Gemstones Chosen', 'by Your Stars,', 'Energized for You.'],
    headlineHi: ['आपके सितारों के अनुसार', 'चुने गए रत्न,', 'आपके लिए ऊर्जित।'],
    paragraphEn:
      'Certified natural gemstones recommended according to your Kundli, lab-tested and energized by Vedic pandits before they reach your doorstep.',
    paragraphHi:
      'आपकी कुंडली के अनुसार सुझाए गए प्रमाणित प्राकृतिक रत्न, लैब-टेस्टेड और वैदिक पंडितों द्वारा ऊर्जित।',
    ctaLabelEn: 'Shop Gemstones',
    ctaLabelHi: 'रत्न देखें',
    href: '/products',
    icon: 'shopping-bag',
  },
  {
    id: 'pooja-yagya-services',
    image: '/images/hero-3.webp',
    alt: 'Sacred havan setup with a flame, a brass kalash, marigold garlands and incense on a wooden table',
    altHi: 'पवित्र अग्नि, पीतल के कलश, गेंदे की माला और धूप के साथ वैदिक हवन अनुष्ठान',
    headlineEn: ['Sacred Rituals,', 'Performed with Pure', 'Devotion.'],
    headlineHi: ['पावन अनुष्ठान,', 'सच्ची श्रद्धा के साथ'],
    paragraphEn:
      'Authentic Vedic poojas and havans such as Maha Mrityunjaya Jaap and Navgrah Shanti, performed by experienced pandits with complete rituals as per your Kundli.',
    paragraphHi:
      'अनुभवी पंडितों द्वारा आपकी कुंडली के अनुसार महामृत्युंजय जाप, नवग्रह शांति हवन और अन्य वैदिक पूजा, पूर्ण विधि-विधान से।',
    ctaLabelEn: 'Book a Pooja',
    ctaLabelHi: 'पूजा बुक करें',
    href: '/services',
    icon: 'flame',
  },
];

function renderCtaIcon(icon: HeroSlide['icon']) {
  switch (icon) {
    case 'shopping-bag':
      return <ShoppingBag className="w-4 h-4 text-[#F5C252] stroke-[2]" aria-hidden="true" />;
    case 'flame':
      return <Flame className="w-4 h-4 text-[#F5C252] stroke-[2]" aria-hidden="true" />;
    default:
      return <Calendar className="w-4 h-4 text-[#F5C252] stroke-[2]" aria-hidden="true" />;
  }
}

/* ==========================================================================
   HERO CAROUSEL COMPONENT
   ========================================================================== */
export const HeroSection: React.FC = () => {
  const { t, language } = useLanguage();

  const [activeIndex, setActiveIndex] = useState(0);
  const [outgoingIndex, setOutgoingIndex] = useState<number | null>(null);
  const [isTextExiting, setIsTextExiting] = useState(false);
  const [isInteractionPaused, setIsInteractionPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const [isManualChange, setIsManualChange] = useState(false);
  const [secondaryLoaded, setSecondaryLoaded] = useState(false);

  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const isPaused = isInteractionPaused || isTabHidden || isReducedMotion;

  // Detect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Preload slides 2 & 3 after initial paint/idle so they are ready before first transition
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const loadSecondary = () => setSecondaryLoaded(true);
    if ('requestIdleCallback' in window) {
      const id = (window as unknown as { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(
        loadSecondary,
        { timeout: 1500 }
      );
      return () => (window as unknown as { cancelIdleCallback: (id: number) => void }).cancelIdleCallback?.(id);
    }
    const timer = setTimeout(loadSecondary, 600);
    return () => clearTimeout(timer);
  }, []);

  // Pause when browser tab is hidden (Page Visibility API)
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibility = () => {
      setIsTabHidden(document.visibilityState === 'hidden');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  const clearResumeTimer = useCallback(() => {
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
  }, []);

  const pauseForInteraction = useCallback(() => {
    clearResumeTimer();
    setIsInteractionPaused(true);
  }, [clearResumeTimer]);

  const scheduleResumeAfterInteraction = useCallback(() => {
    clearResumeTimer();
    resumeTimerRef.current = setTimeout(() => {
      setIsInteractionPaused(false);
    }, RESUME_DELAY_MS);
  }, [clearResumeTimer]);

  const goToSlide = useCallback(
    (nextIndex: number, manual: boolean) => {
      const normalized = (nextIndex + HERO_SLIDES.length) % HERO_SLIDES.length;
      if (normalized === activeIndex) return;

      setIsManualChange(manual);
      setSecondaryLoaded(true);

      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }

      if (isReducedMotion) {
        setOutgoingIndex(null);
        setIsTextExiting(false);
        setActiveIndex(normalized);
        return;
      }

      // Fade old text out quickly (0.3s), then crossfade background & stagger new text in
      setIsTextExiting(true);
      transitionTimerRef.current = setTimeout(() => {
        setOutgoingIndex(activeIndex);
        setActiveIndex(normalized);
        setIsTextExiting(false);
      }, TEXT_EXIT_MS);
    },
    [activeIndex, isReducedMotion]
  );

  // Autoplay loop every 6.5s when not paused
  useEffect(() => {
    if (isPaused) return;
    const timer = setTimeout(() => {
      goToSlide(activeIndex + 1, false);
    }, SLIDE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [activeIndex, isPaused, goToSlide]);

  useEffect(() => {
    return () => {
      clearResumeTimer();
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    };
  }, [clearResumeTimer]);

  // Keyboard navigation (Left/Right arrow keys when carousel has focus)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      pauseForInteraction();
      goToSlide(activeIndex + 1, true);
      scheduleResumeAfterInteraction();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      pauseForInteraction();
      goToSlide(activeIndex - 1, true);
      scheduleResumeAfterInteraction();
    }
  };

  // Touch swipe handlers
  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
    pauseForInteraction();
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    const startX = touchStartXRef.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartXRef.current = null;

    if (startX !== null && endX !== null) {
      const diff = startX - endX;
      if (Math.abs(diff) > SWIPE_THRESHOLD_PX) {
        goToSlide(diff > 0 ? activeIndex + 1 : activeIndex - 1, true);
      }
    }
    scheduleResumeAfterInteraction();
  };

  const renderHeadlineLines = (slide: HeroSlide) => {
    const lines = language === 'hi' ? slide.headlineHi : slide.headlineEn;
    return (
      <>
        {lines[0]}
        <br />
        <span className="text-[#800000] font-normal not-italic">{lines[1]}</span>
        {lines[2] ? (
          <>
            <br />
            {lines[2]}
          </>
        ) : null}
      </>
    );
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={t('AstroVD Featured Services', 'AstroVD प्रमुख सेवाएं')}
      aria-live={isManualChange ? 'polite' : 'off'}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onFocusCapture={pauseForInteraction}
      onBlurCapture={scheduleResumeAfterInteraction}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`astro-hero-carousel focus:outline-none ${isPaused ? 'astro-hero--paused' : ''}`}
    >
      {/* ============================================================== */}
      {/* 1. DESKTOP HERO CAROUSEL (lg and above)                        */}
      {/* ============================================================== */}
      <section className="hidden lg:flex relative w-full min-h-[100vh] lg:min-h-[105vh] items-center overflow-hidden m-0 p-0">
        {/* Background Slides (Crossfade opacity 0.9s + subtle zoom 1.00 -> 1.05) */}
        {HERO_SLIDES.map((slide, idx) => {
          const isActive = idx === activeIndex;
          const isOutgoing = idx === outgoingIndex;
          const shouldRenderImg = idx === 0 || secondaryLoaded || isActive || isOutgoing;

          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${idx + 1} of ${HERO_SLIDES.length}`}
              aria-hidden={!isActive}
              className={`astro-hero-slide ${isActive ? 'is-active' : ''} ${isOutgoing ? 'is-outgoing' : ''}`}
            >
              {shouldRenderImg && (
                <picture className="w-full h-full block">
                  <source media="(max-width: 767px)" srcSet="/images/hero-mobile.webp" />
                  <img
                    src={slide.image}
                    alt={language === 'hi' ? slide.altHi : slide.alt}
                    width={1920}
                    height={1080}
                    fetchPriority={idx === 0 ? 'high' : 'low'}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    decoding={idx === 0 ? 'sync' : 'async'}
                    className="astro-hero-slide__img w-full h-full object-cover object-bottom md:object-[right_center]"
                  />
                </picture>
              )}
            </div>
          );
        })}

        {/* Left-side subtle parchment gradient for seamless text contrast (4.5:1+) */}
        <div className="absolute inset-y-0 left-0 w-full lg:w-3/5 bg-gradient-to-r from-[#FAF7F2]/90 via-[#FAF7F2]/50 to-transparent lg:from-[#FAF7F2]/25 lg:via-transparent pointer-events-none z-[3]" />

        {/* Desktop Left/Right Arrow Controls */}
        <button
          type="button"
          onClick={() => {
            pauseForInteraction();
            goToSlide(activeIndex - 1, true);
            scheduleResumeAfterInteraction();
          }}
          onMouseEnter={pauseForInteraction}
          onMouseLeave={scheduleResumeAfterInteraction}
          aria-label={t('Previous slide', 'पिछली स्लाइड')}
          className="hidden lg:flex items-center justify-center absolute left-4 xl:left-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/85 hover:bg-white border border-[#F5C252]/70 hover:border-[#F5C252] text-[#79243b] shadow-sm hover:shadow-md transition-all cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => {
            pauseForInteraction();
            goToSlide(activeIndex + 1, true);
            scheduleResumeAfterInteraction();
          }}
          onMouseEnter={pauseForInteraction}
          onMouseLeave={scheduleResumeAfterInteraction}
          aria-label={t('Next slide', 'अगली स्लाइड')}
          className="hidden lg:flex items-center justify-center absolute right-4 xl:right-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/85 hover:bg-white border border-[#F5C252]/70 hover:border-[#F5C252] text-[#79243b] shadow-sm hover:shadow-md transition-all cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* Left Text Column & Controls */}
        <div className="relative z-10 w-full pl-6 sm:pl-10 md:pl-14 lg:pl-16 xl:pl-24 pr-6 pt-28 sm:pt-32 lg:pt-24 pb-16 flex items-center justify-start">
          <div
            className="w-full max-w-lg lg:max-w-xl text-left"
            onMouseEnter={pauseForInteraction}
            onMouseLeave={scheduleResumeAfterInteraction}
          >
            {/* Active Slide Text Block (Staggered Entrance, Single <h1> on Slide 1) */}
            {HERO_SLIDES.map((slide, idx) => {
              const isActive = idx === activeIndex;
              if (!isActive) return null;

              const HeadingTag = idx === 0 ? 'h1' : 'h2';
              return (
                <div
                  key={`${slide.id}-${activeIndex}`}
                  className={`astro-hero-text-group space-y-6 ${isTextExiting ? 'is-exiting' : ''}`}
                >
                  <div className="astro-hero-title">
                    <HeadingTag className={`${cormorantGaramond.className} text-3xl sm:text-4xl lg:text-[48px] xl:text-[54px] font-bold text-[#4A151B] leading-[1.15] tracking-tight`}>
                      {renderHeadlineLines(slide)}
                    </HeadingTag>
                  </div>

                  <p className={`${dmSans.className} astro-hero-subtitle text-stone-700 text-xs sm:text-sm lg:text-[15.5px] font-normal leading-[1.65] max-w-[460px] lg:max-w-[480px]`}>
                    {language === 'hi' ? slide.paragraphHi : slide.paragraphEn}
                  </p>

                  <div className="astro-hero-cta-wrap flex flex-wrap items-center gap-3.5 pt-2">
                    <Link
                      href={slide.href}
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => {
                        if (slide.href === '/appointment' && typeof window !== 'undefined') {
                          window.dispatchEvent(new CustomEvent('astro_reset_booking'));
                        }
                      }}
                      className={`${dmSans.className} astro-hero-btn shine px-6 sm:px-7 py-3 rounded-full bg-[#79243b] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] flex items-center gap-2 cursor-pointer`}
                    >
                      {renderCtaIcon(slide.icon)}
                      <span className="text-shiny-gold font-bold text-xs sm:text-sm tracking-wide">
                        {language === 'hi' ? slide.ctaLabelHi : slide.ctaLabelEn}
                      </span>
                      <span className="astro-hero-btn__arrow text-[#F5C252] ml-0.5 font-bold" aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 2. MOBILE HERO CAROUSEL (Below lg)                             */}
      {/* ============================================================== */}
      <section className="flex lg:hidden flex-col w-full bg-[#FFF8EE] relative overflow-hidden m-0 p-0">
        {/* Top: Portrait Image Crossfade Stack */}
        <div className="relative w-full aspect-[4/4.3] xs:aspect-[4/4.1] sm:aspect-[4/3.2] overflow-hidden">
          {HERO_SLIDES.map((slide, idx) => {
            const isActive = idx === activeIndex;
            const isOutgoing = idx === outgoingIndex;
            const shouldRenderImg = idx === 0 || secondaryLoaded || isActive || isOutgoing;

            return (
              <div
                key={`mobile-img-${slide.id}`}
                aria-hidden={!isActive}
                className={`astro-hero-slide ${isActive ? 'is-active' : ''} ${isOutgoing ? 'is-outgoing' : ''}`}
              >
                {shouldRenderImg && (
                  <img
                    src={slide.mobileImage || slide.image}
                    alt={language === 'hi' ? slide.altHi : slide.alt}
                    width={750}
                    height={800}
                    fetchPriority={idx === 0 ? 'high' : 'low'}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    decoding={idx === 0 ? 'sync' : 'async'}
                    className="astro-hero-slide__img w-full h-full object-cover object-[75%_center]"
                  />
                )}
              </div>
            );
          })}

          {/* Smooth gradient blend into the Warm Ivory text area below */}
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#FFF8EE] via-[#FFF8EE]/65 to-transparent pointer-events-none z-[3]" />
        </div>

        {/* Bottom: Warm Parchment Text Section with Vedic Watermarks */}
        <div className="relative w-full bg-[#FFF8EE] px-5 sm:px-8 pt-1 pb-10 flex flex-col justify-start">
          {/* Rotating Saffron & Pink Astrological Mandala Watermarks */}
          <div
            className="mandala-saffron-pink animate-spin-slow absolute -left-14 top-2 w-48 h-48 pointer-events-none select-none"
            style={{ opacity: 0.45 }}
            aria-hidden="true"
          />
          <div
            className="yantra-saffron-pink animate-spin-slow-reverse absolute -right-14 top-16 w-48 h-48 pointer-events-none select-none"
            style={{ opacity: 0.42 }}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full max-w-md mx-auto text-left">
            {HERO_SLIDES.map((slide, idx) => {
              const isActive = idx === activeIndex;
              if (!isActive) return null;

              const HeadingTag = idx === 0 ? 'h1' : 'h2';
              return (
                <div
                  key={`mobile-txt-${slide.id}-${activeIndex}`}
                  className={`astro-hero-text-group space-y-4 ${isTextExiting ? 'is-exiting' : ''}`}
                >
                  <HeadingTag className={`${cormorantGaramond.className} astro-hero-title astro-hero-mobile-h1 font-bold text-[#4A151B] leading-[1.18] tracking-tight`}>
                    {renderHeadlineLines(slide)}
                  </HeadingTag>

                  <p className={`${dmSans.className} astro-hero-subtitle text-[#573323] text-xs xs:text-[13.5px] sm:text-[14.5px] font-normal leading-[1.65]`}>
                    {language === 'hi' ? slide.paragraphHi : slide.paragraphEn}
                  </p>

                  <div className="astro-hero-cta-wrap flex flex-col gap-3 pt-2">
                    <Link
                      href={slide.href}
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => {
                        if (slide.href === '/appointment' && typeof window !== 'undefined') {
                          window.dispatchEvent(new CustomEvent('astro_reset_booking'));
                        }
                      }}
                      className={`${dmSans.className} astro-hero-btn shine w-full py-3.5 rounded-full bg-[#79243b] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] flex items-center justify-center gap-2 cursor-pointer`}
                    >
                      {renderCtaIcon(slide.icon)}
                      <span className="text-shiny-gold font-bold text-sm tracking-wide">
                        {language === 'hi' ? slide.ctaLabelHi : slide.ctaLabelEn}
                      </span>
                      <span className="astro-hero-btn__arrow text-[#F5C252] font-bold ml-0.5" aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
