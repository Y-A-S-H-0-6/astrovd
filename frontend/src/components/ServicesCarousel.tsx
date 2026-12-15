'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Cormorant_Garamond } from 'next/font/google';
import { ArrowLeft, ArrowRight, Flame, Gem, UserCheck, Heart, Briefcase } from 'lucide-react';

const cormorantGaramond = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
});
import { useLanguage } from '../context/LanguageContext';
import { getServiceById, ServiceItem as CatalogServiceItem, SERVICES_CATALOGUE } from '../data/servicesData';
import { SERVICES_TRANSLATIONS } from '../data/servicesTranslations';
import { SpatialServiceModal } from './SpatialServiceModal';

interface ServiceCarouselItem {
  id: string;
  catalogId: string;
  title: string;
  titleHi: string;
  desc: string;
  descHi: string;
  image: string;
}

const servicesData: ServiceCarouselItem[] = [
  {
    id: 'gemstones',
    catalogId: 'lucky_gem_stone',
    title: 'Gemstones Guidance',
    titleHi: 'रत्न परामर्श व धारण विधि',
    desc: 'Astrological gemstones energized for planetary empowerment.',
    descHi: 'ग्रह शांति व सकारात्मक ऊर्जा के लिए प्राण-प्रतिष्ठित शुद्ध रत्न।',
    image: '/services/gemstones.jpg',
  },
  {
    id: 'puja',
    catalogId: 'booking_for_pooja',
    title: 'Puja & Remedies',
    titleHi: 'वैदिक पूजा व अनुष्ठान',
    desc: 'Sacred Vedic yagya & havan rituals for divine blessings.',
    descHi: 'विद्वान वैदिक ब्राह्मणों द्वारा वैदिक यज्ञ एवं महामृत्युंजय हवन।',
    image: '/services/puja.jpg',
  },
  {
    id: 'consultation',
    catalogId: 'general_consultation',
    title: 'Personal Consultation',
    titleHi: 'व्यक्तिगत ज्योतिष परामर्श',
    desc: 'Direct 1-on-1 personalized guidance with Dr. Pandit Vishal Dubey Ji.',
    descHi: 'डॉ. पंडित विशाल दुबे जी के साथ जीवन, स्वास्थ्य व संकट निवारण पर प्रत्यक्ष मार्गदर्शन।',
    image: '/services/consultation.webp',
  },
  {
    id: 'marriage',
    catalogId: 'marriage_match_making',
    title: 'Marriage Matching',
    titleHi: 'कुंडली मिलान व विवाह',
    desc: '36 Gunas Vedic Ashtakoot compatibility matching.',
    descHi: '36 गुण अष्टकूट वैदिक मिलान, मांगलिक विचार व सुखद वैवाहिक जीवन।',
    image: '/services/marriage.jpg',
  },
  {
    id: 'career',
    catalogId: 'astrological_consultation',
    title: 'Career & Finance Guidance',
    titleHi: 'करियर, व्यापार व धन लाभ',
    desc: 'Planetary periods (Dasha) for wealth and profession timing.',
    descHi: 'दशम भाव विश्लेषण, व्यवसाय में स्थिरता व आर्थिक उन्नति के उपाय।',
    image: '/services/career.jpg',
  },
];

