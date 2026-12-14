'use client';

import React, { useState, useEffect, useRef, Suspense, useMemo } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams, useRouter } from 'next/navigation';
import { Navbar } from '../../components/Navbar';
import { Footer } from '../../components/Footer';
import { PageHero } from '../../components/PageHero';
import { AuthModal } from '../../components/AuthModal';
import { VideoConsultationJoinCard } from '../../components/VideoConsultationJoinCard';
import { useScrollLock, forceUnlockAllScroll } from '../../lib/scrollLock';
import { isSlotTimePassed } from '../../lib/slotTime';
import {
  processHourInput,
  processHourBlur,
  processMinuteInput,
  processMinuteBlur,
  formatTimeOfBirth,
} from '../../lib/timeOfBirth';
import {
  Calendar,
  Clock,
  Video,
  PhoneCall,
  CheckCircle2,
  Shield,
  Users,
  UserCheck,
  AlertCircle,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Info,
  Lock,
  User,
  Check,
  X,
  HeartHandshake,
  Sparkles,
  ScrollText,
  MapPin,
  ExternalLink,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  Copy,
  Loader2,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSocketEvent } from '../../context/SocketContext';
import {
  SERVICES_CATALOGUE,
  getServiceById,
  ServiceItem,
  PUBLISHED_TIME_SLOTS,
  GURUJI_WORKING_HOURS,
  formatGoogleMeetLink,
  getMeetingTimeStatus,
  parseTimeToMinutes,
} from '../../data/servicesData';
import { SERVICES_TRANSLATIONS } from '../../data/servicesTranslations';

export interface DurationOption {
  minutes: number;
  price: number;
  label: string;
  labelHi: string;
  subtitle: string;
  subtitleHi: string;
  popular?: boolean;
}

export const CONSULTATION_PRICING: Record<'video' | 'call' | 'in-person', DurationOption[]> = {
  video: [
    { minutes: 15, price: 399, label: '15 min', labelHi: '15 मिनट', subtitle: 'Quick Guidance', subtitleHi: 'त्वरित मार्गदर्शन' },
    { minutes: 30, price: 599, label: '30 min', labelHi: '30 मिनट', subtitle: 'Detailed Session', subtitleHi: 'विस्तृत परामर्श', popular: true },
    { minutes: 45, price: 799, label: '45 min', labelHi: '45 मिनट', subtitle: 'Deep Dive', subtitleHi: 'गहन विश्लेषण' },
  ],
  call: [
    { minutes: 15, price: 299, label: '15 min', labelHi: '15 मिनट', subtitle: 'Quick Guidance', subtitleHi: 'त्वरित मार्गदर्शन' },
    { minutes: 30, price: 499, label: '30 min', labelHi: '30 मिनट', subtitle: 'Detailed Session', subtitleHi: 'विस्तृत परामर्श', popular: true },
    { minutes: 45, price: 699, label: '45 min', labelHi: '45 मिनट', subtitle: 'Deep Dive', subtitleHi: 'गहन विश्लेषण' },
  ],
  'in-person': [
    { minutes: 30, price: 1100, label: '30 min', labelHi: '30 मिनट', subtitle: 'Personal Darshan', subtitleHi: 'प्रत्यक्ष दर्शन व चर्चा', popular: true },
    { minutes: 45, price: 1500, label: '45 min', labelHi: '45 मिनट', subtitle: 'Kundli & Palmistry', subtitleHi: 'कुण्डली व हस्तरेखा' },
    { minutes: 60, price: 2100, label: '60 min', labelHi: '60 मिनट', subtitle: 'Comprehensive Analysis', subtitleHi: 'सम्पूर्ण पारिवारिक विश्लेषण' },
  ],
};

