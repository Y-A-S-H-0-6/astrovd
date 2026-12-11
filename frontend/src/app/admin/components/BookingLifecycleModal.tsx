import React, { useState, useEffect, useCallback } from 'react';
import { formatGoogleMeetLink } from '../../../data/servicesData';
import { useScrollLock } from '../../../lib/scrollLock';
import { getAuthToken } from '../../../lib/auth';
import { useSocketEvent } from '../../../context/SocketContext';
import {
  Calendar,
  Clock,
  User as UserIcon,
  Phone,
  Mail,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  Video,
  Copy,
  Check,
  CreditCard,
  Wallet,
  Settings,
  Trash2,
  ExternalLink,
  CalendarCheck,
  ShieldCheck,
  HeartHandshake,
  MessageSquare,
  Sparkles,
  Link as LinkIcon,
} from 'lucide-react';

interface BookingLifecycleModalProps {
  activeBooking: any | null;
  statusNotes: string;
  setStatusNotes: (s: string) => void;
  statusError: string | null;
  updatingStatus: boolean;
  onTransitionStatus: (
    status: string,
    extras?: { suggestionNotes?: string; recommendedMantra?: string }
  ) => void;
  onClose: () => void;
  onDeleteBooking?: (booking: any) => void;
  onRescheduleBooking?: (bookingId: string, date: string, time: string, reason?: string) => Promise<void>;
  onUpdateMeetLink?: (bookingId: string, meetLink: string) => Promise<void>;
  onVerifyPayment?: (bookingId: string, transactionReference: string, paymentMethod: string, notes?: string) => Promise<void>;
}

