'use client';

import * as React from 'react';
import Link from 'next/link';
import './founder-section.css';
import { GoldDefs } from './Backdrop';
import { ArchFrame } from './ArchFrame';
import { OmDivider } from './OmDivider';
import { ReadMoreBio } from './ReadMoreBio';
import { InfoCard, InfoCardData } from './InfoCard';
import { StatsRow, StatData } from './StatsRow';
import { OrnamentDivider } from './OrnamentDivider';
import { BookIcon, TempleIcon, PeopleIcon, StarIcon, ArrowIcon } from './Icons';
import { useLanguage } from '../../context/LanguageContext';

export type FounderSectionProps = {
  portraitSrc?: string;
  portraitAlt?: string;
  caption?: React.ReactNode;
  name?: string;
  bio?: string;
  cards?: InfoCardData[];
  stats?: StatData[];
  ctaLabel?: string;
  ctaHref?: string;
  showHeader?: boolean;
  embedded?: boolean;
  className?: string;
  children?: React.ReactNode;
};

export function FounderSection({
  portraitSrc = '/guruji-mughal-arch.png',
  portraitAlt,
  caption,
  name,
  bio,
  cards,
  stats,
  ctaLabel,
  ctaHref = '/about',
  showHeader = true,
  embedded = false,
  className = '',
  children,
}: FounderSectionProps) {
  const { t, language } = useLanguage();

  const founderName = name || t('Dr. Pandit Vishal Dubey', 'डॉ. पंडित विशाल दुबे');
  const defaultCaption =
    language === 'hi' ? (
      <>
        <span style={{ textTransform: 'none' }}>AstroVD</span> के संस्थापक
      </>
    ) : (
      <>
        FOUNDER OF <span style={{ textTransform: 'none' }}>AstroVD</span>
      </>
    );
  const renderedCaption = caption !== undefined ? caption : defaultCaption;
  const founderBio =
    bio ||
    t(
      'Dr. Pandit Vishal Dubey Ji is a celebrated Vedic astrologer who holds a PhD in Jyotish & Rog from the prestigious Maharishi College of Vedic Astrology in Rajasthan. With deep devotion and over 15 years of spiritual guidance, he provides compassionate, practical solutions for career, marriage, health, and personal growth through authentic Kundli analysis and time-tested Vedic remedies.',
      'पूज्य डॉ. पंडित विशाल दुबे जी महर्षि वैदिक ज्योतिष महाविद्यालय, राजस्थान से ज्योतिष एवं रोग में प्रतिष्ठित पीएचडी धारक एक सुप्रसिद्ध वैदिक ज्योतिषी हैं। 15 से अधिक वर्षों की अनवरत साधना एवं प्रामाणिक शास्त्रीय ज्ञान के साथ, वे करियर, वैवाहिक जीवन, स्वास्थ्य एवं पारिवारिक शांति हेतु सटीक कुंडली विश्लेषण एवं सहज वैदिक उपायों द्वारा भक्तों का स्नेहमयी मार्गदर्शन करते हैं।'
    );

  const defaultCards: InfoCardData[] = [
    {
      icon: <BookIcon />,
      title: t('Science & Shastra', 'विज्ञान एवं शास्त्र'),
      body: t(
        'In-depth research across Vedic Astrology, Palmistry, Vastu, Hypnosis & Tantras.',
        'वैदिक ज्योतिष, हस्तरेखा, वास्तु, सम्मोहन एवं तंत्र अनुसंधान में गहन शास्त्रीय शोध।'
      ),
    },
    {
      icon: <TempleIcon />,
      title: t('15+ Years Heritage', '15+ वर्षों की पावन परंपरा'),
      body: t(
        'Affiliated with Shree Ganesh Vidyapith since 2009; honored Best Jyotish Shastri (2015).',
        '2009 से श्री गणेश विद्यापीठ से संबद्ध; सर्वश्रेष्ठ ज्योतिष शास्त्री सम्मान (2015)।'
      ),
    },
  ];

  const defaultStats: StatData[] = [
    {
      icon: <PeopleIcon />,
      value: 50000,
      suffix: '+',
      label: t('Devotees Guided', 'परामर्शित भक्तगण'),
    },
    {
      icon: <StarIcon />,
      value: 15000,
      suffix: '+',
      label: t('Top Reviews', 'श्रेष्ठ समीक्षाएं'),
    },
  ];

  const renderedCards = cards || defaultCards;
  const renderedStats = stats || defaultStats;

  const content = (
    <>
      <GoldDefs />

      {/* Background Watermark Left: Mandala clipped at left edge (only on standalone section) */}
      {!embedded && (
        <div
          className="mandala-saffron-pink animate-spin-slow absolute top-1/2 -left-28 -translate-y-1/2 w-80 sm:w-[440px] h-80 sm:h-[440px] pointer-events-none select-none z-0"
          style={{ opacity: 0.22 }}
          aria-hidden="true"
        />
      )}

      {/* Background Watermark Right: Zodiac/Sri Yantra at far right edge (only on standalone section) */}
      {!embedded && (
        <div
          className="yantra-saffron-pink animate-spin-slow-reverse absolute top-[8%] -right-[8%] w-[380px] sm:w-[500px] lg:w-[620px] h-[380px] sm:h-[500px] lg:h-[620px] pointer-events-none select-none z-0"
          style={{ opacity: 0.18 }}
          aria-hidden="true"
        />
      )}

      <div className="fs__container">
        {/* Section Header (Centred): "About Us" + subtitle (max-width 640px), 56px bottom margin */}
        {showHeader && (
          <div className="fs__header">
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#7A1F3D] leading-tight underline underline-offset-8 decoration-2 decoration-[#7A1F3D]">
              {t('About Us', 'हमारे बारे में')}
            </h2>
            <p className="fs__header-subtitle text-xs sm:text-sm text-stone-600 leading-relaxed mt-2">
              {t(
                'Guiding Your Destiny with Authentic Vedic Truth and Timeless Astrological Wisdom.',
                'प्रामाणिक वैदिक सत्य एवं सनातन आध्यात्मिक ज्ञान से आपके भाग्य का पावन मार्गदर्शन।'
              )}
            </p>
          </div>
        )}

        {/* Main 2-Column Content Grid */}
        <div className="fs__inner">
          {/* Left Column: Portrait in ArchFrame, vertical center matches right column */}
          <figure className="fs__portrait">
            <ArchFrame src={portraitSrc} alt={portraitAlt || founderName} />
            {renderedCaption ? <figcaption className="fs-caption">{renderedCaption}</figcaption> : null}
          </figure>

          {/* Right Column: One column, everything left-aligned */}
          <div className="fs__content">
            {/* 1. Ornament (lotus): left edge, aligned with name, 16px below top, 12px above name */}
            <div className="fs-om">
              <OmDivider />
            </div>

            {/* 2. Name (h3): margin 0 0 16px */}
            <h3 id="founder-section-heading" className="fs__name scroll-mt-[88px]">
              {founderName}
            </h3>

            {/* 3. Bio: max-width 62ch, font-size 18px, line-height 1.75 (mobile 4-line clamp + Read more) */}
            <ReadMoreBio bio={founderBio} headingId="founder-section-heading" />

            {/* 4. Cards: 1fr 1fr; gap 24px; margin-top 28px */}
            <ul className="fs__cards">
              {renderedCards.map((c) => (
                <InfoCard key={c.title} {...c} />
              ))}
            </ul>

            {/* 5. Stats row: same grid 1fr 1fr; gap 24px; vertical divider on 2nd stat */}
            <StatsRow stats={renderedStats} />

            {/* 6. Divider line with diamond: full column width, diamond in exact centre */}
            <OrnamentDivider />

            {/* 7. CTA: centred in column, margin-top 28px */}
            <div className="fs__cta-row">
              <Link href={ctaHref} className="fs-cta shine shine-md cursor-pointer">
                <span className="font-bold tracking-wide text-[#F5C252]">
                  {ctaLabel || t('More About Us', 'हमारे बारे में और जानें')}
                </span>
                <ArrowIcon className="text-[#F5C252]" />
              </Link>
            </div>
          </div>
        </div>

        {children ? <div className="relative z-10 mt-8">{children}</div> : null}
      </div>
    </>
  );

  if (embedded) {
    return (
      <div className={`fs fs--embedded ${className}`} aria-label="About AstroVD">
        {content}
      </div>
    );
  }

  return (
    <section
      id="about"
      className={`fs relative w-full bg-gradient-to-b from-[#FFF8EE] via-[#FFF3D6] to-[#FFF8EE] overflow-hidden selection:bg-amber-400 ${className}`}
      aria-label="About AstroVD"
    >
      {content}
    </section>
  );
}

export default FounderSection;
