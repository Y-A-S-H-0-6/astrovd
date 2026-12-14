'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { ServiceItem } from '../data/servicesData';

interface MotionServiceCardProps {
  item: ServiceItem;
  displayTitle: string;
  displayCatTag: string;
  displayPandit: string;
  displayDesc: string;
  displayBadge?: string | null;
  isExpanded?: boolean;
  onToggleExpand?: (id: string) => void;
  onWhatsApp?: (title: string) => void;
  onSelectService?: (service: ServiceItem) => void;
  t: (en: string, hi: string) => string;
  language: 'en' | 'hi';
}

export const MotionServiceCard: React.FC<MotionServiceCardProps> = ({
  item,
  displayTitle,
  displayCatTag,
  displayPandit,
  displayDesc,
  displayBadge,
  onSelectService,
  t,
  language,
}) => {
  return (
    <div className="relative group select-none h-full flex flex-col pt-2 pb-2">
      {/* High-Performance Hardware-Accelerated Card */}
      <div
        className="relative rounded-2xl overflow-hidden bg-white border border-stone-200/90 flex flex-col justify-between h-full transform-gpu transition-all duration-300 group-hover:-translate-y-1.5 shadow-sm group-hover:shadow-[0_22px_48px_-12px_rgba(0,0,0,0.22)] group-hover:border-stone-300"
      >

        <div className="flex flex-col flex-1">
          {/* Card Media with Direct Service Detail Page Navigation */}
          <Link
            href={`/services/${item.id}`}
            className="relative h-44 sm:h-48 w-full overflow-hidden bg-stone-100 block cursor-pointer group/media shrink-0"
          >
            <Image
              src={
                item.image?.startsWith('/api/content/uploads/') || item.image?.startsWith('/uploads/')
                  ? `${(process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '')}${item.image}`
                  : item.image || '/services/consultation.jpg'
              }
              alt={displayTitle}
              fill
              unoptimized
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover group-hover/media:scale-105 transition-transform duration-500 ease-out"
            />

            {/* Dark gradient for text legibility & depth */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </Link>

          {/* Card Content with Uniform Proportions */}
          <div className="p-3.5 sm:p-4 flex flex-col flex-1 justify-start space-y-2">
            <div>
              <Link
                href={`/services/${item.id}`}
                className="font-serif font-bold text-sm sm:text-base bg-gradient-to-r from-[#8A6114] via-[#D49B2A] to-[#9E7018] bg-clip-text text-transparent drop-shadow-[0_1px_1px_rgba(244,185,67,0.35)] transition-all leading-snug block truncate whitespace-nowrap overflow-hidden"
                title={displayTitle}
              >
                {displayTitle.replace(/\s*\([^)]*\)/g, '').trim() || displayTitle}
              </Link>
            </div>

            {/* Description clamped to 2 lines ending with ellipsis */}
            <div className="text-xs text-stone-600 leading-relaxed flex flex-col justify-start">
              <p className="line-clamp-2">
                {displayDesc}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Card Bar: Dakshina & Action Buttons */}
        <div className="px-3.5 sm:px-4 py-2.5 border-t border-stone-100 flex items-center justify-between bg-stone-50/70 shrink-0 mt-auto">
          <div>
            <span className="text-[9px] text-stone-500 uppercase font-bold tracking-wider block leading-none">
              {t('Dakshina', 'न्योछावर')}
            </span>
            {item.price.includes('FREE') ? (
              <span
                className="mt-1 inline-flex items-center rounded-full uppercase tracking-wider text-[11px] font-bold px-2.5 py-0.5"
                style={{
                  background: '#DCFCE7',
                  color: '#15803D',
                }}
              >
                {language === 'hi' ? 'निःशुल्क' : 'FREE'}
              </span>
            ) : (
              <span
                className="product-price-style text-[18px] sm:text-[19px]"
                style={{
                  fontFamily: "'Assistant', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
                  fontWeight: 700,
                  color: '#212121',
                }}
              >
                {item.price}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Details Button - Navigates directly to dedicated service detailed page */}
            <Link
              href={`/services/${item.id}`}
              className="shine shine-sm px-3 sm:px-3.5 py-1.5 rounded-full border-[1.5px] border-[#6E1520] text-[#6E1520] bg-transparent hover:bg-[#6E1520] hover:text-[#FFFFFF] hover:border-[#6E1520] shadow-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#C8102E] focus-visible:outline-offset-[3px] text-xs font-semibold flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
              title={t('Read detailed sacred ritual page', 'अनुष्ठान का पूरा विस्तृत पृष्ठ देखें')}
            >
              <span>{t('Details', 'विवरण')}</span>
            </Link>

            {/* Direct Booking Button */}
            <Link
              href={`/appointment?service=${item.id}`}
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(new CustomEvent('astro_reset_booking', { detail: { serviceId: item.id } }));
                }
              }}
              className="shine shine-md px-3 sm:px-3.5 py-1.5 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_10px_rgba(245,194,82,0.35)] hover:shadow-[0_0_16px_rgba(245,194,82,0.6)] hover:scale-105 transition-all flex items-center gap-1 active:scale-95 uppercase tracking-wide whitespace-nowrap cursor-pointer"
              title={t('Book appointment directly', 'सीधे परामर्श बुक करें')}
            >
              <span className="text-shiny-gold font-bold text-[11px]">{t('BOOK AN APPOINTMENT', 'परामर्श बुक करें')}</span>
              <ArrowRight className="w-3 h-3 text-[#F5C252] shrink-0" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
