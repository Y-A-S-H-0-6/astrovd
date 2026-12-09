'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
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

  // Autoplay & Progress Bar state
  const AUTOPLAY_DURATION = 4500;
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Touch and drag states
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchDeltaX, setTouchDeltaX] = useState<number>(0);
  const [mouseStartX, setMouseStartX] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(typeof window !== 'undefined' && window.innerWidth < 640);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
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
    if (isPaused || isDragging || selectedService) return;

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
  }, [isPaused, isDragging, selectedService, currentIndex]);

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
    if (isDragging) return;
    if (index === currentIndex) {
      openServiceDetails(catalogId);
    } else {
      setProgress(0);
      setCurrentIndex(index);
    }
  };

  // Touch swipe handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
    setTouchDeltaX(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX !== null) {
      setTouchDeltaX(e.touches[0].clientX - touchStartX);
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
    <section className="relative w-full bg-gradient-to-b from-[#FFF8EE] via-[#FFF3D6] to-[#FFF8EE] pt-16 sm:pt-20 lg:pt-28 pb-10 sm:pb-14 px-4 sm:px-6 lg:px-12 overflow-hidden selection:bg-amber-400">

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
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center relative z-10">

        {/* Left Column: Heading, Subtitle, Divider & Explore Button */}
        <div className="lg:col-span-4 space-y-4 sm:space-y-5 text-left z-10 pl-2 sm:pl-0 antialiased">
          <div className="space-y-2">
            <span className="text-xs sm:text-sm font-bold tracking-[0.24em] text-[#7A1F3D] uppercase inline-block border-b-2 border-[#7A1F3D] pb-0.5 leading-tight">
              {t('SERVICES', 'वैदिक सेवाएं')}
            </span>

            {/* Main Headline with Burgundy Theme on 'Every Chapter' */}
            <h2 className={`${cormorantGaramond.className} text-3xl sm:text-4xl lg:text-[48px] font-bold text-[#2A080C] leading-[1.08] tracking-tight`}>
              {language === 'hi' ? (
                <>
                  जीवन के{' '}
                  <span className="text-[#79243b]">
                    हर पड़ाव
                  </span>{' '}
                  के लिए<br />
                  दैवीय व सटीक<br />
                  मार्गदर्शन
                </>
              ) : (
                <>
                  Guidance for<br />
                  <span className="text-[#79243b]">
                    Every Chapter
                  </span>{' '}
                  of<br />
                  Your Life
                </>
              )}
            </h2>
          </div>

          <p className="text-stone-700 font-medium text-xs sm:text-sm leading-relaxed max-w-[340px] sm:max-w-sm">
            {t(
              'From 1-on-1 spiritual consultations to finding the right career path — explore our wide range of personalised Vedic astrology services.',
              'प्रत्यक्ष आध्यात्मिक परामर्श से लेकर सही करियर मार्ग तक — हमारी व्यक्तिगत वैदिक ज्योतिष सेवाओं का अन्वेषण करें।'
            )}
          </p>

          <div className="pt-2">
            <Link
              href="/services"
              className="shine shine-md inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] hover:scale-105 transition-all duration-300 cursor-pointer"
            >
              <span className="text-shiny-gold font-bold text-xs sm:text-sm tracking-wide">{t('Explore All Services', 'सभी सेवाएं देखें')}</span>
              <span className="text-sm font-serif text-[#F5C252]">→</span>
            </Link>
          </div>
        </div>

        {/* Right Column: 3D Curved Interactive Service Carousel */}
        <div
          className="lg:col-span-8 relative flex flex-col items-center justify-center min-h-[460px] select-none"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        >

          {/* Navigation Arrows: Horizontal Pill / Capsule Stadium Shape */}
          <button
            type="button"
            onClick={handlePrev}
            className="absolute left-0 sm:-left-12 lg:-left-16 top-1/2 -translate-y-1/2 z-30 w-14 h-9 sm:w-16 sm:h-10 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] text-[#F5C252] hover:scale-105 flex items-center justify-center transition-all cursor-pointer active:scale-95"
            aria-label="Previous service"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="absolute right-0 sm:-right-12 lg:-right-16 top-1/2 -translate-y-1/2 z-30 w-14 h-9 sm:w-16 sm:h-10 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] text-[#F5C252] hover:scale-105 flex items-center justify-center transition-all cursor-pointer active:scale-95"
            aria-label="Next service"
          >
            <ArrowRight className="w-5 h-5 stroke-[2.2]" />
          </button>

          {/* Cards Track Container with Perspective */}
          <div className="relative w-full h-[400px] sm:h-[430px] flex items-center justify-center overflow-visible">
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
              const stepOffset = isMobile ? 120 : 175;
              const translateX = diff * stepOffset;
              const scale = isCenter ? (isMobile ? 1.02 : 1.08) : Math.abs(diff) === 1 ? (isMobile ? 0.82 : 0.90) : (isMobile ? 0.68 : 0.78);
              const rotateY = diff * -12;
              const zIndex = 20 - Math.abs(diff) * 5;
              const opacity = isCenter ? 1 : Math.abs(diff) === 1 ? 0.88 : 0.65;

              return (
                <div
                  key={item.id}
                  onClick={() => handleCardClick(index, item.catalogId)}
                  className="absolute cursor-pointer transition-all duration-500 ease-out origin-center"
                  style={{
                    transform: `translateX(${translateX}px) scale(${scale}) perspective(1000px) rotateY(${rotateY}deg)`,
                    zIndex,
                    opacity,
                  }}
                >
                  {isCenter ? (
                    /* Center Highlighted Card */
                    <div className="w-[240px] sm:w-[260px] rounded-3xl overflow-hidden bg-white shadow-2xl transition-all hover:shadow-amber-900/20 group">
                      {/* Top Image */}
                      <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-stone-100">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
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
                      <div className="p-4 sm:p-5 pt-2 text-center bg-gradient-to-b from-white via-[#FCFAF5] to-[#FBF8F1] space-y-2 antialiased">
                        {(() => {
                          const fullTitle = language === 'hi' ? item.titleHi : item.title;
                          const cleanTitle = fullTitle.replace(/\s*\([^)]*\)/g, '').trim() || fullTitle;
                          return (
                            <h3
                              className="font-serif font-bold text-lg sm:text-[20px] text-[#2C0A0E] group-hover:text-[#7A1F3D] transition-colors leading-snug tracking-tight truncate whitespace-nowrap overflow-hidden block"
                              title={fullTitle}
                            >
                              {cleanTitle}
                            </h3>
                          );
                        })()}
                        <p className="text-xs sm:text-[13px] text-stone-700 font-medium leading-relaxed line-clamp-2 px-1">
                          {language === 'hi' ? item.descHi : item.desc}
                        </p>

                        <div className="pt-2 flex justify-center">
                          <Link
                            href={`/services/${item.catalogId}`}
                            onClick={(e) => e.stopPropagation()}
                            className="w-10 h-10 sm:w-11 sm:h-11 aspect-square rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] text-[#F5C252] flex items-center justify-center shadow-[0_0_10px_rgba(245,194,82,0.35)] hover:shadow-[0_0_16px_rgba(245,194,82,0.6)] transition-all hover:scale-110 active:scale-95 cursor-pointer"
                            aria-label="View service details"
                          >
                            <ArrowRight className="w-4 h-4 sm:w-4.5 sm:h-4.5 stroke-[2.2] text-[#F5C252]" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Flanking Surrounding Cards */
                    <div className="w-[200px] sm:w-[220px] h-[330px] sm:h-[350px] rounded-3xl overflow-hidden relative shadow-xl border border-stone-200/60 group hover:border-stone-300 hover:shadow-2xl transition-all duration-300">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      {/* High-contrast text overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent flex flex-col justify-end p-4 text-center antialiased">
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

          {/* Bottom Segmented Coloured Progress Bar Track */}
          <div
            className="flex items-center gap-2 sm:gap-2.5 pt-6"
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
                  className={`group relative h-2.5 rounded-full overflow-hidden transition-all duration-300 cursor-pointer ${
                    isActive
                      ? 'bg-[#79243b]/20 border-[1.5px] border-[#F5C252] shadow-[0_0_12px_rgba(245,194,82,0.55)]'
                      : 'bg-stone-300 hover:bg-[#F5C252]/40 border border-[#F5C252]/30'
                  }`}
                  style={{
                    width: isActive ? (isMobile ? '56px' : '76px') : (isMobile ? '16px' : '22px'),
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