function AppointmentContent() {
  const { t, language } = useLanguage();
  const [, setTick] = useState(0);

  const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(
    /\/api\/?$/,
    '',
  );

  useEffect(() => {
    const timer = setInterval(() => setTick((v) => v + 1), 30000);

    return () => clearInterval(timer);
  }, []);

  const searchParams = useSearchParams();
  const router = useRouter();

  const queryServiceId = searchParams.get('service');
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    queryServiceId || 'astrological_consultation',
  );

  const [consultType, setConsultType] = useState<'video' | 'call' | 'in-person'>('video');
  const [selectedDuration, setSelectedDuration] = useState<number>(30);
  const [servicesList, setServicesList] = useState<ServiceItem[]>(SERVICES_CATALOGUE);
  const [consultationPricing, setConsultationPricing] = useState<Record<'video' | 'call' | 'in-person', DurationOption[]>>(CONSULTATION_PRICING);

  // Dedicated Birth Details Selectors (Optional)
  const [dob, setDob] = useState<string>('');
  const [tob, setTob] = useState<string>('');
  const [tobHour, setTobHour] = useState<string>('');
  const [tobMinute, setTobMinute] = useState<string>('');
  const [tobPeriod, setTobPeriod] = useState<'AM' | 'PM'>('AM');
  const [pob, setPob] = useState<string>('');
  const [birthDetails, setBirthDetails] = useState<string>('');
  const [gender, setGender] = useState<string>('');
  // Service-specific Optional Details
  const [boyName, setBoyName] = useState<string>('');
  const [boyDob, setBoyDob] = useState<string>('');
  const [boyTob, setBoyTob] = useState<string>('');
  const [boyPob, setBoyPob] = useState<string>('');
  const [girlName, setGirlName] = useState<string>('');
  const [girlDob, setGirlDob] = useState<string>('');
  const [girlTob, setGirlTob] = useState<string>('');
  const [girlPob, setGirlPob] = useState<string>('');
  const [partnerName, setPartnerName] = useState<string>('');
  const [partnerDob, setPartnerDob] = useState<string>('');
  const [partnerTob, setPartnerTob] = useState<string>('');
  const [partnerPob, setPartnerPob] = useState<string>('');
  const [propertyType, setPropertyType] = useState<string>('');
  const [propertyAge, setPropertyAge] = useState<string>('');
  const [facingDirection, setFacingDirection] = useState<string>('');
  const [ownerName, setOwnerName] = useState<string>('');
  const [analysisYear, setAnalysisYear] = useState<string>('');

  const hourInputRef = useRef<HTMLInputElement>(null);
  const minuteInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTob(formatTimeOfBirth(tobHour, tobMinute, tobPeriod));
  }, [tobHour, tobMinute, tobPeriod]);

  const handleHourChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const res = processHourInput(e.target.value);
    if (!res) return;
    setTobHour(res.hour);
    if (res.minute !== undefined) {
      setTobMinute(res.minute);
    }
    if (res.focusMinute) {
      requestAnimationFrame(() => {
        minuteInputRef.current?.focus();
        if (res.minute === undefined) {
          minuteInputRef.current?.select();
        } else {
          const len = res.minute.length;
          minuteInputRef.current?.setSelectionRange(len, len);
        }
      });
    }
  };

  const handleMinuteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const res = processMinuteInput(e.target.value);
    if (!res) return;
    setTobMinute(res.minute);
  };

  const selectedServiceForPricing = servicesList.find((s) => s.id === selectedServiceId);
  const serviceModes = selectedServiceForPricing?.consultationModes;
  const activeModePricing =
    selectedServiceForPricing?.consultationPricing &&
      selectedServiceForPricing.consultationPricing.video &&
      selectedServiceForPricing.consultationPricing.call &&
      selectedServiceForPricing.consultationPricing['in-person']
      ? selectedServiceForPricing.consultationPricing
      : consultationPricing;

  const isModeEnabled = (modeId: 'video' | 'call' | 'in-person') => {
    if (!serviceModes) return true;
    const cfg = serviceModes[modeId];
    return cfg ? cfg.enabled !== false : true;
  };

  const getModePrice = (modeId: 'video' | 'call' | 'in-person') => {
    if (serviceModes && serviceModes[modeId]) {
      return Number(serviceModes[modeId]?.price ?? 0);
    }
    if (selectedServiceForPricing && typeof selectedServiceForPricing.priceNumber === 'number') {
      return selectedServiceForPricing.priceNumber;
    }
    const modePricingList = activeModePricing[modeId] || activeModePricing.video;
    const matched = modePricingList.find((d) => d.minutes === selectedDuration) || modePricingList[0];
    return matched?.price ?? 0;
  };

  useEffect(() => {
    if (!isModeEnabled(consultType)) {
      const firstEnabled = (['video', 'call', 'in-person'] as const).find((m) => isModeEnabled(m));
      if (firstEnabled) setConsultType(firstEnabled);
    }
  }, [selectedServiceId, servicesList]);

  const availableDurations = activeModePricing[consultType] || activeModePricing.video;
  const activeDurationOption =
    availableDurations.find((d) => d.minutes === selectedDuration) || availableDurations[0];
  const durationMinutes = selectedServiceForPricing?.durationMinutes || activeDurationOption.minutes;
  const activePriceNum = getModePrice(consultType);
  const activePriceFormatted = activePriceNum === 0 ? 'FREE' : `₹${activePriceNum.toLocaleString('en-IN')}`;

  const handleSelectConsultType = (type: 'video' | 'call' | 'in-person') => {
    setConsultType(type);
    const newDurations = activeModePricing[type] || activeModePricing.video;
    if (!newDurations.some((d) => d.minutes === selectedDuration)) {
      setSelectedDuration(newDurations[0].minutes);
    }
  };

  // Dates
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];
  const todayStr = new Date().toISOString().split('T')[0];

  const [date, setDate] = useState<string>(tomorrowStr);
  const [timeSlot, setTimeSlot] = useState<string>('');
  const selectedTimeSlotRef = useRef<string>('');
  const [slotDropdownOpen, setSlotDropdownOpen] = useState(false);
  const [serviceSummaryExpanded, setServiceSummaryExpanded] = useState(false);
  const serviceSummaryRef = useRef<HTMLDivElement>(null);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const dateButtonRef = useRef<HTMLButtonElement>(null);
  const slotButtonRef = useRef<HTMLButtonElement>(null);
  const mobileSheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsMounted(true);
    const checkMobile = () => setIsMobileViewport(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  const slotDropdownRef = useRef<HTMLDivElement>(null);
  const [serviceDropdownOpen, setServiceDropdownOpen] = useState(false);
  const serviceDropdownRef = useRef<HTMLDivElement>(null);
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);
  const isMobileSheetOpen = isMobileViewport && (dateDropdownOpen || slotDropdownOpen);

  useEffect(() => {
    if (!isMobileSheetOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const sheetEl = mobileSheetRef.current;
    const timer = setTimeout(() => {
      if (sheetEl) {
        const firstFocusable = sheetEl.querySelector<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        firstFocusable?.focus();
      }
    }, 20);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const wasDate = dateDropdownOpen;
        setDateDropdownOpen(false);
        setSlotDropdownOpen(false);
        if (wasDate) dateButtonRef.current?.focus();
        else slotButtonRef.current?.focus();
        return;
      }
      if (e.key === 'Tab' && sheetEl) {
        const focusables = Array.from(
          sheetEl.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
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
      clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isMobileSheetOpen, dateDropdownOpen]);
  const dateDropdownRef = useRef<HTMLDivElement>(null);
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
    const [y, m] = tomorrowStr.split('-').map(Number);
    return new Date(y, (m || 1) - 1, 1);
  });
  const [dobDropdownOpen, setDobDropdownOpen] = useState(false);
  const dobDropdownRef = useRef<HTMLDivElement>(null);
  const [dobCalendarMonth, setDobCalendarMonth] = useState<Date>(() => new Date(1995, 0, 1));

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (mobileSheetRef.current && mobileSheetRef.current.contains(target)) {
        return;
      }
      if (slotDropdownRef.current && !slotDropdownRef.current.contains(target)) {
        setSlotDropdownOpen(false);
      }
      if (serviceDropdownRef.current && !serviceDropdownRef.current.contains(target)) {
        setServiceDropdownOpen(false);
      }
      if (dateDropdownRef.current && !dateDropdownRef.current.contains(target)) {
        setDateDropdownOpen(false);
      }
      if (dobDropdownRef.current && !dobDropdownRef.current.contains(target)) {
        setDobDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);

    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    selectedTimeSlotRef.current = timeSlot;
  }, [timeSlot]);

  const [availableSlots, setAvailableSlots] = useState<
    Array<{
      time: string;
      isAvailable: boolean;
      reason?: string;
      isPublished?: boolean;
      status?: string;
      isBooked?: boolean;
      isPast?: boolean;
    }>
  >([]);
  const [loadingSlots, setLoadingSlots] = useState<boolean>(true);
  const [isDateBlocked, setIsDateBlocked] = useState<boolean>(false);
  const [blockedReason, setBlockedReason] = useState<string | null>(null);

  // Form details - Customer/Attendee
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isBookingForSomeoneElse, setIsBookingForSomeoneElse] = useState(false);

  // Authenticated account owner
  const [accountUser, setAccountUser] = useState<{ id?: string; name?: string; phone?: string; email?: string } | null>(null);

  // UI state
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<any | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [confirmModalSuccess, setConfirmModalSuccess] = useState<any | null>(null);
  const [confirmModalError, setConfirmModalError] = useState<string | null>(null);
  const [isConfirmingBooking, setIsConfirmingBooking] = useState(false);
  const [copiedMeet, setCopiedMeet] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // Lock body scroll only when modal is open AND no confirmed booking is active
  useScrollLock(Boolean(isConfirmModalOpen && !confirmedBooking));

  // Automatically reset modal locks and restore clean scrolling when booking is confirmed
  useEffect(() => {
    if (confirmedBooking) {
      setIsConfirmModalOpen(false);
      setIsCheckoutOpen(false);
      setConfirmModalSuccess(null);
      forceUnlockAllScroll();
      if (typeof document !== 'undefined') {
        document.body.style.overflow = '';
        document.documentElement.style.overflow = '';
        document.body.style.position = '';
        document.body.style.top = '';
      }
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }, [confirmedBooking]);

  // Comprehensive reset function to return to fresh booking
  const resetToFreshBookingState = (targetServiceId?: string) => {
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.removeItem('astrovd_active_booking');
        sessionStorage.removeItem('astrovd_booking_draft');
        const url = new URL(window.location.href);
        url.searchParams.delete('bookingId');
        window.history.replaceState(null, '', url.pathname + (url.search ? url.search : ''));
      } catch { }
    }
    setConfirmedBooking(null);
    setIsCheckoutOpen(false);
    setIsConfirmModalOpen(false);
    setConfirmModalSuccess(null);
    setConfirmModalError(null);
    setIsConfirmingBooking(false);
    setTimeSlot('');
    selectedTimeSlotRef.current = '';
    setDate(tomorrowStr);
    setIsBookingForSomeoneElse(false);
    setSlotDropdownOpen(false);
    setDateDropdownOpen(false);
    setServiceDropdownOpen(false);
    setErrorMsg(null);
    setGender('');
    setBoyName('');
    setBoyDob('');
    setBoyTob('');
    setBoyPob('');
    setGirlName('');
    setGirlDob('');
    setGirlTob('');
    setGirlPob('');
    setPartnerName('');
    setPartnerDob('');
    setPartnerTob('');
    setPartnerPob('');
    setPropertyType('');
    setPropertyAge('');
    setFacingDirection('');
    setOwnerName('');
    setAnalysisYear('');
    if (targetServiceId && getServiceById(targetServiceId)) {
      setSelectedServiceId(targetServiceId);
    }
  };

  // Listen for global booking reset events dispatched by "Book Appointment" buttons
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResetBooking = (e: Event) => {
      const detail = (e as CustomEvent<{ serviceId?: string; reset?: boolean }>).detail;
      resetToFreshBookingState(detail?.serviceId);
    };
    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        const url = new URL(window.location.href);
        if (!url.searchParams.get('bookingId')) {
          setIsCheckoutOpen(false);
          setIsConfirmModalOpen(false);
        }
      }
    };
    window.addEventListener('astro_reset_booking', handleResetBooking);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      window.removeEventListener('astro_reset_booking', handleResetBooking);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [tomorrowStr]);

  // Lock body scroll during confirmation dialog

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isConfirmModalOpen) setIsConfirmModalOpen(false);
        else if (isCheckoutOpen) setIsCheckoutOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isConfirmModalOpen, isCheckoutOpen]);

  // Auth check & synchronization
  useEffect(() => {
    let isCancelled = false;
    const checkAuth = async () => {
      const token = typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null;
      setIsLoggedIn(!!token);
      if (typeof window !== 'undefined') {
        const storedUser = localStorage.getItem('astro_user');
        if (storedUser) {
          try {
            const parsed = JSON.parse(storedUser);
            if (!isCancelled) {
              setAccountUser(parsed);
              if (!isBookingForSomeoneElse) {
                if (parsed.name && !name) setName(parsed.name);
                if (parsed.phone && !phone) setPhone(parsed.phone);
              }
            }
          } catch (e) {
            if (!isCancelled) setAccountUser(null);
          }
        } else {
          if (!isCancelled) setAccountUser(null);
        }
      }

      if (token) {
        try {
          const res = await fetch(`${backendUrl}/api/users/me`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok && !isCancelled) {
            const data = await res.json();
            const freshUser = data.user || data;
            if (freshUser) {
              setAccountUser(freshUser);
              if (!isBookingForSomeoneElse) {
                if (freshUser.name && !name) setName(freshUser.name);
                if (freshUser.phone && !phone) setPhone(freshUser.phone);
              }
            }
          }
        } catch (err) {
          // ignore
        }
      }
    };

    checkAuth();
    window.addEventListener('astro-auth-change', checkAuth);
    window.addEventListener('storage', checkAuth);

    return () => {
      isCancelled = true;
      window.removeEventListener('astro-auth-change', checkAuth);
      window.removeEventListener('storage', checkAuth);
    };
  }, [backendUrl, isBookingForSomeoneElse]);

  // Auto-fill account info whenever "I'm booking for someone else" is unchecked
  useEffect(() => {
    if (!isBookingForSomeoneElse && accountUser) {
      if (accountUser.name) setName(accountUser.name);
      if (accountUser.phone) setPhone(accountUser.phone);
    }
  }, [accountUser, isBookingForSomeoneElse]);

  // URL query sync: when navigating to a service booking (or switching services), always start on the booking form with fresh date/slot
  const prevQueryServiceRef = useRef<string | null>(queryServiceId);
  useEffect(() => {
    if (queryServiceId && getServiceById(queryServiceId)) {
      if (prevQueryServiceRef.current !== queryServiceId) {
        prevQueryServiceRef.current = queryServiceId;
        const urlBookingId = searchParams.get('bookingId');
        if (!urlBookingId) {
          resetToFreshBookingState(queryServiceId);
          return;
        }
      }
      setSelectedServiceId(queryServiceId);
    }
  }, [queryServiceId, searchParams]);

  // Always start with a fresh booking form on mount/refresh/revisit (do not persist confirmed pass across reloads)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      sessionStorage.removeItem('astrovd_active_booking');
      setConfirmedBooking(null);
      const url = new URL(window.location.href);
      if (url.searchParams.has('bookingId')) {
        url.searchParams.delete('bookingId');
        window.history.replaceState(window.history.state, '', url.toString());
      }
    } catch {}
  }, []);

  // Real slot availability fetching + real-time WebSocket sync
  const fetchSlotsRef = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    let isCancelled = false;
    const fetchSlots = async () => {
      try {
        const res = await fetch(
          `${backendUrl}/api/appointments/slots?serviceId=${encodeURIComponent(
            selectedServiceId,
          )}&date=${encodeURIComponent(date)}&_t=${Date.now()}`,
          { cache: 'no-store' },
        );
        if (res.ok) {
          const data = await res.json();
          if (!isCancelled) {
            if (data.isBlocked) {
              setIsDateBlocked(true);
              setBlockedReason(data.blockedReason || null);
              const blockedSource =
                data.slots && Array.isArray(data.slots) && data.slots.length > 0
                  ? data.slots.map((s: any) => s.time)
                  : PUBLISHED_TIME_SLOTS;
              const blockedSlots = blockedSource.map((t: string) => ({
                time: t,
                isAvailable: false,
                isPublished: false,
                status: 'UNAVAILABLE',
                reason: 'Unavailable',
              }));
              setAvailableSlots(blockedSlots);
              selectedTimeSlotRef.current = '';
              setTimeSlot('');
            } else if (data.slots && Array.isArray(data.slots)) {
              setIsDateBlocked(false);
              setBlockedReason(null);
              const backendSlots = data.slots.map((s: any) => {
                const isPast = !s.isBooked && isSlotTimePassed(date, s.time);
                return {
                  ...s,
                  isPast,
                  isAvailable: isPast ? false : Boolean(s.isAvailable),
                  reason: isPast ? 'Time Passed' : s.reason,
                };
              });
              setAvailableSlots(backendSlots);

              const currentSlot = selectedTimeSlotRef.current;
              const isCurrentAvailable = backendSlots.some(
                (s: any) => s.time === currentSlot && s.isAvailable,
              );
              if (currentSlot && !isCurrentAvailable) {
                selectedTimeSlotRef.current = '';
                setTimeSlot('');
              }
            } else {
              setIsDateBlocked(false);
              setBlockedReason(null);
              setAvailableSlots([]);
            }
          }
        } else {
          if (!isCancelled) {
            setIsDateBlocked(false);
            const dynFallback = PUBLISHED_TIME_SLOTS.map((time: string) => ({
              time,
              isAvailable: true,
              isPublished: true,
              status: 'AVAILABLE',
              reason: 'Available',
            }));
            setAvailableSlots(dynFallback);
          }
        }
      } catch (err) {
        if (!isCancelled) {
          setIsDateBlocked(false);
          const dynFallback = PUBLISHED_TIME_SLOTS.map((time: string) => ({
            time,
            isAvailable: true,
            isPublished: true,
            status: 'AVAILABLE',
            reason: 'Available',
          }));
          setAvailableSlots(dynFallback);
        }
      } finally {
        if (!isCancelled) setLoadingSlots(false);
      }
    };

    fetchSlotsRef.current = fetchSlots;

    if (selectedServiceId && date) {
      setLoadingSlots(true);
      fetchSlots();
    }

    const pollInterval = setInterval(() => {
      if (!isCancelled && selectedServiceId && date) {
        fetchSlots();
      }
    }, 4500);


    return () => {
      isCancelled = true;
      fetchSlotsRef.current = null;
      clearInterval(pollInterval);
    };
  }, [selectedServiceId, date, backendUrl]);

  useSocketEvent('slots:changed', (payload: any) => {
    if (!selectedServiceId || !date) return;
    if (!payload?.date || payload.date === date || payload.date === 'all') {
      fetchSlotsRef.current?.();
    }
  });

  useSocketEvent('bookings:changed', (payload: any) => {
    if (!payload?.bookingId) return;
    const nextStatus =
      payload.booking?.status ||
      payload.status ||
      (['CONFIRMED', 'APPROVED', 'COMPLETED', 'CANCELLED', 'REJECTED', 'PENDING'].includes(payload.action)
        ? payload.action
        : null);
    setConfirmedBooking((prev: any) => {
      if (!prev || prev.id !== payload.bookingId) return prev;
      if (nextStatus && nextStatus !== prev.status) {
        const updated = { ...prev, ...(payload.booking || {}), status: nextStatus };
        try {
          sessionStorage.setItem('astrovd_active_booking', JSON.stringify(updated));
        } catch {}
        return updated;
      }
      return prev;
    });
  });

  // Real-time polling fallback while booking is pending payment verification
  useEffect(() => {
    const bid = confirmedBooking?.id;
    const st = confirmedBooking?.status;
    if (!bid || (st !== 'PENDING' && st !== 'PENDING_PAYMENT')) return;

    let cancelled = false;
    const checkStatus = async () => {
      const token = typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null;
      if (!token) return;
      try {
        const res = await fetch(`${backendUrl}/api/appointments/${encodeURIComponent(bid)}?_t=${Date.now()}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        const fresh = data?.booking || data;
        if (fresh?.status && fresh.status !== st && !cancelled) {
          setConfirmedBooking((prev: any) => {
            if (!prev || prev.id !== bid) return prev;
            const updated = { ...prev, ...fresh, status: fresh.status };
            try {
              sessionStorage.setItem('astrovd_active_booking', JSON.stringify(updated));
            } catch {}
            return updated;
          });
        }
      } catch {}
    };

    checkStatus();
    const interval = setInterval(checkStatus, 4000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [confirmedBooking?.id, confirmedBooking?.status, backendUrl]);

  // Services Catalogue
  useEffect(() => {
    let isMounted = true;
    const fetchServices = async () => {
      try {
        const res = await fetch(`${backendUrl}/api/appointments/services?limit=100`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : data.services || [];
          if (isMounted && Array.isArray(list) && list.length > 0) {
            setServicesList(list);
          }
        }
      } catch (err) {
        // Fallback
      }

      try {
        const pricingRes = await fetch(`${backendUrl}/api/appointments/consultation-pricing`, { cache: 'no-store' });
        if (pricingRes.ok) {
          const pricingData = await pricingRes.json();
          if (isMounted && pricingData && pricingData.video && pricingData.call && pricingData['in-person']) {
            setConsultationPricing(pricingData);
          }
        }
      } catch {
        // Fallback to default pricing
      }
    };
    fetchServices();

    return () => {
      isMounted = false;
    };
  }, [backendUrl]);

  const activeService: ServiceItem = useMemo(() => {
    return (
      servicesList.find((s) => s.id === selectedServiceId) ||
      getServiceById(selectedServiceId) ||
      servicesList[0] ||
      SERVICES_CATALOGUE[0]
    );
  }, [servicesList, selectedServiceId]);

  const tr = language === 'hi' ? SERVICES_TRANSLATIONS[activeService.id] : null;
  const displayTitle = tr ? tr.titleHi : activeService.title;
  const displayCatTag = tr ? tr.categoryTagHi : activeService.categoryTag;
  const displayPandit = tr ? tr.panditHi : activeService.pandit;
  const displayDesc = tr ? tr.descHi : activeService.desc;

  // Validation before opening checkout view
  const handleInitiateBooking = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (isDateBlocked) {
      setErrorMsg(
        blockedReason ||
        t(
          'Panditji is not accepting consultations on this date. Please select another date.',
          'पंडित जी इस तारीख को परामर्श स्वीकार नहीं कर रहे हैं। कृपया अन्य तारीख चुनें।',
        ),
      );
      return;
    }

    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length < 2) {
      setErrorMsg(t('Please enter customer full name (min 2 characters).', 'कृपया ग्राहक का पूरा नाम (कम से कम 2 अक्षर) दर्ज करें।'));
      return;
    }
    if (/^[0-9\s+_-]+$/.test(trimmedName)) {
      setErrorMsg(t('Customer name cannot consist solely of numbers.', 'नाम में केवल अंक नहीं हो सकते।'));
      return;
    }

    const trimmedPhone = phone.trim();
    const cleanDigits = trimmedPhone.replace(/\D/g, '');
    if (cleanDigits.length < 10) {
      setErrorMsg(t('Please enter a valid 10-digit mobile number.', 'कृपया एक मान्य 10-अंकीय मोबाइल नंबर दर्ज करें।'));
      return;
    }
    if (/^(\d)\1{9,}$/.test(cleanDigits) || cleanDigits === '9876543210' || cleanDigits === '0123456789') {
      setErrorMsg(t('Dummy contact number is not allowed. Please enter your authentic contact number.', 'कृपया प्रामाणिक मोबाइल नंबर दर्ज करें (डमी नंबर मान्य नहीं है)।'));
      return;
    }

    if (!timeSlot) {
      setErrorMsg(t('Please select an available time slot.', 'कृपया उपलब्ध समय स्लॉट चुनें।'));
      return;
    }

    const token = typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null;
    if (!token) {
      setAuthModalOpen(true);
      setErrorMsg(
        t(
          'Please sign in or create an account to confirm and reserve your consultation.',
          'अपने परामर्श सत्र को आरक्षित करने हेतु कृपया पहले साइन इन करें।',
        ),
      );
      return;
    }

    // Step 2 & 4: Open Yash's redesigned checkout page
    setIsCheckoutOpen(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Open confirmation modal inside checkout
  const handleOpenConfirmModal = () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null;
    if (!token) {
      setIsCheckoutOpen(false);
      setAuthModalOpen(true);
      setErrorMsg(
        t(
          'Please sign in or create an account to confirm and reserve your consultation.',
          'अपने परामर्श सत्र को आरक्षित करने हेतु कृपया पहले साइन इन करें।',
        ),
      );
      return;
    }

    if (isDateBlocked) {
      setErrorMsg(
        blockedReason ||
        t(
          'Panditji is not accepting consultations on this date. Please select another date.',
          'पंडित जी इस तारीख को परामर्श स्वीकार नहीं कर रहे हैं। कृपया अन्य तारीख चुनें।',
        ),
      );
      return;
    }

    setConfirmModalError(null);
    setConfirmModalSuccess(null);
    setIsConfirmModalOpen(true);
    if (typeof document !== 'undefined') {
      const checkoutEl = document.querySelector('.consultation-checkout-page');
      if (checkoutEl) checkoutEl.scrollTop = 0;
    }
  };

  // Final booking execution triggered by "Yes, I Have Paid & Confirm" button
  const handleExecuteConfirmBooking = async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null;
    if (!token) {
      setIsConfirmModalOpen(false);
      setIsCheckoutOpen(false);
      setAuthModalOpen(true);
      return;
    }

    setIsConfirmingBooking(true);
    setConfirmModalError(null);

    const structuredNotesParts = [];
    if (gender) structuredNotesParts.push(`Gender: ${gender}`);
    if (dob) structuredNotesParts.push(`DOB: ${dob}`);
    if (tob) structuredNotesParts.push(`TOB: ${tob}`);
    if (pob.trim()) structuredNotesParts.push(`POB: ${pob.trim()}`);
    if (selectedServiceId === 'marriage_match_making') {
      const boyParts = [
        boyName.trim() ? `Name: ${boyName.trim()}` : '',
        boyDob.trim() ? `DOB: ${boyDob.trim()}` : '',
        boyTob.trim() ? `TOB: ${boyTob.trim()}` : '',
        boyPob.trim() ? `POB: ${boyPob.trim()}` : '',
      ].filter(Boolean);
      if (boyParts.length > 0) structuredNotesParts.push(`Boy (${boyParts.join(', ')})`);
      const girlParts = [
        girlName.trim() ? `Name: ${girlName.trim()}` : '',
        girlDob.trim() ? `DOB: ${girlDob.trim()}` : '',
        girlTob.trim() ? `TOB: ${girlTob.trim()}` : '',
        girlPob.trim() ? `POB: ${girlPob.trim()}` : '',
      ].filter(Boolean);
      if (girlParts.length > 0) structuredNotesParts.push(`Girl (${girlParts.join(', ')})`);
    }
    if (selectedServiceId === 'love_relationship_issues') {
      const partnerParts = [
        partnerName.trim() ? `Name: ${partnerName.trim()}` : '',
        partnerDob.trim() ? `DOB: ${partnerDob.trim()}` : '',
        partnerTob.trim() ? `TOB: ${partnerTob.trim()}` : '',
        partnerPob.trim() ? `POB: ${partnerPob.trim()}` : '',
      ].filter(Boolean);
      if (partnerParts.length > 0) structuredNotesParts.push(`Partner (${partnerParts.join(', ')})`);
    }
    if (selectedServiceId === 'grah_pravesh_vaastu') {
      if (propertyType.trim()) structuredNotesParts.push(`Property Type: ${propertyType.trim()}`);
      if (propertyAge.trim()) structuredNotesParts.push(`Property Status: ${propertyAge.trim()}`);
      if (facingDirection.trim()) structuredNotesParts.push(`Main Door Facing: ${facingDirection.trim()}`);
      if (ownerName.trim()) structuredNotesParts.push(`Owner Name: ${ownerName.trim()}`);
    }
    if (selectedServiceId === 'vastu_consultation') {
      if (propertyType.trim()) structuredNotesParts.push(`Property Type: ${propertyType.trim()}`);
      if (facingDirection.trim()) structuredNotesParts.push(`Facing Direction: ${facingDirection.trim()}`);
    }
    if (selectedServiceId === 'annual_chart_varshaphal' && analysisYear.trim()) {
      structuredNotesParts.push(`Year to Analyse: ${analysisYear.trim()}`);
    }
    if (birthDetails.trim()) structuredNotesParts.push(`Query: ${birthDetails.trim()}`);
    const combinedNotes = structuredNotesParts.join(' | ') || undefined;

    try {
      const res = await fetch(`${backendUrl}/api/appointments/book`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          serviceId: activeService.id,
          scheduledDate: date,
          scheduledTime: timeSlot,
          durationMinutes: durationMinutes,
          consultationType: consultType,
          contactPhone: phone.trim(),
          customerPhone: phone.trim(),
          customerName: name.trim(),
          isBookingForSomeoneElse: isBookingForSomeoneElse,
          notes: combinedNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.message ||
          t(
            'The selected time slot is no longer available. Please select another slot.',
            'चयनित समय स्लॉट अब उपलब्ध नहीं है। कृपया दूसरा स्लॉट चुनें।',
          ),
        );
      }

      const bookingPayload = data.booking || {};
      const finalBookingId = bookingPayload.id;
      if (!finalBookingId) {
        throw new Error('Appointment booking response missing authoritative ID from server.');
      }
      const meetLink =
        bookingPayload.meetLink && bookingPayload.meetLink.includes('meet.google.com')
          ? bookingPayload.meetLink
          : formatGoogleMeetLink(finalBookingId);

      const resolvedBooking = {
        ...bookingPayload,
        serviceId: bookingPayload.serviceId || activeService.id,
        id: finalBookingId,
        meetLink,
        status: bookingPayload.status || 'PENDING',
        customerName: bookingPayload.customerName || name.trim(),
        customerPhone: bookingPayload.customerPhone || phone.trim(),
        contactPhone: bookingPayload.customerPhone || phone.trim(),
        isBookingForSomeoneElse: Boolean(bookingPayload.isBookingForSomeoneElse ?? isBookingForSomeoneElse),
        accountOwnerName: accountUser?.name || undefined,
        serviceTitle: displayTitle,
        scheduledDate: date,
        scheduledTime: timeSlot,
        durationMinutes: durationMinutes || 30,
        price: activePriceFormatted,
        notes: combinedNotes,
      };

      if (typeof window !== 'undefined') {
        try {
          const existing = JSON.parse(localStorage.getItem('astro_consultations') || '[]');
          const filtered = Array.isArray(existing)
            ? existing.filter((b: any) => b && b.id !== finalBookingId)
            : [];
          filtered.unshift(resolvedBooking);
          localStorage.setItem('astro_consultations', JSON.stringify(filtered));
          localStorage.setItem(
            'astrovd_recent_activity',
            JSON.stringify({ type: 'booking', id: finalBookingId, time: Date.now() }),
          );
          sessionStorage.setItem('astrovd_active_booking', JSON.stringify(resolvedBooking));
          sessionStorage.removeItem('astrovd_booking_draft');
          const newUrl = new URL(window.location.href);
          newUrl.searchParams.set('bookingId', finalBookingId);
          window.history.replaceState(null, '', newUrl.toString());
          window.dispatchEvent(new CustomEvent('astro-auth-change'));
        } catch (e) { }
      }

      setIsConfirmModalOpen(false);
      setIsCheckoutOpen(false);
      setConfirmModalSuccess(null);
      setConfirmedBooking(resolvedBooking);
      forceUnlockAllScroll();
    } catch (err: any) {
      console.warn('Booking confirmation error:', err);
      setConfirmModalError(err.message || 'Failed to complete appointment reservation. Please try again.');
    } finally {
      setIsConfirmingBooking(false);
    }
  };

  // 1. Yash's Confirmed Consultation Pass
  if (confirmedBooking) {
    const bookingPassId = confirmedBooking.bookingRef || (confirmedBooking.id
      ? String(confirmedBooking.id).slice(0, 10).toUpperCase()
      : 'AVD-CONFIRMED');
    const meetUrl =
      confirmedBooking.meetLink || formatGoogleMeetLink(confirmedBooking.id || 'astrovd-sanctum');

    const confirmedFormattedDate = (() => {
      try {
        const rawDate = confirmedBooking.scheduledDate || date;
        if (!rawDate) return 'Upcoming';
        const d = new Date(rawDate + 'T00:00:00');
        return d.toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });
      } catch {
        return confirmedBooking.scheduledDate || date;
      }
    })();

    const isPendingVerification =
      confirmedBooking.status === 'PENDING' || confirmedBooking.status === 'PENDING_PAYMENT';

    return (
      <div className="relative min-h-screen flex flex-col justify-between w-full bg-[#FCF8ED] m-0 p-0 font-['Inter',sans-serif] text-[#302B2D] animate-fadeIn selection:bg-amber-400 overflow-x-clip overflow-y-auto">
        <Navbar />

        {/* SACRED BACKGROUND AMBIENT DESIGN (Enriches outer margin & eliminates plain empty feel) */}
        <div className="fixed inset-0 pointer-events-none select-none overflow-hidden z-0">
          {/* Ambient Radial Glowing Auras */}
          <div className="absolute -top-32 -left-32 w-[520px] h-[520px] rounded-full bg-gradient-to-br from-[#51143E]/7 via-[#BE6848]/5 to-transparent blur-3xl" />
          <div className="absolute -bottom-32 -right-32 w-[560px] h-[560px] rounded-full bg-gradient-to-tl from-amber-500/8 via-[#51143E]/4 to-transparent blur-3xl" />
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[720px] h-[720px] rounded-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-amber-400/[0.04] via-transparent to-transparent blur-2xl" />

          {/* Top-Right Decorative Sacred Vedic Mandala Watermark */}
          <div className="absolute -top-12 -right-12 w-[380px] h-[380px] opacity-[0.05] text-[#51143E]">
            <svg viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="1" className="w-full h-full">
              <circle cx="100" cy="100" r="90" strokeDasharray="3 3" />
              <circle cx="100" cy="100" r="70" />
              <circle cx="100" cy="100" r="50" strokeDasharray="2 2" />
              <circle cx="100" cy="100" r="30" />
              <path d="M100 10 L100 190 M10 100 L190 100" strokeWidth="0.8" />
              <path d="M36.36 36.36 L163.64 163.64 M36.36 163.64 L163.64 36.36" strokeWidth="0.8" />
              <polygon points="100,20 180,100 100,180 20,100" strokeWidth="0.8" />
              <polygon points="100,35 165,100 100,165 35,100" strokeWidth="0.6" strokeDasharray="2 2" />
            </svg>
          </div>

          {/* Bottom-Left Decorative Sacred Vedic Mandala Watermark */}
          <div className="absolute -bottom-16 -left-16 w-[400px] h-[400px] opacity-[0.045] text-[#BE6848]">
            <svg viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="1" className="w-full h-full">
              <circle cx="100" cy="100" r="85" />
              <circle cx="100" cy="100" r="65" strokeDasharray="4 2" />
              <circle cx="100" cy="100" r="45" />
              <polygon points="100,15 174,142 26,142" strokeWidth="0.8" />
              <polygon points="100,185 26,58 174,58" strokeWidth="0.8" />
              <circle cx="100" cy="100" r="25" strokeDasharray="2 2" />
            </svg>
          </div>
        </div>

        {/* Main Confirmed Body (Standard Site Navbar visible at top) */}
        <main className="relative z-10 max-w-4xl mx-auto w-full px-4 sm:px-6 pt-24 sm:pt-28 pb-10 sm:pb-14 space-y-6 flex-1">

          {/* MAIN TICKET / PASS CARD */}
          <div className="rounded-3xl bg-white border border-[#E7DFDA] shadow-xl overflow-hidden transition-all">

            {/* 1. Ticket Header Ribbon - Prominent Status Header */}
            <div className="bg-gradient-to-r from-[#2F140A] via-[#431B0E] to-[#2F140A] px-5 sm:px-8 py-5 sm:py-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#36170A] shadow-inner">
              <div className="flex items-center gap-3.5 sm:gap-4">
                <div
                  className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-xs border ${
                    isPendingVerification
                      ? 'bg-amber-500/20 border-amber-400/40'
                      : 'bg-emerald-500/20 border-emerald-400/40'
                  }`}
                >
                  {isPendingVerification ? (
                    <Clock className="w-6 h-6 sm:w-7 sm:h-7 text-amber-300 stroke-[2.2]" />
                  ) : (
                    <CheckCircle2 className="w-6 h-6 sm:w-7 sm:h-7 text-emerald-300 stroke-[2.2]" />
                  )}
                </div>
                <div>
                  <h1 className="text-lg sm:text-[22px] font-serif font-bold text-white tracking-tight leading-snug">
                    {isPendingVerification
                      ? t('Booking Slot in Pending', 'बुकिंग स्लॉट पेंडिंग है')
                      : t('Your Booking Has Been Confirmed!', 'आपकी बुकिंग सफलतापूर्वक पुष्ट हो गई है!')}
                  </h1>
                  <p className="text-xs sm:text-[13px] text-amber-100/90 mt-0.5 leading-relaxed">
                    {isPendingVerification
                      ? t(
                          `Thank you, ${confirmedBooking.customerName || name || 'Devotee'}. When we have verified your payment, your slot will be confirmed.`,
                          `धन्यवाद, ${confirmedBooking.customerName || name || 'परामर्शार्थी'}। जब हम आपका भुगतान सत्यापित कर लेंगे, तब आपका स्लॉट पुष्ट हो जाएगा।`
                        )
                      : t(
                          `Thank you, ${confirmedBooking.customerName || name || 'Devotee'}. Your 1-on-1 sacred consultation slot is confirmed.`,
                          `धन्यवाद, ${confirmedBooking.customerName || name || 'परामर्शार्थी'}। आपका पावन 1-ऑन-1 परामर्श सत्र आरक्षित हो गया है।`
                        )}
                  </p>
                </div>
              </div>
              <div className="flex flex-row sm:flex-col items-start sm:items-end justify-between sm:justify-center gap-2 shrink-0">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider shrink-0 w-fit border ${
                    isPendingVerification
                      ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                      : 'bg-emerald-500/20 border-emerald-400/35 text-emerald-200'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                      isPendingVerification ? 'bg-amber-400' : 'bg-emerald-400'
                    }`}
                  />
                  <span>
                    {isPendingVerification
                      ? t('Slot in Pending', 'स्लॉट पेंडिंग')
                      : t('Booking Confirmed', 'आरक्षण पुष्ट')}
                  </span>
                </span>
                <span className="font-mono text-xs font-bold text-amber-300 bg-black/35 border border-amber-400/30 px-2.5 py-0.5 rounded-lg select-all shadow-inner tracking-wider">
                  {bookingPassId}
                </span>
              </div>
            </div>

            {/* 2. Pass Content Body (2 Columns with clean hierarchy) */}
            <div className="p-5 sm:p-7 space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">

                {/* LEFT COLUMN (7 cols): Consultation & Devotee Details */}
                <div className="lg:col-span-7 rounded-2xl bg-[#FCFAF8] border border-[#EBE3DE] p-4.5 sm:p-5 flex flex-col justify-between space-y-4 shadow-2xs">

                  {/* Service Title & Category */}
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100/80 border border-amber-300/60 text-[#824419] text-[10.5px] font-bold uppercase tracking-wider mb-1.5">
                      <Sparkles className="w-3 h-3 text-amber-600" />
                      <span>{activeService.categoryTag || '1-on-1 Vedic Guidance'}</span>
                    </div>
                    <h3 className="text-lg sm:text-[20px] font-bold text-[#2A1810] leading-snug">
                      {confirmedBooking.serviceTitle || displayTitle}
                    </h3>
                  </div>

                  {/* Astrologer Micro-Card */}
                  <div className="rounded-xl bg-white border border-[#E9DFD8] p-3 flex items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#FCECEE] border border-[#F5D5D9] flex items-center justify-center shrink-0">
                        <User className="w-4.5 h-4.5 text-[#64143B]" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-[#847B80] uppercase tracking-wider">
                          {t('Vedic Astrologer', 'पूज्य ज्योतिषाचार्य')}
                        </div>
                        <div className="text-sm font-bold text-[#64143B] truncate">
                          {confirmedBooking.panditName || (displayPandit ? displayPandit.split('(')[0].trim() : 'Dr. Pandit Vishal Dubey')}
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-semibold shrink-0">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Verified</span>
                    </span>
                  </div>

                  {/* Schedule & Attendee Grid */}
                  <div className="rounded-xl bg-white border border-[#E9DFD8] p-3.5 space-y-2.5 text-xs sm:text-[13px] shadow-2xs">

                    <div className="flex items-center justify-between pb-2 border-b border-[#F2ECE8]">
                      <div className="flex items-center gap-2 text-stone-500 font-medium">
                        <Shield className="w-4 h-4 text-amber-700 shrink-0" />
                        <span>{t('Booking Reference', 'बुकिंग संदर्भ')}</span>
                      </div>
                      <span className="font-mono font-bold text-[#64143B] text-xs sm:text-[13.5px] select-all text-right tracking-wide">
                        {bookingPassId}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pb-2 border-b border-[#F2ECE8]">
                      <div className="flex items-center gap-2 text-stone-500 font-medium">
                        <Calendar className="w-4 h-4 text-amber-700 shrink-0" />
                        <span>{t('Scheduled Date', 'दिनांक')}</span>
                      </div>
                      <span className="font-semibold text-stone-900 text-right">
                        {confirmedFormattedDate}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pb-2 border-b border-[#F2ECE8]">
                      <div className="flex items-center gap-2 text-stone-500 font-medium">
                        <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                        <span>{t('Scheduled Time', 'समय')}</span>
                      </div>
                      <span className="font-semibold text-stone-900 text-right">
                        {confirmedBooking.scheduledTime || timeSlot || '10:00 AM'} IST ({confirmedBooking.durationMinutes || durationMinutes || 30} mins)
                      </span>
                    </div>

                    <div className="flex items-center justify-between pb-2 border-b border-[#F2ECE8]">
                      <div className="flex items-center gap-2 text-stone-500 font-medium">
                        <User className="w-4 h-4 text-amber-700 shrink-0" />
                        <span>{t('Attendee', 'परामर्शार्थी')}</span>
                      </div>
                      <span className="font-semibold text-stone-900 text-right">
                        {confirmedBooking.customerName || name.trim()}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-stone-500 font-medium">
                        <PhoneCall className="w-4 h-4 text-amber-700 shrink-0" />
                        <span>{t('Contact Mobile', 'मोबाइल')}</span>
                      </div>
                      <span className="font-medium text-stone-900 tracking-wide text-right">
                        {confirmedBooking.customerPhone || phone.trim()}
                      </span>
                    </div>
                  </div>

                  {/* Payment Verification Row */}
                  <div className="pt-1 space-y-2.5">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-medium text-stone-600">{t('Payment Status', 'भुगतान स्थिति')}:</span>
                      {isPendingVerification ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-300 text-amber-800 font-bold shadow-2xs">
                          <Clock className="w-3.5 h-3.5 text-amber-600 stroke-[2.2]" />
                          <span>{t('Pending Verification', 'सत्यापन पेंडिंग')}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-800 font-bold shadow-2xs">
                          <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5]" />
                          <span>{t('Verified via UPI Dakshina', 'UPI दक्षिणा सत्यापित')}</span>
                        </span>
                      )}
                    </div>

                    {isPendingVerification && (
                      <div className="rounded-xl bg-amber-50/90 border border-amber-200/90 px-3.5 py-2.5 text-[11.5px] text-amber-900 flex items-start gap-2 leading-relaxed">
                        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <span>
                          {t(
                            'Note: When we have verified your payment, your consultation slot will be confirmed.',
                            'नोट: जब हम आपका भुगतान सत्यापित कर लेंगे, तब आपका परामर्श स्लॉट पुष्ट हो जाएगा।'
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* RIGHT COLUMN (5 cols): Video Consultation / Pending Verification Card */}
                <div
                  className={`lg:col-span-5 rounded-2xl p-4.5 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs border ${
                    isPendingVerification
                      ? 'bg-gradient-to-br from-[#FFFDF7] to-[#FEF7E6] border-amber-200/90'
                      : 'bg-gradient-to-br from-[#F7FCF9] to-[#EEF8F3] border-emerald-200/90'
                  }`}
                >
                  {isPendingVerification ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-800">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          <span>{t('Slot Verification Pending', 'स्लॉट सत्यापन पेंडिंग')}</span>
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-800 text-[10.5px] font-semibold">
                          {t('Pending', 'पेंडिंग')}
                        </span>
                      </div>

                      <div className="rounded-xl bg-white/90 border border-amber-200/80 p-4 space-y-2.5 text-center shadow-2xs">
                        <div className="w-11 h-11 rounded-2xl bg-amber-100 border border-amber-300/80 flex items-center justify-center mx-auto">
                          <Clock className="w-5 h-5 text-amber-700" />
                        </div>
                        <h4 className="text-sm font-bold text-[#2A1810]">
                          {t('Awaiting Payment Verification', 'भुगतान सत्यापन की प्रतीक्षा')}
                        </h4>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          {t(
                            'Your slot is reserved in pending state. Once our team verifies your payment, your slot and video consultation link will be confirmed automatically.',
                            'आपका स्लॉट पेंडिंग स्थिति में है। जैसे ही हमारी टीम आपका भुगतान सत्यापित करेगी, आपका स्लॉट और वीडियो परामर्श लिंक पुष्ट हो जाएगा।'
                          )}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <VideoConsultationJoinCard
                      bookingId={confirmedBooking.id}
                      scheduledDate={confirmedBooking.scheduledDate || date}
                      scheduledTime={confirmedBooking.scheduledTime || timeSlot}
                      durationMinutes={activeService?.durationMinutes || 30}
                      variant="card"
                    />
                  )}

                  {/* Trust Guarantees */}
                  <div className="space-y-2 text-[11.5px] text-stone-600 font-medium pt-1">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>100% Confidential Private Video Call</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Free Reschedule Available (up to 2 hrs before slot)</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* 3. Bottom Action CTAs */}
              <div className="pt-3 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    resetToFreshBookingState();
                    if (typeof window !== 'undefined') {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="shine shine-md shine-light group w-full sm:w-auto px-5 py-2.5 rounded-xl border border-[#E7DFD6] bg-[#FAF8F5] hover:bg-[#F3EFEA] hover:border-[#D6C7B7] text-[#4A3228] hover:text-[#2E1810] font-semibold text-xs sm:text-sm transition-all duration-200 ease-out flex items-center justify-center gap-2 cursor-pointer shadow-xs hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]"
                >
                  <Calendar className="w-4 h-4 text-[#8C4A1E] group-hover:scale-110 transition-transform duration-200" />
                  <span>{t('Book Another Consultation', 'अन्य परामर्श बुक करें')}</span>
                </button>

                <Link
                  href={`/dashboard?highlightBooking=${encodeURIComponent(confirmedBooking.id || '')}&tab=consultations`}
                  className="shine shine-md w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#64143B] hover:bg-[#7B1846] text-white font-bold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{t('View My Bookings in Dashboard', 'डैशबोर्ड में परामर्श देखें')}</span>
                  <ArrowRight className="w-4 h-4 text-white" />
                </Link>
              </div>

            </div>
          </div>

        </main>

        {/* Footer */}
        <Footer />
      </div>
    );
  }
  // REDESIGNED FULL-PAGE DESKTOP & MOBILE CHECKOUT VIEW

  // 2. Yash's Redesigned Full-Page Consultation Checkout View
  if (isCheckoutOpen) {
    const isFreeCheckout = activePriceNum === 0 && (activeService.priceNumber ?? 0) === 0;
    const numericAmount = isFreeCheckout
      ? 0
      : activePriceNum && activePriceNum > 0
        ? activePriceNum
        : (activeService.priceNumber && activeService.priceNumber > 0 ? activeService.priceNumber : 2100);
    const payableAmount = isFreeCheckout
      ? t('FREE', 'निःशुल्क')
      : `₹${numericAmount.toLocaleString('en-IN')}`;

    const formattedDateStr = (() => {
      try {
        if (!date) return 'Tomorrow';
        const d = new Date(date + 'T00:00:00');
        return d.toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-US', {
          weekday: 'short',
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });
      } catch {
        return date;
      }
    })();


    return (
      <div
        data-lenis-prevent="true"
        className={`consultation-checkout-page fixed inset-0 z-[9999] bg-[#F7F5F2] ${isConfirmModalOpen ? 'overflow-hidden pointer-events-none sm:pointer-events-auto' : 'overflow-y-auto'
          } overscroll-contain font-['Inter',sans-serif] text-[#302B2D] flex flex-col`}
      >
        {/* SACRED BACKGROUND AMBIENT DESIGN (Enriches outer margin space) */}
        <div className="fixed inset-0 pointer-events-none select-none overflow-hidden z-0">
          {/* Ambient Radial Glowing Auras */}
          <div className="absolute -top-32 -left-32 w-[520px] h-[520px] rounded-full bg-gradient-to-br from-[#51143E]/6 via-[#BE6848]/4 to-transparent blur-3xl" />
          <div className="absolute -bottom-32 -right-32 w-[540px] h-[540px] rounded-full bg-gradient-to-tl from-[#00BAF2]/6 via-[#51143E]/3 to-transparent blur-3xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-amber-500/[0.02] via-transparent to-transparent blur-2xl" />

          {/* Top-Right Decorative Sacred Vedic Mandala Watermark */}
          <div className="absolute -top-12 -right-12 w-[340px] h-[340px] opacity-[0.045] text-[#51143E]">
            <svg viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="1" className="w-full h-full">
              <circle cx="100" cy="100" r="90" strokeDasharray="3 3" />
              <circle cx="100" cy="100" r="70" />
              <circle cx="100" cy="100" r="50" strokeDasharray="2 2" />
              <circle cx="100" cy="100" r="30" />
              <path d="M100 10 L100 190 M10 100 L190 100" strokeWidth="0.8" />
              <path d="M36.36 36.36 L163.64 163.64 M36.36 163.64 L163.64 36.36" strokeWidth="0.8" />
              <polygon points="100,20 180,100 100,180 20,100" strokeWidth="0.8" />
              <polygon points="100,35 165,100 100,165 35,100" strokeWidth="0.6" strokeDasharray="2 2" />
            </svg>
          </div>

          {/* Bottom-Left Decorative Sacred Vedic Mandala Watermark */}
          <div className="absolute -bottom-16 -left-16 w-[360px] h-[360px] opacity-[0.04] text-[#BE6848]">
            <svg viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="1" className="w-full h-full">
              <circle cx="100" cy="100" r="85" />
              <circle cx="100" cy="100" r="65" strokeDasharray="4 2" />
              <circle cx="100" cy="100" r="45" />
              <polygon points="100,15 174,142 26,142" strokeWidth="0.8" />
              <polygon points="100,185 26,58 174,58" strokeWidth="0.8" />
              <circle cx="100" cy="100" r="25" strokeDasharray="2 2" />
            </svg>
          </div>
        </div>

        {/* ========================================================= */}
        {/* DEDICATED FULL-WIDTH CHECKOUT NAVBAR                      */}
        {/* Stretches 100% edge-to-edge, sticky top, crisp elevation */}
        {/* ========================================================= */}
        <header className="w-full bg-[#FFFFFF] border-b border-[#E7E7EA] px-4 sm:px-6 lg:px-12 py-3 flex items-center justify-between shrink-0 sticky top-0 z-40 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          {/* Left: Back to Booking Pill Button + Checkout Title */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => setIsCheckoutOpen(false)}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white hover:bg-stone-50 active:bg-stone-100 border border-stone-200 text-[12.5px] sm:text-[13px] font-semibold text-stone-700 hover:text-stone-900 transition-all cursor-pointer shadow-2xs active:scale-95 group shrink-0"
              title={t('Return to booking calendar', 'बुकिंग कैलेंडर पर वापस जाएं')}
              aria-label="Back to Booking"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-stone-500 group-hover:text-stone-900 group-hover:-translate-x-0.5 transition-all shrink-0" />
              <span>{t('Back to Booking', 'बुकिंग पर वापस जाएं')}</span>
            </button>

            <div className="h-5 w-px bg-stone-200 hidden sm:block shrink-0" />

            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <h1 className="font-['Plus_Jakarta_Sans',sans-serif] font-bold text-[18px] sm:text-[21px] text-[#0F172A] tracking-[-0.02em] leading-tight whitespace-nowrap">
                {t('Consultation Checkout', 'परामर्श चेकआउट')}
              </h1>
            </div>
          </div>
        </header>

        {/* MAIN BODY: 2-COLUMN VIEW */}
        <main className="relative z-10 w-full flex-1 max-w-[1040px] xl:max-w-[1080px] mx-auto px-4 sm:px-6 py-4 sm:py-5 text-[#2D2832] flex flex-col justify-center">
          {errorMsg && (
            <div className="mb-3 p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 shrink-0">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* MAIN 2-COLUMN ROW (Arranged cleanly to fit first viewport on desktop, matching product checkout) */}
          <div className="w-full mx-auto flex flex-col lg:flex-row gap-[20px] lg:gap-[24px] items-start justify-center my-auto box-border">

            {/* LEFT COLUMN: Single Unified Consultation Card */}
            <div className="w-full lg:flex-1 min-w-0 rounded-[22px] sm:rounded-[24px] border border-[#D8C9C4] bg-white shadow-xl shadow-stone-900/5 overflow-hidden flex flex-col justify-between font-['Inter',sans-serif]">

              {/* 1. Top Section: Consultation Photo Banner with identical crop & readable plum overlay */}
              <div className="relative overflow-hidden min-h-[170px] sm:min-h-[185px] px-5 pt-4 pb-10 sm:px-6 sm:pt-4.5 sm:pb-11 flex flex-col justify-end text-white">
                {/* Consultation Photo */}
                <img
                  src={activeService?.image || '/services/consultation.jpg'}
                  alt={displayTitle || 'Vedic Astrology Consultation'}
                  className="absolute inset-0 w-full h-full object-cover object-right pointer-events-none select-none"
                />

                {/* Subtle transparent plum overlay for crystal-clear readability */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#2F0B24]/80 via-[#2F0B24]/35 to-[#2F0B24]/50 pointer-events-none" />

                {/* Title & Astrologer Line */}
                <div className="relative z-10 space-y-0.5 pt-1">
                  <h2 className="text-[20px] sm:text-[23px] lg:text-[25px] leading-tight font-semibold text-white tracking-tight [text-shadow:_0_1px_4px_rgb(0_0_0_/_85%)]">
                    {displayTitle
                      ? displayTitle
                        .toLowerCase()
                        .split(' ')
                        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                        .join(' ')
                      : 'Astrological Consultation'}
                  </h2>
                  <div className="flex items-center gap-1.5 text-white text-[12.5px] sm:text-[13.5px] font-normal flex-wrap [text-shadow:_0_1px_3px_rgb(0_0_0_/_80%)]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#00BAF2] stroke-[2] shrink-0 drop-shadow-sm" />
                    <span className="font-medium text-white">
                      {displayPandit ? displayPandit.split('(')[0].trim() : 'Dr. Pandit Vishal Dubey'}
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. Body Section: Compact & comfortable spacing */}
              <div className="px-4.5 sm:px-5.5 pb-4 sm:pb-4.5 pt-0 flex-1 flex flex-col justify-start space-y-2.5 sm:space-y-3">

                {/* Row A: Scheduled Date & Time + Consultation Mode - Shifted up */}
                <div className="-mt-7 sm:-mt-8 relative z-20 grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 items-stretch">
                  {/* Box 1: Scheduled Date & Time */}
                  <div className="rounded-[15px] bg-white border border-[#D8C9C4] p-2.5 sm:p-3 flex flex-col justify-between shadow-xs">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#00BAF2] stroke-[2] shrink-0" />
                        <span className="text-[10px] sm:text-[10.5px] font-semibold text-[#51143E] uppercase tracking-wider">
                          {t('Scheduled Date & Time', 'दिनांक एवं समय')}
                        </span>
                      </div>
                      <div className="text-[14px] sm:text-[15px] font-semibold text-[#302B2D] mt-0.5 mb-0.5 leading-snug tracking-tight">
                        {formattedDateStr || 'Mon, Nov 23, 2026'}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] font-normal text-[#6B6263] flex-wrap mt-0.5">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#6B6263] stroke-[1.8] shrink-0" />
                        <span className="text-[#302B2D] font-medium">{timeSlot || '12:00 PM'} IST</span>
                      </div>
                      <span className="text-[#D8C9C4] mx-0.5">•</span>
                      <span className="px-1.5 py-0.2 rounded-full bg-[#FDF0EB] border border-[#F5D7CC] text-[#B65A3A] text-[9.5px] font-semibold">
                        {durationMinutes || 30} mins
                      </span>
                    </div>
                  </div>

                  {/* Box 2: Consultation Mode */}
                  <div className="rounded-[15px] bg-white border border-[#D8C9C4] p-2.5 sm:p-3 flex flex-col justify-between shadow-xs">
                    <div>
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Video className="w-3.5 h-3.5 text-[#00BAF2] stroke-[2] shrink-0" />
                          <span className="text-[10px] sm:text-[10.5px] font-semibold text-[#51143E] uppercase tracking-wider truncate">
                            {t('Consultation Mode', 'परामर्श माध्यम')}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full bg-[#DCFCE7] border border-[#86EFAC] text-[#15803D] text-[9px] font-semibold shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a] animate-pulse" />
                          <span>Online</span>
                        </span>
                      </div>

                      <div className="text-[14px] sm:text-[15px] font-semibold text-[#302B2D] mt-0.5 mb-0.5 leading-snug tracking-tight">
                        {consultType === 'video'
                          ? 'Google Meet Video'
                          : consultType === 'call'
                            ? 'Audio Call'
                            : 'In Person Consultation'}
                      </div>
                    </div>

                    <p className="text-[10.5px] sm:text-[11px] text-[#6B6263] font-normal truncate mt-0.5">
                      {t('Private link issued upon confirmation', 'आरक्षण के बाद निजी लिंक प्राप्त होगा')}
                    </p>
                  </div>
                </div>

                {/* Row B: Customer & Attendee Information (One by One in proper order) */}
                <div className="mt-2 sm:mt-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-[#00BAF2] stroke-[2] shrink-0" />
                      <h3 className="text-[16px] sm:text-[17px] leading-snug font-semibold text-[#51143E]">
                        {t('Customer & Attendee Information', 'परामर्शार्थी विवरण')}
                      </h3>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${isBookingForSomeoneElse
                        ? 'bg-purple-50 text-purple-800 border-purple-200'
                        : 'bg-[#FDF0EB] text-[#B65A3A] border-[#F5D7CC]'
                        }`}
                    >
                      {isBookingForSomeoneElse
                        ? t('Proxy (Someone Else)', 'अन्य व्यक्ति के लिए')
                        : t('Booking for Self', 'स्वयं के लिए')}
                    </span>
                  </div>

                  {/* One-by-one vertical list with refined elegant typography */}
                  <div className="rounded-[14px] bg-[#FAF8F6] border border-[#E9E1DC] p-3 sm:p-3.5 space-y-2 shadow-2xs font-['Inter',sans-serif]">
                    <div className="grid grid-cols-[85px_1fr] sm:grid-cols-[105px_1fr] items-center gap-x-3 pb-2 border-b border-[#F0EAE5]">
                      <span className="text-[12px] sm:text-[12.5px] font-medium text-[#847B80] tracking-normal">
                        {t('Attendee', 'नाम')}
                      </span>
                      <span className="text-[13.5px] sm:text-[14px] font-medium text-[#2E282C] tracking-normal">
                        {name.trim() || 'Devotee'}
                      </span>
                    </div>

                    <div className="grid grid-cols-[85px_1fr] sm:grid-cols-[105px_1fr] items-center gap-x-3 pb-2 border-b border-[#F0EAE5]">
                      <span className="text-[12px] sm:text-[12.5px] font-medium text-[#847B80] tracking-normal">
                        {t('Mobile', 'मोबाइल')}
                      </span>
                      <span className="text-[13px] sm:text-[13.5px] font-medium text-[#332C30] tracking-wide">
                        {phone.trim() || '+91 9876543210'}
                      </span>
                    </div>

                    <div className="grid grid-cols-[85px_1fr] sm:grid-cols-[105px_1fr] items-center gap-x-3 pb-2 border-b border-[#F0EAE5]">
                      <span className="text-[12px] sm:text-[12.5px] font-medium text-[#847B80] tracking-normal">
                        {t('Email', 'ईमेल')}
                      </span>
                      <span className="text-[13px] sm:text-[13.5px] font-normal text-[#4A4247] truncate tracking-normal" title={accountUser?.email || 'N/A'}>
                        {accountUser?.email || 'devotee@astrovd.com'}
                      </span>
                    </div>

                    <div className="grid grid-cols-[85px_1fr] sm:grid-cols-[105px_1fr] items-center gap-x-3 pt-0.5">
                      <span className="text-[12px] sm:text-[12.5px] font-medium text-[#847B80] tracking-normal">
                        {t('Discipline', 'संवर्ग')}
                      </span>
                      <span className="text-[13px] sm:text-[13.5px] font-medium text-[#51143E] tracking-normal">
                        {activeService.categoryTag ? activeService.categoryTag.toLowerCase().split(' ').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : 'Vedic Astrology'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 3. Bottom Row: Sanctum Benefits & Trust Strip */}
                <div className="mt-2 sm:mt-2.5 pt-2 sm:pt-2.5 border-t border-[#EFE8E4] grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-3 text-[11.5px] sm:text-[12px] font-medium text-[#302B2D]">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00BAF2] stroke-[2] shrink-0" />
                    <span>Instant Video Consultation Access</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00BAF2] stroke-[2] shrink-0" />
                    <span>Free Reschedule (up to 2 hrs)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#6B6263] stroke-[1.8] shrink-0" />
                    <span>100% Confidential Session</span>
                  </div>
                </div>

              </div>
            </div>

            {/* RIGHT COLUMN: ~350-360px - Static Paytm UPI Payment Container identical to product checkout */}
            <div className="w-full lg:w-[350px] xl:w-[360px] shrink-0 box-border">
              <div className="rounded-[16px] bg-[#FFFFFF] border border-[#EAEAEA] p-3.5 sm:p-4 shadow-[0_4px_16px_rgba(0,0,0,0.035)] text-center flex flex-col items-center font-['Plus_Jakarta_Sans',sans-serif] w-full">

                {/* Heading: Scan QR and Pay (Exact font matching image) */}
                <h3 className="text-[17px] sm:text-[18px] font-bold text-[#0F172A] tracking-[-0.01em] text-center mb-2 leading-tight">
                  {t('Scan QR and Pay', 'QR स्कैन करें और भुगतान करें')}
                </h3>

                {/* Card Container (Light blue border, soft gradient, rounded 18px matching image) */}
                <div className="w-full rounded-[18px] bg-gradient-to-b from-[#FFFFFF] to-[#F8FBFF] border border-[#DCE8FA] p-3 sm:p-3.5 flex flex-col items-center shadow-xs">
                  {/* AMOUNT label */}
                  <span className="text-[10px] font-semibold text-[#64748B] tracking-[0.1em] uppercase mb-0.5">
                    {t('AMOUNT', 'राशि')}
                  </span>

                  {/* Amount */}
                  <div className="text-[20px] sm:text-[21px] font-bold text-[#0F172A] tracking-tight mb-2.5 leading-none">
                    {payableAmount}
                  </div>

                  {/* QR Code Container - Compact & crisp */}
                  <div className="w-[130px] h-[130px] sm:w-[135px] sm:h-[135px] p-1.5 bg-white rounded-lg shadow-2xs flex items-center justify-center overflow-hidden mb-2.5">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=6&data=${encodeURIComponent(
                        `upi://pay?pa=astrovd@okhdfcbank&pn=AstroVD%20Sacred%20Vedic&am=${numericAmount}&cu=INR&tn=Consultation%20${encodeURIComponent(
                          displayTitle || 'Vedic'
                        )}`
                      )}`}
                      alt={`Scan to pay ${payableAmount}`}
                      width={130}
                      height={130}
                      className="w-full h-full object-contain select-none pointer-events-none"
                    />
                  </div>

                  {/* 4 UPI App Icons Row with Generous Spacing and Realistic Brand Badges */}
                  <div className="flex items-center justify-center gap-3.5 mb-2">
                    {/* 1. Google Pay: Crisp white tile with official 4-color emblem */}
                    <div className="w-7 h-7 rounded-[7px] bg-white border border-[#E2E8F0] shadow-2xs flex items-center justify-center p-1 shrink-0 select-none hover:shadow-xs transition-shadow" title="Google Pay">
                      <img src="/images/payments/gpay.svg" alt="Google Pay" width={22} height={22} className="w-full h-full object-contain" />
                    </div>

                    {/* 2. PhonePe: Official purple circle with vector 'पे' */}
                    <div className="w-7 h-7 rounded-full bg-[#5F259F] shadow-2xs flex items-center justify-center shrink-0 select-none overflow-hidden hover:shadow-xs transition-shadow" title="PhonePe">
                      <img src="/images/payments/phonepe.svg" alt="PhonePe" width={28} height={28} className="w-full h-full object-contain" />
                    </div>

                    {/* 3. Paytm: Crisp white tile with official Paytm vector mark */}
                    <div className="w-7 h-7 rounded-[7px] bg-white border border-[#E2E8F0] shadow-2xs flex items-center justify-center p-1 shrink-0 select-none hover:shadow-xs transition-shadow" title="Paytm">
                      <img src="/images/payments/paytm.svg" alt="Paytm" width={24} height={12} className="w-full h-full object-contain" />
                    </div>

                    {/* 4. BHIM / UPI: Crisp white tile with official NPCI UPI vector */}
                    <div className="w-7 h-7 rounded-[7px] bg-white border border-[#E2E8F0] shadow-2xs flex items-center justify-center p-1 shrink-0 select-none hover:shadow-xs transition-shadow" title="BHIM UPI">
                      <img src="/images/payments/upi.svg" alt="BHIM UPI" width={24} height={12} className="w-full h-full object-contain" />
                    </div>
                  </div>

                  {/* or any other UPI app text */}
                  <p className="text-[11px] sm:text-[11.5px] font-normal text-[#64748B] text-center">
                    {t('or any other UPI app', 'या कोई भी अन्य UPI ऐप')}
                  </p>
                </div>

                {/* UPI ID Row with Copy */}
                <div className="w-full rounded-[8px] bg-[#EFF7FD] border border-[#D3E7F5] px-2.5 py-1.5 flex items-center justify-between mt-2.5 mb-2">
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="text-[11px] sm:text-[11.5px] font-normal text-[#747480] shrink-0">
                      UPI ID:
                    </span>
                    <span className="text-[11px] sm:text-[11.5px] font-semibold text-[#123B79] select-all truncate">
                      astrovd@okhdfcbank
                    </span>
                  </div>

                  <div className="h-3 w-px bg-[#D3E7F5] shrink-0 mx-1.5" />

                  <button
                    type="button"
                    onClick={() => {
                      if (typeof navigator !== 'undefined' && navigator?.clipboard?.writeText) {
                        navigator.clipboard.writeText('astrovd@okhdfcbank');
                        setCopiedUpi(true);
                        setTimeout(() => setCopiedUpi(false), 2000);
                      }
                    }}
                    className="inline-flex items-center gap-1 text-[11px] sm:text-[11.5px] font-medium text-[#009FCE] hover:text-[#0087b0] transition-colors cursor-pointer shrink-0"
                    title={t('Copy UPI ID', 'UPI आईडी कॉपी करें')}
                  >
                    {copiedUpi ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600 stroke-[2]" />
                        <span className="text-emerald-600 font-medium">{t('Copied!', 'कॉपी हुआ!')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-[#009FCE] stroke-[1.8]" />
                        <span>{t('Copy', 'कॉपी')}</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Confirm Button */}
                <button
                  type="button"
                  disabled={loading || isConfirmingBooking}
                  onClick={handleOpenConfirmModal}
                  className={`shine shine-lg shine-light w-full h-[38px] sm:h-[40px] px-4 rounded-[8px] bg-[#069ECA] hover:bg-[#0589af] active:bg-[#047798] text-white font-semibold text-[14px] flex items-center justify-center gap-2 shadow-xs hover:shadow transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed mb-1.5 ${(loading || isConfirmingBooking) ? 'shine--loading' : ''}`}
                >
                  {loading || isConfirmingBooking ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>{t('Processing...', 'प्रक्रिया जारी है...')}</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4 text-white stroke-[2.2]" />
                      <span>{t('Confirm', 'पुष्टि करें')}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-white stroke-[2.2]" />
                    </>
                  )}
                </button>

                {/* Footer: Secure UPI payment */}
                <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-[#747480]">
                  <ShieldCheck className="w-3 h-3 text-[#747480] stroke-[1.8]" />
                  <span>{t('Secure UPI payment', 'सुरक्षित UPI भुगतान')}</span>
                </div>

              </div>
            </div>
          </div>

        </main>

        {/* CONFIRMATION MODAL & SUCCESS STATE */}
        {isConfirmModalOpen && (
          <div
            className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-4 bg-stone-900/65 backdrop-blur-xs overflow-y-auto overscroll-contain pointer-events-auto"
          >
            <div className="relative w-full max-w-[92vw] sm:max-w-[460px] max-h-[90vh] overflow-y-auto overscroll-contain m-auto rounded-[22px] bg-[#FCFAF8] border border-[#E7DFDA] shadow-2xl p-4 sm:p-5 font-['Manrope',sans-serif] text-center transition-all pointer-events-auto">

              {!confirmModalSuccess ? (
                /* Step 1: Confirmation Prompt (Zero-Scroll, Enhanced Typography) */
                <div className="relative">
                  {/* Close / Dismiss Button */}
                  <button
                    type="button"
                    onClick={() => setIsConfirmModalOpen(false)}
                    className="absolute -top-1 -right-1 sm:-top-1.5 sm:-right-1.5 p-1.5 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 transition-colors cursor-pointer"
                    aria-label="Close"
                    title={t('Close', 'बंद करें')}
                  >
                    <X className="w-4.5 h-4.5 text-stone-600" />
                  </button>

                  {/* Warning Icon (Clean Soft Plum) */}
                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#FDF2F4] border border-[#FADCE2] flex items-center justify-center mx-auto mb-2.5 shadow-2xs">
                    <AlertTriangle className="w-5.5 h-5.5 text-[#64143B] stroke-[2]" />
                  </div>

                  {/* English Custom Heading */}
                  <h3 className="text-[19px] sm:text-[21px] font-bold text-[#64143B] leading-snug tracking-tight">
                    {t('Confirm Your Payment & Slot Booking', 'भुगतान एवं स्लॉट बुकिंग की पुष्टि करें')}
                  </h3>

                  {/* English Custom Subtitle */}
                  <p className="text-[12.5px] sm:text-[13px] font-medium text-[#77727A] mt-1">
                    {t(
                      'Please verify your UPI payment before confirming your appointment.',
                      'कृपया अपने स्लॉट आरक्षण की पुष्टि करने से पहले अपना UPI भुगतान सत्यापित करें।'
                    )}
                  </p>

                  {/* Clean Payment Verification Notice (No golden border) */}
                  <div className="my-3.5 p-3.5 rounded-xl bg-[#F8F6F4] border border-[#E6DFDA] text-left">
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 text-[#64143B] shrink-0 mt-0.5" />
                      <p className="text-[12px] sm:text-[12.5px] text-[#4A4448] font-medium leading-relaxed">
                        {t(
                          'Please confirm only after completing your UPI payment. Your consultation slot is reserved once payment is verified.',
                          'कृपया अपना UPI भुगतान पूर्ण करने के बाद ही पुष्टि करें। भुगतान सत्यापित होने पर आपका परामर्श स्लॉट आरक्षित हो जाएगा।'
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Dynamic Summary Panel */}
                  <div className="rounded-xl bg-white border border-[#EBE3DE] p-3.5 sm:p-4 my-3 space-y-2 text-left shadow-2xs">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[12.5px] sm:text-[13px] font-medium text-[#77727A] shrink-0">
                        {t('Service', 'सेवा')}
                      </span>
                      <span
                        className="text-[13.5px] sm:text-[14px] font-semibold text-[#29252A] text-right"
                        title={displayTitle || 'Vedic Consultation'}
                      >
                        {(() => {
                          const title = displayTitle || 'Vedic Consultation';
                          const words = title.trim().split(/\s+/);
                          return words.length > 4 ? `${words.slice(0, 4).join(' ')}...` : title;
                        })()}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] sm:text-[13px] font-medium text-[#77727A] shrink-0">
                        {t('Astrologer', 'ज्योतिषाचार्य')}
                      </span>
                      <span className="text-[13.5px] sm:text-[14px] font-semibold text-[#64143B] text-right">
                        {displayPandit ? displayPandit.split('(')[0].trim() : 'Dr. Pandit Vishal Dubey'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] sm:text-[13px] font-medium text-[#77727A] shrink-0">
                        {t('Date & Time', 'दिनांक एवं समय')}
                      </span>
                      <span className="text-[13px] sm:text-[13.5px] font-normal text-[#29252A] text-right">
                        {formattedDateStr || 'Mon, Nov 23, 2026'} • {timeSlot || '12:00 PM'} IST
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] sm:text-[13px] font-medium text-[#77727A] shrink-0">
                        {t('Attendee', 'परामर्शार्थी')}
                      </span>
                      <span className="text-[13px] sm:text-[13.5px] font-medium text-[#2E282C] text-right truncate">
                        {name.trim() || 'Devotee'} ({phone.trim() || '+91 8109856065'})
                      </span>
                    </div>

                    <div className="border-t border-[#F0EAE6] my-1" />

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] sm:text-[13.5px] font-medium text-[#77727A] shrink-0">
                        {t('Dakshina Amount', 'दक्षिणा राशि')}
                      </span>
                      <span className="text-[16px] sm:text-[17px] font-bold text-[#002970] text-right">
                        {payableAmount}
                      </span>
                    </div>
                  </div>

                  {/* Error Notification */}
                  {confirmModalError && (
                    <div className="p-2.5 mb-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-[13px] flex items-start gap-2 text-left">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <span>{confirmModalError}</span>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  {confirmModalError ? (
                    <button
                      type="button"
                      onClick={() => {
                        setIsConfirmModalOpen(false);
                        setConfirmModalError(null);
                      }}
                      className="shine shine-lg w-full py-2.5 px-4 rounded-xl bg-[#64143B] hover:bg-[#7B1846] text-white font-semibold text-xs sm:text-sm transition-all cursor-pointer"
                    >
                      {t('Return to Checkout', 'चेकआउट पर वापस जाएं')}
                    </button>
                  ) : (
                    <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={isConfirmingBooking}
                        onClick={() => setIsConfirmModalOpen(false)}
                        className="w-full sm:w-1/2 py-2.5 px-3 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 font-semibold text-xs sm:text-sm transition-all disabled:opacity-50 cursor-pointer"
                      >
                        {t('No, Cancel', 'नहीं, रद्द करें')}
                      </button>
                      <button
                        type="button"
                        disabled={isConfirmingBooking}
                        onClick={handleExecuteConfirmBooking}
                        className={`shine shine-md shine-light w-full sm:w-1/2 py-2.5 px-3 rounded-xl bg-[#00BAF2] hover:bg-[#009FD6] active:scale-[0.98] text-white font-bold text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer ${isConfirmingBooking ? 'shine--loading' : ''}`}
                      >
                        {isConfirmingBooking ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin text-white" />
                            <span>{t('Confirming...', 'पुष्टि हो रही है...')}</span>
                          </>
                        ) : (
                          <span>{t('Yes, I Have Paid', 'हाँ, भुगतान हो गया है')}</span>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                /* Step 2: Instant Success Fallback in Modal */
                <div className="space-y-4 animate-fadeIn relative">
                  <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center mx-auto mb-2 text-emerald-700 shadow-2xs">
                    <CheckCircle2 className="w-7 h-7 sm:w-8 sm:h-8 text-emerald-600" />
                  </div>

                  <h3 className="text-[20px] sm:text-[22px] font-bold text-[#29252A] leading-snug tracking-tight">
                    {t('Booking Slot in Pending', 'बुकिंग स्लॉट पेंडिंग है')}
                  </h3>

                  <p className="text-xs sm:text-[13px] text-stone-600">
                    {t('When we have verified your payment, your slot will be confirmed.', 'जब हम आपका भुगतान सत्यापित कर लेंगे, तब आपका स्लॉट पुष्ट हो जाएगा।')}
                  </p>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsConfirmModalOpen(false);
                        setIsCheckoutOpen(false);
                      }}
                      className="shine shine-lg w-full py-2.5 sm:py-3 px-4 rounded-xl bg-[#64143B] hover:bg-[#7B1846] text-white font-semibold text-sm shadow-md transition-all cursor-pointer"
                    >
                      {t('View Confirmed Appointment', 'पुष्ट परामर्श देखें')}
                    </button>
                  </div>
                </div>
              )}

            </div>
          </div>
        )}

        {/* Auth Modal fallback if token expires */}
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onLoginSuccess={(userData) => {
            if (userData) {
              setAccountUser(userData);
              setIsLoggedIn(true);
            }
            setAuthModalOpen(false);
          }}
          initialMode="login"
        />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen flex flex-col justify-between w-full bg-[#F9F6EF] m-0 p-0 text-[#342923] selection:bg-[#8C263B]/15">
      <Navbar />

      {/* HERO BANNER SECTION */}
      <PageHero
        eyebrow={t(
          'DIVINE JYOTISH • 1-ON-1 VEDIC GUIDANCE',
          'दैवीय ज्योतिष • 1-ऑन-1 वैदिक परामर्श'
        )}
        title={t('Book Your Vedic Consultation', 'अपना वैदिक परामर्श सत्र बुक करें')}
        description={t(
          'Direct 1-on-1 private video and voice consultations with verified Jyotish Acharyas. Comprehensive horoscope analysis, dosha remedies, and celestial guidance.',
          'पूज्य वैदिक ज्योतिषाचार्यों के साथ निजी 1-ऑन-1 वीडियो व वॉइस परामर्श। संपूर्ण जन्म कुंडली परीक्षण, ग्रह दोष निवारण एवं जीवन के लिए पावन मार्गदर्शन प्राप्त करें।'
        )}
        imageDesktop="/consultation/consulatation hero image.png"
        imageMobile="/images/consultation-hero-mobile.webp"
        hideTextOnMobile
        objectPosition="center bottom"
        theme="light"
      />

      {/* MAIN CONTENT AREA */}
      <main className="max-w-6xl mx-auto w-full px-4 md:px-6 lg:px-12 pt-6 pb-[88px] md:py-10 flex-1">
        {/* ============================================================ */}
        {/* MAIN TWO-COLUMN BOOKING INTERFACE (35% Left / 65% Right)     */}
        {/* ============================================================ */}
        <form onSubmit={handleInitiateBooking} className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-8 lg:gap-10 items-start">

          {/* LEFT COLUMN (35%): Consultation Preview & Ethics (display:contents on mobile so Ethics moves to end via order-3) */}
          <div className="contents lg:block lg:col-span-4 lg:space-y-6 lg:sticky lg:top-6">

            {/* Consultation Preview Card */}
            <div
              ref={serviceSummaryRef}
              className="order-1 lg:order-none scroll-mt-[88px] bg-white rounded-2xl border border-[#E9E1D5] overflow-hidden shadow-[0_2px_12px_rgba(85,46,36,0.04)]"
            >
              {/* Mobile-Only Collapsed Summary Bar */}
              <div
                className={`md:hidden grid transition-[grid-template-rows,opacity] duration-[220ms] ease-out motion-reduce:transition-none ${
                  serviceSummaryExpanded ? 'grid-rows-[0fr] opacity-0 pointer-events-none' : 'grid-rows-[1fr] opacity-100'
                }`}
              >
                <div className="overflow-hidden min-h-0">
                  <button
                    type="button"
                    onClick={() => setServiceSummaryExpanded(true)}
                    aria-expanded={serviceSummaryExpanded}
                    aria-controls="mobile-service-summary-body"
                    aria-label={t('Show service details', 'सेवा विवरण देखें')}
                    className="w-full min-h-[68px] px-3.5 py-3 flex items-center gap-3 text-left cursor-pointer"
                  >
                    <div className="relative w-11 h-11 rounded-[10px] overflow-hidden bg-[#FAF7F2] shrink-0">
                      <Image
                        src={activeService.image}
                        alt={displayTitle}
                        fill
                        unoptimized
                        sizes="44px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-serif font-bold text-[15px] text-[#552E24] leading-snug line-clamp-2">
                        {displayTitle}
                      </h3>
                      <p className="text-[12px] text-[#76675E] truncate mt-0.5">
                        {activeDurationOption.label} •{' '}
                        {consultType === 'video' ? t('Video', 'वीडियो') : consultType === 'call' ? t('Voice', 'वॉइस') : t('In-Person', 'प्रत्यक्ष')} •{' '}
                        {activePriceNum === 0 ? t('FREE', 'निःशुल्क') : activePriceFormatted}
                      </p>
                    </div>
                    <span
                      className="w-9 h-9 rounded-full bg-[#FFF3E8] border border-[#E9BD83] text-[#7A1F3D] flex items-center justify-center shrink-0"
                      aria-hidden="true"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </span>
                  </button>
                </div>
              </div>

              {/* Full Service Summary Body (collapsed by default on mobile, always open on md+) */}
              <div
                id="mobile-service-summary-body"
                className={`grid transition-[grid-template-rows,opacity] duration-[220ms] ease-out motion-reduce:transition-none md:block md:transition-none ${
                  serviceSummaryExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 md:opacity-100'
                }`}
              >
                <div className="overflow-hidden min-h-0 md:overflow-visible">
                  <div className="relative aspect-[16/9] md:aspect-auto md:h-52 w-full overflow-hidden bg-[#FAF7F2]">
                    <img
                      src={activeService.image}
                      alt={displayTitle}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="p-4 md:p-6 space-y-3">
                    <h3 className="font-serif font-semibold text-[20px] leading-[1.3] md:text-xl md:leading-snug text-[#552E24]">
                      {displayTitle}
                    </h3>

                    <div className="flex items-center gap-1.5 text-[13px] md:text-xs text-[#76675E] font-medium">
                      <UserCheck className="w-4 h-4 text-[#C39A52] shrink-0" />
                      <span>{displayPandit}</span>
                    </div>

                    <p className="text-[13.5px] leading-[1.5] md:text-xs md:leading-relaxed text-[#76675E] line-clamp-3">
                      {displayDesc}
                    </p>

                    <div className="pt-3 border-t border-[#E9E1D5] flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] uppercase font-semibold text-[#76675E] tracking-wider block">
                          {t('Offering (Dakshina)', 'दक्षिणा / न्योछावर')}
                        </span>
                        <span className="text-[11px] text-[#552E24] font-medium block">
                          {activeDurationOption.label} • {consultType === 'video' ? t('Video', 'वीडियो') : consultType === 'call' ? t('Voice', 'वॉइस') : t('In-Person', 'प्रत्यक्ष')}
                        </span>
                      </div>
                      {activePriceNum === 0 ? (
                        <span
                          className="inline-flex items-center rounded-full uppercase tracking-wider text-xs sm:text-sm font-semibold px-3 py-1 shrink-0"
                          style={{
                            background: '#DCFCE7',
                            color: '#15803D',
                          }}
                        >
                          {t('FREE', 'निःशुल्क')}
                        </span>
                      ) : (
                        <span className="text-[22px] md:text-2xl font-serif font-bold text-[#8C263B] tabular-nums shrink-0">
                          {activePriceFormatted}
                        </span>
                      )}
                    </div>

                    {/* Mobile-Only Show Less Button */}
                    <button
                      type="button"
                      onClick={() => {
                        setServiceSummaryExpanded(false);
                        const el = serviceSummaryRef.current;
                        if (el && el.getBoundingClientRect().top < 88) {
                          const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                          el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
                        }
                      }}
                      className="md:hidden mt-3 mb-1 min-h-[44px] w-full flex items-center justify-center gap-1.5 text-[14px] font-semibold text-[#7A1F3D] cursor-pointer"
                    >
                      <span>{t('Show less', 'कम देखें')}</span>
                      <ChevronUp className="w-4 h-4 shrink-0" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Ethics and Privacy Section (moves to end on mobile via order-3) */}
            <div className="order-3 lg:order-none mb-6 lg:mb-0 p-4 md:p-5 rounded-2xl bg-white border border-[#E9E1D5] shadow-[0_2px_12px_rgba(85,46,36,0.02)] space-y-2.5 text-xs">
              <div className="flex items-center gap-2 font-serif font-semibold text-[16px] md:text-sm text-[#552E24]">
                <Shield className="w-4 h-4 text-[#C39A52]" />
                <span>{t('AstroVD Ethics & Privacy', 'AstroVD मर्यादा एवं गोपनीयता')}</span>
              </div>
              <ul className="space-y-2 md:space-y-1.5 text-[13.5px] leading-[1.55] md:text-[11.5px] md:leading-relaxed text-[#76675E]">
                <li className="flex items-start gap-1.5">
                  <span className="text-[#C39A52]">•</span>
                  <span>{t('Direct 1-on-1 private video or audio appointment with Dr. Pandit Vishal Dubey.', 'पूज्य डॉ. पंडित विशाल दुबे संग प्रत्यक्ष एकांत परामर्श।')}</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-[#C39A52]">•</span>
                  <span>{t('Personalized remedial gemstone, mantra and yagya recommendations.', 'जन्मपत्रिका अनुकूल सटीक रत्न, मंत्र एवं उपाय मार्गदर्शन।')}</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-[#C39A52]">•</span>
                  <span>{t('Strict Vedic secrecy maintained for all birth details and questions.', 'जन्म विवरण एवं जिज्ञासाओं की शत-प्रतिशत गोपनीयता।')}</span>
                </li>
              </ul>
            </div>

          </div>

          {/* RIGHT COLUMN (65%): Cohesive Main Booking Form */}
          <div className="order-2 lg:order-none lg:col-span-8 bg-white rounded-2xl border border-[#E9E1D5] p-4 md:p-8 shadow-[0_2px_12px_rgba(85,46,36,0.04)] space-y-5 md:space-y-7">

            {/* Form Heading & Service Selector */}
            <div className="space-y-3 pb-2 border-b border-[#E9E1D5]">
              <div className="flex items-center justify-between mb-4 md:mb-0">
                <h2 className="font-serif font-semibold text-[24px] md:text-2xl text-[#552E24]">
                  {t('Schedule Consultation', 'परामर्श सत्र आरक्षित करें')}
                </h2>
              </div>

              {/* Selected Service Dropdown (Custom AstroVD Styled) */}
              <div>
                <label className="block text-xs font-medium text-[#76675E] mb-1">
                  {t('Selected Consultation Service', 'परामर्श सेवा चुनें')}
                </label>
                <div className="relative" ref={serviceDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setServiceDropdownOpen((prev) => !prev)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E9E1D5] text-xs font-medium text-[#342923] bg-white focus:outline-none focus:border-[#8C263B] hover:border-[#8C263B]/60 transition-colors cursor-pointer pr-9 text-left flex items-center justify-between"
                  >
                    <span className="truncate">{displayTitle}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#76675E] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-transform ${serviceDropdownOpen ? 'rotate-180' : ''
                        }`}
                    />
                  </button>

                  {serviceDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-[#FFFDF9] border border-[#E7D8C4] rounded-xl shadow-xl max-h-72 overflow-y-auto py-1">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedServiceId('general_consultation');
                          router.replace('/appointment?service=general_consultation', { scroll: false });
                          setServiceDropdownOpen(false);
                        }}
                        className={`group w-full px-3.5 py-2 text-left text-xs transition-colors cursor-pointer ${activeService.id === 'general_consultation'
                          ? 'bg-[#79243b] font-semibold'
                          : 'text-[#342923] hover:bg-[#79243b] font-medium'
                          }`}
                      >
                        <span
                          className={
                            activeService.id === 'general_consultation'
                              ? 'text-[#F5C252]'
                              : 'group-hover:text-[#F5C252]'
                          }
                        >
                          {t('General Consultation - Ask Any Query / Open Guidance', 'सामान्य परामर्श - कोई भी प्रश्न / खुला मार्गदर्शन')}
                        </span>
                      </button>

                      <div className="px-3.5 py-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#9E7B3E] border-y border-[#EFE4D4] bg-[#FAF3E8]/70">
                        {t('── Authentic Vedic Services ──', '── प्रामाणिक वैदिक सेवाएं ──')}
                      </div>

                      {servicesList
                        .filter((s) => s.id !== 'general_consultation')
                        .map((s) => {
                          const itemTr = language === 'hi' ? SERVICES_TRANSLATIONS[s.id] : null;
                          const itemTitle = language === 'hi' && itemTr?.titleHi ? itemTr.titleHi : s.title;
                          const isSelected = activeService.id === s.id;

    return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => {
                                setSelectedServiceId(s.id);
                                router.replace(`/appointment?service=${s.id}`, { scroll: false });
                                setServiceDropdownOpen(false);
                              }}
                              className={`group w-full px-3.5 py-2 text-left text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${isSelected
                                ? 'bg-[#79243b] font-semibold'
                                : 'text-[#342923] hover:bg-[#79243b] font-medium'
                                }`}
                            >
                              <span
                                className={`truncate ${isSelected ? 'text-[#F5C252]' : 'group-hover:text-[#F5C252]'
                                  }`}
                              >
                                {itemTitle}
                              </span>
                            </button>
                          );
                        })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Error Toast */}
            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* 1. CUSTOMER / ATTENDEE DETAILS */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#76675E]">
                  {isBookingForSomeoneElse
                    ? t('Attendee Information', 'उपस्थित होने वाले का विवरण')
                    : t('Customer Information', 'ग्राहक का विवरण')} <span className="text-[#8C263B]">*</span>
                </label>
                {!isBookingForSomeoneElse && accountUser?.name && (
                  <span
                    className="font-ember font-semibold text-[11px] sm:text-[12px] leading-none inline-flex items-center tracking-wide"
                    style={{
                      background: '#DCFCE7',
                      color: '#15803D',
                      padding: '3px 8px',
                      borderRadius: '6px',
                      fontWeight: 600,
                    }}
                  >
                    {t('AUTOFILLED', 'स्वतः भरा गया')}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[13px] md:text-xs text-[#76675E] mb-1.5 md:mb-1">
                    {isBookingForSomeoneElse
                      ? t('Attendee Full Name', 'उपस्थित होने वाले का पूरा नाम')
                      : t('Full Name', 'पूरा नाम')}{' '}
                    <span className="text-[#8C263B]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    placeholder={
                      isBookingForSomeoneElse
                        ? t('e.g. Amit Sharma', 'उदा. अमित शर्मा')
                        : t('e.g. Rahul Verma', 'उदा. राहुल वर्मा')
                    }
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-12 md:h-11 px-3.5 rounded-xl border border-[#E9E1D5] text-[16px] md:text-xs text-[#342923] placeholder:text-[15px] md:placeholder:text-xs placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors scroll-mt-[88px]"
                  />
                </div>

                <div>
                  <label className="block text-[13px] md:text-xs text-[#76675E] mb-1.5 md:mb-1">
                    {isBookingForSomeoneElse
                      ? t('Attendee Mobile (WhatsApp)', 'उपस्थित होने वाले का मोबाइल')
                      : t('Mobile / WhatsApp', 'मोबाइल / व्हाट्सएप')}{' '}
                    <span className="text-[#8C263B]">*</span>
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-12 md:h-11 px-3.5 rounded-xl border border-[#E9E1D5] text-[16px] md:text-xs text-[#342923] placeholder:text-[15px] md:placeholder:text-xs placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors scroll-mt-[88px]"
                  />
                </div>
              </div>

              {/* Checkbox: Booking for someone else */}
              <label className="flex items-center gap-2.5 cursor-pointer select-none pt-1 min-h-[44px] md:min-h-0">
                <input
                  type="checkbox"
                  checked={isBookingForSomeoneElse}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setIsBookingForSomeoneElse(checked);
                    if (checked) {
                      setName('');
                      setPhone('');
                    } else {
                      if (accountUser?.name) setName(accountUser.name);
                      if (accountUser?.phone) setPhone(accountUser.phone);
                    }
                  }}
                  className="w-6 h-6 md:w-4 md:h-4 rounded border-[#E9E1D5] text-[#8C263B] focus:ring-[#8C263B] cursor-pointer shrink-0"
                />
                <span className="text-[14px] md:text-xs text-[#342923] font-medium">
                  {t("I'm booking for someone else (family member, friend)", 'मैं किसी अन्य व्यक्ति के लिए बुक कर रहा हूँ')}
                </span>
              </label>
            </div>

            {/* 2. CONSULTATION TYPE (PERMANENT) */}
            <div className="space-y-3 pt-2 border-t border-[#E9E1D5]">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-1">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#8C263B]/10 flex items-center justify-center text-[#8C263B] shrink-0">
                    <Video className="w-3.5 h-3.5" />
                  </div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#76675E]">
                    {t('Consultation Type', 'परामर्श माध्यम')} <span className="text-[#8C263B]">*</span>
                  </label>
                </div>
                <span className="text-[13px] md:text-[11px] text-[#76675E]">
                  {t('Choose preferred session mode', 'पसंदीदा माध्यम चुनें')}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-2.5 max-w-md">
                {[
                  {
                    id: 'video' as const,
                    label: t('Video Call', 'वीडियो कॉल'),
                    icon: Video,
                    recommended: true,
                  },
                  {
                    id: 'call' as const,
                    label: t('Voice Call', 'वॉइस कॉल'),
                    icon: PhoneCall,
                    recommended: false,
                  },
                  {
                    id: 'in-person' as const,
                    label: t('In-Person Meet', 'प्रत्यक्ष भेंट'),
                    icon: Users,
                    recommended: false,
                  },
                ].filter((mode) => isModeEnabled(mode.id)).map((mode) => {
                  const Icon = mode.icon;
                  const isSel = consultType === mode.id;
                  const modePrice = getModePrice(mode.id);
                  const priceDisplay = modePrice === 0 ? 'FREE' : `₹${modePrice.toLocaleString('en-IN')}`;


    return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => handleSelectConsultType(mode.id)}
                      className={`relative min-h-[80px] md:min-h-0 py-2 px-2 sm:py-2.5 sm:px-3 rounded-xl text-center flex flex-col items-center justify-center gap-1 md:gap-0.5 transition-all cursor-pointer ${isSel
                        ? 'bg-[#79243b] border-2 border-[#F5C252] shadow-[0_4px_14px_rgba(121,36,59,0.28)]'
                        : 'bg-white border border-[#E9E1D5] text-[#76675E] md:hover:border-[#8C263B]/50'
                        }`}
                    >
                      <Icon className={`w-4 h-4 ${isSel ? 'text-[#F5C252]' : 'text-[#76675E]'}`} />
                      <span className={`text-[13px] md:text-xs font-semibold leading-tight ${isSel ? 'text-shiny-gold' : 'text-[#342923]'}`}>
                        {mode.label}
                      </span>
                      <span className={`text-[12px] md:text-[10.5px] font-semibold leading-none ${isSel ? 'text-shiny-gold' : 'text-[#76675E]'}`}>
                        {priceDisplay}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. BIRTH DETAILS & PRIMARY QUERY (OPTIONAL - PERMANENT) */}
            <div className="space-y-3 pt-2 border-t border-[#E9E1D5]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#8C263B]/10 flex items-center justify-center text-[#8C263B] shrink-0">
                  <ScrollText className="w-3.5 h-3.5 text-[#8C263B]" />
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#76675E]">
                    {t('Birth Details & Primary Query', 'जन्म विवरण एवं प्रश्न')}
                  </label>
                  <span className="text-[10px] font-medium text-[#8C263B] bg-[#8C263B]/10 px-2 py-0.5 rounded-full border border-[#8C263B]/20">
                    {t('Optional', 'वैकल्पिक')}
                  </span>
                </div>
              </div>

              <div className="space-y-3.5 p-3.5 sm:p-4 rounded-xl bg-white border border-[#E9E1D5]">
                <p className="text-[11px] text-[#76675E] leading-relaxed">
                  {t(
                    'If birth details are unknown, leave blank. Guruji can also analyze via Prashna Kundli or Palmistry.',
                    'यदि जन्म विवरण ज्ञात न हो तो खाली छोड़ दें। गुरुजी प्रश्न कुण्डली द्वारा भी मार्गदर्शन करेंगे।'
                  )}
                </p>

                {selectedServiceId !== 'marriage_match_making' && (
                  <>
                    {/* Aligned 3 Birth Inputs */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#76675E] mb-1">
                          {t('Date of Birth', 'जन्म तिथि')}
                        </label>
                        <div className="relative" ref={dobDropdownRef}>
                          <button
                            type="button"
                            onClick={() => {
                              if (!dobDropdownOpen && dob) {
                                const [y, m] = dob.split('-').map(Number);
                                if (y && m) setDobCalendarMonth(new Date(y, m - 1, 1));
                              }
                              setDobDropdownOpen((prev) => !prev);
                            }}
                            className="w-full h-11 px-3 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] focus:outline-none focus:border-[#8C263B] hover:border-[#8C263B]/60 bg-white transition-colors cursor-pointer flex items-center justify-between"
                          >
                            <span className={`truncate ${dob ? 'font-medium text-[#342923]' : 'text-[#76675E]/60'}`}>
                              {dob
                                ? new Date(`${dob}T00:00:00`).toLocaleDateString(
                                  language === 'hi' ? 'hi-IN' : 'en-US',
                                  { day: '2-digit', month: 'short', year: 'numeric' }
                                )
                                : 'dd-mm-yyyy'}
                            </span>
                            <Calendar className="w-3.5 h-3.5 text-[#79243b] shrink-0" />
                          </button>

                          {dobDropdownOpen && (() => {
                            const year = dobCalendarMonth.getFullYear();
                            const month = dobCalendarMonth.getMonth();
                            const firstDay = new Date(year, month, 1).getDay();
                            const daysInMonth = new Date(year, month + 1, 0).getDate();
                            const currentYear = new Date().getFullYear();
                            const years = Array.from({ length: 100 }, (_, i) => currentYear - i);
                            const months = [
                              'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                              'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
                            ];

                            const cells: Array<{ day: number; iso: string } | null> = [];
                            for (let i = 0; i < firstDay; i++) cells.push(null);
                            for (let d = 1; d <= daysInMonth; d++) {
                              const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                              cells.push({ day: d, iso });
                            }


    return (
                              <div className="absolute left-0 top-full mt-1.5 z-50 w-72 sm:w-80 bg-[#FFFDF9] border border-[#E7D8C4] rounded-2xl shadow-xl p-3.5">
                                <div className="flex items-center justify-between gap-2 mb-3">
                                  <div className="flex items-center gap-1.5">
                                    <select
                                      value={month}
                                      onChange={(e) => setDobCalendarMonth(new Date(year, Number(e.target.value), 1))}
                                      className="px-2 py-1 rounded-lg border border-[#E7D8C4] bg-[#FAF3E8] text-xs font-bold text-[#552E24] focus:outline-none focus:border-[#79243b] cursor-pointer"
                                      aria-label="Birth month"
                                    >
                                      {months.map((mName, idx) => (
                                        <option key={mName} value={idx}>
                                          {mName}
                                        </option>
                                      ))}
                                    </select>
                                    <select
                                      value={year}
                                      onChange={(e) => setDobCalendarMonth(new Date(Number(e.target.value), month, 1))}
                                      className="px-2 py-1 rounded-lg border border-[#E7D8C4] bg-[#FAF3E8] text-xs font-bold text-[#552E24] focus:outline-none focus:border-[#79243b] cursor-pointer"
                                      aria-label="Birth year"
                                    >
                                      {years.map((yr) => (
                                        <option key={yr} value={yr}>
                                          {yr}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setDobCalendarMonth(new Date(year, month - 1, 1))}
                                      className="w-7 h-7 rounded-lg border border-[#E7D8C4] flex items-center justify-center text-[#79243b] hover:bg-[#79243b] hover:text-[#F5C252] cursor-pointer transition-colors"
                                      aria-label="Previous month"
                                    >
                                      <ChevronLeft className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDobCalendarMonth(new Date(year, month + 1, 1))}
                                      className="w-7 h-7 rounded-lg border border-[#E7D8C4] flex items-center justify-center text-[#79243b] hover:bg-[#79243b] hover:text-[#F5C252] cursor-pointer transition-colors"
                                      aria-label="Next month"
                                    >
                                      <ChevronRight className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>

                                <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
                                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((wd) => (
                                    <span key={wd} className="text-[10.5px] font-semibold text-[#76675E] py-1">
                                      {wd}
                                    </span>
                                  ))}
                                </div>

                                <div className="grid grid-cols-7 gap-1 text-center">
                                  {cells.map((cell, idx) => {
                                    if (!cell) return <span key={`dob-empty-${idx}`} />;
                                    const isFutureDay = cell.iso > todayStr;
                                    const isSelectedDay = dob === cell.iso;
                                    const isTodayDay = cell.iso === todayStr;


    return (
                                      <button
                                        key={cell.iso}
                                        type="button"
                                        disabled={isFutureDay}
                                        onClick={() => {
                                          setDob(cell.iso);
                                          setDobDropdownOpen(false);
                                        }}
                                        className={`group h-8 w-full rounded-lg text-xs transition-colors flex items-center justify-center ${isSelectedDay
                                          ? 'bg-[#79243b] text-[#F5C252] font-bold shadow-xs cursor-pointer'
                                          : isFutureDay
                                            ? 'text-stone-300 cursor-not-allowed'
                                            : isTodayDay
                                              ? 'border border-[#D49B2A] text-[#79243b] font-semibold hover:bg-[#79243b] hover:text-[#F5C252] cursor-pointer'
                                              : 'text-[#342923] hover:bg-[#79243b] hover:text-[#F5C252] cursor-pointer font-medium'
                                          }`}
                                      >
                                        {cell.day}
                                      </button>
                                    );
                                  })}
                                </div>

                                <div className="mt-2.5 pt-2 border-t border-[#EFE4D4] flex items-center justify-between">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDob('');
                                      setDobDropdownOpen(false);
                                    }}
                                    className="text-[11px] font-semibold text-[#76675E] hover:text-[#79243b] cursor-pointer"
                                  >
                                    {t('Clear', 'साफ़ करें')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDob(todayStr);
                                      const [y, m] = todayStr.split('-').map(Number);
                                      setDobCalendarMonth(new Date(y, m - 1, 1));
                                      setDobDropdownOpen(false);
                                    }}
                                    className="text-[11px] font-semibold text-[#79243b] hover:underline cursor-pointer"
                                  >
                                    {t('Today', 'आज')}
                                  </button>
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#76675E] mb-1">
                          {t('Time of Birth', 'जन्म समय')}
                        </label>
                        <div
                          onClick={() => {
                            if (!tobHour && hourInputRef.current) {
                              hourInputRef.current.focus();
                            }
                          }}
                          className="w-full h-11 px-3 rounded-xl border border-[#E9E1D5] bg-white flex items-center justify-between focus-within:border-[#8C263B] focus-within:ring-1 focus-within:ring-[#8C263B] transition-all cursor-text"
                        >
                          <div className="flex items-center gap-1 min-w-0">
                            <Clock className="w-3.5 h-3.5 text-[#C39A52] shrink-0 mr-1" />
                            <input
                              ref={hourInputRef}
                              type="text"
                              inputMode="numeric"
                              maxLength={2}
                              placeholder="08"
                              value={tobHour}
                              onChange={handleHourChange}
                              onKeyDown={(e) => {
                                if (e.key === ':' || (e.key === 'ArrowRight' && e.currentTarget.selectionStart === tobHour.length)) {
                                  e.preventDefault();
                                  setTobHour(processHourBlur(tobHour));
                                  minuteInputRef.current?.focus();
                                }
                              }}
                              onBlur={() => {
                                setTobHour(processHourBlur(tobHour));
                              }}
                              className="w-6 text-center text-xs font-semibold text-[#342923] placeholder:text-[#76675E]/40 focus:outline-none bg-transparent"
                              aria-label="Hour of birth"
                            />
                            <span className="text-xs font-bold text-[#76675E] select-none">:</span>
                            <input
                              ref={minuteInputRef}
                              type="text"
                              inputMode="numeric"
                              maxLength={2}
                              placeholder="05"
                              value={tobMinute}
                              onChange={handleMinuteChange}
                              onKeyDown={(e) => {
                                if (e.key === 'Backspace' && !tobMinute) {
                                  hourInputRef.current?.focus();
                                } else if (e.key === 'ArrowLeft' && e.currentTarget.selectionStart === 0) {
                                  e.preventDefault();
                                  hourInputRef.current?.focus();
                                }
                              }}
                              onBlur={() => {
                                setTobMinute(processMinuteBlur(tobMinute));
                              }}
                              className="w-6 text-center text-xs font-semibold text-[#342923] placeholder:text-[#76675E]/40 focus:outline-none bg-transparent"
                              aria-label="Minute of birth"
                            />
                          </div>

                          <div className="flex items-center p-0.5 rounded-lg bg-[#FAF7F2] border border-[#E9E1D5]/60 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setTobPeriod('AM');
                              }}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider transition-all cursor-pointer ${tobPeriod === 'AM'
                                ? 'bg-[#8C263B] text-white shadow-2xs'
                                : 'text-[#76675E] hover:text-[#552E24]'
                                }`}
                            >
                              AM
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setTobPeriod('PM');
                              }}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider transition-all cursor-pointer ${tobPeriod === 'PM'
                                ? 'bg-[#8C263B] text-white shadow-2xs'
                                : 'text-[#76675E] hover:text-[#552E24]'
                                }`}
                            >
                              PM
                            </button>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#76675E] mb-1">
                          {t('Place of Birth', 'जन्म स्थान')}
                        </label>
                        <input
                          type="text"
                          placeholder={t('e.g. Varanasi, Uttar Pradesh', 'उदा. वाराणसी, उत्तर प्रदेश')}
                          value={pob}
                          onChange={(e) => setPob(e.target.value)}
                          className="w-full h-11 px-3.5 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors"
                        />
                      </div>
                    </div>

                    {/* Gender (Optional - All Services) */}
                    <div>
                      <label className="block text-xs font-medium text-[#76675E] mb-1.5">
                        {t('Gender (Optional)', 'लिंग (वैकल्पिक)')}
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { value: 'Male', en: 'Male', hi: 'पुरुष' },
                          { value: 'Female', en: 'Female', hi: 'महिला' },
                          { value: 'Other', en: 'Other', hi: 'अन्य' },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setGender((prev) => (prev === opt.value ? '' : opt.value))}
                            className={`h-10 rounded-xl border text-xs font-medium transition-all cursor-pointer ${gender === opt.value
                              ? 'bg-[#79243b] text-[#F5C252] border-[#79243b] shadow-2xs'
                              : 'bg-white text-[#552E24] border-[#E9E1D5] hover:border-[#8C263B]/60'
                              }`}
                          >
                            {t(opt.en, opt.hi)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Marriage Match Making Optional Details (Boy & Girl) */}
                {selectedServiceId === 'marriage_match_making' && (
                  <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E9E1D5]/80 space-y-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#76675E]">
                      {t('Match Making Birth Details (Optional)', 'कुण्डली मिलान विवरण (वैकल्पिक)')}
                    </p>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-[#552E24]">
                        {t("Boy's Details", 'वर का विवरण')}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          placeholder={t("Boy's Full Name", 'वर का पूरा नाम')}
                          value={boyName}
                          onChange={(e) => setBoyName(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors"
                        />
                        <input
                          type="text"
                          placeholder={t("Boy's Date of Birth (DD/MM/YYYY)", 'वर की जन्म तिथि (DD/MM/YYYY)')}
                          value={boyDob}
                          onChange={(e) => setBoyDob(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors"
                        />
                        <input
                          type="text"
                          placeholder={t("Boy's Time of Birth (e.g. 08:30 AM)", 'वर का जन्म समय (उदा. 08:30 AM)')}
                          value={boyTob}
                          onChange={(e) => setBoyTob(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors"
                        />
                        <input
                          type="text"
                          placeholder={t("Boy's Place of Birth", 'वर का जन्म स्थान')}
                          value={boyPob}
                          onChange={(e) => setBoyPob(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors"
                        />
                      </div>
                    </div>
                    <div className="space-y-2 pt-2 border-t border-[#E9E1D5]">
                      <p className="text-xs font-semibold text-[#552E24]">
                        {t("Girl's Details", 'वधू का विवरण')}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          placeholder={t("Girl's Full Name", 'वधू का पूरा नाम')}
                          value={girlName}
                          onChange={(e) => setGirlName(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors"
                        />
                        <input
                          type="text"
                          placeholder={t("Girl's Date of Birth (DD/MM/YYYY)", 'वधू की जन्म तिथि (DD/MM/YYYY)')}
                          value={girlDob}
                          onChange={(e) => setGirlDob(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors"
                        />
                        <input
                          type="text"
                          placeholder={t("Girl's Time of Birth (e.g. 08:30 AM)", 'वधू का जन्म समय (उदा. 08:30 AM)')}
                          value={girlTob}
                          onChange={(e) => setGirlTob(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors"
                        />
                        <input
                          type="text"
                          placeholder={t("Girl's Place of Birth", 'वधू का जन्म स्थान')}
                          value={girlPob}
                          onChange={(e) => setGirlPob(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Love & Relationship Issues Optional Partner Details */}
                {selectedServiceId === 'love_relationship_issues' && (
                  <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E9E1D5]/80 space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#76675E]">
                      {t("Partner's Details (Optional)", 'साथी का विवरण (वैकल्पिक)')}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder={t("Partner's Name", 'साथी का नाम')}
                        value={partnerName}
                        onChange={(e) => setPartnerName(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors"
                      />
                      <input
                        type="text"
                        placeholder={t("Partner's Date of Birth (DD/MM/YYYY)", 'साथी की जन्म तिथि (DD/MM/YYYY)')}
                        value={partnerDob}
                        onChange={(e) => setPartnerDob(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors"
                      />
                      <input
                        type="text"
                        placeholder={t("Partner's Time of Birth (e.g. 08:30 AM)", 'साथी का जन्म समय (उदा. 08:30 AM)')}
                        value={partnerTob}
                        onChange={(e) => setPartnerTob(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors"
                      />
                      <input
                        type="text"
                        placeholder={t("Partner's Place of Birth", 'साथी का जन्म स्थान')}
                        value={partnerPob}
                        onChange={(e) => setPartnerPob(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors"
                      />
                    </div>
                  </div>
                )}

                {/* Grah Pravesh & Vaastu Shanti Optional Property Details */}
                {selectedServiceId === 'grah_pravesh_vaastu' && (
                  <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E9E1D5]/80 space-y-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#76675E]">
                      {t('Property Details (Optional)', 'संपत्ति विवरण (वैकल्पिक)')}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#76675E] mb-1.5">
                          {t('Property Type', 'संपत्ति का प्रकार')}
                        </label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            { value: 'Flat', en: 'Flat', hi: 'फ्लैट' },
                            { value: 'House', en: 'House', hi: 'मकान' },
                            { value: 'Villa', en: 'Villa', hi: 'विला' },
                          ].map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setPropertyType((prev) => (prev === opt.value ? '' : opt.value))}
                              className={`h-9 rounded-xl border text-xs font-medium transition-all cursor-pointer ${propertyType === opt.value
                                ? 'bg-[#79243b] text-[#F5C252] border-[#79243b] shadow-2xs'
                                : 'bg-white text-[#552E24] border-[#E9E1D5] hover:border-[#8C263B]/60'
                                }`}
                            >
                              {t(opt.en, opt.hi)}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#76675E] mb-1.5">
                          {t('New or Old', 'नया या पुराना')}
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {[
                            { value: 'New', en: 'New', hi: 'नया' },
                            { value: 'Old', en: 'Old', hi: 'पुराना' },
                          ].map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setPropertyAge((prev) => (prev === opt.value ? '' : opt.value))}
                              className={`h-9 rounded-xl border text-xs font-medium transition-all cursor-pointer ${propertyAge === opt.value
                                ? 'bg-[#79243b] text-[#F5C252] border-[#79243b] shadow-2xs'
                                : 'bg-white text-[#552E24] border-[#E9E1D5] hover:border-[#8C263B]/60'
                                }`}
                            >
                              {t(opt.en, opt.hi)}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-medium text-[#76675E] mb-1">
                          {t('Main Door Facing', 'मुख्य द्वार की दिशा')}
                        </label>
                        <input
                          type="text"
                          placeholder={t('e.g. North, East, North-East', 'उदा. उत्तर, पूर्व, ईशान')}
                          value={facingDirection}
                          onChange={(e) => setFacingDirection(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#76675E] mb-1">
                          {t('Owner Name', 'स्वामी का नाम')}
                        </label>
                        <input
                          type="text"
                          placeholder={t('Property owner name', 'संपत्ति स्वामी का नाम')}
                          value={ownerName}
                          onChange={(e) => setOwnerName(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Vastu Consultation Optional Property Details */}
                {selectedServiceId === 'vastu_consultation' && (
                  <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E9E1D5]/80 space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#76675E]">
                      {t('Vastu Property Details (Optional)', 'वास्तु संपत्ति विवरण (वैकल्पिक)')}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-medium text-[#76675E] mb-1">
                          {t('Property Type', 'संपत्ति का प्रकार')}
                        </label>
                        <input
                          type="text"
                          placeholder={t('e.g. Flat, House, Villa, Office', 'उदा. फ्लैट, मकान, विला, कार्यालय')}
                          value={propertyType}
                          onChange={(e) => setPropertyType(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#76675E] mb-1">
                          {t('Facing Direction', 'मुख्य दिशा')}
                        </label>
                        <input
                          type="text"
                          placeholder={t('e.g. North, East, North-East', 'उदा. उत्तर, पूर्व, ईशान')}
                          value={facingDirection}
                          onChange={(e) => setFacingDirection(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Annual Chart (Varshaphal) Optional Year to Analyse */}
                {selectedServiceId === 'annual_chart_varshaphal' && (
                  <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E9E1D5]/80 space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#76675E]">
                      {t('Varshaphal Details (Optional)', 'वर्षफल विवरण (वैकल्पिक)')}
                    </p>
                    <div>
                      <label className="block text-xs font-medium text-[#76675E] mb-1">
                        {t('Year to Analyse', 'विश्लेषण का वर्ष')}
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        placeholder={t('e.g. 2026', 'उदा. 2026')}
                        value={analysisYear}
                        onChange={(e) => setAnalysisYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        className="w-full h-10 px-3 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors"
                      />
                    </div>
                  </div>
                )}

                {/* Additional Query Textarea */}
                <div>
                  <label className="block text-xs font-medium text-[#76675E] mb-1">
                    {t('Your Questions or Concerns', 'आपकी जिज्ञासा या मुख्य प्रश्न')}
                  </label>
                  <textarea
                    rows={2}
                    placeholder={t(
                      'e.g. 15th Aug 1990, 04:30 AM, Varanasi. Question regarding career transition and Manglik yoga.',
                      'उदा. 15 अगस्त 1990, प्रातः 04:30, वाराणसी। करियर व व्यवसाय परिवर्तन संबंधी प्रश्न।'
                    )}
                    value={birthDetails}
                    onChange={(e) => setBirthDetails(e.target.value)}
                    className="w-full p-3 rounded-xl border border-[#E9E1D5] text-xs text-[#342923] placeholder:text-[#76675E]/50 focus:outline-none focus:border-[#8C263B] bg-white transition-colors font-sans"
                  />
                </div>
              </div>
            </div>

            {/* 5. PREFERRED DATE & TIME SLOT */}
            <div className="space-y-3 pt-2 border-t border-[#E9E1D5]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#76675E]">
                  {t('Preferred Date & Time', 'पसंदीदा दिनांक एवं समय')} <span className="text-[#8C263B]">*</span>
                </label>
                <span className="text-[11px] text-[#76675E]">
                  {t("Guruji's Hours: 10:00 AM – 07:00 PM IST", 'गुरुजी का समय: 10:00 AM – 07:00 PM IST')}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Date Picker (Custom AstroVD Styled) */}
                <div>
                  <label className="block text-xs text-[#76675E] mb-1">
                    {t('Consultation Date', 'परामर्श दिनांक')}
                  </label>
                  <div className="relative" ref={dateDropdownRef}>
                    <button
                      ref={dateButtonRef}
                      type="button"
                      onClick={() => {
                        if (!dateDropdownOpen && date) {
                          const [y, m] = date.split('-').map(Number);
                          if (y && m) setCalendarMonth(new Date(y, m - 1, 1));
                        }
                        setDateDropdownOpen((prev) => !prev);
                      }}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#E9E1D5] text-xs font-medium text-[#342923] bg-white focus:outline-none focus:border-[#8C263B] hover:border-[#8C263B]/60 transition-colors cursor-pointer flex items-center justify-between"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Calendar className="w-3.5 h-3.5 text-[#79243b] shrink-0" />
                        <span>
                          {date
                            ? new Date(`${date}T00:00:00`).toLocaleDateString(
                              language === 'hi' ? 'hi-IN' : 'en-US',
                              { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }
                            )
                            : t('Select Date', 'दिनांक चुनें')}
                        </span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#76675E] shrink-0 transition-transform ${dateDropdownOpen ? 'rotate-180' : ''
                          }`}
                      />
                    </button>

                    {dateDropdownOpen && (() => {
                      const year = calendarMonth.getFullYear();
                      const month = calendarMonth.getMonth();
                      const firstDay = new Date(year, month, 1).getDay();
                      const daysInMonth = new Date(year, month + 1, 0).getDate();
                      const monthLabel = calendarMonth.toLocaleDateString(
                        language === 'hi' ? 'hi-IN' : 'en-US',
                        { month: 'long', year: 'numeric' }
                      );
                      const [todayY, todayM] = todayStr.split('-').map(Number);
                      const isPrevMonthDisabled = year < todayY || (year === todayY && month <= todayM - 1);

                      const cells: Array<{ day: number; iso: string } | null> = [];
                      for (let i = 0; i < firstDay; i++) cells.push(null);
                      for (let d = 1; d <= daysInMonth; d++) {
                        const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                        cells.push({ day: d, iso });
                      }


                      if (isMounted && isMobileViewport) {
                        return createPortal(
                          <div className="md:hidden fixed inset-0 z-[1000] flex items-end justify-center">
                            <div
                              className="fixed inset-0 bg-[rgba(40,15,5,0.45)] transition-opacity duration-200 motion-reduce:transition-none"
                              onClick={() => {
                                setDateDropdownOpen(false);
                                dateButtonRef.current?.focus();
                              }}
                            />
                            <div
                              ref={mobileSheetRef}
                              role="dialog"
                              aria-modal="true"
                              aria-label={t('Select a Date', 'दिनांक चुनें')}
                              className="relative z-10 w-full bg-[#FFFDF9] rounded-t-[20px] shadow-2xl max-h-[min(78dvh,560px)] overflow-y-auto overscroll-contain transition-transform duration-200 ease-out motion-reduce:transition-none"
                              style={{ padding: '16px 16px calc(16px + env(safe-area-inset-bottom))' }}
                            >
                              <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto mb-3" aria-hidden="true" />
                              <div className="flex items-center justify-between mb-3">
                                <h3 className="font-serif font-semibold text-base text-[#552E24]">
                                  {t('Select a Date', 'दिनांक चुनें')}
                                </h3>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDateDropdownOpen(false);
                                    dateButtonRef.current?.focus();
                                  }}
                                  className="w-11 h-11 rounded-full bg-[#FFF3E8] text-[#6B4A55] flex items-center justify-center cursor-pointer"
                                  aria-label={t('Close', 'बंद करें')}
                                >
                                  <X className="w-5 h-5" />
                                </button>
                              </div>

                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-bold text-[#552E24]">{monthLabel}</span>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={isPrevMonthDisabled}
                                    onClick={() => setCalendarMonth(new Date(year, month - 1, 1))}
                                    className="w-10 h-10 rounded-lg border border-[#E7D8C4] flex items-center justify-center text-[#79243b] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                                    aria-label="Previous month"
                                  >
                                    <ChevronLeft className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setCalendarMonth(new Date(year, month + 1, 1))}
                                    className="w-10 h-10 rounded-lg border border-[#E7D8C4] flex items-center justify-center text-[#79243b] cursor-pointer"
                                    aria-label="Next month"
                                  >
                                    <ChevronRight className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>

                              <div className="grid grid-cols-7 gap-1 text-center mb-1">
                                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((wd) => (
                                  <span key={wd} className="text-xs font-semibold text-[#76675E] py-1">
                                    {wd}
                                  </span>
                                ))}
                              </div>

                              <div className="grid grid-cols-7 gap-1 text-center">
                                {cells.map((cell, idx) => {
                                  if (!cell) return <span key={`empty-${idx}`} />;
                                  const isPastDay = cell.iso < todayStr;
                                  const isSelectedDay = date === cell.iso;
                                  const isTodayDay = cell.iso === todayStr;
                                  return (
                                    <button
                                      key={cell.iso}
                                      type="button"
                                      disabled={isPastDay}
                                      onClick={() => {
                                        setDate(cell.iso);
                                        setDateDropdownOpen(false);
                                        dateButtonRef.current?.focus();
                                      }}
                                      className={`h-10 w-full rounded-lg text-[15px] transition-colors flex items-center justify-center ${isSelectedDay
                                        ? 'bg-[#79243b] text-[#F5C252] font-bold shadow-xs cursor-pointer'
                                        : isPastDay
                                          ? 'text-stone-300 cursor-not-allowed'
                                          : isTodayDay
                                            ? 'border border-[#D49B2A] text-[#79243b] font-semibold cursor-pointer'
                                            : 'text-[#342923] cursor-pointer font-medium'
                                        }`}
                                    >
                                      <span>{cell.day}</span>
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="sticky bottom-0 bg-[#FFFDF9] mt-3 pt-2.5 border-t border-[#EFE4D4] flex items-center justify-between gap-3">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDate(todayStr);
                                    const [y, m] = todayStr.split('-').map(Number);
                                    setCalendarMonth(new Date(y, m - 1, 1));
                                    setDateDropdownOpen(false);
                                    dateButtonRef.current?.focus();
                                  }}
                                  className="h-11 px-4 rounded-xl text-sm font-semibold text-[#79243b] cursor-pointer"
                                >
                                  {t('Today', 'आज')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDateDropdownOpen(false);
                                    dateButtonRef.current?.focus();
                                  }}
                                  className="h-11 px-4 rounded-xl text-sm font-semibold text-[#76675E] cursor-pointer"
                                >
                                  {t('Close', 'बंद करें')}
                                </button>
                              </div>
                            </div>
                          </div>,
                          document.body
                        );
                      }

                      return (
                        <div className="absolute left-0 bottom-full mb-1.5 z-50 w-72 sm:w-80 bg-[#FFFDF9] border border-[#E7D8C4] rounded-2xl shadow-xl p-3.5">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-bold text-[#552E24]">{monthLabel}</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={isPrevMonthDisabled}
                                onClick={() => setCalendarMonth(new Date(year, month - 1, 1))}
                                className="w-7 h-7 rounded-lg border border-[#E7D8C4] flex items-center justify-center text-[#79243b] hover:bg-[#FFF3DF] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                                aria-label="Previous month"
                              >
                                <ChevronLeft className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setCalendarMonth(new Date(year, month + 1, 1))}
                                className="w-7 h-7 rounded-lg border border-[#E7D8C4] flex items-center justify-center text-[#79243b] hover:bg-[#FFF3DF] cursor-pointer transition-colors"
                                aria-label="Next month"
                              >
                                <ChevronRight className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
                            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((wd) => (
                              <span key={wd} className="text-[10.5px] font-semibold text-[#76675E] py-1">
                                {wd}
                              </span>
                            ))}
                          </div>

                          <div className="grid grid-cols-7 gap-1 text-center">
                            {cells.map((cell, idx) => {
                              if (!cell) return <span key={`empty-${idx}`} />;
                              const isPastDay = cell.iso < todayStr;
                              const isSelectedDay = date === cell.iso;
                              const isTodayDay = cell.iso === todayStr;


    return (
                                <button
                                  key={cell.iso}
                                  type="button"
                                  disabled={isPastDay}
                                  onClick={() => {
                                    setDate(cell.iso);
                                    setDateDropdownOpen(false);
                                  }}
                                  className={`group h-8 w-full rounded-lg text-xs transition-colors flex items-center justify-center ${isSelectedDay
                                    ? 'bg-[#79243b] text-[#F5C252] font-bold shadow-xs cursor-pointer'
                                    : isPastDay
                                      ? 'text-stone-300 cursor-not-allowed'
                                      : isTodayDay
                                        ? 'border border-[#D49B2A] text-[#79243b] font-semibold hover:bg-[#79243b] hover:text-[#F5C252] cursor-pointer'
                                        : 'text-[#342923] hover:bg-[#79243b] hover:text-[#F5C252] cursor-pointer font-medium'
                                    }`}
                                >
                                  <span>{cell.day}</span>
                                </button>
                              );
                            })}
                          </div>

                          <div className="mt-2.5 pt-2 border-t border-[#EFE4D4] flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => {
                                setDate(todayStr);
                                const [y, m] = todayStr.split('-').map(Number);
                                setCalendarMonth(new Date(y, m - 1, 1));
                                setDateDropdownOpen(false);
                              }}
                              className="text-[11px] font-semibold text-[#79243b] hover:underline cursor-pointer"
                            >
                              {t('Today', 'आज')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDateDropdownOpen(false)}
                              className="text-[11px] font-medium text-[#76675E] hover:text-[#342923] cursor-pointer"
                            >
                              {t('Close', 'बंद करें')}
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Time Slot Select */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs text-[#76675E]">
                      {t('Available Slot', 'उपलब्ध समय स्लॉट')}
                    </label>
                    {loadingSlots && (
                      <span className="text-[10px] text-[#C39A52] flex items-center gap-1">
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        <span>{t('Checking...', 'जांच जारी...')}</span>
                      </span>
                    )}
                  </div>
                  <div className="relative" ref={slotDropdownRef}>
                    <button
                      ref={slotButtonRef}
                      type="button"
                      disabled={loadingSlots || isDateBlocked}
                      onClick={() => setSlotDropdownOpen((prev) => !prev)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#E9E1D5] text-xs font-medium text-[#342923] bg-white focus:outline-none focus:border-[#8C263B] transition-colors cursor-pointer pr-9 text-left flex items-center justify-between disabled:bg-stone-50 disabled:text-stone-400"
                    >
                      <span className="truncate">
                        {isDateBlocked
                          ? t('No Slots Available', 'कोई स्लॉट उपलब्ध नहीं')
                          : timeSlot
                            ? `${timeSlot} — ${t('Available', 'उपलब्ध')}`
                            : t('Select an Available Slot', 'उपलब्ध स्लॉट चुनें')}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#76675E] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-transform ${slotDropdownOpen ? 'rotate-180' : ''
                          }`}
                      />
                    </button>

                    {slotDropdownOpen && !isDateBlocked && (
                      isMounted && isMobileViewport ? (
                        createPortal(
                          <div className="md:hidden fixed inset-0 z-[1000] flex items-end justify-center">
                            <div
                              className="fixed inset-0 bg-[rgba(40,15,5,0.45)] transition-opacity duration-200 motion-reduce:transition-none"
                              onClick={() => {
                                setSlotDropdownOpen(false);
                                slotButtonRef.current?.focus();
                              }}
                            />
                            <div
                              ref={mobileSheetRef}
                              role="dialog"
                              aria-modal="true"
                              aria-label={t('Select an Available Slot', 'उपलब्ध स्लॉट चुनें')}
                              className="relative z-10 w-full bg-white rounded-t-[20px] shadow-2xl max-h-[min(78dvh,560px)] overflow-y-auto overscroll-contain transition-transform duration-200 ease-out motion-reduce:transition-none"
                              style={{ padding: '16px 16px calc(16px + env(safe-area-inset-bottom))' }}
                            >
                              <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto mb-3" aria-hidden="true" />
                              <div className="flex items-center justify-between mb-2">
                                <h3 className="font-serif font-semibold text-base text-[#552E24]">
                                  {t('Select an Available Slot', 'उपलब्ध स्लॉट चुनें')}
                                </h3>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSlotDropdownOpen(false);
                                    slotButtonRef.current?.focus();
                                  }}
                                  className="w-11 h-11 rounded-full bg-[#FFF3E8] text-[#6B4A55] flex items-center justify-center cursor-pointer"
                                  aria-label={t('Close', 'बंद करें')}
                                >
                                  <X className="w-5 h-5" />
                                </button>
                              </div>

                              <div className="divide-y divide-stone-100">
                                {availableSlots.map((slot) => {
                                  const isPast = Boolean(slot.isPast || (!slot.isBooked && isSlotTimePassed(date, slot.time)));
                                  const isBookedSlot = Boolean(slot.isBooked);
                                  const isDisabled = !slot.isAvailable || isPast || isBookedSlot;
                                  const isSelected = timeSlot === slot.time && !isDisabled;

                                  return (
                                    <button
                                      key={slot.time}
                                      type="button"
                                      disabled={isDisabled}
                                      onClick={() => {
                                        if (isDisabled) return;
                                        const nextSlot = timeSlot === slot.time ? '' : slot.time;
                                        selectedTimeSlotRef.current = nextSlot;
                                        setTimeSlot(nextSlot);
                                        setErrorMsg(null);
                                        setSlotDropdownOpen(false);
                                        slotButtonRef.current?.focus();
                                      }}
                                      className={`w-full min-h-[52px] px-3 py-2 text-left flex items-center justify-between transition-colors ${isSelected
                                        ? 'bg-[#79243b] font-semibold rounded-xl cursor-pointer'
                                        : isPast
                                          ? 'text-stone-400 opacity-45 cursor-not-allowed pointer-events-none select-none'
                                          : isBookedSlot
                                            ? 'text-rose-400 bg-rose-50/40 cursor-not-allowed'
                                            : !slot.isAvailable
                                              ? 'text-stone-400 opacity-50 cursor-not-allowed'
                                              : 'text-[#342923] cursor-pointer font-medium'
                                        }`}
                                    >
                                      <span className={`text-[16px] ${isSelected ? 'text-[#F5C252]' : ''}`}>
                                        {slot.time}
                                      </span>
                                      <span className={`text-[13px] flex items-center gap-1.5 ${isSelected ? 'text-[#F5C252]' : ''}`}>
                                        <span>
                                          {isBookedSlot
                                            ? t('Reserved', 'आरक्षित')
                                            : isPast
                                              ? t('Expired', 'समय समाप्त')
                                              : slot.isAvailable
                                                ? t('Available', 'उपलब्ध')
                                                : t('Reserved', 'आरक्षित')}
                                        </span>
                                        {isSelected && <Check className="w-4 h-4 text-[#F5C252]" />}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>,
                          document.body
                        )
                      ) : (
                      <div className="absolute left-0 right-0 bottom-full mb-1.5 z-50 bg-white border border-[#E9E1D5] rounded-xl shadow-xl max-h-60 overflow-y-auto py-1">
                        <button
                          type="button"
                          onClick={() => {
                            selectedTimeSlotRef.current = '';
                            setTimeSlot('');
                            setSlotDropdownOpen(false);
                          }}
                          className="w-full px-3.5 py-1.5 text-left text-[11px] text-stone-400 hover:bg-[#FAF7F2] hover:text-stone-600 cursor-pointer transition-colors"
                        >
                          -- {t('Select an Available Slot', 'उपलब्ध स्लॉट चुनें')} --
                        </button>
                        {availableSlots.map((slot) => {
                          const isPast = Boolean(slot.isPast || (!slot.isBooked && isSlotTimePassed(date, slot.time)));
                          const isBookedSlot = Boolean(slot.isBooked);
                          const isDisabled = !slot.isAvailable || isPast || isBookedSlot;
                          const isSelected = timeSlot === slot.time && !isDisabled;


    return (
                            <button
                              key={slot.time}
                              type="button"
                              disabled={isDisabled}
                              onClick={() => {
                                if (isDisabled) return;
                                const nextSlot = timeSlot === slot.time ? '' : slot.time;
                                selectedTimeSlotRef.current = nextSlot;
                                setTimeSlot(nextSlot);
                                setErrorMsg(null);
                                setSlotDropdownOpen(false);
                              }}
                              className={`group w-full px-3.5 py-2 text-left text-xs flex items-center justify-between transition-colors ${isSelected
                                ? 'bg-[#79243b] font-semibold cursor-pointer'
                                : isPast
                                  ? 'text-stone-400 opacity-45 blur-[0.9px] cursor-not-allowed pointer-events-none select-none'
                                  : isBookedSlot
                                    ? 'text-rose-400 bg-rose-50/40 cursor-not-allowed'
                                    : !slot.isAvailable
                                      ? 'text-stone-400 opacity-50 cursor-not-allowed'
                                      : 'text-[#342923] hover:bg-[#79243b] hover:text-[#F5C252] cursor-pointer font-medium'
                                }`}
                            >
                              <span className={isSelected ? 'text-[#F5C252]' : !isDisabled ? 'group-hover:text-[#F5C252]' : ''}>
                                {slot.time}
                              </span>
                              <span className={`text-[11px] ${isSelected ? 'text-[#F5C252]' : !isDisabled ? 'group-hover:text-[#F5C252]' : ''}`}>
                                {isBookedSlot
                                  ? t('Reserved', 'आरक्षित')
                                  : isPast
                                    ? t('Expired', 'समय समाप्त')
                                    : slot.isAvailable
                                      ? t('Available', 'उपलब्ध')
                                      : t('Reserved', 'आरक्षित')}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 6. LOGIN REQUIREMENT BANNER (IF UNAUTHENTICATED) */}
            {!isLoggedIn && (
              <div className="p-3 md:p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E9E1D5] flex flex-col sm:flex-row sm:items-center justify-between gap-2 md:gap-3 text-[13px] md:text-xs text-[#76675E]">
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-[#C39A52] shrink-0" />
                  <span>
                    {t(
                      'Sign-in is required to confirm and safely reserve your consultation session.',
                      'परामर्श सत्र की पुष्टि एवं आरक्षण हेतु कृपया साइन इन करें।'
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="text-[#8C263B] font-semibold hover:underline shrink-0 text-left sm:text-right cursor-pointer min-h-[44px] md:min-h-0 flex items-center"
                >
                  {t('Sign In to Account →', 'साइन इन करें →')}
                </button>
              </div>
            )}

            {/* 7. REVIEW & CONFIRM BUTTON */}
            <div className="pt-4 md:pt-2">
              <button
                type="submit"
                disabled={loading || isDateBlocked || !timeSlot || loadingSlots}
                className={`shine shine-lg w-full h-[52px] rounded-xl bg-[#79243b] md:hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] md:hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] md:hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-[15px] md:text-sm transition-all flex items-center justify-center gap-2 cursor-pointer ${loading ? 'shine--loading' : ''}`}
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-[#F5C252]" />
                    <span className="text-shiny-gold font-bold">{t('Reserving Slot...', 'स्लॉट आरक्षित किया जा रहा है...')}</span>
                  </>
                ) : (
                  <span className="text-shiny-gold font-bold">
                    {t('Review & Confirm Booking Details →', 'बुकिंग विवरण जांचें एवं पुष्टि करें →')}
                  </span>
                )}
              </button>
            </div>

          </div>
        </form>
      </main>

      {/* Auth Modal for unauthenticated users */}
      {authModalOpen && (
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onLoginSuccess={(userData) => {
            if (userData) {
              setAccountUser(userData);
              setIsLoggedIn(true);
              if (!isBookingForSomeoneElse) {
                if (userData.name) setName(userData.name);
                if (userData.phone) setPhone(userData.phone);
              }
            }
            setAuthModalOpen(false);
          }}
          initialMode="login"
        />
      )}

      <Footer />
    </div>
  );
}

export default function AppointmentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F9F6EF] flex items-center justify-center">
          <RefreshCw className="w-8 h-8 animate-spin text-[#8C263B]" />
        </div>
      }
    >
      <AppointmentContent />
    </Suspense>
  );
}
