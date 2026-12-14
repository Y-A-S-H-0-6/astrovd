import React, { useState, useMemo, useEffect } from 'react';
import {
  Calendar,
  Phone,
  Mail,
  RefreshCw,
  Clock,
  Video,
  ExternalLink,
  Flame,
  User,
  CheckCircle2,
  AlertCircle,
  Lock,
  X,
} from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { useSocketEvent } from '../../../context/SocketContext';
import { getISTTodayString, addDaysToDateString } from '../../../lib/istDate';
import { getAuthToken } from '../../../lib/auth';
import { getMeetingWindowStatus } from '../../../lib/meetingWindow';

interface AdminUpcomingMeetingsTabProps {
  availabilityDate: string;
  setAvailabilityDate: (d: string) => void;
  availabilityData: any;
  availabilityLoading: boolean;
  fetchAvailability: (d: string) => void;
  onOpenBooking?: (booking: any) => void;
}

const parseTimeToMinutes = (timeStr?: string): number => {
  if (!timeStr) return 0;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return 0;
  let h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  const p = (match[3] || '').toUpperCase();
  if (p === 'PM' && h < 12) h += 12;
  if (p === 'AM' && h === 12) h = 0;
  return h * 60 + m;
};

const getBookingTimestamp = (dateStr?: string, timeStr?: string): number => {
  if (!dateStr) return 0;
  const parts = dateStr.split('-').map(Number);
  const year = parts[0] || 2026;
  const month = parts[1] || 1;
  const day = parts[2] || 1;
  const minutes = parseTimeToMinutes(timeStr);
  return new Date(year, month - 1, day, Math.floor(minutes / 60), minutes % 60).getTime();
};

