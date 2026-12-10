'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useLanguage } from '../context/LanguageContext';

// Centralised configuration for contact details & socials
export const FOOTER_CONFIG = {
  phoneDisplay: '+91 98180 12345',
  phoneHref: 'tel:+919818012345',
  emailDisplay: 'contact@astrovd.com',
  emailHref: 'mailto:contact@astrovd.com',
  whatsappUrl: 'https://wa.me/919818012345',
  youtubeUrl: 'https://www.youtube.com/@astrovd',
  instagramUrl: 'https://www.instagram.com/astrovd',
  facebookUrl: 'https://www.facebook.com/astrovd',
  addressLine1: 'Sacred Temple Corridor, Varanasi',
  addressLine2: 'Indore • New Delhi • Mumbai',
  hours: "Guruji's hours: 10:00 AM to 7:00 PM IST",
};

export const Footer: React.FC = () => {
  const { t, language } = useLanguage();
  const pathname = usePathname();

  // Navigation Links
  const navLinks = [
    { href: '/', titleEn: 'Home', titleHi: 'होम' },
    { href: '/about', titleEn: 'About Us & Our Team', titleHi: 'हमारे बारे में एवं टीम' },
    { href: '/services', titleEn: 'Services', titleHi: 'वैदिक सेवाएं' },
    { href: '/products', titleEn: 'Products', titleHi: 'सिद्ध उत्पाद' },
    { href: '/gallery', titleEn: 'Gallery', titleHi: 'गैलरी' },
    { href: '/blog', titleEn: 'Blog', titleHi: 'ब्लॉग' },
    { href: '/contact', titleEn: 'Contact Us', titleHi: 'संपर्क करें' },
  ];

  // Astrology & Pooja Links
  const astrologyLinks = [
    {
      href: '/services/birth_chart_kundli',
      titleEn: 'Vedic Janam Kundali Analysis',
      titleHi: 'वैदिक जन्म कुंडली विश्लेषण',
    },
    {
      href: '/services/birth_chart_kundli',
      titleEn: 'Free Kundli For Baby Girls Below 9 Years',
      titleHi: 'कन्याओं के लिए निःशुल्क जन्म कुंडली (९ वर्ष से कम)',
    },
    {
      href: '/services/marriage_match_making',
      titleEn: 'Marriage Match Making',
      titleHi: 'कुंडली मिलान एवं विवाह योग',
    },
    {
      href: '/services/mangal_dosh_shanti',
      titleEn: 'Mangal & Kaal Sarp Dosh Shanti',
      titleHi: 'मंगल व कालसर्प दोष शांति पूजा',
    },
    {
      href: '/services/navgrah_shanti',
      titleEn: 'Navgrah Shanti & Shat Chandi Path',
      titleHi: 'नवग्रह शांति एवं शतचंडी महापाठ',
    },
    {
      href: '/services/tarot_card_reading',
      titleEn: 'Intuitive Tarot Reading with Madhuri Ji',
      titleHi: 'टैरो कार्ड रीडिंग (माधुरी जी के साथ)',
    },
  ];

  return (
    <footer className="relative overflow-hidden w-full mt-auto m-0 mb-0 bg-[#2B0711] text-[#F3EBF0] font-sans selection:bg-[#F5C252]/30">
      {/* Subtle Rotating Golden Mandala & Yantra Watermarks */}
      <div
        className="animate-spin-slow absolute bottom-0 -left-24 sm:-left-28 w-60 sm:w-72 h-60 sm:h-72 pointer-events-none select-none z-0 opacity-[0.22] bg-gradient-to-br from-[#F5C252] via-[#FCE694] to-[#D49B2A]"
        style={{
          WebkitMaskImage: "url('/ornaments/clean_mandala.png')",
          maskImage: "url('/ornaments/clean_mandala.png')",
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
        }}
        aria-hidden="true"
      />
      <div
        className="animate-spin-slow-reverse absolute -bottom-24 -right-24 w-72 sm:w-96 h-72 sm:h-96 pointer-events-none select-none z-0 opacity-[0.22] bg-gradient-to-br from-[#F5C252] via-[#FCE694] to-[#D49B2A]"
        style={{
          WebkitMaskImage: "url('/ornaments/clean_yantra.png')",
          maskImage: "url('/ornaments/clean_yantra.png')",
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-7xl mx-auto pt-14 pb-8 px-5 sm:px-8 lg:px-12">
        {/* 3 Column Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.3fr] gap-10 lg:gap-8 xl:gap-12 items-start">

          {/* Column 1: Brand Logo in White Card & Mission */}
          <div className="space-y-4">
            <Link href="/" prefetch={true} className="inline-block" aria-label="AstroVD Home">
              <div className="bg-white rounded-2xl px-4 py-2.5 inline-flex items-center justify-center shadow-md hover:opacity-95 transition-opacity">
                <Image
                  src="/astro-vd-logo.png"
                  alt="AstroVD"
                  width={150}
                  height={40}
                  priority
                  className="h-8 sm:h-9 w-auto object-contain"
                />
              </div>
            </Link>
            <p className="text-[13.5px] text-[#D8C4CD] leading-relaxed max-w-sm font-normal">
              {t(
                'Empowering devotees globally with authentic Vedic solutions, consecrated rituals by certified Varanasi Acharyas, and intuitive spiritual counseling led by Dr. Pandit Vishal Dubey.',
                'पूज्य डॉ. पंडित विशाल दुबे के पावन मार्गदर्शन में प्रामाणिक वैदिक ज्योतिष गणना, पावन सिद्ध अनुष्ठान एवं संपूर्ण आध्यात्मिक परामर्श।'
              )}
            </p>
          </div>

          {/* Column 2: NAVIGATION */}
          <div className="space-y-4">
            <h3 className="text-shiny-gold font-bold text-[13px] tracking-[0.16em] uppercase">
              {t('NAVIGATION', 'नेविगेशन')}
            </h3>
            <ul className="space-y-2.5">
              {navLinks.map((item) => (
                <li key={item.titleEn}>
                  <Link
                    href={item.href}
                    prefetch={true}
                    className="text-[13.5px] text-[#EFE7ED] hover:text-[#F8D168] hover:translate-x-0.5 transition-all duration-150 inline-block font-normal"
                  >
                    {language === 'hi' ? item.titleHi : item.titleEn}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: ASTROLOGY & POOJA */}
          <div className="space-y-4">
            <h3 className="text-shiny-gold font-bold text-[13px] tracking-[0.16em] uppercase">
              {t('ASTROLOGY & POOJA', 'ज्योतिष एवं पूजा')}
            </h3>
            <ul className="space-y-2.5">
              {astrologyLinks.map((item) => (
                <li key={item.titleEn}>
                  <Link
                    href={item.href}
                    prefetch={true}
                    className="text-[13.5px] text-[#EFE7ED] hover:text-[#F8D168] hover:translate-x-0.5 transition-all duration-150 inline-block font-normal"
                  >
                    {language === 'hi' ? item.titleHi : item.titleEn}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Divider */}
        <div className="border-t border-[#461421] mt-10 mb-7" />

        {/* Bottom Bar: Copyright & Attribution */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-[12.5px] text-[#CBB5C0] text-center md:text-left">
          <p className="w-full text-center">
            {t(
              '© 2026 AstroVD Celestial Systems. All Sacred Rights Reserved. · Devoted with ❤️ by Vedic Jyotish & Dharma',
              '© 2026 AstroVD Celestial Systems. सर्वाधिकार सुरक्षित। · वैदिक ज्योतिष व धर्म के प्रति समर्पित ❤️'
            )}
          </p>
        </div>

        {/* Discreet Legal Links for Compliance & SEO */}
        <nav
          aria-label="Legal and policy links"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 pt-3 text-[11.5px] text-[#A68F9B]"
        >
          <Link
            href="/privacy-policy"
            prefetch={true}
            className="hover:text-[#F8D168] transition-colors"
          >
            {t('Privacy Policy', 'गोपनीयता नीति')}
          </Link>
          <span>•</span>
          <Link
            href="/terms-and-conditions"
            prefetch={true}
            className="hover:text-[#F8D168] transition-colors"
          >
            {t('Terms and Conditions', 'नियम एवं शर्तें')}
          </Link>
          <span>•</span>
          <Link
            href="/refund-and-cancellation"
            prefetch={true}
            className="hover:text-[#F8D168] transition-colors"
          >
            {t('Refund and Cancellation', 'रिफंड एवं रद्दीकरण')}
          </Link>
          <span>•</span>
          <Link
            href="/shipping-policy"
            prefetch={true}
            className="hover:text-[#F8D168] transition-colors"
          >
            {t('Shipping Policy', 'शिपिंग नीति')}
          </Link>
        </nav>

      </div>
    </footer>
  );
};
