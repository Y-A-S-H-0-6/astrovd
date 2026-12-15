import React from 'react';
import {
  Search,
  Compass,
  Calendar,
  Phone,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Video,
  Copy,
  Check,
  Clock,
  User as UserIcon,
  HeartHandshake,
  Eye,
  MoreVertical,
  CheckCircle2,
  XCircle,
  Trash2,
} from 'lucide-react';
import { SERVICES_CATALOGUE, formatGoogleMeetLink } from '../../../data/servicesData';
import { getAuthToken } from '../../../lib/auth';

interface AdminBookingsTabProps {
  bookingSearch: string;
  setBookingSearch: (s: string) => void;
  handleBookingSearchSubmit: (e: React.FormEvent) => void;
  bookingStatusFilter: string;
  setBookingStatusFilter: (s: string) => void;
  bookingServiceFilter: string;
  setBookingServiceFilter: (s: string) => void;
  bookingDateFilter: string;
  setBookingDateFilter: (s: string) => void;
  bookingsList: any[];
  bookingsLoading: boolean;
  bookingTotalCount: number;
  bookingPage: number;
  bookingTotalPages: number;
  fetchBookingsList: (p: number) => void;
  onSelectBooking: (b: any) => void;
  onDeleteBooking?: (b: any) => void;
}

