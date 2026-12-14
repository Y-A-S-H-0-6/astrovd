'use client';

import React, { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useLanguage } from '../context/LanguageContext';

export const ScrollToTop: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  const { t } = useLanguage();

  useEffect(() => {
    setMounted(true);
    const toggleVisibility = () => {
      if (window.scrollY > 300) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', toggleVisibility, { passive: true });
    toggleVisibility();

    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  // Do not render in admin dashboard
  if (pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <div
      className={`fixed bottom-[calc(76px+env(safe-area-inset-bottom))] right-4 md:bottom-8 md:right-8 z-40 transition-all duration-300 ease-out ${
        isVisible
          ? 'opacity-100 translate-y-0 pointer-events-auto scale-100'
          : 'opacity-0 translate-y-4 pointer-events-none scale-90'
      }`}
    >
      <button
        type="button"
        onClick={scrollToTop}
        className="group relative w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] text-[#F5C252] shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.55)] hover:scale-105 active:scale-95 flex items-center justify-center transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#F5C252]/60"
        title={mounted ? t('Scroll to top', 'शीर्ष पर जाएं') : 'Scroll to top'}
        aria-label={mounted ? t('Scroll to top', 'शीर्ष पर जाएं') : 'Scroll to top'}
      >
        {/* Upward Icon with Smooth Lift on Hover */}
        <ArrowUp className="w-5 h-5 text-[#F5C252] stroke-[2.5] transform group-hover:-translate-y-0.5 transition-transform duration-200" />

        {/* Micro-Tooltip on Hover */}
        <span className="absolute -top-8 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-[#2B1B22] text-[#FFF1DC] text-[10px] font-semibold tracking-wider uppercase shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap">
          {mounted ? t('Top', 'ऊपर') : 'Top'}
        </span>
      </button>
    </div>
  );
};
