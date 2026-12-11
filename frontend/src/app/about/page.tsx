'use client';

import React from 'react';
import { Navbar } from '../../components/Navbar';
import { PageHero } from '../../components/PageHero';
import { AboutSection } from '../../components/AboutSection';
import { Footer } from '../../components/Footer';
import { useLanguage } from '../../context/LanguageContext';

export default function AboutPage() {
  const { t } = useLanguage();

  return (
    <div className="relative min-h-screen flex flex-col justify-between w-full bg-[#FFF8EE] m-0 p-0 overflow-x-clip selection:bg-amber-400">
      <Navbar />

      {/* HERO BANNER SECTION */}
      <PageHero
        eyebrow={t('SACRED VEDIC HERITAGE • JYOTISH PARAMPARA • TIMELESS LINEAGE', 'पावन वैदिक परंपरा • ज्योतिष धरोहर • सनातन ज्ञान')}
        title={t('About AstroVD • Sacred Vedic Heritage & Lineage', 'AstroVD परिचय • पावन वैदिक परंपरा एवं सनातन धरोहर')}
        description={t(
          'Preserving authentic Vedic astrological traditions under the guidance of Dr. Pandit Vishal Dubey — bridging Jyotish Shastras, Vastu, and practical spiritual wisdom.',
          'डॉ. पंडित विशाल दुबे के सानिध्य में प्रामाणिक वैदिक ज्योतिष परंपरा — वैदिक शास्त्रों, वास्तु एवं आध्यात्मिक ज्ञान का पावन संगम।'
        )}
        imageDesktop="/images/about-hero-banner.webp"
        imageMobile="/images/about-hero-mobile.webp"
        hideTextOnMobile
        theme="light"
      />

      <main className="w-full flex-1">
        <AboutSection isHomePage={false} />
      </main>

      <Footer />
    </div>
  );
}
