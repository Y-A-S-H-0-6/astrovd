'use client';

import React, { useEffect, useRef, useId } from 'react';
import { createPortal } from 'react-dom';
import { Star, X, ChevronLeft, ChevronRight, Quote, CheckCircle2 } from 'lucide-react';

export interface ReviewModalItem {
  id: string;
  name: string;
  initials?: string;
  service: string;
  serviceHi: string;
  rating: number;
  review: string;
  reviewHi: string;
  date: string;
  dateHi: string;
  verified?: boolean;
}

interface ReviewModalProps {
  reviews: ReviewModalItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
  language: 'en' | 'hi';
  t: (en: string, hi: string) => string;
  triggerRef: React.RefObject<HTMLElement | null>;
}

function getInitials(name: string): string {
  const parts = (name || '').trim().split(/\s+/);
  if (parts.length === 0) return 'A';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  reviews,
  activeIndex,
  onClose,
  onChangeIndex,
  language,
  t,
  triggerRef,
}) => {
  const isOpen = activeIndex !== null && reviews.length > 0;
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const bodyId = useId();

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;

    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 20);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onChangeIndex((activeIndex - 1 + reviews.length) % reviews.length);
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        onChangeIndex((activeIndex + 1) % reviews.length);
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      triggerRef.current?.focus();
    };
  }, [isOpen, activeIndex, reviews.length, onClose, onChangeIndex, triggerRef]);

  if (!isOpen || activeIndex === null || typeof document === 'undefined') return null;

  const item = reviews[activeIndex];
  if (!item) return null;

  const reviewText = language === 'hi' ? item.reviewHi : item.review;
  const serviceText = language === 'hi' ? item.serviceHi : item.service;
  const dateText = language === 'hi' ? item.dateHi : item.date;
  const initials = item.initials || getInitials(item.name);

  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-end md:items-center justify-center md:p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[rgba(40,15,5,0.5)] transition-opacity duration-200 motion-reduce:transition-none"
        onClick={onClose}
      />

      {/* Bottom Sheet (mobile <768px) / Centered Modal (tablet & desktop 768px+) */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        className="relative z-10 w-full md:w-[min(92vw,560px)] max-h-[85dvh] md:max-h-[80vh] bg-[#FFFDF9] border border-amber-200/80 rounded-t-[24px] md:rounded-[24px] shadow-2xl flex flex-col overflow-hidden transition-all duration-200 ease-out motion-reduce:transition-none"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {/* Decorative Faded Quote Mark */}
        <Quote
          className="absolute bottom-16 right-6 w-16 h-16 text-[#D9A04A] opacity-15 rotate-180 pointer-events-none select-none z-0"
          aria-hidden="true"
        />

        {/* Mobile Drag Handle */}
        <div className="md:hidden w-10 h-1 rounded-full bg-stone-300 mx-auto mt-3 shrink-0" aria-hidden="true" />

        {/* Top Row: Stars (left), Date + Close X (right) */}
        <div className="relative z-10 flex items-center justify-between gap-3 px-5 pt-3 pb-2 md:px-8 md:pt-6 md:pb-3 border-b border-amber-200/50 shrink-0">
          <div className="flex items-center gap-0.5" aria-label={`${item.rating} out of 5 stars`}>
            {[...Array(item.rating)].map((_, i) => (
              <Star
                key={i}
                fill="url(#astro-shiny-gold-star)"
                stroke="#D88E10"
                className="w-[18px] h-[18px] drop-shadow-[0_1px_2px_rgba(245,194,82,0.55)]"
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[13px] text-stone-500 font-medium">{dateText}</span>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label={t('Close', 'बंद करें')}
              className="w-11 h-11 rounded-full bg-[#FFF3E8] text-[#6B4A55] hover:text-[#7A1F3D] flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body: Full Review Text (scrollable) */}
        <div className="relative z-10 flex-1 overflow-y-auto overscroll-contain p-5 md:p-8">
          <p
            id={bodyId}
            className="font-serif italic text-[16px] md:text-[18px] leading-[1.7] text-stone-700"
          >
            &ldquo;{reviewText}&rdquo;
          </p>
        </div>

        {/* Footer: Avatar, Name, Verified Tick, Service Tag + Prev/Next Controls */}
        <div className="relative z-10 px-5 py-4 md:px-8 md:py-5 border-t border-amber-200/60 bg-[#FFF8EE]/70 shrink-0 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#79243b] to-[#5B0D15] text-[#F5C252] flex items-center justify-center font-serif font-bold text-sm shrink-0 border border-amber-300/60">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span id={titleId} className="font-serif font-bold text-[17px] text-[#2A1810] truncate">
                  {item.name}
                </span>
                {item.verified !== false && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-label={t('Verified', 'सत्यापित')} />
                )}
              </div>
              <p className="text-[13px] font-semibold text-amber-800 truncate">{serviceText}</p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => onChangeIndex((activeIndex - 1 + reviews.length) % reviews.length)}
              aria-label={t('Previous review', 'पिछली समीक्षा')}
              className="w-11 h-11 rounded-full bg-white border border-amber-300/80 text-[#7A1F3D] hover:bg-[#FFF3E8] flex items-center justify-center shadow-xs cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <span className="text-[13px] text-stone-500 font-medium tabular-nums">
              {activeIndex + 1} / {reviews.length}
            </span>

            <button
              type="button"
              onClick={() => onChangeIndex((activeIndex + 1) % reviews.length)}
              aria-label={t('Next review', 'अगली समीक्षा')}
              className="w-11 h-11 rounded-full bg-white border border-amber-300/80 text-[#7A1F3D] hover:bg-[#FFF3E8] flex items-center justify-center shadow-xs cursor-pointer transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