export default function BookingLifecycleModal({
  activeBooking,
  statusNotes,
  setStatusNotes,
  statusError,
  updatingStatus,
  onTransitionStatus,
  onClose,
  onDeleteBooking,
  onRescheduleBooking,
  onUpdateMeetLink,
  onVerifyPayment,
}: BookingLifecycleModalProps) {
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Reschedule Sub-form State
  const [showReschedule, setShowReschedule] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('10:00 AM');
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const [dateSlots, setDateSlots] = useState<
    Array<{
      id: string;
      startTime: string;
      durationMinutes?: number;
      isPublished: boolean;
      isBooked: boolean;
      booking?: { id?: string } | null;
    }>
  >([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [isDateBlocked, setIsDateBlocked] = useState(false);
  const [blockedReason, setBlockedReason] = useState<string | null>(null);

  const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');

  const fetchSlotsForRescheduleDate = useCallback(
    async (targetDate: string) => {
      if (!targetDate) {
        setDateSlots([]);
        setIsDateBlocked(false);
        setBlockedReason(null);
        return;
      }
      setLoadingSlots(true);
      try {
        const token = getAuthToken();
        const res = await fetch(`${backendUrl}/api/admin/availability?date=${encodeURIComponent(targetDate)}`, {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          cache: 'no-store',
        });
        if (res.ok) {
          const data = await res.json();
          const slotsList = Array.isArray(data.slots) ? data.slots : [];
          setDateSlots(slotsList);
          setIsDateBlocked(Boolean(data.isBlocked));
          setBlockedReason(data.blockedReason || null);

          if (slotsList.length > 0) {
            setRescheduleTime((prev) => {
              const hasPrev = slotsList.some((s: any) => s.startTime === prev);
              if (hasPrev) return prev;
              const firstAvailable = slotsList.find(
                (s: any) => s.isPublished && (!s.isBooked || s.booking?.id === activeBooking?.id),
              );
              return firstAvailable ? firstAvailable.startTime : slotsList[0].startTime;
            });
          }
        }
      } catch {
        // Keep previous slots if network fails transiently
      } finally {
        setLoadingSlots(false);
      }
    },
    [backendUrl, activeBooking?.id],
  );

  useEffect(() => {
    if (activeBooking && showReschedule && rescheduleDate) {
      fetchSlotsForRescheduleDate(rescheduleDate);
    }
  }, [activeBooking, showReschedule, rescheduleDate, fetchSlotsForRescheduleDate]);

  useSocketEvent('slots:changed', (payload: any) => {
    if (activeBooking && showReschedule && rescheduleDate && (!payload?.date || payload.date === rescheduleDate)) {
      fetchSlotsForRescheduleDate(rescheduleDate);
    }
  });

  // Meeting Link Sub-form State
  const [showMeetLinkEdit, setShowMeetLinkEdit] = useState(false);
  const [customMeetLink, setCustomMeetLink] = useState('');
  const [universalMeetLink, setUniversalMeetLink] = useState('');
  const [customLinkToggle, setCustomLinkToggle] = useState(false);
  const [meetLinkLoading, setMeetLinkLoading] = useState(false);
  const [meetLinkError, setMeetLinkError] = useState<string | null>(null);

  // Guruji Suggestion & Recommended Mantra State
  const [suggestionNotes, setSuggestionNotes] = useState('');
  const [recommendedMantra, setRecommendedMantra] = useState('');

  useEffect(() => {
    setSuggestionNotes(activeBooking?.gurujiSuggestion || '');
    setRecommendedMantra(activeBooking?.recommendedMantra || '');
  }, [activeBooking?.id, activeBooking?.gurujiSuggestion, activeBooking?.recommendedMantra]);

  // Payment Verification Sub-form State
  const [showVerifyPayment, setShowVerifyPayment] = useState(false);
  const [txnRef, setTxnRef] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'NET_BANKING' | 'GATEWAY' | 'OFFLINE_VERIFIED'>('UPI');
  const [verifyNotes, setVerifyNotes] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  // Lock body scroll and prevent background scroll chaining
  useScrollLock(Boolean(activeBooking));

  useEffect(() => {
    if (!activeBooking) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeBooking, onClose]);

  useEffect(() => {
    if (!activeBooking) return;
    const token = getAuthToken();
    if (!token) return;
    const base = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3001';
    fetch(`${base}/api/admin/availability/meeting-link`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.meetLink) {
          const uni = String(data.meetLink).trim();
          setUniversalMeetLink(uni);
          const current = (activeBooking.meetLink || '').trim();
          setCustomLinkToggle(Boolean(current && current !== uni));
        }
      })
      .catch(() => {});
  }, [activeBooking?.id, activeBooking?.meetLink]);

  useEffect(() => {
    if (activeBooking) {
      const raw = (activeBooking.meetLink || '').trim();
      const validLink = raw && raw.startsWith('http') ? raw : formatGoogleMeetLink(raw || activeBooking.id);
      setCustomMeetLink(validLink);
      setRescheduleDate(activeBooking.scheduledDate || '');
      setRescheduleTime(activeBooking.scheduledTime || '10:00 AM');
      setShowReschedule(false);
      setShowMeetLinkEdit(false);
      setShowVerifyPayment(false);
      setRescheduleError(null);
      setMeetLinkError(null);
      setVerifyError(null);
      setCopiedText(null);
    }
  }, [activeBooking]);

  if (!activeBooking) return null;

  const handleCopy = (text: string) => {
    if (!text) return;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
    } else {
      try {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      } catch (err) {}
    }
    setCopiedText(text);
    setTimeout(() => setCopiedText((prev) => (prev === text ? null : prev)), 2000);
  };

  const formatRupee = (val: number | string | undefined) => {
    const num = typeof val === 'number' ? val : Number(String(val || 0).replace(/[^0-9.]/g, '')) || 0;
    return `₹${num.toLocaleString('en-IN')}`;
  };

  const bookingId = String(activeBooking.id || '');
  const bookingRef =
    activeBooking.bookingRef ||
    activeBooking.bookingReference ||
    (activeBooking.id ? `#BKG-${activeBooking.id.slice(0, 8).toUpperCase()}` : '#BKG-N/A');

  const custName = activeBooking.customerName || activeBooking.customer?.name || activeBooking.user?.name || 'Devotee';
  const custPhone =
    activeBooking.customerPhone ||
    activeBooking.contactPhone ||
    activeBooking.customer?.phone ||
    activeBooking.user?.phone ||
    '+91 98765 43210';
  const custEmail = activeBooking.customer?.email || activeBooking.user?.email || 'devotee@astrovd.com';
  const isForSomeoneElse = Boolean(activeBooking.isBookingForSomeoneElse || activeBooking.customer?.isBookingForSomeoneElse);
  const accountOwner = activeBooking.customer?.accountOwnerName || activeBooking.user?.name;
  const guideName = activeBooking.astrologer?.name || 'Dr. Pandit Vishal Dubey';

  const rawMeet = activeBooking.meetLink || customMeetLink || '';
  const meetUrl = rawMeet && rawMeet.startsWith('http') ? rawMeet : formatGoogleMeetLink(rawMeet || activeBooking.id);
  const isTerminalState =
    activeBooking.status === 'COMPLETED' || activeBooking.status === 'CANCELLED' || activeBooking.status === 'REJECTED';

  // Payment details extraction
  const rawNotes = String(activeBooking.notes || '').trim();
  const isVerifiedManual = rawNotes.includes('Payment Verified:') || activeBooking.payment?.isVerifiedManual;
  const hasRefund = rawNotes.includes('REFUND_BOOKING_') || activeBooking.payment?.hasRefund;
  const seekerIdx = rawNotes.search(/Seeker Notes:\s*/i);
  const isAutoMetadataOnly =
    /^(Service:|Mode:|Customer:|Contact:|Extension Rate:)/i.test(rawNotes) && seekerIdx === -1;
  let genuineRemark = '';
  if (seekerIdx !== -1) {
    genuineRemark = rawNotes
      .slice(seekerIdx)
      .replace(/^Seeker Notes:\s*/i, '')
      .replace(/\s*\|\s*(?:MeetLink|Payment Verified|REFUND_BOOKING_[^|]*):?.*$/i, '')
      .trim();
  } else if (!isAutoMetadataOnly) {
    genuineRemark = rawNotes;
  }
  const remarkParts = genuineRemark
    ? genuineRemark
        .split('|')
        .map((p) => p.trim())
        .filter(Boolean)
    : [];

  const reservedDate = activeBooking.createdAt
    ? new Date(activeBooking.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Nov 18, 2026';

  const formattedScheduledDate = activeBooking.scheduledDate
    ? new Date(activeBooking.scheduledDate).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Mon, Nov 23, 2026';

  const isPendingPay = activeBooking.status === 'PENDING_PAYMENT' || activeBooking.status === 'PENDING';
  const isConcludedUnpaid = (activeBooking.status === 'CANCELLED' || activeBooking.status === 'REJECTED') && !hasRefund;
  const isRefunded = (activeBooking.status === 'CANCELLED' || activeBooking.status === 'REJECTED') && hasRefund;
  const isPaid = !isPendingPay && !isConcludedUnpaid;

  const paymentStatusLabel = isPendingPay
    ? 'Unpaid'
    : isRefunded
    ? 'Refunded'
    : isConcludedUnpaid
    ? 'Unpaid'
    : 'Paid';

  const totalDakshina =
    activeBooking.totalCost ??
    activeBooking.price ??
    activeBooking.totalAmount ??
    2100;

  const paymentMethodText = isVerifiedManual
    ? 'Verified Offline / UPI'
    : activeBooking.paymentMethod === 'WALLET'
    ? 'Spiritual Wallet'
    : activeBooking.paymentMethod === 'UPI' || activeBooking.paymentMethod === 'upi'
    ? 'Official UPI Checkout'
    : 'Demo Online Payment';

  // Compute stage count and title matching reference
  const getStageCountLabel = (status: string) => {
    const s = (status || '').toUpperCase();
    switch (s) {
      case 'PENDING':
      case 'PENDING_PAYMENT':
        return 'Stage 1/4: Booking Received';
      case 'CONFIRMED':
      case 'APPROVED':
        return 'Stage 2/4: Confirmed & Scheduled';
      case 'IN_PROGRESS':
      case 'IN_SESSION':
        return 'Stage 3/4: Session In Progress';
      case 'COMPLETED':
        return 'Stage 4/4: Consultation Completed';
      case 'CANCELLED':
      case 'REJECTED':
        return 'Consultation Cancelled';
      default:
        return 'Stage 2/4: Confirmed & Scheduled';
    }
  };

  const getStatusDisplayBadge = (status: string) => {
    const s = (status || '').toUpperCase();
    if (s === 'CONFIRMED' || s === 'APPROVED') {
      return { text: 'Confirmed', bg: 'bg-[#E4F4EC]', textCol: 'text-[#23815B]', dot: 'bg-[#23815B]', border: 'border-[#CDE8D5]' };
    }
    if (s === 'COMPLETED') {
      return { text: 'Completed', bg: 'bg-[#E4F4EC]', textCol: 'text-[#23815B]', dot: 'bg-[#23815B]', border: 'border-[#CDE8D5]' };
    }
    if (s === 'CANCELLED' || s === 'REJECTED') {
      return { text: s === 'REJECTED' ? 'Rejected' : 'Cancelled', bg: 'bg-[#FEE2E2]', textCol: 'text-[#B91C1C]', dot: 'bg-[#B91C1C]', border: 'border-[#FECACA]' };
    }
    return { text: 'Pending Payment', bg: 'bg-[#FFF1E7]', textCol: 'text-[#B54708]', dot: 'bg-[#B54708]', border: 'border-[#F4C9AF]' };
  };

  const statusBadge = getStatusDisplayBadge(activeBooking.status);

  // Handler: Reschedule Booking
  const handleSaveReschedule = async () => {
    if (!onRescheduleBooking) return;
    setRescheduleError(null);
    if (!rescheduleDate) {
      setRescheduleError('Please select a valid target date (YYYY-MM-DD).');
      return;
    }
    setRescheduleLoading(true);
    try {
      await onRescheduleBooking(activeBooking.id, rescheduleDate, rescheduleTime, rescheduleReason.trim());
      setShowReschedule(false);
    } catch (err: any) {
      setRescheduleError(err?.message || 'Failed to reschedule booking.');
    } finally {
      setRescheduleLoading(false);
    }
  };

  // Handler: Update Meeting Link
  const handleSaveMeetLink = async () => {
    if (!onUpdateMeetLink) return;
    setMeetLinkError(null);
    let url = customMeetLink.trim();
    if (!url) {
      setMeetLinkError('Meeting link URL cannot be empty.');
      return;
    }
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      if (/^[a-z]{3}-[a-z]{4}-[a-z]{3}$/i.test(url)) {
        url = 'https://meet.google.com/' + url;
      } else {
        url = 'https://' + url;
      }
    }
    setMeetLinkLoading(true);
    try {
      await onUpdateMeetLink(activeBooking.id, url);
      setShowMeetLinkEdit(false);
    } catch (err: any) {
      setMeetLinkError(err?.message || 'Invalid meeting URL. Please provide a valid meeting link.');
    } finally {
      setMeetLinkLoading(false);
    }
  };

  // Handler: Verify Payment
  const handleSavePaymentVerification = async () => {
    if (!onVerifyPayment) return;
    setVerifyError(null);
    if (!txnRef.trim()) {
      setVerifyError('Transaction reference / bank proof ID is required.');
      return;
    }
    setVerifyLoading(true);
    try {
      await onVerifyPayment(activeBooking.id, txnRef.trim(), paymentMethod, verifyNotes.trim());
      setShowVerifyPayment(false);
    } catch (err: any) {
      setVerifyError(err?.message || 'Failed to verify payment proof.');
    } finally {
      setVerifyLoading(false);
    }
  };

  return (
    <div
      data-lenis-prevent="true"
      onWheel={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto overscroll-contain modal-backdrop-contain animate-fadeIn font-['Manrope',sans-serif]"
    >
      {/* Modal Dialog Container - Matching exact ivory rounded luxury shell from reference */}
      <div className="relative w-full max-w-4xl max-h-[calc(100dvh-24px)] flex flex-col rounded-3xl bg-[#FAF8F5] border border-[#E7E2E0] shadow-2xl overflow-hidden text-[#29252A]">
        
        {/* 1. Header - Deep Burgundy Bar with White Semibold Title, Ref ID, Placed/Scheduled Date & Close Button */}
        <div className="px-5 sm:px-6 py-4 bg-[#64143B] text-white flex items-center justify-between shrink-0 shadow-xs">
          <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 text-white flex items-center justify-center shrink-0">
              <CalendarCheck className="w-5 h-5 text-white stroke-[1.75]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[20px] sm:text-[22px] font-semibold text-white tracking-tight leading-tight truncate">
                Consultation Lifecycle &amp; Details
              </h2>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[13px] text-white/90 font-mono tracking-wide">Ref: {bookingRef}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(bookingRef)}
                  className="text-white/80 hover:text-white transition-colors cursor-pointer p-0.5"
                  title="Copy Booking Reference"
                >
                  {copiedText === bookingRef ? (
                    <Check className="w-3.5 h-3.5 text-emerald-300 stroke-[2.5]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 stroke-[1.75]" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <div className="flex items-center gap-1.5 text-xs sm:text-[13px] text-white/90 font-medium">
              <Calendar className="w-3.5 h-3.5 text-white/80 stroke-[1.75]" />
              <span>Reserved {reservedDate}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              title="Close modal (Esc)"
              aria-label="Close"
            >
              <X className="w-4 h-4 stroke-[2]" />
            </button>
          </div>
        </div>

        {/* Modal Body - Arranged in exact 6-section order with warm gray borders (#E7E2E0) & soft spacing */}
        <div
          data-lenis-prevent="true"
          className="p-3.5 sm:p-5 overflow-y-auto overscroll-contain modal-scroll-container space-y-3 flex-1"
        >
          {/* Submission / Status Error Banner */}
          {statusError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2 shadow-2xs">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{statusError}</span>
            </div>
          )}

          {/* 2. Three Summary Cards: Final Dakshina, Payment Status, Session Mode */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Card 1: Final Dakshina */}
            <div className="p-3 sm:p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-[#FAF0EB] border border-[#F5DDD2] text-[#C65A32] flex items-center justify-center shrink-0">
                <Wallet className="w-4 h-4 stroke-[1.75]" />
              </div>
              <div className="min-w-0">
                <span className="text-[12px] sm:text-[13px] font-normal text-[#77727A] block leading-tight">
                  Final Dakshina
                </span>
                <span className="text-[18px] sm:text-[20px] font-semibold text-[#64143B] tracking-tight block truncate leading-tight mt-0.5">
                  {formatRupee(totalDakshina)}
                </span>
              </div>
            </div>

            {/* Card 2: Payment Status */}
            <div className="p-3 sm:p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-[#FAF0EB] border border-[#F5DDD2] text-[#C65A32] flex items-center justify-center shrink-0">
                <CreditCard className="w-4 h-4 stroke-[1.75]" />
              </div>
              <div className="min-w-0">
                <span className="text-[12px] sm:text-[13px] font-normal text-[#77727A] block leading-tight">
                  Payment Status
                </span>
                <span className="text-[15px] sm:text-[16px] font-semibold text-[#29252A] flex items-center gap-1.5 truncate leading-tight mt-0.5">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isPaid ? 'bg-[#23815B]' : 'bg-[#C65A32]'
                    }`}
                  />
                  <span>{paymentStatusLabel}</span>
                </span>
              </div>
            </div>

            {/* Card 3: Session Mode */}
            <div className="p-3 sm:p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-[#FAF0EB] border border-[#F5DDD2] text-[#C65A32] flex items-center justify-center shrink-0">
                <Video className="w-4 h-4 stroke-[1.75]" />
              </div>
              <div className="min-w-0">
                <span className="text-[12px] sm:text-[13px] font-normal text-[#77727A] block leading-tight">
                  Session Mode
                </span>
                <span className="text-[15px] sm:text-[16px] font-semibold text-[#29252A] block truncate leading-tight mt-0.5">
                  {activeBooking.durationMinutes || 30} mins Video
                </span>
              </div>
            </div>
          </div>

          {/* 3. One Horizontal Row: Dakshina, Platform Fee, Payment Method */}
          <div className="py-3 px-4 sm:px-6 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 sm:divide-x sm:divide-[#E7E2E0]">
            {/* Subtotal / Offering */}
            <div className="text-left sm:pr-4">
              <span className="text-[12px] font-normal text-[#77727A] block">Dakshina Offering</span>
              <span className="text-[17px] sm:text-[18px] font-semibold text-[#64143B] tracking-tight block mt-0.5">
                {formatRupee(totalDakshina)}
              </span>
            </div>

            {/* Platform & Sanctum Fee */}
            <div className="text-left sm:px-4">
              <div className="flex items-center gap-1.5 text-[12px] font-normal text-[#77727A]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#23815B] stroke-[1.75] shrink-0" />
                <span>Platform &amp; Sanctum Fee</span>
              </div>
              <span className="text-[15px] sm:text-[16px] font-semibold text-[#23815B] block mt-0.5">
                FREE
              </span>
            </div>

            {/* Payment Method */}
            <div className="text-left sm:pl-4">
              <div className="flex items-center gap-1.5 text-[12px] font-normal text-[#77727A]">
                <CreditCard className="w-3.5 h-3.5 text-[#77727A] stroke-[1.75] shrink-0" />
                <span>Payment Method</span>
              </div>
              <span className="text-[15px] sm:text-[16px] font-semibold text-[#29252A] block mt-0.5 truncate">
                {paymentMethodText}
              </span>
            </div>
          </div>

          {/* 4. Customer & Attendee Information (Customer details on Left, Spiritual Guide & Sanctum Room on Right) */}
          <div className="p-4 sm:p-4.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E7E2E0]/70">
              <div className="flex items-center gap-1.5">
                <UserIcon className="w-3.5 h-3.5 text-[#C65A32] stroke-[2] shrink-0" />
                <span className="text-[11px] sm:text-[12px] font-semibold text-[#64143B] uppercase tracking-wider">
                  CUSTOMER &amp; ATTENDEE INFORMATION
                </span>
              </div>
              {isForSomeoneElse && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FAF0EB] text-[#C65A32] border border-[#F5DDD2] inline-flex items-center gap-1">
                  <HeartHandshake className="w-3 h-3 text-[#C65A32]" />
                  <span>Proxy Booking</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:divide-x sm:divide-[#E7E2E0]">
              {/* Left Side: Customer Details */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#FAF0EB] border border-[#F5DDD2] text-[#C65A32] font-semibold text-sm flex items-center justify-center shrink-0">
                    {(custName || 'D').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[15px] sm:text-[16px] font-semibold text-[#29252A] leading-tight truncate">
                      {custName}
                    </p>
                    <span className="text-[11px] text-[#77727A] font-normal block mt-0.5">
                      {isForSomeoneElse && accountOwner ? `Booked by ${accountOwner}` : 'Verified Seeker'}
                    </span>
                  </div>
                </div>

                <div className="space-y-1 pl-12">
                  <p className="text-[#77727A] flex items-center gap-1.5 text-[12px]">
                    <Mail className="w-3.5 h-3.5 text-[#77727A] stroke-[1.75] shrink-0" />
                    <span className="truncate">{custEmail}</span>
                  </p>
                  <p className="text-[#77727A] flex items-center gap-1.5 text-[12px]">
                    <Phone className="w-3.5 h-3.5 text-[#77727A] stroke-[1.75] shrink-0" />
                    <span>{custPhone}</span>
                  </p>
                </div>
              </div>

              {/* Right Side: Spiritual Guide & Sanctum Room */}
              <div className="sm:pl-4 space-y-2">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px] sm:text-[12px] font-semibold text-[#64143B] uppercase tracking-wider">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#C65A32] stroke-[2] shrink-0" />
                      <span>SPIRITUAL GUIDE &amp; SANCTUM ROOM</span>
                    </div>

                    {!isTerminalState && onUpdateMeetLink && (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={customLinkToggle}
                        disabled={meetLinkLoading}
                        onClick={async () => {
                          if (!customLinkToggle) {
                            setCustomLinkToggle(true);
                            setCustomMeetLink('');
                            setShowMeetLinkEdit(true);
                            setMeetLinkError(null);
                          } else {
                            setCustomLinkToggle(false);
                            setShowMeetLinkEdit(false);
                            setMeetLinkError(null);
                            const current = (activeBooking.meetLink || '').trim();
                            if (universalMeetLink && current !== universalMeetLink) {
                              setMeetLinkLoading(true);
                              try {
                                await onUpdateMeetLink(activeBooking.id, universalMeetLink);
                              } catch {
                                // ignore
                              } finally {
                                setMeetLinkLoading(false);
                              }
                            }
                          }
                        }}
                        title={
                          customLinkToggle
                            ? 'Switch back to universal meeting link'
                            : 'Set a custom meeting link for this consultation only'
                        }
                        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-stone-600 hover:text-stone-900 cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        <span>{customLinkToggle ? 'Custom' : 'Custom Link'}</span>
                        <span
                          className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                            customLinkToggle ? 'bg-[#0F766E]' : 'bg-stone-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-2xs transition-transform ${
                              customLinkToggle ? 'translate-x-3.5' : 'translate-x-0.5'
                            }`}
                          />
                        </span>
                      </button>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <p className="text-[14px] sm:text-[15px] font-semibold text-[#29252A] leading-tight">
                      {guideName}
                    </p>
                    <span className="text-[11px] text-[#77727A]">• Senior Vedic Astrologer</span>
                  </div>
                </div>

                {/* Google Meet / Video Sanctum Room Link */}
                {!showMeetLinkEdit && (
                  <div className="p-2 sm:p-2.5 rounded-xl bg-[#FAF9F7] border border-[#E7E2E0] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 shadow-2xs">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="w-7 h-7 rounded-lg bg-[#FFFDF9] border border-[#E7E2E0] text-[#23815B] flex items-center justify-center shrink-0">
                        <Video className="w-3.5 h-3.5 stroke-[1.75]" />
                      </div>
                      <span className="text-[12px] font-medium text-[#29252A] truncate" title={meetUrl}>
                        {meetUrl}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={meetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1 rounded-lg bg-[#23815B] hover:bg-[#1C6849] text-white font-semibold text-[11px] sm:text-[12px] flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
                      >
                        <ExternalLink className="w-3 h-3 stroke-[2]" />
                        <span>Join Room</span>
                      </a>
                    </div>
                  </div>
                )}

                {/* Meeting Link Edit Sub-panel */}
                {showMeetLinkEdit && (
                  <div className="p-2.5 rounded-xl bg-[#FAF0EB] border border-[#F5DDD2] space-y-2 animate-fadeIn">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold text-[#64143B] flex items-center gap-1.5">
                        <Video className="w-3.5 h-3.5 text-[#C65A32]" />
                        <span>Update Consultation Room Link</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMeetLinkEdit(false);
                          const current = (activeBooking.meetLink || '').trim();
                          if (!universalMeetLink || current === universalMeetLink) {
                            setCustomLinkToggle(false);
                          }
                        }}
                        className="text-[#77727A] hover:text-[#64143B] p-0.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {meetLinkError && (
                      <div className="p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-center gap-1.5">
                        <AlertCircle className="w-3 h-3 shrink-0 text-rose-600" />
                        <span>{meetLinkError}</span>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={customMeetLink}
                        onChange={(e) => setCustomMeetLink(e.target.value)}
                        placeholder="Enter new meeting link for this session..."
                        className="flex-1 px-3 py-1.5 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] shadow-2xs"
                      />
                      <button
                        type="button"
                        disabled={meetLinkLoading}
                        onClick={handleSaveMeetLink}
                        className="px-3 py-1.5 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white font-semibold text-xs flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50 transition-all shadow-2xs"
                      >
                        {meetLinkLoading ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3 stroke-[2.5]" />}
                        <span>Save URL</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 5. Booked Spiritual Service Card (Product Card equivalent from reference) */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs space-y-2">
            <div className="flex items-center justify-between pb-2 border-b border-[#E7E2E0]/70">
              <div className="flex items-center gap-1.5">
                <CalendarCheck className="w-3.5 h-3.5 text-[#C65A32] stroke-[2] shrink-0" />
                <span className="text-[14px] sm:text-[15px] font-semibold text-[#64143B]">
                  Booked Spiritual Service
                </span>
              </div>
              {!isTerminalState && onRescheduleBooking && (
                <button
                  type="button"
                  onClick={() => setShowReschedule(!showReschedule)}
                  className="px-2.5 py-1 rounded-xl bg-[#FAF8F6] border border-[#E7E2E0] text-[#64143B] text-[11px] sm:text-xs font-semibold hover:bg-[#FAF0EB] hover:border-[#F5DDD2] transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Calendar className="w-3 h-3 text-[#C65A32]" />
                  <span>{showReschedule ? 'Cancel Reschedule' : 'Reschedule Slot'}</span>
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-[#FAF8F6] border border-transparent hover:border-[#E7E2E0] transition-colors">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-[#FAF0EB] border border-[#F5DDD2] flex items-center justify-center shrink-0 shadow-2xs text-[#C65A32]">
                  <Sparkles className="w-5 h-5 stroke-[1.75]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] sm:text-[15px] font-semibold text-[#29252A] truncate leading-tight">
                    {activeBooking.serviceTitle || activeBooking.serviceType || 'Vedic Astrology Consultation'}
                  </p>
                  <p className="text-[11px] text-[#77727A] truncate mt-0.5">
                    1-on-1 Sanctum • {formattedScheduledDate} at {activeBooking.scheduledTime || '10:00 AM'} IST
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <span className="text-[13px] text-[#77727A] font-medium">
                  {activeBooking.durationMinutes || 30} mins
                </span>
                <span className="text-[16px] sm:text-[17px] font-semibold text-[#64143B] tracking-tight">
                  {formatRupee(totalDakshina)}
                </span>
              </div>
            </div>

            {/* Reschedule Interactive Sub-panel */}
            {showReschedule && (
              <div className="mt-2 p-3 rounded-xl bg-[#FAF0EB] border border-[#F5DDD2] space-y-2.5 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-[#64143B] flex items-center gap-1.5">
                    <CalendarCheck className="w-4 h-4 text-[#C65A32]" />
                    <span>Reschedule Consultation Slot</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowReschedule(false)}
                    className="text-[#77727A] hover:text-[#64143B] p-0.5 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {rescheduleError && (
                  <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
                    <span>{rescheduleError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-[11px] font-semibold text-[#77727A] block mb-1">
                      New Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={rescheduleDate}
                      onChange={(e) => setRescheduleDate(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs font-medium text-[#29252A] focus:outline-none focus:border-[#64143B] shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-[#77727A] block mb-1">
                      New Time Slot * {loadingSlots ? '(Loading...)' : ''}
                    </label>
                    {isDateBlocked ? (
                      <div className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-[11px] font-semibold text-rose-700">
                        Date blocked{blockedReason ? `: ${blockedReason}` : ''}
                      </div>
                    ) : (
                      <select
                        value={rescheduleTime}
                        onChange={(e) => setRescheduleTime(e.target.value)}
                        disabled={loadingSlots}
                        className="w-full px-3 py-1.5 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs font-medium text-[#29252A] focus:outline-none focus:border-[#64143B] shadow-2xs disabled:opacity-60"
                      >
                        {dateSlots.length > 0 ? (
                          dateSlots.map((slot) => {
                            const isBookedByOther = slot.isBooked && slot.booking?.id !== activeBooking?.id;
                            const statusSuffix = isBookedByOther
                              ? ' (Booked)'
                              : !slot.isPublished
                                ? ' (Unpublished)'
                                : '';
                            return (
                              <option
                                key={slot.id}
                                value={slot.startTime}
                                disabled={isBookedByOther}
                              >
                                {slot.startTime} IST{statusSuffix}
                              </option>
                            );
                          })
                        ) : (
                          <>
                            <option value="10:00 AM">10:00 AM IST</option>
                            <option value="11:00 AM">11:00 AM IST</option>
                            <option value="12:00 PM">12:00 PM IST</option>
                            <option value="02:00 PM">02:00 PM IST</option>
                            <option value="03:00 PM">03:00 PM IST</option>
                            <option value="04:00 PM">04:00 PM IST</option>
                            <option value="05:00 PM">05:00 PM IST</option>
                          </>
                        )}
                      </select>
                    )}
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-[#77727A] block mb-1">
                      Reschedule Reason
                    </label>
                    <input
                      type="text"
                      value={rescheduleReason}
                      onChange={(e) => setRescheduleReason(e.target.value)}
                      placeholder="e.g. Devotee requested alternate time"
                      className="w-full px-3 py-1.5 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] shadow-2xs"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    disabled={rescheduleLoading}
                    onClick={handleSaveReschedule}
                    className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white font-semibold text-xs sm:text-[13px] shadow-xs flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {rescheduleLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5 text-emerald-200" />}
                    <span>Confirm Slot Move</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Customer Remarks & Birth Details Strip if present */}
          {remarkParts.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-[#FAF0EB] border border-[#F5DDD2] flex items-start gap-2.5 shadow-2xs">
              <div className="w-7 h-7 rounded-lg bg-[#FFFDF9] border border-[#F5DDD2] text-[#C65A32] flex items-center justify-center shrink-0 mt-0.5">
                <MessageSquare className="w-3.5 h-3.5 stroke-[1.75]" />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <span className="text-[11px] font-bold text-[#C65A32] uppercase tracking-wider block">
                  Customer Remarks / Birth Details &amp; Prayer Intent
                </span>
                <div className="flex flex-wrap gap-2">
                  {remarkParts.map((part, idx) => {
                    const colonIdx = part.indexOf(':');
                    if (colonIdx > 0 && colonIdx < 28) {
                      const label = part.slice(0, colonIdx).trim();
                      const val = part.slice(colonIdx + 1).trim();
                      return (
                        <div
                          key={idx}
                          className="px-2.5 py-1 rounded-lg bg-[#FFFDF9] border border-[#F0D4C6] text-xs text-[#29252A] shadow-2xs"
                        >
                          <span className="font-semibold text-[#64143B]">{label}:</span>{' '}
                          <span className="font-medium">{val}</span>
                        </div>
                      );
                    }
                    return (
                      <div
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-[#FFFDF9] border border-[#F0D4C6] text-xs text-[#29252A] font-medium shadow-2xs"
                      >
                        {part}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 6. Lifecycle Stage, Current Status, Stage Count, Remarks Field & Action Buttons */}
          <div className="p-4 sm:p-4.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <Sparkles className="w-4 h-4 text-[#C65A32] stroke-[1.75]" />
                <span className="text-[14px] sm:text-[15px] font-semibold text-[#64143B]">
                  Suggestion
                </span>
              </div>
              <span className="text-[12px] font-normal text-[#77727A]">
                {getStageCountLabel(activeBooking.status)}
              </span>
            </div>

            {/* Offline Payment Proof Verification Sub-panel */}
            {showVerifyPayment && (
              <div className="p-3 rounded-xl bg-[#FAF0EB] border border-[#F5DDD2] space-y-2.5 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[#64143B] flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-[#C65A32]" />
                    <span>Verify Offline / UPI Payment Proof</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowVerifyPayment(false)}
                    className="text-[#77727A] hover:text-[#64143B] p-0.5 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {verifyError && (
                  <div className="p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
                    <span>{verifyError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-[10px] font-semibold text-[#77727A] block mb-1">
                      Bank Reference / UTR *
                    </label>
                    <input
                      type="text"
                      required
                      value={txnRef}
                      onChange={(e) => setTxnRef(e.target.value)}
                      placeholder="e.g. UPI_TXN_987216450123"
                      className="w-full px-3 py-1.5 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs font-mono font-medium text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-[#77727A] block mb-1">
                      Verified Method *
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as any)}
                      className="w-full px-3 py-1.5 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs font-medium text-[#29252A] focus:outline-none focus:border-[#64143B] shadow-2xs"
                    >
                      <option value="UPI">UPI Transfer</option>
                      <option value="NET_BANKING">Net Banking / IMPS</option>
                      <option value="GATEWAY">Payment Gateway</option>
                      <option value="OFFLINE_VERIFIED">Offline Bank Deposit</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-[#77727A] block mb-1">
                      Remarks / Note
                    </label>
                    <input
                      type="text"
                      value={verifyNotes}
                      onChange={(e) => setVerifyNotes(e.target.value)}
                      placeholder="Receipt verified with bank ledger"
                      className="w-full px-3 py-1.5 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] shadow-2xs"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    disabled={verifyLoading}
                    onClick={handleSavePaymentVerification}
                    className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white font-semibold text-xs sm:text-[13px] shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
                  >
                    {verifyLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5 text-emerald-200" />}
                    <span>Confirm Payment Proof</span>
                  </button>
                </div>
              </div>
            )}

            {/* Guruji Suggestion Input (Sent to devotee when Marked as Completed) */}
            {!isTerminalState && (
              <div className="space-y-3 pt-1">
                <div className="space-y-1">
                  <textarea
                    rows={3}
                    value={suggestionNotes}
                    onChange={(e) => setSuggestionNotes(e.target.value)}
                    placeholder={"Write key points discussed, remedies, or mantras (use new lines for multiple points)...\ne.g. Offer water to Sun every morning\nWear yellow on Thursdays"}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs leading-relaxed"
                  />
                </div>
              </div>
            )}

            {/* Display Saved Suggestions when Completed */}
            {activeBooking.status === 'COMPLETED' &&
              (activeBooking.gurujiSuggestion || activeBooking.recommendedMantra) && (
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E1D7] space-y-2 text-xs">
                  <div className="font-semibold text-[#5B0D15] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#C65A32]" />
                    <span>Saved Suggestion &amp; Mantra (Visible to Devotee)</span>
                  </div>
                  {activeBooking.gurujiSuggestion && (
                    <ul className="list-disc pl-4 space-y-1 text-[#29252A] leading-relaxed">
                      {String(activeBooking.gurujiSuggestion)
                        .split('\n')
                        .map((line: string) => line.trim())
                        .filter(Boolean)
                        .map((line: string, i: number) => (
                          <li key={i}>{line}</li>
                        ))}
                    </ul>
                  )}
                  {activeBooking.recommendedMantra && (
                    <div className="px-3 py-2 rounded-lg bg-white border border-[#E5DDD3] text-[#5B0D15] font-serif font-semibold">
                      Mantra: {activeBooking.recommendedMantra}
                    </div>
                  )}
                </div>
              )}

            {/* Action Buttons Row matching exact colors, buttons, and placement from reference */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
              {/* Left Action Buttons (Teal for Next Stage, Red for Cancel Booking, Verify Button) */}
              <div className="flex items-center gap-2.5 flex-wrap">
                {/* Stage 1: Pending -> Confirm & Mark as Paid */}
                {(activeBooking.status === 'PENDING' ||
                  activeBooking.status === 'PENDING_PAYMENT') && (
                  <>
                    <button
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => onTransitionStatus('CONFIRMED')}
                      className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] active:scale-[0.98] text-white font-semibold text-xs sm:text-[13px] shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
                    >
                      {updatingStatus ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5 stroke-[2]" />}
                      <span>Confirm Payment &amp; Slot</span>
                    </button>
                    <button
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => onTransitionStatus('CANCELLED')}
                      className="px-4 py-2 rounded-xl bg-[#BE123C] hover:bg-[#9F1239] active:scale-[0.98] text-white font-semibold text-xs sm:text-[13px] shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
                    >
                      <X className="w-3.5 h-3.5 stroke-[2]" />
                      <span>Reject / Cancel Booking</span>
                    </button>
                    {onVerifyPayment && (
                      <button
                        type="button"
                        onClick={() => setShowVerifyPayment(!showVerifyPayment)}
                        className="px-3 py-2 rounded-xl bg-[#FFFDF9] border border-[#E7E2E0] text-[#64143B] hover:bg-[#FAF8F6] text-xs sm:text-[13px] font-semibold transition-colors shadow-2xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5 text-[#C65A32]" />
                        <span>{showVerifyPayment ? 'Close Verification' : 'Verify Offline Proof'}</span>
                      </button>
                    )}
                  </>
                )}

                {/* Stage 2: Confirmed -> Complete Consultation */}
                {(activeBooking.status === 'CONFIRMED' || activeBooking.status === 'APPROVED') && (
                  <button
                    type="button"
                    disabled={updatingStatus}
                    onClick={() =>
                      onTransitionStatus('COMPLETED', {
                        suggestionNotes,
                        recommendedMantra,
                      })
                    }
                    className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] active:scale-[0.98] text-white font-semibold text-xs sm:text-[13px] shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
                  >
                    {updatingStatus ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5 stroke-[2]" />}
                    <span>Mark Consultation as Completed</span>
                  </button>
                )}

                {/* Terminal State: Completed */}
                {activeBooking.status === 'COMPLETED' && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#E4F4EC] text-[#23815B] text-xs font-semibold border border-[#CDE8D5]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#23815B] stroke-[2]" />
                    <span>Consultation Successfully Completed</span>
                  </span>
                )}

                {/* Terminal State: Cancelled / Rejected -> Allow Re-open */}
                {(activeBooking.status === 'CANCELLED' || activeBooking.status === 'REJECTED') && (
                  <>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#F3F1EF] text-[#77727A] text-xs font-semibold border border-[#E7E2E0]">
                      <X className="w-3.5 h-3.5 text-[#77727A] stroke-[2]" />
                      <span>Booking Cancelled</span>
                    </span>
                    <button
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => onTransitionStatus('PENDING')}
                      className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] active:scale-[0.98] text-white font-semibold text-xs sm:text-[13px] shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
                    >
                      {updatingStatus ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                      <span>Re-open Consultation</span>
                    </button>
                  </>
                )}
              </div>

              {/* Right Action Buttons */}
              <div className="flex items-center gap-2.5 shrink-0 sm:ml-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 rounded-xl bg-[#F3F1EF] hover:bg-[#EAE7E4] text-[#4A454D] text-xs sm:text-[13px] font-semibold border border-[#E7E2E0] shadow-2xs transition-all cursor-pointer active:scale-95"
                >
                  Close
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
