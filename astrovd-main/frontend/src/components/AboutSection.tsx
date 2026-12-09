'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  Award,
  CheckCircle,
  BookOpen,
  GraduationCap,
  Star,
  Compass,
  ZoomIn,
  X,
  FileCheck2,
} from 'lucide-react';
import { SectionDivider } from './SectionDivider';
import { useLanguage } from '../context/LanguageContext';
import { FounderSection } from './founder-section';
import { CornerOrnament } from './CornerOrnament';
import {
  OmDivider,
  ThinDiamondDivider,
  BookOpenIcon,
  TempleIcon,
  PeopleIcon,
  StarIcon,
} from './founder';

interface AboutSectionProps {
  isHomePage?: boolean;
}

// Configured prominent trust statistics
const ABOUT_STATS_CONFIG = {
  devotees: 50000,
  reviews: 15000,
  years: 15,
};

// Reusable Count-Up Animation triggered when scrolled into view (800ms, respecting prefers-reduced-motion)
const AnimatedCounter: React.FC<{ target: number; suffix?: string; duration?: number }> = ({
  target,
  suffix = '',
  duration = 800,
}) => {
  const [count, setCount] = useState(0);
  const elementRef = useRef<HTMLSpanElement>(null);
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    // Respect prefers-reduced-motion: show final value immediately
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCount(target);
      return;
    }

    const el = elementRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !hasAnimated) {
          setHasAnimated(true);
          const startTime = performance.now();

          const updateCounter = (currentTime: number) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            // Smooth ease-out cubic curve
            const easeOutProgress = 1 - Math.pow(1 - progress, 3);
            const currentCount = Math.floor(easeOutProgress * target);
            setCount(currentCount);

            if (progress < 1) {
              requestAnimationFrame(updateCounter);
            } else {
              setCount(target);
            }
          };

          requestAnimationFrame(updateCounter);
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [target, duration, hasAnimated]);

  return (
    <span ref={elementRef} style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}>
      {count.toLocaleString()}
      {suffix && (
        <span
          className="font-normal inline-block ml-0.5 align-middle"
          style={{
            fontWeight: 400,
            fontSize: '0.8em',
            lineHeight: 1,
            transform: 'translateY(-0.06em)',
          }}
        >
          {suffix}
        </span>
      )}
    </span>
  );
};