const renderServiceBadgeIcon = (id: string, catalogId?: string) => {
  switch (id) {
    case 'consultation':
      return <UserCheck className="w-5 h-5 text-[#5B0D15] fill-amber-700/20 stroke-[2.3]" />;
    case 'gemstones':
      return <Gem className="w-5 h-5 fill-amber-600 text-[#5B0D15]" />;
    case 'puja':
      return <Flame className="w-5 h-5 fill-amber-600 text-amber-700 animate-pulse" />;
    case 'marriage':
      return <Heart className="w-5 h-5 fill-amber-600 text-[#5B0D15]" />;
    case 'career':
      return <Briefcase className="w-5 h-5 text-[#5B0D15] fill-amber-700/20 stroke-[2.2]" />;
    default:
      if (catalogId?.includes('consultation')) {
        return <UserCheck className="w-5 h-5 text-[#5B0D15] stroke-[2.3]" />;
      }
      if (catalogId?.includes('gem')) {
        return <Gem className="w-5 h-5 fill-amber-600 text-[#5B0D15]" />;
      }
      if (catalogId?.includes('marriage') || catalogId?.includes('love')) {
        return <Heart className="w-5 h-5 fill-amber-600 text-[#5B0D15]" />;
      }
      if (catalogId?.includes('pooja') || catalogId?.includes('havan')) {
        return <Flame className="w-5 h-5 fill-amber-600 text-amber-700 animate-pulse" />;
      }
      return <UserCheck className="w-5 h-5 text-[#5B0D15] stroke-[2.3]" />;
  }
};

