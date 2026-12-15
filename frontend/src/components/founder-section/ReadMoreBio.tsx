'use client';

import React, { useState, useEffect, useRef, useId, useCallback } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface ReadMoreBioProps {
  bio: string;
  headingId?: string;
  children?: React.ReactNode;
}

export const ReadMoreBio: React.FC<ReadMoreBioProps> = ({ bio, headingId, children }) => {
  const { t, language } = useLanguage();
  const bioId = useId();
  const extraId = useId();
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
          !expanded ? 'line-clamp-4 md:line-clamp-none' : ''
        }`}
      >
        {bio}
      </p>

      {(isMobile && (needsToggle || Boolean(children))) && (
        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={expanded}
          aria-controls={`${bioId} ${extraId}`}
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

      {children && (
        <div
          id={extraId}
          aria-hidden={isMobile && !expanded ? true : undefined}
          inert={isMobile && !expanded ? true : undefined}
          className={`grid transition-[grid-template-rows,opacity] duration-[250ms] ease-out motion-reduce:transition-none md:block md:transition-none ${
            expanded
              ? 'grid-rows-[1fr] opacity-100'
              : 'grid-rows-[0fr] opacity-0 md:opacity-100'
          }`}
        >
          <div className="overflow-hidden min-h-0 md:overflow-visible">
            {children}

            {isMobile && expanded && (
              <button
                type="button"
                onClick={handleToggle}
                aria-expanded={expanded}
                aria-controls={`${bioId} ${extraId}`}
                className="md:hidden mt-4 mb-2 min-h-[44px] inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#7A1F3D] bg-transparent border-0 p-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7A1F3D] focus-visible:outline-offset-2"
              >
                <span>{t('Read less', 'कम पढ़ें')}</span>
                <ChevronUp className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
