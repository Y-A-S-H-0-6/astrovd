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
      {/* Control Bar: Date Selector & Quick Filters */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF9] border border-stone-200/80 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-amber-700 stroke-[1.75]" />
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
              className="px-3 py-1.5 rounded-xl border border-stone-200 bg-[#FFFDF9] text-[12px] sm:text-[12.5px] font-medium text-stone-800 focus:outline-none focus:border-stone-400 shadow-2xs"
            />

            {/* Quick Scope Filter Buttons */}
            <div className="flex items-center gap-1 bg-stone-100/70 p-1 rounded-xl border border-stone-200/60 flex-wrap">
              <button
                type="button"
                onClick={() => setScopeFilter('all')}
                className={`px-3 py-1 rounded-lg text-[11.5px] sm:text-[12px] font-medium transition-all cursor-pointer ${
                  scopeFilter === 'all'
                    ? 'bg-[#FFFDF9] text-[#5B0D15] shadow-2xs font-semibold'
                    : 'text-stone-600 hover:text-stone-900'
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
                className={`px-3 py-1 rounded-lg text-[11.5px] sm:text-[12px] font-medium transition-all cursor-pointer ${
                  scopeFilter === 'today'
                    ? 'bg-[#FFFDF9] text-[#5B0D15] shadow-2xs font-semibold'
                    : 'text-stone-600 hover:text-stone-900'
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
                className={`px-3 py-1 rounded-lg text-[11.5px] sm:text-[12px] font-medium transition-all cursor-pointer ${
                  scopeFilter === 'tomorrow'
                    ? 'bg-[#FFFDF9] text-[#5B0D15] shadow-2xs font-semibold'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {t('Tomorrow', 'कल')} ({tomorrowList.length})
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fetchAvailability(availabilityDate)}
            className="p-2 rounded-xl border border-stone-200 bg-[#FFFDF9] hover:bg-stone-50 text-stone-600 transition-all cursor-pointer shadow-2xs disabled:opacity-50 self-end md:self-auto"
            title={t('Refresh upcoming consultations', 'आगामी परामर्श रीफ्रेश करें')}
          >
            <RefreshCw
              className={`w-4 h-4 stroke-[1.75] ${
                availabilityLoading ? 'animate-spin text-[#5B0D15]' : 'text-stone-500'
              }`}
            />
          </button>
        </div>

        {/* Global Meeting Link Setter (Updates All Upcoming Meetings for Admin & Users) */}
        <form
          onSubmit={handleSaveGlobalMeetLink}
          className="mt-3.5 pt-3.5 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center gap-2.5"
        >
          <div className="flex items-center gap-1.5 shrink-0">
            <Video className="w-4 h-4 text-[#5B0D15] stroke-[1.75]" />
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
            className="flex-1 min-w-0 px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-[12px] font-medium text-stone-800 focus:outline-none focus:border-[#5B0D15] shadow-2xs"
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

        {meetLinkFeedback && (
          <div
            className={`mt-2.5 px-3 py-2 rounded-xl text-[11.5px] font-medium flex items-center gap-1.5 border ${
              meetLinkFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {meetLinkFeedback.type === 'success' ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
            )}
            <span>{meetLinkFeedback.text}</span>
          </div>
        )}

        {/* Join Button Time-Lock & Unlock Minutes Control */}
        <form
          onSubmit={handleSaveJoinWindow}
          className="mt-3.5 pt-3.5 border-t border-stone-100 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5"
        >
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#5B0D15] stroke-[1.75]" />
              <span className="text-[12px] font-semibold text-stone-700">
                {t('Join Button Time Lock:', 'जॉइन बटन टाइम लॉक:')}
              </span>
            </div>

            <label className="inline-flex items-center gap-2 px-3 py-1 rounded-xl border border-stone-200 bg-white cursor-pointer select-none text-[12px] font-medium text-stone-800">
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
                  className="w-20 px-2.5 py-1 rounded-xl border border-stone-200 bg-white text-[12px] font-semibold text-stone-900 focus:outline-none focus:border-[#5B0D15]"
                />
                <span className="text-[12px] text-stone-600">
                  {t('mins', 'मिनट')}
                </span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={savingJoinWindow}
            className="px-4 py-1.5 rounded-xl border border-amber-300 bg-[#FFF8EB] hover:bg-amber-100/70 text-[#5B0D15] text-[12px] font-semibold shadow-2xs transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0 active:scale-95"
          >
            {savingJoinWindow ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            <span>{t('Save Unlock Rule', 'नियम सेव करें')}</span>
          </button>
        </form>

        {joinWindowFeedback && (
          <div
            className={`mt-2.5 px-3 py-2 rounded-xl text-[11.5px] font-medium flex items-center gap-1.5 border ${
              joinWindowFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {joinWindowFeedback.type === 'success' ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
            )}
            <span>{joinWindowFeedback.text}</span>
          </div>
        )}
      </div>

      {/* UPCOMING CONSULTATIONS */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF9] border border-stone-200/80 shadow-xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100">
          <div className="space-y-0.5">
            <h3 className="text-[19px] sm:text-[20px] font-semibold text-stone-900 flex items-center gap-2 tracking-tight">
              <Video className="w-4.5 h-4.5 text-amber-700 stroke-[1.75]" />
              <span>{t('Upcoming Consultations', 'आगामी परामर्श सत्र')}</span>
              <span className="text-[11px] font-medium text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200/80">
                {displayedList.length} {t('Scheduled', 'निर्धारित')}
              </span>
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
              <div className="p-4 sm:p-4.5 rounded-2xl bg-[#FFFDF9] border border-amber-200/80 shadow-2xs space-y-3 relative overflow-hidden">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-3 py-1 rounded-full text-[10.5px] font-semibold uppercase tracking-wider bg-[#5B0D15] text-white flex items-center gap-1.5 shadow-2xs">
                      <Flame className="w-3 h-3 text-amber-300 stroke-[1.75]" />
                      <span>{t('NEXT UPCOMING SESSION', 'अगला आगामी सत्र')}</span>
                    </span>
                    <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold bg-gradient-to-r from-[#FFFDF2] via-[#FFF3C4] to-[#FFE89E] px-3 py-1 rounded-full border border-[#E5B84B] shadow-[0_1px_8px_rgba(212,155,42,0.28)]">
                      <Calendar className="w-3.5 h-3.5 text-[#B8821B] stroke-[2]" />
                      <span className="bg-gradient-to-r from-[#8A6114] via-[#C68B1A] to-[#8A6114] bg-clip-text text-transparent">
                        {nextImminentSession.scheduledDate === todayStr
                          ? t('Today', 'आज')
                          : nextImminentSession.scheduledDate}
                      </span>
                      <span className="text-[#C68B1A]">•</span>
                      <Clock className="w-3.5 h-3.5 text-[#B8821B] stroke-[2]" />
                      <span className="bg-gradient-to-r from-[#8A6114] via-[#C68B1A] to-[#8A6114] bg-clip-text text-transparent">
                        {nextImminentSession.scheduledTime} IST
                      </span>
                    </div>
                  </div>

                  <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-medium uppercase tracking-wide bg-amber-50 text-amber-700 border border-amber-200/80 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    <span>{nextImminentSession.status || 'PENDING'}</span>
                  </span>
                </div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-0.5">
                  <div className="space-y-1.5">
                    <h4 className="text-[14px] sm:text-[15px] font-semibold text-stone-900 tracking-tight">
                      {nextImminentSession.serviceTitle || nextImminentSession.serviceType || 'Vedic Consultation'}
                    </h4>
                    <div className="text-[11.5px] text-stone-600 flex items-center gap-3.5 flex-wrap">
                      <span className="font-medium text-stone-800 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-stone-400 stroke-[1.75]" />
                        <span>{nextImminentSession.customerName || 'Vedic Seeker'}</span>
                      </span>
                      {nextImminentSession.customerPhone && (
                        <span className="font-mono text-stone-600 flex items-center gap-1.5">
                          <Phone className="w-3 h-3 text-stone-400 stroke-[1.75]" />
                          <span>{nextImminentSession.customerPhone}</span>
                        </span>
                      )}
                      {nextImminentSession.customerEmail && (
                        <span className="text-stone-500 font-mono text-[11px] flex items-center gap-1.5">
                          <Mail className="w-3 h-3 text-stone-400 stroke-[1.75]" />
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
              <div className="space-y-2.5 pt-1">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#8A7C75]">
                  {t('Subsequent Scheduled Sessions', 'आगामी अन्य सत्र')} ({remainingSessions.length})
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {remainingSessions.map((b: any, bIdx: number) => {
                    const st = (b.status || 'PENDING').toUpperCase();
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
                        className="p-4 rounded-2xl bg-white border border-[#E8E1D7] hover:border-[#D5C9BA] hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-[#EFEAE2] pb-2.5">
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-[#5B0D15] stroke-[1.85]" />
                            <span className="font-semibold text-[12px] text-[#2C2420]">
                              {b.scheduledDate} • {b.scheduledTime || 'Confirmed Slot'}
                            </span>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-[#FAF7F2] text-[#5B0D15] border border-[#E5DDD3]">
                            {st}
                          </span>
                        </div>

                        <div>
                          <h4 className="text-[14px] font-bold text-[#1C1513] leading-snug">
                            {String(b.serviceTitle || b.serviceType || 'Vedic Consultation')
                              .toLowerCase()
                              .replace(/\b\w/g, (c) => c.toUpperCase())}
                          </h4>
                          <div className="text-[12px] text-[#5E524C] mt-1.5 flex items-center justify-between flex-wrap gap-1">
                            <span className="font-semibold text-[#2C2420] flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-[#8A7C75] stroke-[1.75]" />
                              <span>{b.customerName || 'Vedic Seeker'}</span>
                            </span>
                            {b.customerPhone && (
                              <span className="text-[#5E524C] flex items-center gap-1">
                                <Phone className="w-3 h-3 text-[#8A7C75] stroke-[1.75]" />
                                <span>{b.customerPhone}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#EFEAE2] flex-wrap">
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
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF7F2] text-[#8A7C75] border border-[#E5DDD3] font-semibold text-[11.5px] cursor-not-allowed"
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
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#FAF7F2] border border-[#E5DDD3] hover:bg-[#5B0D15] hover:text-white hover:border-[#5B0D15] text-[#5B0D15] font-semibold text-[11.5px] transition-all cursor-pointer active:scale-95"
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
    </div>
  );
}