export const ServicesCarousel: React.FC = () => {
  const { t, language } = useLanguage();
  // Default to Kundli (index 2) as in the reference image
  const [currentIndex, setCurrentIndex] = useState(2);
  const [selectedService, setSelectedService] = useState<CatalogServiceItem | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const sectionRef = useRef<HTMLElement | null>(null);

  // Autoplay & Progress Bar state
  const AUTOPLAY_DURATION = 4500;
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isTouching, setIsTouching] = useState(false);

  // Touch and drag states
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchDeltaX, setTouchDeltaX] = useState<number>(0);
  const [didSwipe, setDidSwipe] = useState(false);
  const [mouseStartX, setMouseStartX] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(typeof window !== 'undefined' && window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);

    const motionQuery = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    if (motionQuery) {
      setPrefersReducedMotion(motionQuery.matches);
      const onMotionChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
      motionQuery.addEventListener('change', onMotionChange);
      return () => {
        window.removeEventListener('resize', checkMobile);
        motionQuery.removeEventListener('change', onMotionChange);
      };
    }

    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry.isIntersecting),
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handlePrev = () => {
    setProgress(0);
    setCurrentIndex((prev) => (prev === 0 ? servicesData.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setProgress(0);
    setCurrentIndex((prev) => (prev === servicesData.length - 1 ? 0 : prev + 1));
  };

  // Continuous smooth autoplay with active slide filling progress bar
  useEffect(() => {
    if (isPaused || isTouching || isDragging || selectedService || !isInView || prefersReducedMotion) return;

    const stepMs = 40;
    const increment = (stepMs / AUTOPLAY_DURATION) * 100;

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          handleNext();
          return 0;
        }
        return prev + increment;
      });
    }, stepMs);

    return () => clearInterval(interval);
  }, [isPaused, isTouching, isDragging, selectedService, isInView, prefersReducedMotion, currentIndex]);

  const openServiceDetails = (catalogId: string) => {
    const fullService =
      getServiceById(catalogId) ||
      SERVICES_CATALOGUE.find((s) => s.id === catalogId) ||
      SERVICES_CATALOGUE[0];
    if (fullService) {
      setSelectedService(fullService);
    }
  };

  const handleCardClick = (index: number, catalogId: string) => {
    if (isDragging || didSwipe) return;
    if (index === currentIndex) {
      openServiceDetails(catalogId);
    } else if (!isMobile) {
      setProgress(0);
      setCurrentIndex(index);
    }
  };

  // Touch swipe handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    setIsTouching(true);
    setDidSwipe(false);
    setTouchStartX(e.touches[0].clientX);
    setTouchDeltaX(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX !== null) {
      const delta = e.touches[0].clientX - touchStartX;
      setTouchDeltaX(delta);
      if (Math.abs(delta) > 10) {
        setDidSwipe(true);
      }
    }
  };

  const handleTouchEnd = () => {
    if (touchStartX !== null) {
      if (touchDeltaX < -45) {
        handleNext();
      } else if (touchDeltaX > 45) {
        handlePrev();
      }
    }
    setTouchStartX(null);
    setTouchDeltaX(0);
    setIsTouching(false);
    setTimeout(() => setDidSwipe(false), 120);
  };

  // Mouse drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    setMouseStartX(e.clientX);
    setIsDragging(false);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (mouseStartX !== null) {
      const delta = e.clientX - mouseStartX;
      if (Math.abs(delta) > 10) {
        setIsDragging(true);
      }
    }
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (mouseStartX !== null && isDragging) {
      const delta = e.clientX - mouseStartX;
      if (delta < -45) {
        handleNext();
      } else if (delta > 45) {
        handlePrev();
      }
    }
    setMouseStartX(null);
    setTimeout(() => setIsDragging(false), 50);
  };

  const openWhatsApp = (title: string) => {
    if (typeof window !== 'undefined') {
      window.open(
        `https://wa.me/919826012345?text=Hello%20AstroVD,%20I%20would%20like%20to%20inquire%20about%20booking:%20${encodeURIComponent(title)}`,
        '_blank'
      );
    }
  };

  return (
    <section
      ref={sectionRef}
      className="relative w-full bg-gradient-to-b from-[#FFF8EE] via-[#FFF3D6] to-[#FFF8EE] pt-6 pb-[88px] px-4 md:pt-20 lg:pt-28 md:pb-14 md:px-6 lg:px-12 overflow-hidden selection:bg-amber-400"
    >

      {/* 1. Background Watermarks: Rotating Saffron & Pink Mandalas */}
      <div
        className="absolute top-1/2 -left-24 sm:-left-36 pointer-events-none select-none"
        style={{ opacity: 0.14, transform: 'translate(-25%, -50%)' }}
      >
        <div className="mandala-saffron-pink animate-spin-slow w-80 sm:w-[420px] h-80 sm:h-[420px]" />
      </div>
      <div
        className="yantra-saffron-pink animate-spin-slow-reverse absolute top-1/2 -right-20 sm:-right-28 -translate-y-1/2 w-80 sm:w-[420px] h-80 sm:h-[420px] pointer-events-none select-none"
        style={{ opacity: 0.25 }}
      />

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-8 lg:gap-12 items-center relative z-10">

        {/* Left Column: Heading, Subtitle, Divider & Explore Button (contents on mobile for CSS-only ordering) */}
        <div className="contents lg:block lg:col-span-4 lg:space-y-5 lg:text-left z-10 antialiased">
          <div className="order-1 lg:order-none text-center lg:text-left mb-5 md:mb-0">
            <span className="font-serif text-3xl sm:text-4xl font-bold text-[#7A1F3D] leading-tight underline underline-offset-8 decoration-2 decoration-[#7A1F3D] lowercase first-letter:uppercase tracking-normal inline-block mx-auto md:mx-0 md:font-sans md:text-sm md:tracking-[0.24em] md:uppercase md:no-underline md:border-b-2 md:border-[#7A1F3D] md:pb-0.5">
              {t('SERVICES', 'वैदिक सेवाएं')}
            </span>

            {/* Main Headline with Burgundy Theme on 'Every Chapter' */}
            <h2 className={`font-sans font-normal text-[clamp(11px,3.3vw,12px)] sm:text-sm text-[#57534E] leading-relaxed mt-2 whitespace-nowrap md:mt-2 md:whitespace-normal md:font-bold md:text-[#2A080C] md:text-4xl lg:text-[48px] md:leading-[1.08] md:tracking-tight md:${cormorantGaramond.className}`}>
              {language === 'hi' ? (
                <>
                  जीवन के{' '}
                  <span className="text-inherit md:text-[#79243b]">
                    हर पड़ाव
                  </span>{' '}
                  के लिए<br className="hidden md:inline" />{' '}
                  दैवीय व सटीक<br className="hidden md:inline" />{' '}
                  मार्गदर्शन
                </>
              ) : (
                <>
                  Guidance for<br className="hidden md:inline" />{' '}
                  <span className="text-inherit md:text-[#79243b]">
                    Every Chapter
                  </span>{' '}
                  of<br className="hidden md:inline" />{' '}
                  Your Life
                </>
              )}
            </h2>
          </div>

          <p className="hidden md:block text-stone-700 font-medium text-sm leading-relaxed max-w-sm">
            {t(
              'From 1-on-1 spiritual consultations to finding the right career path — explore our wide range of personalised Vedic astrology services.',
              'प्रत्यक्ष आध्यात्मिक परामर्श से लेकर सही करियर मार्ग तक — हमारी व्यक्तिगत वैदिक ज्योतिष सेवाओं का अन्वेषण करें।'
            )}
          </p>

          <div className="order-3 lg:order-none mt-5 lg:mt-0 pt-0 lg:pt-2 flex justify-center lg:justify-start">
            <Link
              href="/services"
              className="shine shine-md w-full max-w-[320px] md:w-auto md:max-w-none h-12 md:h-auto justify-center inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#79243b] md:hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] md:hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] md:hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] md:hover:scale-105 transition-all duration-300 cursor-pointer"
            >
              <span className="text-shiny-gold font-bold text-xs sm:text-sm tracking-wide">{t('Explore All Services', 'सभी सेवाएं देखें')}</span>
              <span className="text-sm font-serif text-[#F5C252]">→</span>
            </Link>
          </div>
        </div>

        {/* Right Column: 3D Curved Interactive Service Carousel (order-2 on mobile) */}
        <div
          className="order-2 lg:order-none lg:col-span-8 relative flex flex-col items-center justify-center min-h-0 md:min-h-[460px] select-none"
          style={{ touchAction: 'pan-y' }}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        >

          {/* Navigation Arrows: Desktop/Tablet Side Pills */}
          <button
            type="button"
            onClick={handlePrev}
            className="hidden md:flex absolute -left-12 lg:-left-16 top-1/2 -translate-y-1/2 z-30 w-16 h-10 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] text-[#F5C252] hover:scale-105 items-center justify-center transition-all cursor-pointer active:scale-95"
            aria-label="Previous service"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="hidden md:flex absolute -right-12 lg:-right-16 top-1/2 -translate-y-1/2 z-30 w-16 h-10 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] text-[#F5C252] hover:scale-105 items-center justify-center transition-all cursor-pointer active:scale-95"
            aria-label="Next service"
          >
            <ArrowRight className="w-5 h-5 stroke-[2.2]" />
          </button>

          {/* Cards Track Container with Perspective */}
          <div className="relative w-full h-[410px] md:h-[430px] flex items-center justify-center overflow-visible">
            {servicesData.map((item, index) => {
              // Calculate relative position (-2, -1, 0, 1, 2)
              const count = servicesData.length;
              let diff = (index - currentIndex + count) % count;
              if (diff > count / 2) diff -= count;

              // Only render items within a 2-step radius
              const isVisible = Math.abs(diff) <= 2;
              if (!isVisible) return null;

              const isCenter = diff === 0;

              // Positioning and transformation calculations for the 3D curve
              const translateXValue = isMobile ? `calc(${diff} * min(72vw, 290px))` : `${diff * 175}px`;
              const scale = isCenter ? (isMobile ? 1 : 1.08) : Math.abs(diff) === 1 ? 0.90 : (isMobile ? 0.78 : 0.78);
              const rotateY = isMobile ? diff * -6 : diff * -12;
              const zIndex = 20 - Math.abs(diff) * 5;
              const opacity = isCenter ? 1 : Math.abs(diff) === 1 ? (isMobile ? 0.55 : 0.88) : (isMobile ? 0 : 0.65);

              return (
                <div
                  key={item.id}
                  onClick={() => handleCardClick(index, item.catalogId)}
                  className="absolute cursor-pointer transition-all duration-500 ease-out origin-center"
                  style={{
                    transform: `translateX(${translateXValue}) scale(${scale}) perspective(1000px) rotateY(${rotateY}deg)`,
                    zIndex,
                    opacity,
                    pointerEvents: isMobile && !isCenter ? 'none' : 'auto',
                  }}
                >
                  {isCenter ? (
                    /* Center Highlighted Card */
                    <div className="w-[min(78vw,320px)] md:w-[260px] rounded-3xl overflow-hidden bg-white shadow-2xl transition-all md:hover:shadow-amber-900/20 group">
                      {/* Top Image */}
                      <div className="relative aspect-[4/3] md:aspect-auto md:h-48 w-full overflow-hidden bg-stone-100">
                        <Image
                          src={item.image}
                          alt={item.title}
                          fill
                          sizes="(max-width: 767px) 80vw, 260px"
                          loading={index === 0 ? 'eager' : 'lazy'}
                          className="object-cover md:group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent" />
                      </div>

                      {/* Overlapping Round Floating Consecrated Pulsing Badge */}
                      <div className="relative flex justify-center -mt-6 z-10">
                        <div className="relative w-12 h-12 rounded-full bg-white p-1 shadow-md border border-amber-300 flex items-center justify-center animate-flame-pulse">
                          <div className="w-full h-full rounded-full bg-gradient-to-tr from-amber-500 to-amber-200 flex items-center justify-center text-[#5B0D15]">
                            {renderServiceBadgeIcon(item.id, item.catalogId)}
                          </div>
                        </div>
                      </div>

                      {/* Bottom Content Area */}
                      <div className="px-4 pt-2 pb-4 md:p-5 md:pt-2 text-center bg-gradient-to-b from-white via-[#FCFAF5] to-[#FBF8F1] space-y-2 antialiased">
                        {(() => {
                          const fullTitle = language === 'hi' ? item.titleHi : item.title;
                          const cleanTitle = fullTitle.replace(/\s*\([^)]*\)/g, '').trim() || fullTitle;
                          return (
                            <h3
                              className="font-serif font-bold text-[20px] bg-gradient-to-r from-[#8A6114] via-[#D49B2A] to-[#9E7018] bg-clip-text text-transparent drop-shadow-[0_1px_1px_rgba(244,185,67,0.35)] transition-colors leading-snug tracking-tight truncate whitespace-nowrap overflow-hidden block"
                              title={fullTitle}
                            >
                              {cleanTitle}
                            </h3>
                          );
                        })()}
                        <p className="text-[13.5px] md:text-[13px] text-stone-700 font-medium leading-relaxed line-clamp-2 px-1">
                          {language === 'hi' ? item.descHi : item.desc}
                        </p>

                        <div className="pt-2 flex justify-center">
                          <Link
                            href={`/services/${item.catalogId}`}
                            onClick={(e) => e.stopPropagation()}
                            className="w-11 h-11 aspect-square rounded-full bg-[#79243b] md:hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] md:hover:border-[#FFEAA0] text-[#F5C252] flex items-center justify-center shadow-[0_0_10px_rgba(245,194,82,0.35)] md:hover:shadow-[0_0_16px_rgba(245,194,82,0.6)] transition-all md:hover:scale-110 active:scale-95 cursor-pointer"
                            aria-label="View service details"
                          >
                            <ArrowRight className="w-4.5 h-4.5 stroke-[2.2] text-[#F5C252]" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Flanking Surrounding Cards */
                    <div className="w-[min(78vw,320px)] md:w-[220px] h-[340px] md:h-[350px] rounded-3xl overflow-hidden relative shadow-xl border border-stone-200/60 group md:hover:border-stone-300 md:hover:shadow-2xl transition-all duration-300">
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        sizes="(max-width: 767px) 80vw, 220px"
                        loading={index === 0 ? 'eager' : 'lazy'}
                        className="object-cover md:group-hover:scale-105 transition-transform duration-500"
                      />
                      {/* High-contrast text overlay (hidden on mobile so no half-cut text peeks) */}
                      <div className="hidden md:flex absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent flex-col justify-end p-4 text-center antialiased">
                        <h4 className="font-serif font-bold text-sm sm:text-base text-white tracking-wide drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
                          {language === 'hi' ? item.titleHi : item.title}
                        </h4>
                        <span className="text-[11px] text-amber-300 font-semibold drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] mt-1 inline-flex items-center justify-center gap-1 opacity-90 group-hover:opacity-100 transition-opacity">
                          {t('View Service', 'विवरण देखें')} →
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Bottom Controls: Mobile (Arrows + Dots in one row) / Desktop (Dots only) */}
          <div className="mt-3 mb-4 md:mt-0 md:mb-0 md:pt-6 flex items-center justify-center gap-3 md:gap-2.5 w-full">
            <button
              type="button"
              onClick={handlePrev}
              className="flex md:hidden w-11 h-11 rounded-full bg-[#79243b] border-[1.5px] border-[#F5C252] shadow-[0_0_12px_rgba(245,194,82,0.35)] text-[#F5C252] items-center justify-center transition-transform active:scale-95 cursor-pointer shrink-0"
              aria-label="Previous service"
            >
              <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
            </button>

            <div
              className="flex items-center gap-2 md:gap-2.5"
              role="tablist"
              aria-label="Services carousel slides"
            >
              {servicesData.map((service, dotIdx) => {
                const isActive = dotIdx === currentIndex;
                return (
                  <button
                    key={dotIdx}
                    onClick={() => {
                      setCurrentIndex(dotIdx);
                      setProgress(0);
                    }}
                    className={`group relative h-2 md:h-2.5 rounded-full overflow-hidden transition-all duration-300 cursor-pointer ${
                      isActive
                        ? 'bg-[#79243b]/20 border-[1.5px] border-[#F5C252] shadow-[0_0_12px_rgba(245,194,82,0.55)]'
                        : 'bg-stone-300 md:hover:bg-[#F5C252]/40 border border-[#F5C252]/30'
                    }`}
                    style={{
                      width: isActive ? (isMobile ? '40px' : '76px') : (isMobile ? '8px' : '22px'),
                    }}
                    aria-label={`Go to slide ${dotIdx + 1}: ${service.title}`}
                    aria-selected={isActive}
                    role="tab"
                  >
                    {/* Animated filling progress bar for active slide */}
                    {isActive && (
                      <div
                        className="h-full rounded-full transition-[width] duration-75 ease-linear shadow-xs bg-[#79243b] border-r-2 border-[#FFEAA0] shadow-[0_0_8px_#F5C252]"
                        style={{
                          width: `${Math.min(progress, 100)}%`,
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="flex md:hidden w-11 h-11 rounded-full bg-[#79243b] border-[1.5px] border-[#F5C252] shadow-[0_0_12px_rgba(245,194,82,0.35)] text-[#F5C252] items-center justify-center transition-transform active:scale-95 cursor-pointer shrink-0"
              aria-label="Next service"
            >
              <ArrowRight className="w-5 h-5 stroke-[2.2]" />
            </button>
          </div>

        </div>
      </div>

      {/* Interactive Spatial Service Details Modal */}
      {selectedService && (() => {
        const tr = language === 'hi' ? SERVICES_TRANSLATIONS[selectedService.id] : null;
        const displayTitle = tr ? tr.titleHi : selectedService.title;
        const displayCatTag = tr ? tr.categoryTagHi : selectedService.categoryTag;
        const displayPandit = tr ? tr.panditHi : selectedService.pandit;
        const displayDesc = tr ? tr.descHi : selectedService.desc;
        const displayBadge = tr && tr.badgeHi ? tr.badgeHi : selectedService.badge;

        return (
          <SpatialServiceModal
            service={selectedService}
            displayTitle={displayTitle}
            displayCatTag={displayCatTag}
            displayPandit={displayPandit}
            displayDesc={displayDesc}
            displayBadge={displayBadge}
            isOpen={!!selectedService}
            onClose={() => setSelectedService(null)}
            onWhatsApp={openWhatsApp}
            t={t}
            language={language}
          />
        );
      })()}
    </section>
  );
};
