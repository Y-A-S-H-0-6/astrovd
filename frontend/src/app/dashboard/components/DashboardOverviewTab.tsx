'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Sparkles,
  Calendar,
  Compass,
  ShoppingCart,
  ArrowRight,
  Video,
  Clock,
  ShieldCheck,
  CheckCircle2,
  Package,
  Star,
  ChevronRight,
  RefreshCw,
  ExternalLink,
  Truck,
  Lock,
  CreditCard,
} from 'lucide-react';
import { UserProfile, DashboardTab, formatZodiacName, getUserInitials } from '../types';
import { resolveProductImage } from '../utils';
import { getMeetingTimeStatus } from '../../../data/servicesData';

interface DashboardOverviewTabProps {
  profile: UserProfile;
  bookings: any[];
  orders: any[];
  onTabChange: (tab: DashboardTab) => void;
  onEditKundli?: () => void;
  formatGoogleMeetLink: (bookingId: string) => string;
  globalSearch?: string;
  onClearGlobalSearch?: () => void;
  t: (en: string, hi: string) => string;
}

export const DashboardOverviewTab: React.FC<DashboardOverviewTabProps> = ({
  profile,
  bookings,
  orders,
  onTabChange,
  onEditKundli,
  formatGoogleMeetLink,
  globalSearch = '',
  onClearGlobalSearch,
  t,
}) => {
  // Dynamic greeting based on current time
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return t('Good Morning,', 'शुभ प्रभात,');
    if (hour < 17) return t('Good Afternoon,', 'शुभ दोपहर,');
    return t('Good Evening,', 'शुभ संध्या,');
  }, [t]);

  // Dynamic formatted date
  const todayFormatted = useMemo(() => {
    return new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, []);

  const normalizedSearch = globalSearch.trim().toLowerCase();

  // Find next upcoming consultation (filtered by globalSearch if active)
  const upcomingBookings = bookings.filter(
    (b) => b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT' || b.status === 'PAID'
  );
  const filteredBookings = useMemo(() => {
    if (!normalizedSearch) return bookings;
    return bookings.filter((b) => {
      const title = (b.serviceTitle || b.service?.title || '').toLowerCase();
      const pandit = (b.pandit || b.panditName || b.astrologerName || b.astrologer?.name || '').toLowerCase();
      const ref = String(b.bookingRef || b.id || b._id || '').toLowerCase();
      const status = String(b.status || '').toLowerCase();
      return title.includes(normalizedSearch) || pandit.includes(normalizedSearch) || ref.includes(normalizedSearch) || status.includes(normalizedSearch);
    });
  }, [bookings, normalizedSearch]);

  const nextBooking = normalizedSearch
    ? filteredBookings[0] || null
    : upcomingBookings[0] || bookings[0] || null;

  // Flatten orders so each product has its own dedicated container
  const recentProductItems = useMemo(() => {
    return (Array.isArray(orders) ? orders : [])
      .flatMap((ord: any, ordIdx: number) => {
        const rawId = String(ord.id || ord._id || ord.orderNumber || `AVD-ORD-${ordIdx + 1}`);
        const status = (ord.status || 'DELIVERED').toUpperCase();

        const dateStr =
          ord.deliveryDate ||
          (ord.createdAt
            ? new Date(ord.createdAt).toLocaleDateString('en-US', {
              month: 'short',
              day: '2-digit',
              year: 'numeric',
            })
            : 'Nov 24, 2025');

        const placedDate = ord.createdAt
          ? new Date(ord.createdAt).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })
          : 'Nov 20, 2025';

        const deliveryHeading =
          ord.deliveryStatusText ||
          (status === 'DELIVERED'
            ? `Delivered on ${dateStr}`
            : status === 'SHIPPED' || status === 'IN_TRANSIT'
              ? `Expected by ${dateStr}`
              : `Order in Progress`);

        const rawSubtext =
          ord.deliverySubtext ||
          (status === 'DELIVERED'
            ? 'Your item has been delivered'
            : status === 'SHIPPED' || status === 'IN_TRANSIT'
              ? 'Your item is in transit'
              : '');

        const deliverySubtext =
          rawSubtext.toLowerCase().includes('pran-pratishtha')
            ? ''
            : rawSubtext;

        const items =
          ord.items && ord.items.length > 0
            ? ord.items
            : [
              {
                id: `item-${rawId}`,
                name: ord.productName || 'Sacred Consecrated Relic',
                price: ord.totalAmount || ord.total || 1499,
                quantity: ord.quantity || 1,
                image: ord.image,
                subtitle: ord.subtitle || 'Vedic Consecrated & Energized',
                variant: ord.variant,
              },
            ];

        return items.map((it: any, itIdx: number) => {
          const itName =
            it?.product?.name ||
            it?.name ||
            it?.product?.title ||
            it?.title ||
            ord.productName ||
            'Sacred Consecrated Relic';
          const itPrice = it?.price || it?.product?.price || ord.totalAmount || ord.total || 1499;
          const itQty = it?.quantity || 1;
          const itImg = resolveProductImage(it);
          const itVariant = it?.variant || it?.product?.variant;
          const itSubtitle =
            it?.subtitle ||
            it?.product?.subtitle ||
            it?.product?.energizedBy ||
            (itVariant ? `${itVariant}` : 'Vedic Consecrated & Energized');

          return {
            uniqueKey: `${rawId}-${it.id || itIdx}`,
            status,
            deliveryHeading,
            deliverySubtext,
            item: {
              ...it,
              name: itName,
              price: itPrice,
              quantity: itQty,
              image: itImg,
              subtitle: itSubtitle,
              variant: itVariant,
            },
            order: ord,
          };
        });
      })
      .filter((entry) => {
        if (!normalizedSearch) return true;
        const name = String(entry.item?.name || '').toLowerCase();
        const heading = String(entry.deliveryHeading || '').toLowerCase();
        const status = String(entry.status || '').toLowerCase();
        const ordNum = String(entry.order?.orderNumber || entry.order?.id || entry.order?._id || '').toLowerCase();
        return (
          name.includes(normalizedSearch) ||
          heading.includes(normalizedSearch) ||
          status.includes(normalizedSearch) ||
          ordNum.includes(normalizedSearch)
        );
      })
      .slice(0, normalizedSearch ? 10 : 3);
  }, [orders, normalizedSearch]);

  return (
    <div className="font-['Manrope',sans-serif] space-y-6 animate-fadeIn text-[#29252A] w-full min-w-0">
      {normalizedSearch && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-[#FFFDF9] border border-[#E7D8C4] shadow-2xs text-xs">
          <span className="text-[#4A2E35] font-medium">
            {t('Search results for', 'खोज परिणाम')}: <strong className="text-[#5B0D15]">&ldquo;{globalSearch.trim()}&rdquo;</strong>
            {' '}({filteredBookings.length} {t('consultations', 'परामर्श')}, {recentProductItems.length} {t('orders', 'ऑर्डर्स')})
          </span>
          {onClearGlobalSearch && (
            <button
              type="button"
              onClick={onClearGlobalSearch}
              className="px-3 py-1 rounded-full bg-[#FAF4EC] hover:bg-[#5B0D15] text-[#5B0D15] hover:text-white font-semibold transition-colors cursor-pointer"
            >
              {t('Clear', 'साफ़ करें')}
            </button>
          )}
        </div>
      )}
      {/* 1. Welcome Greeting Banner (Unified Dark Plum Style) */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#240915] via-[#34111F] to-[#3B1B24] text-white px-6 py-6 sm:px-8 sm:py-7 shadow-lg border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-[#D4AF37]/10 blur-3xl" />

        <div className="relative z-10 space-y-2.5 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#4A2D1A]/65 border border-[#9B7830]/45 text-[#E5C168] text-[11px] font-semibold tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-[#E5C168]" />
            <span>{greeting}</span>
            <span className="text-[#E5C168]/50">•</span>
            <span>{todayFormatted}</span>
          </div>

          <h1 className="font-serif text-2xl sm:text-[32px] font-bold tracking-tight text-white leading-tight">
            {t(`Namaste, ${profile.name}`, `नमस्ते, ${profile.name}`)}
          </h1>
          <p className="text-stone-300/90 text-[12.5px] sm:text-[13.5px] leading-relaxed">
            {t(
              'Welcome to your personal astrological portal. Access sacred appointments, live consultations, and energized Vedic store artifacts.',
              'आपके पावन वैदिक कक्ष में आपका स्वागत है। अपनी जन्म कुंडली, लाइव परामर्श एवं सिद्ध उत्पादों का विवरण यहां देखें।'
            )}
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-3 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => onTabChange('consultations')}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#DFB958] to-[#B98B2B] hover:from-[#D4AC48] hover:to-[#A87D22] text-[#2A1805] text-xs font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer active:scale-95"
          >
            <Calendar className="w-4 h-4 stroke-[2]" />
            <span>{t('My Consultations', 'मेरे परामर्श')}</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('orders')}
            className="px-4 py-2.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 text-white text-xs font-semibold backdrop-blur-xs transition-all flex items-center gap-2 cursor-pointer"
          >
            <Package className="w-4 h-4 text-[#E5C168]" />
            <span>{t('My Orders', 'मेरे ऑर्डर्स')}</span>
          </button>
        </div>
      </div>

      {/* 2. Top 3 Metric KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* Metric 1: Zodiac Sign / Rashi */}
        <div
          onClick={() => (onEditKundli ? onEditKundli() : onTabChange('settings'))}
          className="p-5 rounded-2xl bg-white border border-stone-200/80 shadow-xs hover:border-stone-300 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                {t('Sun Sign / Rashi', 'राशि / लग्न')}
              </span>
              <div className="font-serif font-bold text-2xl sm:text-[26px] text-stone-950 tracking-tight leading-tight mt-1.5 truncate">
                {formatZodiacName(profile.zodiacSign)}
              </div>
              <p className="text-[12px] text-stone-500 mt-1">
                {profile.dateOfBirth ? `${profile.dateOfBirth}` : t('Coordinates verified', 'सत्यापित विवरण')}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#9B7830] text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
              <Compass className="w-5 h-5 stroke-[2]" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#FAF3E3] text-[#7A5915]">
              {t('Birth Chart', 'जन्म कुंडली')}
            </span>
            <span className="text-[12px] font-semibold text-[#4A1228] group-hover:translate-x-0.5 transition-transform">
              {t('View →', 'देखें →')}
            </span>
          </div>
        </div>

        {/* Metric 2: Consultations */}
        <div
          onClick={() => onTabChange('consultations')}
          className="p-5 rounded-2xl bg-white border border-stone-200/80 shadow-xs hover:border-stone-300 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                {t('Consultations', 'परामर्श सत्र')}
              </span>
              <div className="font-serif font-bold text-2xl sm:text-[28px] text-stone-950 tracking-tight leading-tight mt-1.5">
                {bookings.length}
              </div>
              <p className="text-[12px] text-stone-500 mt-1">
                {upcomingBookings.length > 0
                  ? `${upcomingBookings.length} ${t('Active Sessions', 'सक्रिय सत्र')}`
                  : t('No upcoming sessions', 'कोई आगामी सत्र नहीं')}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#4A1228] text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
              <Calendar className="w-5 h-5 stroke-[2]" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#FAF3E3] text-[#7A5915]">
              {t('Schedule', 'अनुसूची')}
            </span>
            <span className="text-[12px] font-semibold text-[#4A1228] group-hover:translate-x-0.5 transition-transform">
              {t('View →', 'देखें →')}
            </span>
          </div>
        </div>

        {/* Metric 3: Orders */}
        <div
          onClick={() => onTabChange('orders')}
          className="p-5 rounded-2xl bg-white border border-stone-200/80 shadow-xs hover:border-stone-300 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                {t('Orders', 'ऑर्डर्स')}
              </span>
              <div className="font-serif font-bold text-2xl sm:text-[28px] text-stone-950 tracking-tight leading-tight mt-1.5">
                {orders.length}
              </div>
              <p className="text-[12px] text-stone-500 mt-1">
                {orders.length > 0 ? t('Artifacts dispatched', 'पार्सल प्रेषित') : t('0 parcels active', 'कोई पार्सल नहीं')}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#047857] text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
              <Package className="w-5 h-5 stroke-[2]" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#FAF3E3] text-[#7A5915]">
              {t('Deliveries', 'डिलीवरी')}
            </span>
            <span className="text-[12px] font-semibold text-[#4A1228] group-hover:translate-x-0.5 transition-transform">
              {t('Track →', 'ट्रैक →')}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Upcoming Consultation Spotlight (If present) */}
      {nextBooking && (
        <div className="rounded-2xl bg-[#FFFDF9] border border-stone-200/90 hover:border-stone-300 hover:shadow-md transition-all duration-200 shadow-xs p-5 sm:p-6 overflow-hidden relative font-['Plus_Jakarta_Sans','Manrope',sans-serif]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-3 flex-1 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                {!['CANCELLED', 'REJECTED', 'COMPLETED'].includes(nextBooking.status) ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 uppercase tracking-wide">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                    <span>{t('Confirmed', 'पुष्टीकृत')}</span>
                  </span>
                ) : nextBooking.status === 'COMPLETED' ? (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold bg-stone-100 text-stone-700 border border-stone-200 uppercase tracking-wide">
                    {t('Completed', 'सम्पन्न')}
                  </span>
                ) : (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold bg-stone-100 text-stone-500 border border-stone-200 uppercase tracking-wide">
                    {t('Cancelled', 'रद्द')}
                  </span>
                )}
                <span className="inline-flex items-center px-3 py-1 rounded-full text-[11.5px] font-bold text-[#5B0D15] bg-[#FAF4EC] border border-[#E7D8C4]">
                  Dakshina: ₹{Number(nextBooking.totalCost || nextBooking.fee || 2100).toLocaleString('en-IN')}
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-['Plus_Jakarta_Sans','Inter',system-ui,sans-serif] font-semibold text-[16px] sm:text-[18px] text-[#1C1513] leading-snug tracking-normal">
                  {String(nextBooking.serviceTitle || nextBooking.service?.title || 'Vedic Astrological Consultation')
                    .toLowerCase()
                    .replace(/\b\w/g, (c) => c.toUpperCase())}
                </h3>
                <p className="text-[12.5px] sm:text-[13px] text-[#5C3A42]">
                  {t('With', 'मार्गदर्शक')}: <strong className="font-semibold text-[#2A0E13]">{nextBooking.panditName || 'Dr. Pandit Vishal Dubey'}</strong>
                </p>
              </div>

              <div className="flex items-center gap-2.5 text-xs flex-wrap pt-0.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF4EC] border border-[#E7D8C4] font-semibold text-[#3D2429]">
                  <Calendar className="w-3.5 h-3.5 text-[#7A1F3D] shrink-0" />
                  <span>{nextBooking.bookingDate || nextBooking.date || 'Scheduled Soon'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF4EC] border border-[#E7D8C4] font-semibold text-[#3D2429]">
                  <Clock className="w-3.5 h-3.5 text-[#7A1F3D] shrink-0" />
                  <span>{nextBooking.slot || nextBooking.time || 'Confirmed Time Slot'}</span>
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              {nextBooking.status === 'COMPLETED' ? (
                <button
                  type="button"
                  onClick={() => onTabChange('consultations')}
                  className="px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold text-xs shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <Star className="w-3.5 h-3.5 fill-white" />
                  <span>{t('Rate & Review Consultation', 'रेटिंग व समीक्षा')}</span>
                </button>
              ) : (nextBooking.status === 'CANCELLED' || nextBooking.status === 'REJECTED') ? (
                <button
                  type="button"
                  onClick={() => onTabChange('consultations')}
                  className="px-5 py-2.5 rounded-full bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t('Reschedule Consultation', 'परामर्श पुनर्निर्धारित करें')}</span>
                </button>
              ) : (() => {
                const meetUrl = (nextBooking.meetLink && nextBooking.meetLink.startsWith('http')) ? nextBooking.meetLink : formatGoogleMeetLink(nextBooking.id || nextBooking._id);
                const meetStatus = getMeetingTimeStatus(
                  nextBooking.bookingDate || nextBooking.date || nextBooking.scheduledDate,
                  nextBooking.slot || nextBooking.time || '10:00 AM',
                  nextBooking.durationMinutes || 30
                );

                if (meetStatus.isJoinable) {
                  return (
                    <a
                      href={meetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-6 py-3 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Video className="w-4 h-4" />
                      <span>{t('Join Meeting (Live Now)', 'मीटिंग में जुड़ें (लाइव)')}</span>
                    </a>
                  );
                }

                if (meetStatus.hasEnded) {
                  return (
                    <span className="px-4 py-2.5 rounded-full bg-stone-100 text-stone-500 font-medium text-xs border border-stone-200">
                      {t('Session Concluded', 'सत्र समाप्त')}
                    </span>
                  );
                }

                return (
                  <button
                    type="button"
                    disabled
                    className="px-5 py-3 rounded-full bg-stone-100 text-stone-400 font-semibold text-xs border border-stone-200 cursor-not-allowed flex items-center justify-center gap-2"
                    title={t('Unlocks 5 minutes prior to appointment', 'परामर्श समय से 5 मिनट पहले सक्रिय होगा')}
                  >
                    <Lock className="w-3.5 h-3.5 text-stone-400" />
                    <span>{t('Join Meeting (Opens 5 Min Before)', 'मीटिंग से जुड़ें (5 मिनट पूर्व खुलेगा)')}</span>
                  </button>
                );
              })()}
              <button
                onClick={() => onTabChange('consultations')}
                className="px-5 py-3 rounded-full border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 font-semibold text-xs transition-all text-center cursor-pointer"
              >
                {t('View All Bookings', 'सभी परामर्श देखें')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Recent Orders Tracker */}
      <div className="w-full bg-[#FFFDF9] rounded-2xl border border-[#E7D8C4] p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#EFE4D4]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#FFF3DF] text-[#7A1F3D] flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
            <h3 className="text-[17px] font-bold text-[#29252A]">
              {t('Recent Orders', 'हाल के ऑर्डर्स')}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onTabChange('orders')}
            className="text-xs font-semibold text-[#7A1F3D] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>{t('View All Orders', 'सभी ऑर्डर्स')}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentProductItems.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <p className="text-xs text-stone-500">
              {normalizedSearch
                ? t('No orders match your search.', 'आपकी खोज से मेल खाने वाला कोई ऑर्डर नहीं मिला।')
                : t('You have not placed any sacred store orders yet.', 'अभी तक आपने कोई ऑर्डर नहीं दिया है।')}
            </p>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#7A1F3D] text-white text-xs font-semibold hover:bg-[#701322] transition-all"
            >
              <span>{t('Browse Sacred Artifacts', 'सिद्ध उत्पाद देखें')}</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {recentProductItems.map((entry: any) => {
              const it = entry.item;
              const status = entry.status;
              const deliveryHeading = entry.deliveryHeading;
              const deliverySubtext = entry.deliverySubtext;
              const itImg = it.image || resolveProductImage(it);
              const itPrice = it.price || 1499;
              const itQty = it.quantity || 1;

              return (
                <div
                  key={entry.uniqueKey}
                  className="bg-[#FFFDF9] border border-[#E7D8C4] hover:border-[#7A1F3D]/30 rounded-2xl p-4 sm:p-5 hover:shadow-sm transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4.5 group font-['Manrope',sans-serif]"
                >
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    {/* Full-bleed Product Image */}
                    <div className="relative shrink-0">
                      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border border-stone-200/90 group-hover:border-stone-300 overflow-hidden shadow-xs transition-all duration-300">
                        <img
                          src={itImg}
                          alt={it.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/products/rudraksha-mala.jpg';
                          }}
                        />
                      </div>
                    </div>

                    {/* Product Details (Name -> Subtitle & Qty -> Price) */}
                    <div className="min-w-0 flex-1 space-y-1">
                      {/* 1. Product Name */}
                      <h4
                        className="font-['Plus_Jakarta_Sans','Inter',system-ui,sans-serif] font-semibold text-[16px] sm:text-[18px] text-[#1C1513] group-hover:text-[#5B0D15] transition-colors line-clamp-1 leading-snug tracking-normal"
                        title={it.name}
                      >
                        {String(it.name || '')
                          .toLowerCase()
                          .replace(/\b\w/g, (c) => c.toUpperCase())}
                      </h4>

                      {/* 2. Subtitle / Energization Description */}
                      {it.subtitle && (
                        <p className="text-xs text-stone-500 font-medium line-clamp-1">
                          {it.subtitle}
                        </p>
                      )}

                      {/* 3. Price & Quantity (Paired logically together) */}
                      <div className="flex items-center gap-2 pt-0.5">
                        <span className="text-base sm:text-lg font-bold text-[#5B0D15]">
                          ₹{Number(itPrice).toLocaleString('en-IN')}
                        </span>
                        <span className="text-[11px] font-semibold text-stone-600 bg-stone-100 border border-stone-200/60 px-2 py-0.5 rounded-md">
                          Qty: {itQty}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Delivery Status & Quick Actions */}
                  <div className="sm:w-60 shrink-0 sm:pl-4 sm:border-l sm:border-stone-100 space-y-1.5 sm:text-right flex flex-col justify-between">
                    <div className="space-y-0.5">
                      <div className="flex items-center sm:justify-end gap-1.5 font-bold text-xs sm:text-[13px] text-stone-900">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${status === 'DELIVERED'
                            ? 'bg-emerald-600'
                            : 'bg-blue-600 animate-pulse'
                            }`}
                        />
                        <span>{deliveryHeading}</span>
                      </div>
                      {deliverySubtext && (
                        <p className="text-xs text-stone-500 line-clamp-1 sm:text-right">
                          {deliverySubtext}
                        </p>
                      )}
                    </div>

                    <div className="pt-0.5 flex sm:justify-end">
                      {status === 'DELIVERED' ? (
                        <button
                          type="button"
                          onClick={() => onTabChange('orders')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-semibold text-xs shadow-2xs hover:shadow-xs transition-all cursor-pointer active:scale-95 whitespace-nowrap"
                        >
                          <Star className="w-3.5 h-3.5 fill-white text-white" />
                          <span>{t('Rate & Review', 'समीक्षा लिखें')}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onTabChange('orders')}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-stone-100 hover:bg-stone-200/80 text-stone-700 font-semibold text-xs transition-all cursor-pointer active:scale-95 whitespace-nowrap"
                        >
                          <Truck className="w-3.5 h-3.5 text-stone-500" />
                          <span>{t('Track Order', 'ट्रैक करें')}</span>
                          <ChevronRight className="w-3 h-3 text-stone-400" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>


    </div>
  );
};

export default DashboardOverviewTab;
