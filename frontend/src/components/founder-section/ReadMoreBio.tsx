'use client';

import React, { useState, useEffect, useRef, useId, useCallback } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface ReadMoreBioProps {
  bio: string;
  headingId?: string;
}

export const ReadMoreBio: React.FC<ReadMoreBioProps> = ({ bio, headingId }) => {
  const { t, language } = useLanguage();
  const bioId = useId();
  const pRef = useRef<HTMLParagraphElement>(null);

  const [isMobile, setIsMobile] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [needsToggle, setNeedsToggle] = useState(false);

  // Reset to collapsed on language switch
  useEffect(() => {
    setExpanded(false);
  }, [language]);

  const measureOverflow = useCallback(() => {
    const el = pRef.current;
    if (!el) return;
    if (window.innerWidth >= 768) {
      setNeedsToggle(false);
      return;
    }
    // Temporarily ensure 4-line clamp is applied for accurate measurement if currently expanded
    if (!expanded) {
      setNeedsToggle(el.scrollHeight > el.clientHeight + 1);
    }
  }, [expanded]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const updateMobile = () => setIsMobile(mq.matches);
    updateMobile();
    mq.addEventListener('change', updateMobile);
    return () => mq.removeEventListener('change', updateMobile);
  }, []);

  useEffect(() => {
    const el = pRef.current;
    if (!el) return;

    measureOverflow();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measureOverflow) : null;
    ro?.observe(el);

    window.addEventListener('orientationchange', measureOverflow);
    document.fonts?.ready.then(measureOverflow).catch(() => {});

    return () => {
      ro?.disconnect();
      window.removeEventListener('orientationchange', measureOverflow);
    };
  }, [measureOverflow, bio, language]);

  const handleToggle = () => {
    if (expanded) {
      setExpanded(false);
      if (headingId) {
        const headingEl = document.getElementById(headingId);
        if (headingEl && headingEl.getBoundingClientRect().top < 88) {
          const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          headingEl.scrollIntoView({
            behavior: reduced ? 'auto' : 'smooth',
            block: 'start',
          });
        }
      }
    } else {
      setExpanded(true);
    }
  };

  return (
    <div>
      <p
        id={bioId}
        ref={pRef}
        className={`fs__bio text-stone-700 transition-all duration-200 ease-out motion-reduce:transition-none ${
          isMobile && !expanded ? 'line-clamp-4 md:line-clamp-none' : ''
        }`}
      >
        {bio}
      </p>

      {isMobile && needsToggle && (
        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={expanded}
          aria-controls={bioId}
          className="md:hidden mt-2 min-h-[44px] inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#7A1F3D] bg-transparent border-0 p-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7A1F3D] focus-visible:outline-offset-2"
        >
          <span>{expanded ? t('Read less', 'कम पढ़ें') : t('Read more', 'और पढ़ें')}</span>
          {expanded ? (
            <ChevronUp className="w-4 h-4 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 shrink-0" />
          )}
        </button>
      )}
    </div>
  );
};