export default function AdminUpcomingMeetingsTab({
  availabilityDate,
  setAvailabilityDate,
  availabilityData,
  availabilityLoading,
  fetchAvailability,
  onOpenBooking,
}: AdminUpcomingMeetingsTabProps) {
  const { t } = useLanguage();
  const [scopeFilter, setScopeFilter] = useState<'all' | 'today' | 'tomorrow' | 'date'>('all');
  const [globalMeetLink, setGlobalMeetLink] = useState('');
  const [savingMeetLink, setSavingMeetLink] = useState(false);
  const [meetLinkFeedback, setMeetLinkFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [joinLockEnabled, setJoinLockEnabled] = useState(true);
  const [joinUnlockMinutes, setJoinUnlockMinutes] = useState(5);
  const [savingJoinWindow, setSavingJoinWindow] = useState(false);
  const [joinWindowFeedback, setJoinWindowFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  useSocketEvent('slots:changed', (payload: any) => {
    if (payload?.action === 'JOIN_WINDOW_UPDATED' || payload?.action === 'MEETING_LINK_UPDATED' || payload?.date === 'all') {
      setNowMs(Date.now());
      fetchAvailability(availabilityDate);
    }
  });

  useEffect(() => {
    const token = getAuthToken() || (typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null);
    if (!token) return;
    fetch(`${backendUrl}/api/admin/availability/meeting-link`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.meetLink) setGlobalMeetLink(data.meetLink);
      })
      .catch(() => {});

    fetch(`${backendUrl}/api/admin/availability/join-window`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data === 'object') {
          setJoinLockEnabled(data.lockEnabled !== false);
          if (Number.isFinite(Number(data.unlockMinutesBefore))) {
            setJoinUnlockMinutes(Number(data.unlockMinutesBefore));
          }
        }
      })
      .catch(() => {});
  }, [backendUrl]);

  useEffect(() => {
    if (!meetLinkFeedback) return;
    const t = setTimeout(() => setMeetLinkFeedback(null), 3500);
    return () => clearTimeout(t);
  }, [meetLinkFeedback]);

  useEffect(() => {
    if (!joinWindowFeedback) return;
    const t = setTimeout(() => setJoinWindowFeedback(null), 3500);
    return () => clearTimeout(t);
  }, [joinWindowFeedback]);

  const handleSaveJoinWindow = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAuthToken() || (typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null);
    if (!token) return;

    setSavingJoinWindow(true);
    setJoinWindowFeedback(null);
    try {
      const res = await fetch(`${backendUrl}/api/admin/availability/join-window`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          lockEnabled: joinLockEnabled,
          unlockMinutesBefore: Number(joinUnlockMinutes) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to update join unlock rule.');
      }
      setJoinWindowFeedback({
        type: 'success',
        text: data.message || 'Join button unlock rule updated!',
      });
      setNowMs(Date.now());
    } catch (err: any) {
      setJoinWindowFeedback({
        type: 'error',
        text: err.message || 'Could not update join unlock rule.',
      });
    } finally {
      setSavingJoinWindow(false);
    }
  };

  const handleSaveGlobalMeetLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAuthToken() || (typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null);
    if (!token) return;

    setSavingMeetLink(true);
    setMeetLinkFeedback(null);
    try {
      const res = await fetch(`${backendUrl}/api/admin/availability/meeting-link`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ meetLink: globalMeetLink.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to update meeting link.');
      }
      setGlobalMeetLink(data.meetLink || globalMeetLink.trim());
      setMeetLinkFeedback({
        type: 'success',
        text: data.message || 'Meeting link updated for all sessions!',
      });
      fetchAvailability(availabilityDate);
    } catch (err: any) {
      setMeetLinkFeedback({
        type: 'error',
        text: err.message || 'Could not update meeting link.',
      });
    } finally {
      setSavingMeetLink(false);
    }
  };

  const todayStr = useMemo(() => getISTTodayString(), []);
  const tomorrowStr = useMemo(() => addDaysToDateString(todayStr, 1), [todayStr]);

  const dateUpcoming: any[] = useMemo(() => {
    const list =
      availabilityData?.upcomingBookings && availabilityData.upcomingBookings.length > 0
        ? [...availabilityData.upcomingBookings]
        : (availabilityData?.slots || [])
            .filter((s: any) => s.isBooked && s.booking)
            .map((s: any) => ({
              ...s.booking,
              scheduledTime: s.startTime,
              scheduledDate: s.date,
            }));
    return list
      .filter((b: any) => {
        const st = getMeetingWindowStatus(b.scheduledDate, b.scheduledTime, b.durationMinutes || 45, nowMs, {
          lockEnabled: joinLockEnabled,
          unlockMinutesBefore: joinUnlockMinutes,
        });
        return st.state !== 'ended';
      })
      .sort(
        (a: any, b: any) =>
          getBookingTimestamp(a.scheduledDate, a.scheduledTime) -
          getBookingTimestamp(b.scheduledDate, b.scheduledTime)
      );
  }, [availabilityData, nowMs, joinLockEnabled, joinUnlockMinutes]);

  // Unified all-upcoming source so filter counts ALWAYS match the displayed list (excluding ended sessions)
  const allUpcoming: any[] = useMemo(() => {
    const raw =
      availabilityData?.allUpcomingBookings && availabilityData.allUpcomingBookings.length > 0
        ? [...availabilityData.allUpcomingBookings]
        : dateUpcoming;
    return raw
      .filter((b: any) => {
        const st = getMeetingWindowStatus(b.scheduledDate, b.scheduledTime, b.durationMinutes || 45, nowMs, {
          lockEnabled: joinLockEnabled,
          unlockMinutesBefore: joinUnlockMinutes,
        });
        return st.state !== 'ended';
      })
      .sort(
        (a: any, b: any) =>
          getBookingTimestamp(a.scheduledDate, a.scheduledTime) -
          getBookingTimestamp(b.scheduledDate, b.scheduledTime)
      );
  }, [availabilityData, dateUpcoming, nowMs, joinLockEnabled, joinUnlockMinutes]);

  const todayList = useMemo(
    () => allUpcoming.filter((b) => b.scheduledDate === todayStr),
    [allUpcoming, todayStr]
  );

  const tomorrowList = useMemo(
    () => allUpcoming.filter((b) => b.scheduledDate === tomorrowStr),
    [allUpcoming, tomorrowStr]
  );

  const displayedList = useMemo(() => {
    if (scopeFilter === 'all') return allUpcoming;
    if (scopeFilter === 'today') return todayList;
    if (scopeFilter === 'tomorrow') return tomorrowList;
    return dateUpcoming;
  }, [scopeFilter, allUpcoming, todayList, tomorrowList, dateUpcoming]);

  const nextImminentSession = displayedList[0] || null;
  const remainingSessions = displayedList.slice(1);

  return (
    <div className="font-admin space-y-4 sm:space-y-5 text-stone-900 w-full min-w-0">
      {/* Header Section (matching Products, Services, Bookings & Orders Design) */}
      <div className="space-y-3 pb-1">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#FAF3E3] border border-[#E8D9B5] text-[#7A5915] text-[11px] font-semibold">
            <Video className="w-3 h-3 text-[#9B7830]" />
            <span>{t('Sanctuary Sessions', 'सत्र एवं मीटिंग')}</span>
          </span>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/80 text-stone-950 text-[10.5px] font-semibold">
            {displayedList.length} {t('Upcoming', 'आगामी')}
          </span>
        </div>

        <div className="space-y-1">
          <h2 className="text-2xl sm:text-[28px] font-bold text-stone-950 font-serif tracking-tight leading-tight">
            {t('Upcoming Meetings', 'आगामी मीटिंग्स')}
          </h2>
          <p className="text-[12.5px] sm:text-[13px] text-stone-500 font-normal">
            {t(
              'Manage live Google Meet room links, join window unlock rules, and upcoming devotee consultations.',
              'लाइव गूगल मीट लिंक, जॉइन अनलॉक नियम और आगामी परामर्श सत्र प्रबंधित करें।'
            )}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap pt-0.5">
          <button
            type="button"
            onClick={() => fetchAvailability(availabilityDate)}
            disabled={availabilityLoading}
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 shadow-2xs inline-flex items-center gap-1.5 active:scale-95"
            title={t('Refresh upcoming consultations', 'आगामी परामर्श रीफ्रेश करें')}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 stroke-[2] ${
                availabilityLoading ? 'animate-spin text-[#5B0D15]' : 'text-stone-600'
              }`}
            />
            <span>{t('Refresh', 'रीफ्रेश')}</span>
          </button>
        </div>
      </div>

      {/* Control Bar: Date Selector, Universal Meeting Link & Unlock Rule */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-stone-200/80 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-blue-600 stroke-[2]" />
              <span className="text-[12px] sm:text-[12.5px] font-medium text-stone-700">
                {t('Date:', 'दिनांक:')}
              </span>
            </div>

            <input
              type="date"
              value={availabilityDate}
              onChange={(e) => {
                setScopeFilter('date');
                setAvailabilityDate(e.target.value);
                fetchAvailability(e.target.value);
              }}
              className="px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50/70 text-[12px] sm:text-[12.5px] font-medium text-stone-800 focus:outline-none focus:bg-white focus:border-stone-400 shadow-2xs"
            />

            {/* Quick Scope Filter Buttons */}
            <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl border border-stone-200/80 flex-nowrap md:flex-wrap w-full md:w-auto">
              <button
                type="button"
                onClick={() => setScopeFilter('all')}
                className={`flex-1 md:flex-none whitespace-nowrap text-center px-2 md:px-3 py-1.5 rounded-lg text-[11px] sm:text-[12px] transition-all duration-150 cursor-pointer active:scale-[0.98] ${
                  scopeFilter === 'all'
                    ? 'bg-white text-[#5B0D15] shadow-sm font-semibold ring-1 ring-stone-200/70'
                    : 'text-stone-600 font-medium hover:text-stone-900 hover:bg-white/80 hover:shadow-2xs'
                }`}
              >
                {t('All Upcoming', 'सभी आगामी')} ({allUpcoming.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setScopeFilter('today');
                  setAvailabilityDate(todayStr);
                  fetchAvailability(todayStr);
                }}
                className={`flex-1 md:flex-none whitespace-nowrap text-center px-2 md:px-3 py-1.5 rounded-lg text-[11px] sm:text-[12px] transition-all duration-150 cursor-pointer active:scale-[0.98] ${
                  scopeFilter === 'today'
                    ? 'bg-white text-[#5B0D15] shadow-sm font-semibold ring-1 ring-stone-200/70'
                    : 'text-stone-600 font-medium hover:text-stone-900 hover:bg-white/80 hover:shadow-2xs'
                }`}
              >
                {t('Today', 'आज')} ({todayList.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setScopeFilter('tomorrow');
                  setAvailabilityDate(tomorrowStr);
                  fetchAvailability(tomorrowStr);
                }}
                className={`flex-1 md:flex-none whitespace-nowrap text-center px-2 md:px-3 py-1.5 rounded-lg text-[11px] sm:text-[12px] transition-all duration-150 cursor-pointer active:scale-[0.98] ${
                  scopeFilter === 'tomorrow'
                    ? 'bg-white text-[#5B0D15] shadow-sm font-semibold ring-1 ring-stone-200/70'
                    : 'text-stone-600 font-medium hover:text-stone-900 hover:bg-white/80 hover:shadow-2xs'
                }`}
              >
                {t('Tomorrow', 'कल')} ({tomorrowList.length})
              </button>
            </div>
          </div>
        </div>

        {/* Global Meeting Link Setter (Compact width with button right beside it) */}
        <form
          onSubmit={handleSaveGlobalMeetLink}
          className="flex flex-wrap items-center gap-2.5"
        >
          <div className="flex items-center gap-1.5 shrink-0">
            <Video className="w-4 h-4 text-emerald-600 stroke-[2]" />
            <span className="text-[12px] font-semibold text-stone-700">
              {t('Meeting Link (All Sessions):', 'मीटिंग लिंक (सभी सत्र):')}
            </span>
          </div>

          <input
            type="url"
            required
            value={globalMeetLink}
            onChange={(e) => setGlobalMeetLink(e.target.value)}
            placeholder="https://meet.google.com/xxx-xxxx-xxx"
            className="w-full sm:w-80 md:w-96 px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50/70 text-[12px] font-medium text-stone-800 focus:outline-none focus:bg-white focus:border-[#5B0D15] shadow-2xs"
          />

          <button
            type="submit"
            disabled={savingMeetLink}
            className="px-4 py-1.5 rounded-xl bg-[#5B0D15] hover:bg-[#480a11] text-amber-100 text-[12px] font-semibold shadow-2xs transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0 active:scale-95"
          >
            {savingMeetLink ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            <span>{t('Update All Meetings', 'सभी मीटिंग अपडेट करें')}</span>
          </button>
        </form>

        {/* Join Button Time-Lock & Unlock Minutes Control (Compact inline layout) */}
        <form
          onSubmit={handleSaveJoinWindow}
          className="flex flex-wrap items-center gap-2.5"
        >
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[#5B0D15] stroke-[1.75]" />
            <span className="text-[12px] font-semibold text-stone-700">
              {t('Join Button Time Lock:', 'जॉइन बटन टाइम लॉक:')}
            </span>
          </div>

          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50/70 cursor-pointer select-none text-[12px] font-medium text-stone-800">
            <input
              type="checkbox"
              checked={joinLockEnabled}
              onChange={(e) => setJoinLockEnabled(e.target.checked)}
              className="rounded text-[#5B0D15] focus:ring-[#5B0D15]"
            />
            <span>
              {joinLockEnabled
                ? t('Lock Enabled', 'लॉक चालू')
                : t('Lock Off (Always Open)', 'लॉक बंद (हमेशा खुला)')}
            </span>
          </label>

          {joinLockEnabled && (
            <div className="flex items-center gap-1.5">
              <span className="text-[12px] text-stone-600">
                {t('Unlock before:', 'खुलने का समय:')}
              </span>
              <input
                type="number"
                min={0}
                max={1440}
                required
                value={joinUnlockMinutes}
                onChange={(e) => setJoinUnlockMinutes(Number(e.target.value))}
                className="w-16 px-2.5 py-1.5 rounded-xl border border-stone-200 bg-stone-50/70 text-[12px] font-semibold text-center text-stone-900 focus:outline-none focus:bg-white focus:border-[#5B0D15]"
              />
              <span className="text-[12px] text-stone-600">
                {t('mins', 'मिनट')}
              </span>
            </div>
          )}

          <button
            type="submit"
            disabled={savingJoinWindow}
            className="px-4 py-1.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-[12px] font-semibold shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0 active:scale-95"
          >
            {savingJoinWindow ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            <span>{t('Save Unlock Rule', 'नियम सेव करें')}</span>
          </button>
        </form>
      </div>

      {/* UPCOMING CONSULTATIONS */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-stone-200/80 shadow-xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
          <div className="space-y-0.5">
            <h3 className="text-[19px] sm:text-[20px] font-semibold text-stone-900 flex items-center gap-2 tracking-tight">
              <Video className="w-4.5 h-4.5 text-emerald-600 stroke-[2]" />
              <span>{t('Upcoming Consultations', 'आगामी परामर्श सत्र')}</span>
            </h3>
            <p className="text-[12px] sm:text-[12.5px] text-stone-500 font-normal">
              {scopeFilter === 'all'
                ? t(
                    'All upcoming devotee sessions scheduled with Dr. Pandit Vishal Dubey, sorted by time.',
                    'डॉ. पंडित विशाल दुबे के साथ सभी आगामी सत्र, समय के अनुसार क्रमबद्ध।'
                  )
                : t(
                    `Devotee sessions scheduled for ${availabilityDate}.`,
                    `${availabilityDate} के लिए निर्धारित सत्र।`
                  )}
            </p>
          </div>
        </div>

        {availabilityLoading && displayedList.length === 0 ? (
          <div className="py-16 text-center text-xs text-stone-500 space-y-3">
            <RefreshCw className="w-7 h-7 animate-spin mx-auto text-[#5B0D15] stroke-[1.75]" />
            <p className="font-medium">{t('Loading upcoming consultations...', 'आगामी परामर्श लोड हो रहे हैं...')}</p>
          </div>
        ) : (
          <>
            {/* TOP IMMINENT UPCOMING SESSION (FEATURED CARD) */}
            {nextImminentSession && (
              <div className="p-4 sm:p-4.5 rounded-2xl bg-[#FFFDF9] border border-stone-200/80 shadow-2xs space-y-3 relative overflow-hidden">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-3 py-1 rounded-full text-[10.5px] font-semibold uppercase tracking-wider bg-stone-800 text-white flex items-center gap-1.5 shadow-2xs">
                      <Flame className="w-3 h-3 text-rose-400 stroke-[1.75]" />
                      <span>{t('NEXT UPCOMING SESSION', 'अगला आगामी सत्र')}</span>
                    </span>
                    <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold bg-stone-100 text-stone-700 px-3 py-1 rounded-full border border-stone-200">
                      <Calendar className="w-3.5 h-3.5 text-stone-500 stroke-[2]" />
                      <span>
                        {nextImminentSession.scheduledDate === todayStr
                          ? t('Today', 'आज')
                          : nextImminentSession.scheduledDate}
                      </span>
                      <span className="text-stone-400">•</span>
                      <Clock className="w-3.5 h-3.5 text-stone-500 stroke-[2]" />
                      <span>
                        {nextImminentSession.scheduledTime} IST
                      </span>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold uppercase tracking-wide border flex items-center gap-1 ${
                      ['CONFIRMED', 'PAID'].includes(String(nextImminentSession.status || '').toUpperCase())
                        ? 'bg-[#DCFCE7]/70 text-[#16A34A] border-[#BBF7D0]/70'
                        : 'bg-amber-50 text-amber-700 border-amber-200/80'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        ['CONFIRMED', 'PAID'].includes(String(nextImminentSession.status || '').toUpperCase())
                          ? 'bg-[#16A34A]'
                          : 'bg-amber-500'
                      }`}
                    />
                    <span>{nextImminentSession.status || 'PENDING'}</span>
                  </span>
                </div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-0.5">
                  <div className="space-y-1.5">
                    <h4 className="text-[14px] sm:text-[15px] font-semibold text-stone-900 tracking-tight">
                      {nextImminentSession.serviceTitle || nextImminentSession.serviceType || 'Vedic Consultation'}
                    </h4>
                    <div className="text-[12px] text-stone-700 flex items-center gap-x-4 gap-y-1.5 flex-wrap">
                      <span className="font-semibold text-stone-900 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-indigo-600 stroke-[2]" />
                        <span>{nextImminentSession.customerName || 'Vedic Seeker'}</span>
                      </span>
                      {nextImminentSession.customerPhone && (
                        <span className="font-medium text-stone-700 tabular-nums flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-emerald-600 stroke-[2]" />
                          <span>{nextImminentSession.customerPhone}</span>
                        </span>
                      )}
                      {nextImminentSession.customerEmail && (
                        <span className="font-medium text-stone-600 flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-rose-600 stroke-[2]" />
                          <span>{nextImminentSession.customerEmail}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    {(() => {
                      const joinWin = getMeetingWindowStatus(
                        nextImminentSession.scheduledDate,
                        nextImminentSession.scheduledTime,
                        nextImminentSession.durationMinutes || 45,
                        nowMs,
                        { lockEnabled: joinLockEnabled, unlockMinutesBefore: joinUnlockMinutes }
                      );
                      const href =
                        nextImminentSession.meetLink &&
                        nextImminentSession.meetLink.startsWith('http') &&
                        !nextImminentSession.meetLink.includes('hui-smdn-gtp') &&
                        !nextImminentSession.meetLink.includes('zrg-vfdz-jky')
                          ? nextImminentSession.meetLink
                          : globalMeetLink || 'https://meet.google.com/bef-dybz-ziu';

                      if (joinWin.state === 'open') {
                        return (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-[12px] shadow-2xs transition-all active:scale-95"
                          >
                            <Video className="w-3.5 h-3.5 stroke-[1.75]" />
                            <span>{t('Join Room', 'रूम से जुड़ें')}</span>
                            <ExternalLink className="w-3 h-3 stroke-[1.75] text-emerald-200" />
                          </a>
                        );
                      }

                      return (
                        <button
                          type="button"
                          disabled
                          title={joinWin.opensAtLabel ? `Unlocks at ${joinWin.opensAtLabel}` : undefined}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-stone-200 text-stone-500 border border-stone-300 font-medium text-[12px] cursor-not-allowed opacity-85"
                        >
                          <Lock className="w-3.5 h-3.5 stroke-[1.75]" />
                          <span>{joinWin.countdownText || t('Locked', 'लॉक्ड')}</span>
                        </button>
                      );
                    })()}

                    {onOpenBooking && (
                      <button
                        type="button"
                        onClick={() => onOpenBooking(nextImminentSession)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B0D15] hover:bg-[#480a11] text-white font-medium text-[12px] shadow-2xs transition-all cursor-pointer active:scale-95"
                      >
                        <span>{t('Manage Lifecycle →', 'प्रबंधन करें →')}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ALL REMAINING UPCOMING SESSIONS */}
            {remainingSessions.length > 0 && (
              <div className="space-y-3 pt-1">
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                  {t('Subsequent Scheduled Sessions', 'आगामी अन्य सत्र')} ({remainingSessions.length})
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {remainingSessions.map((b: any, bIdx: number) => {
                    const st = (b.status || 'PENDING').toUpperCase();
                    const isConfirmedOrPaid = ['CONFIRMED', 'PAID'].includes(st);
                    const meetLink =
                      b.meetLink &&
                      b.meetLink.startsWith('http') &&
                      !b.meetLink.includes('hui-smdn-gtp') &&
                      !b.meetLink.includes('zrg-vfdz-jky')
                        ? b.meetLink
                        : 'https://meet.google.com/bef-dybz-ziu';

                    return (
                      <div
                        key={b.id || bIdx}
                        className="p-4 sm:p-5 rounded-2xl bg-white border border-stone-200/80 hover:border-stone-300 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-3.5"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-3">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-stone-100 border border-stone-200/80 text-[11.5px] font-medium text-stone-700 tabular-nums">
                            <Clock className="w-3.5 h-3.5 text-stone-500 stroke-[2]" />
                            <span>
                              {b.scheduledDate} • {b.scheduledTime || 'Confirmed Slot'}
                            </span>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold uppercase tracking-wide border flex items-center gap-1.5 ${
                              isConfirmedOrPaid
                                ? 'bg-[#DCFCE7]/70 text-[#16A34A] border-[#BBF7D0]/70'
                                : 'bg-stone-100 text-stone-600 border-stone-200'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isConfirmedOrPaid ? 'bg-[#16A34A]' : 'bg-stone-400'
                              }`}
                            />
                            <span>{st}</span>
                          </span>
                        </div>

                        <div className="space-y-2">
                          <h4 className="text-[15px] font-semibold text-stone-900 tracking-tight leading-snug">
                            {String(b.serviceTitle || b.serviceType || 'Vedic Consultation')
                              .toLowerCase()
                              .replace(/\b\w/g, (c) => c.toUpperCase())}
                          </h4>
                          <div className="text-[12.5px] flex items-center justify-between flex-wrap gap-x-4 gap-y-1.5">
                            <span className="font-medium text-stone-800 flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-indigo-600 stroke-[2]" />
                              <span>{b.customerName || 'Vedic Seeker'}</span>
                            </span>
                            {b.customerPhone && (
                              <span className="font-medium text-stone-600 tabular-nums flex items-center gap-1.5">
                                <Phone className="w-3.5 h-3.5 text-emerald-600 stroke-[2]" />
                                <span>{b.customerPhone}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-3 border-t border-stone-100 flex-wrap">
                          {(() => {
                            const joinWin = getMeetingWindowStatus(
                              b.scheduledDate,
                              b.scheduledTime,
                              b.durationMinutes || 45,
                              nowMs,
                              { lockEnabled: joinLockEnabled, unlockMinutesBefore: joinUnlockMinutes }
                            );
                            if (joinWin.state === 'open') {
                              return (
                                <a
                                  href={meetLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11.5px] shadow-2xs transition-all active:scale-95"
                                >
                                  <Video className="w-3 h-3 stroke-[1.75]" />
                                  <span>{t('Join Room', 'रूम से जुड़ें')}</span>
                                  <ExternalLink className="w-2.5 h-2.5 text-emerald-200 stroke-[1.75]" />
                                </a>
                              );
                            }
                            return (
                              <button
                                type="button"
                                disabled
                                title={joinWin.opensAtLabel ? `Unlocks at ${joinWin.opensAtLabel}` : undefined}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-stone-100 text-stone-500 border border-stone-200 font-medium text-[11.5px] cursor-not-allowed"
                              >
                                <Lock className="w-3 h-3 stroke-[1.75]" />
                                <span>{joinWin.countdownText || t('Locked', 'लॉक्ड')}</span>
                              </button>
                            );
                          })()}

                          {onOpenBooking && (
                            <button
                              type="button"
                              onClick={() => onOpenBooking(b)}
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-stone-50 border border-stone-200 hover:bg-[#5B0D15] hover:text-white hover:border-[#5B0D15] text-[#5B0D15] font-semibold text-[11.5px] transition-all cursor-pointer active:scale-95"
                            >
                              <span>{t('Manage Lifecycle →', 'प्रबंधन करें →')}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {displayedList.length === 0 && (
              <div className="py-8 text-center text-xs text-stone-500 bg-stone-50/60 rounded-2xl border border-stone-200/70 p-4">
                <Calendar className="w-8 h-8 text-stone-300 mx-auto mb-1.5 stroke-[1.75]" />
                <p className="font-semibold text-stone-700">
                  {t('No upcoming consultations', 'कोई आगामी परामर्श नहीं')}
                </p>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  {t(
                    'When devotees reserve slots, their full appointment details, Google Meet room link, and lifecycle controls will appear here.',
                    'जब भक्त स्लॉट बुक करेंगे, तो उनकी पूरी जानकारी, मीटिंग लिंक और प्रबंधन विकल्प यहाँ दिखाई देंगे।'
                  )}
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Top-Right Floating Toast Notification (matching Services & Products) */}
      {(joinWindowFeedback || meetLinkFeedback) && (() => {
        const activeToast = joinWindowFeedback || meetLinkFeedback;
        if (!activeToast) return null;
        return (
          <div
            role="status"
            aria-live="polite"
            className="fixed top-6 right-6 z-[100] animate-fadeIn pointer-events-auto"
          >
            <div
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-full shadow-xl border text-xs font-semibold backdrop-blur-md ${
                activeToast.type === 'success'
                  ? 'bg-emerald-950/95 text-emerald-100 border-emerald-500/50 shadow-emerald-950/40'
                  : 'bg-rose-950/95 text-rose-100 border-rose-500/50 shadow-rose-950/40'
              }`}
            >
              {activeToast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span className="max-w-[280px] sm:max-w-md truncate">{activeToast.text}</span>
              <button
                type="button"
                onClick={() => {
                  setJoinWindowFeedback(null);
                  setMeetLinkFeedback(null);
                }}
                className="ml-1 p-0.5 hover:bg-white/20 rounded-full cursor-pointer text-white/70 hover:text-white shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