export default function AdminBookingsTab({
  bookingSearch,
  setBookingSearch,
  handleBookingSearchSubmit,
  bookingStatusFilter,
  setBookingStatusFilter,
  bookingServiceFilter,
  setBookingServiceFilter,
  bookingDateFilter,
  setBookingDateFilter,
  bookingsList,
  bookingsLoading,
  bookingTotalCount,
  bookingPage,
  bookingTotalPages,
  fetchBookingsList,
  onSelectBooking,
  onDeleteBooking,
}: AdminBookingsTabProps) {
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [activeMenuId, setActiveMenuId] = React.useState<string | null>(null);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveMenuId(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleQuickStatus = async (b: any, targetStatus: string) => {
    setActiveMenuId(null);

    const token = getAuthToken();
    if (!token) {
      onSelectBooking(b);
      return;
    }

    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001';
    try {
      const res = await fetch(`${backendUrl}/api/admin/bookings/${b.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: targetStatus }),
      });
      if (res.ok) {
        fetchBookingsList(bookingPage);
      } else {
        onSelectBooking(b);
      }
    } catch {
      onSelectBooking(b);
    }
  };

  const handleCopyId = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!id) return;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(id);
    } else {
      try {
        const textArea = document.createElement('textarea');
        textArea.value = id;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      } catch (err) {
        console.error('Fallback copy failed', err);
      }
    }
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 2000);
  };

  const formatAppointmentDate = (dateVal: string | Date | undefined) => {
    if (!dateVal) return 'Date TBD';
    try {
      const str = typeof dateVal === 'string' ? dateVal : dateVal.toISOString();
      const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (match) {
        const year = match[1];
        const monthIdx = parseInt(match[2], 10) - 1;
        const day = match[3];
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${day} ${monthNames[monthIdx] || 'Nov'} ${year}`;
      }
      const d = new Date(dateVal);
      if (isNaN(d.getTime())) return String(dateVal);
      const day = String(d.getDate()).padStart(2, '0');
      const month = d.toLocaleDateString('en-US', { month: 'short' });
      const year = d.getFullYear();
      return `${day} ${month} ${year}`;
    } catch {
      return String(dateVal);
    }
  };

  const formatCreatedDate = (dateVal: string | Date | undefined) => {
    if (!dateVal) return '';
    try {
      const d = new Date(dateVal);
      if (isNaN(d.getTime())) return String(dateVal);
      const day = String(d.getDate()).padStart(2, '0');
      const month = d.toLocaleDateString('en-US', { month: 'short' });
      const year = d.getFullYear();
      return `${day} ${month} ${year}`;
    } catch {
      return String(dateVal);
    }
  };

  return (
    <div className="font-admin space-y-4 text-stone-900 w-full min-w-0">
      {/* Header Section (matching Products & Services Catalog Design) */}
      <div className="space-y-3 pb-1">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#FAF3E3] border border-[#E8D9B5] text-[#7A5915] text-[11px] font-semibold">
            <Compass className="w-3 h-3 text-[#9B7830]" />
            <span>Appointments &amp; Rituals</span>
          </span>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/80 text-stone-950 text-[10.5px] font-semibold">
            {bookingTotalCount} {bookingTotalCount === 1 ? 'Booking' : 'Bookings'}
          </span>
        </div>

        <div className="space-y-1">
          <h2 className="text-2xl sm:text-[28px] font-bold text-stone-950 font-serif tracking-tight leading-tight">
            Customer Bookings
          </h2>
          <p className="text-[12.5px] sm:text-[13px] text-stone-500 font-normal">
            Manage Vedic consultations, appointment schedules, video rooms, and seeker records.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap pt-0.5">
          <button
            type="button"
            onClick={() => fetchBookingsList(bookingPage)}
            disabled={bookingsLoading}
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 shadow-2xs inline-flex items-center gap-1.5 active:scale-95"
            title="Refresh Bookings"
          >
            <RefreshCw className={`w-3.5 h-3.5 stroke-[2] ${bookingsLoading ? 'animate-spin text-[#5B0D15]' : 'text-stone-600'}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar for Bookings */}
      <div className="p-3.5 rounded-2xl bg-white border border-stone-200/80 shadow-xs flex flex-col lg:flex-row gap-2.5 items-stretch lg:items-center justify-between">
        {/* Booking Search Form */}
        <form onSubmit={handleBookingSearchSubmit} className="flex-1 w-full flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 stroke-[1.75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={bookingSearch}
              onChange={(e) => setBookingSearch(e.target.value)}
              placeholder="Search by Booking ID, customer name, email, or phone..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 bg-stone-50/70 text-[12.5px] text-stone-900 placeholder:text-stone-400 focus:outline-none focus:bg-white focus:border-stone-400 transition-all"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#DFB958] to-[#B98B2B] hover:from-[#D4AC48] hover:to-[#A87D22] text-[#2A1805] text-xs font-bold shadow-sm transition-all cursor-pointer shrink-0 active:scale-95"
          >
            Search
          </button>
        </form>

        {/* Filters for Bookings */}
        <div className="flex flex-nowrap md:flex-wrap items-center gap-1.5 md:gap-2 w-full lg:w-auto justify-between md:justify-end">
          <select
            value={bookingStatusFilter}
            onChange={(e) => setBookingStatusFilter(e.target.value)}
            className="flex-1 min-w-0 md:flex-none px-2 md:px-3 py-2 rounded-xl border border-stone-200 bg-white text-[11px] md:text-[12px] font-medium text-stone-800 focus:outline-none focus:border-stone-400 cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="APPROVED">APPROVED</option>
            <option value="PENDING_PAYMENT">PENDING PAYMENT</option>
            <option value="CONFIRMED">CONFIRMED</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="CANCELLED">CANCELLED</option>
            <option value="REJECTED">REJECTED</option>
          </select>

          <select
            value={bookingServiceFilter}
            onChange={(e) => setBookingServiceFilter(e.target.value)}
            className="flex-1 min-w-0 md:flex-none px-2 md:px-3 py-2 rounded-xl border border-stone-200 bg-white text-[11px] md:text-[12px] font-medium text-stone-800 focus:outline-none focus:border-stone-400 md:max-w-[170px] truncate cursor-pointer"
          >
            <option value="ALL">All 29 Services</option>
            {SERVICES_CATALOGUE.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={bookingDateFilter}
            onChange={(e) => setBookingDateFilter(e.target.value)}
            className="flex-1 min-w-0 md:flex-none px-2 md:px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-[11px] md:text-[12px] font-medium text-stone-800 focus:outline-none focus:border-stone-400"
          />

          {(bookingSearch || bookingStatusFilter !== 'ALL' || bookingServiceFilter !== 'ALL' || bookingDateFilter) && (
            <button
              type="button"
              onClick={() => {
                setBookingSearch('');
                setBookingStatusFilter('ALL');
                setBookingServiceFilter('ALL');
                setBookingDateFilter('');
              }}
              className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Bookings Table Card */}
      <div className="space-y-4">
        {bookingsLoading ? (
          <div className="py-16 text-center text-xs text-stone-500 space-y-2 bg-white rounded-2xl border border-stone-200/80 shadow-xs">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#5B0D15] stroke-[1.75]" />
            <p className="font-normal text-[12px]">Loading customer appointment records...</p>
          </div>
        ) : bookingsList.length === 0 ? (
          <div className="py-14 text-center text-xs text-stone-500 space-y-3 bg-white rounded-2xl border border-stone-200/80 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-200/80">
              <Calendar className="w-6 h-6 stroke-[1.75]" />
            </div>
            <p className="font-semibold text-sm text-stone-700">No Bookings Found</p>
            <p className="text-stone-400 text-xs max-w-sm mx-auto font-normal">
              No customer appointments match the selected filter criteria or search query.
            </p>
          </div>
        ) : (
          <div className="w-full min-w-0">
            {/* Desktop & Tablet View: Clean 6-Column Table with Separate Status & Actions Menu */}
            <div className="hidden md:block w-full overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-xs">
              <table className="w-full table-fixed text-left divide-y divide-stone-100">
                <thead className="bg-stone-50/70">
                  <tr className="border-b border-stone-200/80 text-stone-500 uppercase tracking-wider font-semibold text-[10.5px]">
                    <th className="py-3 px-3.5 w-[15%] font-medium truncate">Booking ID / Date</th>
                    <th className="py-3 px-3.5 w-[22%] font-medium truncate">Customer</th>
                    <th className="py-3 px-3.5 w-[27%] font-medium truncate">Service</th>
                    <th className="py-3 px-3.5 w-[16%] font-medium truncate">Appointment</th>
                    <th className="py-3 px-3.5 w-[13%] font-medium truncate">Status</th>
                    <th className="py-3 px-3.5 w-[7%] font-medium text-right truncate">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 bg-[#FFFDF9]">
                  {bookingsList.map((b, index) => {
                    const isConfirmed = b.status === 'CONFIRMED';
                    const isCompleted = b.status === 'COMPLETED';
                    const isCancelled = b.status === 'CANCELLED';
                    const isRejected = b.status === 'REJECTED';
                    const isPendingPayment = b.status === 'PENDING_PAYMENT' || b.status === 'PENDING';

                    const custName = b.customerName || b.customer?.name || 'Customer';
                    const custEmail = b.customer?.email || b.user?.email || 'No email';
                    const custPhone = b.customerPhone || b.contactPhone || b.customer?.phone || 'No phone';
                    const isForSomeoneElse = b.isBookingForSomeoneElse || b.customer?.isBookingForSomeoneElse;
                    const accountOwner = b.customer?.accountOwnerName || b.user?.name;
                    const shortId = b.bookingRef || (b.id ? (b.id.length > 8 ? b.id.slice(0, 8).toUpperCase() : b.id.toUpperCase()) : 'AVD-N/A');
                    const createdDate = formatCreatedDate(b.createdAt);
                    const appointmentDate = formatAppointmentDate(b.scheduledDate);
                    const appointmentTime = b.scheduledTime ? `${b.scheduledTime} IST` : 'Time TBD';
                    const serviceTitle = b.serviceTitle || b.serviceType || 'Consultation Service';
                    const astrologerName = b.astrologer?.name || 'Dr. Pandit Vishal Dubey';

                    const isNearBottom = index >= bookingsList.length - 2 && bookingsList.length > 2;
                    const canMeet = !isCancelled;
                    const canConfirm = isPendingPayment;
                    const canCancel = !isCancelled && !isCompleted;

                    return (
                      <tr
                        key={b.id}
                        onClick={() => onSelectBooking(b)}
                        className="hover:bg-stone-50/70 transition-colors cursor-pointer group"
                        title="Click to view full booking details"
                      >
                        {/* 1. Booking ID / Date */}
                        <td className="py-3 px-3.5 align-middle overflow-hidden">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="font-mono text-[#5B0D15] font-semibold text-[12px] sm:text-[12.5px] block truncate group-hover:text-[#3B1E22] transition-colors"
                              title={`Full Booking ID: ${b.id}`}
                            >
                              {shortId}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleCopyId(e, b.bookingRef || b.id)}
                              className={`p-1 rounded transition-colors shrink-0 cursor-pointer ${
                                copiedId === (b.bookingRef || b.id)
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'text-stone-400 hover:text-stone-700 hover:bg-stone-100'
                              }`}
                              title={copiedId === b.id ? 'Copied full ID!' : 'Copy full ID'}
                              aria-label="Copy full ID"
                            >
                              {copiedId === b.id ? (
                                <Check className="w-3 h-3 text-emerald-600 stroke-[1.75]" />
                              ) : (
                                <Copy className="w-3 h-3 stroke-[1.75]" />
                              )}
                            </button>
                          </div>
                          <span className="text-[10.5px] sm:text-[11px] font-normal text-stone-400 block truncate mt-0.5" title={`Booked: ${createdDate}`}>
                            {createdDate ? `Booked ${createdDate}` : ''}
                          </span>
                        </td>

                        {/* 2. Customer */}
                        <td className="py-3 px-3.5 align-middle overflow-hidden">
                          <div className="min-w-0 pr-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className="font-medium text-stone-900 block truncate text-[12px] sm:text-[12.5px] leading-snug"
                                title={custName}
                              >
                                {custName}
                              </span>
                              {isForSomeoneElse && (
                                <span
                                  className="text-[9.5px] font-medium text-purple-700 bg-purple-50 border border-purple-200/80 px-1 py-0.2 rounded shrink-0"
                                  title={`Proxy Booking: Booked for someone else by ${accountOwner || 'User'}`}
                                >
                                  Proxy
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1 text-stone-500 text-[10.5px] sm:text-[11px] font-normal mt-0.5 truncate">
                              {custPhone && custPhone !== 'No phone' ? (
                                <>
                                  <Phone className="w-3 h-3 text-stone-400 shrink-0 stroke-[1.75]" />
                                  <span className="font-mono text-stone-500 truncate" title={custPhone}>{custPhone}</span>
                                </>
                              ) : (
                                <span className="text-stone-400 truncate text-[10.5px] sm:text-[11px] font-normal" title={custEmail}>{custEmail}</span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* 3. Service */}
                        <td className="py-3 px-3.5 align-middle overflow-hidden">
                          <div className="min-w-0 pr-2">
                            <span
                              className="font-medium text-stone-800 block truncate text-[11.5px] sm:text-[12px] uppercase leading-snug tracking-tight"
                              title={serviceTitle}
                            >
                              {serviceTitle}
                            </span>
                            <span
                              className="text-[10.5px] sm:text-[11px] font-normal text-stone-400 block truncate mt-0.5"
                              title={astrologerName}
                            >
                              {astrologerName}
                            </span>
                          </div>
                        </td>

                        {/* 4. Appointment */}
                        <td className="py-3 px-3.5 align-middle overflow-hidden">
                          <div className="min-w-0">
                            <span
                              className="font-medium text-stone-900 block truncate text-[12px] sm:text-[12.5px] leading-snug tracking-tight"
                              title={appointmentDate}
                            >
                              {appointmentDate}
                            </span>
                            <span
                              className="text-[10.5px] sm:text-[11px] text-stone-500 font-normal block truncate mt-0.5"
                              title={appointmentTime}
                            >
                              {appointmentTime}
                            </span>
                          </div>
                        </td>

                        {/* 5. Status (Separate, Dedicated Column) */}
                        <td className="py-3 px-3.5 align-middle overflow-hidden">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] sm:text-[11.5px] font-medium border whitespace-nowrap ${
                              isCancelled
                                ? 'bg-[#FFE4E6]/70 text-[#E11D48] border-[#FECDD3]/70'
                                : isRejected
                                ? 'bg-[#FEE2E2]/70 text-[#DC2626] border-[#FECACA]/70'
                                : isCompleted
                                ? 'bg-[#E0F2FE]/70 text-[#0284C7] border-[#BAE6FD]/70'
                                : isConfirmed
                                ? 'bg-[#DCFCE7]/70 text-[#16A34A] border-[#BBF7D0]/70'
                                : isPendingPayment
                                ? 'bg-[#FEF3C7]/70 text-[#D97706] border-[#FDE68A]/70'
                                : 'bg-stone-50 text-stone-700 border-stone-200/80'
                            }`}
                            title={`Booking Status: ${b.status || 'PENDING'}`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                isCancelled
                                  ? 'bg-[#E11D48]'
                                  : isRejected
                                  ? 'bg-[#DC2626]'
                                  : isCompleted
                                  ? 'bg-[#0284C7]'
                                  : isConfirmed
                                  ? 'bg-[#16A34A]'
                                  : isPendingPayment
                                  ? 'bg-[#D97706]'
                                  : 'bg-stone-400'
                              }`}
                            />
                            <span>
                              {isPendingPayment
                                ? 'Pending'
                                : isConfirmed
                                ? 'Confirmed'
                                : isCompleted
                                ? 'Completed'
                                : isCancelled
                                ? 'Cancelled'
                                : isRejected
                                ? 'Rejected'
                                : b.status || 'Pending'}
                            </span>
                          </span>
                        </td>

                        {/* 6. Actions (Single Compact Three-Dot Menu '⋮') */}
                        <td className="py-3 px-3.5 text-right align-middle">
                          <div className="flex items-center justify-end gap-1.5">
                            <div className="relative inline-block text-left">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenuId((prev) => (prev === b.id ? null : b.id));
                                }}
                                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                  activeMenuId === b.id
                                    ? 'bg-stone-100 text-stone-900 border-stone-300'
                                    : 'border-transparent text-stone-400 hover:text-stone-700 hover:bg-stone-100 hover:border-stone-200'
                                }`}
                                title="Booking actions"
                                aria-label={`Actions for booking ${shortId}`}
                                aria-haspopup="true"
                                aria-expanded={activeMenuId === b.id}
                              >
                                <MoreVertical className="w-4 h-4 stroke-[1.75]" />
                              </button>

                            {activeMenuId === b.id && (
                              <>
                                <div
                                  className="fixed inset-0 z-30"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveMenuId(null);
                                  }}
                                />
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className={`absolute right-0 z-40 w-44 rounded-2xl bg-white/95 backdrop-blur-xl border border-stone-200 shadow-xl py-1 text-[11.5px] sm:text-[12px] font-medium text-stone-700 animate-fadeIn ${
                                    isNearBottom ? 'bottom-full mb-1' : 'top-full mt-1'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveMenuId(null);
                                      onSelectBooking(b);
                                    }}
                                    className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-stone-100/80 hover:text-stone-900 transition-colors cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-stone-400 stroke-[1.75]" />
                                    <span>Inspect Details</span>
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile View: Compact Responsive Booking Cards (No Horizontal Scrolling) */}
            <div className="md:hidden space-y-3">
              {bookingsList.map((b, index) => {
                const isConfirmed = b.status === 'CONFIRMED';
                const isCompleted = b.status === 'COMPLETED';
                const isCancelled = b.status === 'CANCELLED';
                const isRejected = b.status === 'REJECTED';
                const isPendingPayment = b.status === 'PENDING_PAYMENT' || b.status === 'PENDING';

                const custName = b.customerName || b.customer?.name || 'Customer';
                const custEmail = b.customer?.email || b.user?.email || 'No email';
                const custPhone = b.customerPhone || b.contactPhone || b.customer?.phone || 'No phone';
                const isForSomeoneElse = b.isBookingForSomeoneElse || b.customer?.isBookingForSomeoneElse;
                const accountOwner = b.customer?.accountOwnerName || b.user?.name;
                const shortId = b.id ? (b.id.length > 8 ? b.id.slice(0, 8).toUpperCase() : b.id.toUpperCase()) : 'AVD-N/A';
                const createdDate = formatCreatedDate(b.createdAt);
                const appointmentDate = formatAppointmentDate(b.scheduledDate);
                const appointmentTime = b.scheduledTime ? `${b.scheduledTime} IST` : 'Time TBD';
                const serviceTitle = b.serviceTitle || b.serviceType || 'Consultation Service';
                const astrologerName = b.astrologer?.name || 'Dr. Pandit Vishal Dubey';

                const isNearBottom = index >= bookingsList.length - 2 && bookingsList.length > 2;
                const canMeet = !isCancelled;
                const canConfirm = isPendingPayment;
                const canCancel = !isCancelled && !isCompleted;

                return (
                  <div
                    key={b.id}
                    onClick={() => onSelectBooking(b)}
                    className="p-3.5 rounded-2xl bg-[#FFFDF9] border border-stone-200/90 shadow-2xs hover:border-amber-400 transition-all cursor-pointer space-y-2.5"
                    title="Click to view details"
                  >
                    {/* Header: Short ID, Date, Status & Actions Menu */}
                    <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono text-[#5B0D15] font-semibold text-[12px]">
                          {shortId}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleCopyId(e, b.id)}
                          className="p-1 rounded text-stone-400 hover:text-stone-700"
                          title="Copy Full ID"
                        >
                          {copiedId === b.id ? <Check className="w-3 h-3 text-emerald-600 stroke-[1.75]" /> : <Copy className="w-3 h-3 stroke-[1.75]" />}
                        </button>
                        {createdDate && (
                          <span className="text-[10.5px] sm:text-[11px] font-normal text-stone-400">
                            • {createdDate}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {/* Status Badge */}
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] sm:text-[11px] font-medium border ${
                            isCancelled
                              ? 'bg-[#FFE4E6]/70 text-[#E11D48] border-[#FECDD3]/70'
                              : isRejected
                              ? 'bg-[#FEE2E2]/70 text-[#DC2626] border-[#FECACA]/70'
                              : isCompleted
                              ? 'bg-[#E0F2FE]/70 text-[#0284C7] border-[#BAE6FD]/70'
                              : isConfirmed
                              ? 'bg-[#DCFCE7]/70 text-[#16A34A] border-[#BBF7D0]/70'
                              : isPendingPayment
                              ? 'bg-[#FEF3C7]/70 text-[#D97706] border-[#FDE68A]/70'
                              : 'bg-stone-50 text-stone-700 border-stone-200/80'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isCancelled
                                ? 'bg-[#E11D48]'
                                : isRejected
                                ? 'bg-[#DC2626]'
                                : isCompleted
                                ? 'bg-[#0284C7]'
                                : isConfirmed
                                ? 'bg-[#16A34A]'
                                : isPendingPayment
                                ? 'bg-[#D97706]'
                                : 'bg-stone-400'
                            }`}
                          />
                          <span>
                            {isPendingPayment
                              ? 'Pending'
                              : isConfirmed
                              ? 'Confirmed'
                              : isCompleted
                              ? 'Completed'
                              : isCancelled
                              ? 'Cancelled'
                              : isRejected
                              ? 'Rejected'
                              : b.status || 'Pending'}
                          </span>
                        </span>

                          <div className="relative inline-block text-left">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveMenuId((prev) => (prev === b.id ? null : b.id));
                              }}
                              className="p-1 rounded-md text-stone-400 hover:text-stone-700 hover:bg-stone-100"
                              title="Actions"
                            >
                              <MoreVertical className="w-3.5 h-3.5 stroke-[1.75]" />
                            </button>

                          {activeMenuId === b.id && (
                            <>
                              <div
                                className="fixed inset-0 z-30"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenuId(null);
                                }}
                              />
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className={`absolute right-0 z-40 w-40 rounded-xl bg-[#FFFDF9] border border-stone-200 shadow-xl py-1 text-[11.5px] font-medium text-stone-700 animate-fadeIn ${
                                  isNearBottom ? 'bottom-full mb-1' : 'top-full mt-1'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuId(null);
                                    onSelectBooking(b);
                                  }}
                                  className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-stone-50"
                                >
                                  <Eye className="w-3.5 h-3.5 text-stone-400 stroke-[1.75]" />
                                  <span>Inspect Details</span>
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Customer & Service Details */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[10px] text-stone-400 block font-normal">Customer</span>
                        <div className="flex items-center gap-1 flex-wrap">
                          <span className="font-medium text-stone-900 text-[12px] truncate">{custName}</span>
                          {isForSomeoneElse && (
                            <span className="text-[9px] font-medium text-purple-700 bg-purple-50 border border-purple-200/80 px-1 rounded">
                              Proxy
                            </span>
                          )}
                        </div>
                        <div className="text-[10.5px] sm:text-[11px] font-normal text-stone-500 flex items-center gap-1 mt-0.5 truncate">
                          <Phone className="w-3 h-3 text-stone-400 shrink-0 stroke-[1.75]" />
                          <span className="font-mono text-stone-500 truncate">{custPhone}</span>
                        </div>
                      </div>

                      <div>
                        <span className="text-[10px] text-stone-400 block font-normal">Service</span>
                        <span className="font-medium text-stone-800 text-[11.5px] uppercase truncate block">
                          {serviceTitle}
                        </span>
                        <span className="text-[10.5px] sm:text-[11px] font-normal text-stone-400 truncate block">
                          {astrologerName}
                        </span>
                      </div>
                    </div>

                    {/* Footer: Appointment Slot & View Details */}
                    <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                      <div>
                        <span className="text-[10px] text-stone-400 block font-normal">Appointment</span>
                        <span className="font-medium text-stone-800 text-[12px] block">
                          {appointmentDate} • {appointmentTime}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectBooking(b);
                        }}
                        className="h-6 px-2.5 rounded-md border border-stone-200 hover:border-stone-300 bg-[#FFFDF9] hover:bg-stone-50 text-stone-700 font-medium text-[11px] transition-colors"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Pagination for Bookings */}
        {bookingTotalPages > 1 && (
          <div className="flex items-center justify-between pt-4 border-t border-stone-100 text-xs">
            <span className="text-stone-500 font-normal text-[11.5px] sm:text-[12px]">
              Page {bookingPage} of {bookingTotalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={bookingPage <= 1}
                onClick={() => fetchBookingsList(bookingPage - 1)}
                className="px-3 py-1.5 rounded-lg border border-stone-200 bg-[#FFFDF9] hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer text-[11.5px] sm:text-[12px] font-medium text-stone-700"
              >
                <ChevronLeft className="w-3.5 h-3.5 stroke-[1.75]" />
                Previous
              </button>
              <button
                disabled={bookingPage >= bookingTotalPages}
                onClick={() => fetchBookingsList(bookingPage + 1)}
                className="px-3 py-1.5 rounded-lg border border-stone-200 bg-[#FFFDF9] hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer text-[11.5px] sm:text-[12px] font-medium text-stone-700"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5 stroke-[1.75]" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