export const AboutSection: React.FC<AboutSectionProps> = ({ isHomePage = false }) => {
  const { t, language } = useLanguage();
  const founderSectionRef = useRef<HTMLDivElement>(null);
  const [isFounderVisible, setIsFounderVisible] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setIsFounderVisible(true);
      return;
    }

    const el = founderSectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setIsFounderVisible(true);
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const [activeCertificate, setActiveCertificate] = useState<{
    id: string;
    title: string;
    institution: string;
    year: string;
    image: string;
    badge: string;
    description: string;
  } | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveCertificate(null);
    };
    if (activeCertificate) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [activeCertificate]);

  const certificatesData = [
    {
      id: 'phd-vidhya-vachaspati',
      title: t('Vidhya Vachaspati of Philosophy (Ph.D)', 'विद्या वाचस्पति (पीएच.डी. उपाधि)'),
      institution: t('Shree Maharshi College of Vedic Astrology', 'श्री महर्षि कॉलेज ऑफ वैदिक एस्ट्रोलॉजी (उदयपुर)'),
      year: t('Session 2022-2024 • Thesis: "Jyotish Evam Rog" • Feb 2024', 'सत्र 2022-2024 • शोध विषय: "ज्योतिष एवं रोग" • 10 फरवरी 2024'),
      image: '/certificates/phd_vidhya_vachaspati_maharishi_college.webp',
      badge: t('Ph.D. Degree', 'पीएच.डी. उपाधि'),
      icon: GraduationCap,
      description: t(
        'Conferred the doctoral degree of Vidhya Vachaspati of Philosophy in Astrology for original thesis research on "Jyotish Evam Rog" (Medical Astrology).',
        '"ज्योतिष एवं रोग" विषय पर मौलिक शोध प्रबंध प्रस्तुत करने हेतु ज्योतिष शास्त्र में विद्या वाचस्पति (Ph.D.) की सर्वोच्च उपाधि।'
      ),
    },
    {
      id: 'phd-degree-conferral',
      title: t('Doctor of Philosophy (Ph.D) — Jyotish Evam Rog', 'डॉक्टर ऑफ फिलॉसफी (Ph.D) — ज्योतिष एवं रोग'),
      institution: t('Shree Maharshi College of Vedic Astrology', 'श्री महर्षि कॉलेज ऑफ वैदिक एस्ट्रोलॉजी (उदयपुर)'),
      year: t('Conferred on 10th February 2024 • Udaipur', '10 फरवरी 2024 को प्रदत्त • उदयपुर'),
      image: '/certificates/phd_degree_conferral_maharishi_college.webp',
      badge: t('Doctoral Honor', 'डॉक्टरेट सम्मान'),
      icon: Award,
      description: t(
        'Official doctoral convocation degree conferred upon Dr. Vishal Dubey on faculty recommendation for original research in Vedic Astrology.',
        'वैदिक ज्योतिष में मौलिक अनुसंधान एवं प्रवीणता के लिए संकाय की अनुशंसा पर डॉ. विशाल दुबे को प्रदत्त आधिकारिक डॉक्टरेट उपाधि।'
      ),
    },
    {
      id: 'jyotish-acharya',
      title: t('Jyotish - Acharya (Master Course)', 'ज्योतिषाचार्य (मास्टर डिग्री - A+ श्रेणी)'),
      institution: t('Shree Maharshi College of Vedic Astrology', 'श्री महर्षि कॉलेज ऑफ वैदिक एस्ट्रोलॉजी (Govt. Regd.)'),
      year: t('Session 2018-2019 • Awarded A+ Grade • March 2019', 'सत्र 2018-2019 • अंतिम परीक्षा में सर्वोच्च A+ ग्रेड • 05 मार्च 2019'),
      image: '/certificates/jyotish_acharya_maharishi_college.webp',
      badge: t('Master Degree (A+)', 'मास्टर उपाधि (A+)'),
      icon: GraduationCap,
      description: t(
        'Awarded for scholarly excellence in advanced Vedic sciences, predictive Jyotish Shastra, and mathematical planetary computations.',
        'उन्नत वैदिक विज्ञान, फलित ज्योतिष शास्त्र एवं ग्रह-गणनाओं में उत्कृष्ट विद्वता हेतु A+ ग्रेड के साथ प्रदत्त उपाधि।'
      ),
    },
    {
      id: 'jyotish-shastri',
      title: t('Jyotish - Shastri (P.G. Diploma)', 'ज्योतिष शास्त्री (पोस्ट ग्रेजुएट डिप्लोमा - A+ श्रेणी)'),
      institution: t('Shree Maharshi College of Vedic Astrology', 'श्री महर्षि कॉलेज ऑफ वैदिक एस्ट्रोलॉजी (Govt. Regd.)'),
      year: t('Session 2016-2017 • Awarded A+ Grade • April 2017', 'सत्र 2016-2017 • अंतिम परीक्षा में सर्वोच्च A+ ग्रेड • 12 अप्रैल 2017'),
      image: '/certificates/jyotish_shastri_maharishi_college.webp',
      badge: t('P.G. Diploma (A+)', 'पी.जी. डिप्लोमा (A+)'),
      icon: Award,
      description: t(
        'Rigorous post-graduate study in Parashari Vedic Astrology, Janam Kundli analysis, and classical Shastric remedy formulations.',
        'पाराशरी वैदिक ज्योतिष, जन्मकुंडली विश्लेषण एवं शास्त्रीय दोष निवारण विधान में स्नातकोत्तर डिप्लोमा।'
      ),
    },
    {
      id: 'excellence-astrology',
      title: t('Letter of Appreciation — Excellence in Astrology', 'प्रशंसा पत्र — ज्योतिष एवं वास्तु शास्त्र उत्कृष्टता सम्मान'),
      institution: t('Maxxcell Corporate Consortium', 'मैक्ससेल कॉर्पोरेट कंसोर्टियम'),
      year: t('Presented on 1st February 2020', '1 फरवरी 2020 को प्रदत्त'),
      image: '/certificates/excellence_in_astrology_maxxcell.webp',
      badge: t('Excellence Award', 'उत्कृष्टता सम्मान'),
      icon: Star,
      description: t(
        'Presented in recognition of outstanding contribution, ethical practice, and exceptional services in Astrology and Vastu Shastra.',
        'ज्योतिष एवं वास्तु शास्त्र के क्षेत्र में उत्कृष्ट योगदान, प्रामाणिक मार्गदर्शन एवं जनहितकारी सेवाओं हेतु सादर समर्पित।'
      ),
    },
    {
      id: 'hypnosis-theta',
      title: t('Workshop on Self Improvement through Hypnosis', 'सम्मोहन एवं आत्म-उत्थान कार्यशाला प्रमाणन'),
      institution: t('League of Controlling Mind & Body, Mumbai • Theta Temple', 'लीग ऑफ कंट्रोलिंग माइंड एंड बॉडी, मुंबई • थिटा टेम्पल'),
      year: t('Held at Indore (Oct 2019) • Member Hypnodyne Foundation (USA)', 'अक्टूबर 2019 • सदस्य हिप्नोडाइन फाउंडेशन (USA)'),
      image: '/certificates/hypnosis_self_improvement_theta_temple.webp',
      badge: t('Hypnosis Certified', 'सम्मोहन प्रमाणित'),
      icon: Compass,
      description: t(
        'Specialized practical training in subconscious mind reprogramming, self-hypnosis, mental clarity, and energetic healing.',
        'अवचेतन मन के संतुलन, आत्म-सम्मोहन, मानसिक शांति एवं आध्यात्मिक उपचार में विशिष्ट व्यावहारिक प्रशिक्षण।'
      ),
    },
    {
      id: 'sea-express',
      title: t('Prashasti Patra (Commendation Certificate)', 'प्रशस्ति-पत्र (विशिष्ट ज्योतिषीय सेवाएं)'),
      institution: t('Sea Express Services (A Total Logistics Solution)', 'सी एक्सप्रेस सर्विसेज (इंदौर)'),
      year: t('Honored on 14 August 2018', '14 अगस्त 2018 को प्रदत्त'),
      image: '/certificates/prashasti_patra_sea_express.webp',
      badge: t('Commendation', 'प्रशस्ति-पत्र'),
      icon: FileCheck2,
      description: t(
        'Official commendation awarded to Pandit Vishal Dubey for meritorious astrological counsel and guidance.',
        'ज्योतिष विद्या क्षेत्र में की गई विशिष्ट एवं प्रशंसनीय सेवाओं के उपलक्ष्य में सादर समर्पित प्रशस्ति-पत्र।'
      ),
    },
  ];

  const panditsList = [
    {
      name: t('ACHARYA SOURABH SWAMI JI', 'आचार्य सौरभ स्वामी जी'),
      role: t('Senior Vedic Puja & Karmakand Acharya', 'वरिष्ठ वैदिक पूजा व कर्मकांड आचार्य'),
      specialty: t('Specialist in Shukla Yajurveda Anushthan, Shat Chandi Path, and Navgrah Shanti', 'शुक्ल यजुर्वेद अनुष्ठान, शतचंडी महायज्ञ एवं नवग्रह शांति विशेषज्ञ'),
      image: '/pandits/sourabh_swami.jpg',
    },
    {
      name: t('PANDIT JI (SENIOR ASTROLOGER)', 'पंडित जी (वरिष्ठ ज्योतिषी)'),
      role: t('Senior Kundali & Horary Expert', 'वरिष्ठ जन्म कुंडली व प्रश्न शास्त्र विशेषज्ञ'),
      specialty: t('Janam Kundli analysis, Prashna Kundli, and planetary dosha remedies', 'सटीक जन्म कुंडली विश्लेषण, प्रश्न लग्न विचार व ग्रह शांति उपाय'),
      image: '/pandits/senior_astrologer.jpg',
    },
    {
      name: t('PANDIT JI (YAGYASHALA)', 'पंडित जी (यज्ञशाला आचार्य)'),
      role: t('Yagna & Agnihotra Specialist', 'वैदिक यज्ञ एवं अग्निहोत्र विशेषज्ञ'),
      specialty: t('Vedic Sanatan Parampara, Mahamrityunjaya Havan & Graha Shanti', 'वैदिक सनातन परंपरा, महामृत्युंजय हवन एवं गृह क्लेश शांति'),
      image: '/pandits/yagyashala_pandit.jpg',
    },
    {
      name: t('PANDIT JI (KARAMKAND)', 'पंडित जी (कर्मकांड शास्त्री)'),
      role: t('Ritual & Shastra Vidhan Expert', 'शास्त्र विधान एवं संस्कार विशेषज्ञ'),
      specialty: t('Grah Pravesh, Vaastu Shanti, Ark/Kumbh Vivah & Mangal Dosh Nivaran', 'गृह प्रवेश, वास्तु शांति, अर्क/कुंभ विवाह व मांगलिक दोष निवारण'),
      image: '/pandits/karamkand_pandit.jpg',
    },
  ];

  if (isHomePage) {
    return <FounderSection portraitSrc="/guruji-in-frame.png" />;
  }

  return (
    <section
      id="about"
      className="relative w-full min-h-[760px] bg-gradient-to-b from-[#FFF8EE] via-[#FFF3D6] to-[#FFF8EE] pt-4 sm:pt-6 lg:pt-8 pb-12 sm:pb-16 px-4 sm:px-6 overflow-hidden selection:bg-[#B77A2C]/20"
    >
      {/* Rotating Saffron & Pink Astrological Mandalas matching the site theme */}
      <div
        className="mandala-saffron-pink animate-spin-slow absolute top-1/4 -left-28 -translate-y-1/2 w-80 sm:w-[440px] h-80 sm:h-[440px] pointer-events-none select-none z-0"
        style={{ opacity: 0.22 }}
      />
      <div
        className="yantra-saffron-pink animate-spin-slow-reverse absolute top-1/2 -right-28 -translate-y-1/2 w-80 sm:w-[440px] h-80 sm:h-[440px] pointer-events-none select-none z-0"
        style={{ opacity: 0.18 }}
      />

      <div className="max-w-[1280px] mx-auto w-full relative z-10">
        <div id="why-astrovd" className="scroll-mt-28" />

        {/* Dedicated About Page Intro Statement */}
        {!isHomePage && (
          <div className="text-center space-y-3 max-w-3xl mx-auto mb-6 sm:mb-8">
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#7A1F3D] leading-tight tracking-tight">
              {t('About AstroVD & Our Sacred Mission', 'AstroVD का परिचय एवं हमारा पावन संकल्प')}
            </h2>
            <div className="p-5 sm:p-7 rounded-2xl bg-[#FFFBF2] border border-[#E7D8C4] shadow-xs text-stone-700 text-sm sm:text-base leading-relaxed max-w-3xl mx-auto italic text-center">
              &ldquo;{t(
                'Welcome to our platform dedicated to Indian astrology and pooja services! We are passionate about providing authentic and personalized insights into the ancient wisdom of Vedic astrology and the transformative power of poojas. Our team of experienced astrologers and pandits are committed to guiding you on your journey towards spiritual fulfillment and personal growth. Whether you seek clarity in your life’s path or wish to invoke blessings through sacred rituals, we are here to support you every step of the way. Explore our services and embark on a profound exploration of self-discovery and divine connection with us.',
                'भारतीय ज्योतिष एवं पूजा सेवाओं को समर्पित हमारे मंच पर आपका हार्दिक स्वागत है! हम वैदिक ज्योतिष के प्राचीन ज्ञान और पूजा-अनुष्ठानों की परिवर्तनकारी शक्ति के माध्यम से प्रामाणिक एवं व्यक्तिगत मार्गदर्शन प्रदान करने के लिए प्रतिबद्ध हैं। हमारे अनुभवी ज्योतिषियों और विद्वान पंडितों का दल आपके आध्यात्मिक विकास और जीवन में सफलता हेतु निरंतर आपका संबल बनने के लिए तत्पर है।'
              )}&rdquo;
            </div>
          </div>
        )}

        <SectionDivider className="my-6 sm:my-10" />

        {/* ================= FOUNDER SECTION (DR. PANDIT VISHAL DUBEY) ================= */}
        <div id="panditji" className="scroll-mt-28 space-y-6 sm:space-y-8">
          <div className="text-center space-y-2">
            <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-[#7A1F3D] tracking-tight">
              {t('MEET OUR FOUNDER & CHIEF ASTROLOGER', 'संस्थापक एवं मुख्य ज्योतिषाचार्य परिचय')}
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 max-w-xl mx-auto">
              {t(
                'Guiding your destiny with authentic Vedic truth, Shastric lineage, and compassionate wisdom.',
                'प्रामाणिक वैदिक सत्य, शास्त्रीय परंपरा एवं आत्मीय भाव से आपके भाग्य का पावन मार्गदर्शन।'
              )}
            </p>
          </div>

          <FounderSection
            portraitSrc="/guruji-in-frame.png"
            ctaHref="/appointment"
            ctaLabel={t('Book Consultation with Guruji', 'गुरुजी संग परामर्श बुक करें')}
            embedded={true}
            showHeader={false}
          />
        </div>

        {/* ================= DEDICATED ABOUT PAGE ONLY: MADHURI DUBEY, CERTIFICATES & TEAM ================= */}
        {!isHomePage && (
          <>
            <SectionDivider className="my-6 sm:my-10" />

            {/* SECTION 3: MADHURI DUBEY - Decorative Corner Ornament Card */}
            <div className="relative max-w-5xl mx-auto rounded-[16px] bg-[#FCF6EC] border border-[#D4B88A] shadow-[0_2px_10px_rgba(150,110,50,0.08)] p-6 sm:p-10 lg:p-12">
              {/* 4 Corner Ornaments */}
              {[
                { key: 'tl', posClass: 'top-[6px] left-[6px]' },
                { key: 'tr', posClass: 'top-[6px] right-[6px]', transform: 'scaleX(-1)' },
                { key: 'bl', posClass: 'bottom-[6px] left-[6px]', transform: 'scaleY(-1)' },
                { key: 'br', posClass: 'bottom-[6px] right-[6px]', transform: 'scale(-1,-1)' },
              ].map(({ key, posClass, transform }) => (
                <CornerOrnament
                  key={key}
                  className={`absolute ${posClass} w-[48px] h-[48px] sm:w-[64px] sm:h-[64px] text-[#A8742F] opacity-90 pointer-events-none select-none z-0`}
                  style={transform ? { transform } : undefined}
                />
              ))}

              {/* Faint line-art zodiac/yantra background clipped inside the card */}
              <div
                className="absolute inset-0 rounded-[16px] overflow-hidden pointer-events-none select-none z-0"
                aria-hidden="true"
              >
                <img
                  src="/ornaments/clean_yantra.png"
                  alt=""
                  className="absolute -bottom-20 -right-20 w-80 h-80 object-contain opacity-[0.05]"
                />
              </div>

              <div className="relative z-[1] grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                {/* Photo Column */}
                <div className="md:col-span-4 flex justify-center">
                  <div className="relative w-48 sm:w-56 h-64 sm:h-72 rounded-2xl overflow-hidden border border-[#D4B98B]/80 shadow-md bg-[#FAF7F2]">
                    <img
                      src="/pandits/madhuri_dubey.jpg"
                      alt={t('Madhuri Dubey - Tarot Card Reader', 'माधुरी दुबे - टैरो कार्ड रीडर')}
                      className="w-full h-full object-cover object-[center_28%]"
                    />
                  </div>
                </div>

                {/* Information Column */}
                <div className="md:col-span-8 space-y-4 text-left">
                  <div>
                    <h3 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-[#7A1F3D] uppercase tracking-wide">
                      {t('Madhuri Dubey', 'माधुरी दुबे')}
                    </h3>
                    <p className="text-[#966030] text-sm sm:text-base font-semibold mt-1">
                      {t('Tarot & Intuitive Spiritual Guide', 'टैरो एवं अंतर्ज्ञान आध्यात्मिक मार्गदर्शक')}
                    </p>
                  </div>

                  <p className="text-[#51433C] text-sm sm:text-base leading-relaxed font-normal">
                    &ldquo;{t(
                      'Madhuri Dubey is a well-known tarot card reader and spiritual guide with a focus on providing accurate and meaningful readings. Her consultations represent a path of self-awareness and illuminate different stages as one encounters the greater meaning and understanding of life.',
                      'माधुरी दुबे एक सुप्रसिद्ध टैरो कार्ड रीडर एवं आध्यात्मिक मार्गदर्शक हैं, जो सटीक एवं अर्थपूर्ण भविष्यकथन के माध्यम से आत्म-जागरूकता का मार्ग प्रशस्त करती हैं तथा जीवन के गूढ़ अर्थों को समझने में दिव्य मार्गदर्शन प्रदान करती हैं।'
                    )}&rdquo;
                  </p>

                  <div className="pt-2">
                    <Link
                      href="/appointment?service=tarot_card_reading"
                      onClick={() => {
                        if (typeof window !== 'undefined') {
                          window.dispatchEvent(
                            new CustomEvent('astro_reset_booking', {
                              detail: { serviceId: 'tarot_card_reading' },
                            })
                          );
                        }
                      }}
                      className="shine shine-md w-full sm:w-auto py-2.5 px-6 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] text-xs sm:text-sm transition-all inline-flex items-center justify-center gap-2 cursor-pointer group"
                    >
                      <span className="text-shiny-gold font-bold">{t('Book Tarot Reading with Madhuri Ji', 'माधुरी जी संग टैरो रीडिंग बुक करें')}</span>
                      <span className="text-[#F5C252] group-hover:translate-x-1 transition-transform font-bold">→</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            <SectionDivider className="my-6 sm:my-10" />

            {/* SECTION 4: CERTIFICATIONS & HONORS */}
            <div className="space-y-8">
              <div className="text-center space-y-2">
                <h3 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-[#7A1F3D] tracking-tight">
                  {t('CERTIFICATIONS & ACADEMIC EXCELLENCE', 'प्रमाणपत्र एवं शैक्षणिक उत्कृष्टता')}
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 max-w-2xl mx-auto">
                  {t(
                    'Our credentials reflect decades of scholarly research, verified Vedic lineage, and national honors in Jyotish Vidya.',
                    'हमारे प्रमाण पत्र दशकों के शास्त्रीय अनुसंधान, प्रमाणित वैदिक परंपरा एवं ज्योतिष विद्या में राष्ट्रीय सम्मानों के प्रतीक हैं।'
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
                {certificatesData.map((cert) => {
                  return (
                    <div
                      key={cert.id}
                      onClick={() => setActiveCertificate(cert)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveCertificate(cert);
                        }
                      }}
                      aria-label={`View certificate: ${cert.title}`}
                      className="group rounded-2xl bg-[#FFFCF7] border border-[#E7D8C4] hover:border-[#B8955B]/70 hover:shadow-lg shadow-sm overflow-hidden transition-all duration-300 cursor-pointer"
                    >
                      {/* Full Certificate Image (no cropping, no text overlay) */}
                      <div className="relative aspect-[4/4] w-full bg-[#FAF5EC] overflow-hidden p-2">
                        <Image
                          src={cert.image}
                          alt={cert.title}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="object-contain p-2 transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Lightbox Modal for Full Certificate Inspection */}
              {activeCertificate && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm animate-fadeIn"
                  onClick={() => setActiveCertificate(null)}
                  role="dialog"
                  aria-modal="true"
                  aria-label={activeCertificate.title}
                >
                  <div
                    className="relative max-w-4xl w-full max-h-[92vh] bg-[#FCF8ED] rounded-2xl shadow-2xl border-2 border-[#D9A85F] overflow-hidden flex flex-col"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Header bar */}
                    <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 bg-gradient-to-r from-[#542A25] via-[#631B29] to-[#542A25] text-white border-b border-[#D9A85F]/40">
                      <div className="flex items-center gap-2 pr-4 min-w-0">
                        <FileCheck2 className="w-5 h-5 text-[#D9A85F] shrink-0" />
                        <div className="min-w-0">
                          <h4 className="font-serif text-base sm:text-lg font-semibold truncate text-[#FDF9EE]">
                            {activeCertificate.title}
                          </h4>
                          <p className="text-[11px] text-[#EAD8B7]/80 truncate">
                            {activeCertificate.institution}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveCertificate(null)}
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-[#FDF9EE] flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9A85F]"
                        aria-label="Close certificate preview"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    {/* Image Area */}
                    <div className="relative flex-1 min-h-[320px] max-h-[68vh] bg-[#1A120B] p-2 sm:p-4 flex items-center justify-center overflow-auto">
                      <div className="relative w-full h-full min-h-[300px] flex items-center justify-center">
                        <Image
                          src={activeCertificate.image}
                          alt={activeCertificate.title}
                          width={1200}
                          height={900}
                          className="max-h-[64vh] w-auto max-w-full object-contain rounded-lg shadow-md border border-[#D9A85F]/30"
                          priority
                        />
                      </div>
                    </div>

                    {/* Footer info bar */}
                    <div className="px-4 sm:px-6 py-3 bg-[#F7F1E7] border-t border-[#E7D8C4] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#542A25]">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#EFE5D6] font-semibold text-[#79243B] border border-[#E7D8C4]">
                          {activeCertificate.badge}
                        </span>
                        <span className="text-[#82746A]">{activeCertificate.year}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[#2E6B41] font-semibold">
                        <CheckCircle className="w-4 h-4 text-[#2E6B41]" />
                        <span>{t('Government / Institutional Certified Document', 'सरकारी / संस्थागत प्रमाणित मूल दस्तावेज')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <SectionDivider className="my-6 sm:my-10" />

            {/* SECTION 5: TEAM */}
            <div className="space-y-8 pt-4">
              <div className="text-center space-y-2">
                <h3 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-[#7A1F3D] tracking-tight">
                  {t('OUR LEARNED VEDIC TEAM & ACHARYAS', 'हमारे विद्वान वैदिक पंडित एवं आचार्य')}
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 max-w-xl mx-auto">
                  {t(
                    'Initiated pandits and scholars from Sacred Sanctum and Shree Ganesh Vidyapith conducting authentic Vedic rituals.',
                    'पावन देवालय एवं श्री गणेश विद्यापीठ से दीक्षित विद्वान जो प्रामाणिक वैदिक अनुष्ठानों का संपादन करते हैं।'
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-7">
                {panditsList.map((pandit, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-[#FFFCF7] border border-[#E7D8C4] hover:border-[#D4AF37] shadow-xs hover:shadow-md transition-all p-2.5 flex flex-col justify-between"
                  >
                    <div className="rounded-xl overflow-hidden h-52 sm:h-56 w-full bg-stone-100">
                      <img
                        src={pandit.image}
                        alt={pandit.name}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>

                    <div className="p-3.5 pt-3 text-center rounded-xl bg-[#F7F1E7] border border-[#E7D8C4] mt-2 space-y-1">
                      <h4 className="font-serif font-bold text-xs sm:text-sm text-[#542A25] tracking-wide leading-snug">
                        {pandit.name}
                      </h4>
                      <p className="text-[11px] text-[#79243B] font-semibold">
                        {pandit.role}
                      </p>
                      <p className="text-[10px] text-stone-600 italic line-clamp-2">
                        {pandit.specialty}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

      </div>
    </section>
  );
};
