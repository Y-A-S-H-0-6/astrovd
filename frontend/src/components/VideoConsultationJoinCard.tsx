'use client';

import React, { useState, useEffect } from 'react';
import { Video, ExternalLink, Lock, Clock } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSocketEvent } from '../context/SocketContext';
import { getAuthToken } from '../lib/auth';
import { getMeetingWindowStatus, MEETING_LINK } from '../lib/meetingWindow';

interface VideoConsultationJoinCardProps {
  bookingId?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  durationMinutes?: number;
  variant?: 'card' | 'inline';
}

export function VideoConsultationJoinCard({
  bookingId,
  scheduledDate,
  scheduledTime,
  durationMinutes = 30,
  variant = 'card',
}: VideoConsultationJoinCardProps) {
  const { t } = useLanguage();
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinWindowConfig, setJoinWindowConfig] = useState<{
    lockEnabled: boolean;
    unlockMinutesBefore: number;
    meetLink?: string;
  }>({
    lockEnabled: true,
    unlockMinutesBefore: 5,
    meetLink: MEETING_LINK,
  });

  const backendUrl = (
    process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api'
  ).replace(/\/api\/?$/, '');

  const fetchJoinWindowConfig = React.useCallback(async () => {
    try {
      const res = await fetch(`${backendUrl}/api/appointments/join-window`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === 'object') {
          setJoinWindowConfig({
            lockEnabled: data.lockEnabled !== false,
            unlockMinutesBefore: Number.isFinite(Number(data.unlockMinutesBefore))
              ? Number(data.unlockMinutesBefore)
              : 5,
            meetLink: typeof data.meetLink === 'string' && data.meetLink.trim() ? data.meetLink.trim() : MEETING_LINK,
          });
        }
      }
    } catch {}
  }, [backendUrl]);

  useEffect(() => {
    fetchJoinWindowConfig();
  }, [fetchJoinWindowConfig]);

  useSocketEvent('slots:changed', (payload: any) => {
    if (
      payload?.action === 'JOIN_WINDOW_UPDATED' ||
      payload?.action === 'MEETING_LINK_UPDATED' ||
      payload?.date === 'all'
    ) {
      fetchJoinWindowConfig();
    }
  });

  const status = getMeetingWindowStatus(scheduledDate, scheduledTime, durationMinutes, nowMs, joinWindowConfig);

  useEffect(() => {
    const intervalMs = status.isUnderOneHour ? 1000 : 30000;
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, intervalMs);
    return () => clearInterval(timer);
  }, [status.isUnderOneHour]);

  const handleJoinClick = async () => {
    if (status.state !== 'open' || joining) return;
    setJoining(true);
    setJoinError(null);

    try {
      const token =
        getAuthToken() ||
        (typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null);

      if (bookingId && token) {
        const res = await fetch(
          `${backendUrl}/api/appointments/bookings/${encodeURIComponent(bookingId)}/join`,
          {
            method: 'GET',
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        if (res.status === 403) {
          const errData = await res.json().catch(() => ({}));
          setJoinError(
            errData.message ||
              t(
                'Join opens 5 minutes before your scheduled slot.',
                'परामर्श समय से 5 मिनट पूर्व जुड़ें।'
              ),
          );
          setJoining(false);
          return;
        }
        if (res.ok) {
          const data = await res.json();
          const url = data?.meetLink || joinWindowConfig.meetLink || MEETING_LINK;
          window.open(url, '_blank', 'noopener,noreferrer');
          setJoining(false);
          return;
        }
      }

      window.open(joinWindowConfig.meetLink || MEETING_LINK, '_blank', 'noopener,noreferrer');
    } catch {
      window.open(joinWindowConfig.meetLink || MEETING_LINK, '_blank', 'noopener,noreferrer');
    } finally {
      setJoining(false);
    }
  };

  const buttonLabel =
    status.state === 'ended'
      ? t('Session ended', 'सत्र समाप्त')
      : joining
      ? t('Opening...', 'खुल रहा है...')
      : t('Join Video Consultation', 'वीडियो परामर्श से जुड़ें');

  const joinButton = (
    <button
      type="button"
      disabled={status.state !== 'open' || joining}
      onClick={handleJoinClick}
      className={`w-full py-2.5 sm:py-3 px-3 rounded-xl font-jakarta font-semibold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 ${
        status.state === 'open'
          ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-700/20 active:scale-[0.99] cursor-pointer'
          : 'bg-stone-200 text-stone-500 border border-stone-300 cursor-not-allowed opacity-85'
      }`}
    >
      {status.state === 'open' ? (
        <>
          <Video className="w-4 h-4 text-white" />
          <span>{buttonLabel}</span>
          <ExternalLink className="w-3.5 h-3.5 text-white/80" />
        </>
      ) : (
        <>
          <Lock className="w-4 h-4 text-stone-400" />
          <span>{buttonLabel}</span>
        </>
      )}
    </button>
  );

  if (variant === 'inline') {
    return (
      <div className="space-y-2">
        {joinButton}
        {status.state === 'before' && status.opensAtLabel && (
          <div className="text-[11px] text-stone-600 flex flex-col gap-0.5">
            <span>
              {t(
                `Join opens ${joinWindowConfig.unlockMinutesBefore} minute${joinWindowConfig.unlockMinutesBefore === 1 ? '' : 's'} before your slot (${status.opensAtLabel})`,
                `परामर्श समय से ${joinWindowConfig.unlockMinutesBefore} मिनट पूर्व खुलेगा (${status.opensAtLabel})`
              )}
            </span>
            {status.countdownText && (
              <span className="font-semibold text-amber-800 inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>{t(status.countdownText, status.countdownTextHi)}</span>
              </span>
            )}
          </div>
        )}
        {joinError && <p className="text-[11px] text-rose-600 font-medium">{joinError}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-emerald-100/90 flex items-center justify-center border border-emerald-200">
            <Video className="w-4 h-4 text-emerald-600 stroke-[2.2]" />
          </div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-900">
            {t('VIDEO CONSULTATION', 'वीडियो परामर्श')}
          </span>
        </div>
        {status.state === 'open' ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10.5px] font-semibold border border-emerald-300 shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>{t('Ready', 'तैयार')}</span>
          </span>
        ) : status.state === 'ended' ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-600 text-[10.5px] font-semibold border border-stone-300">
            <span>{t('Session ended', 'सत्र समाप्त')}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10.5px] font-semibold border border-amber-200">
            <span>{t('Not yet open', 'अभी खुला नहीं है')}</span>
          </span>
        )}
      </div>

      <div>
        <h4 className="text-[17px] sm:text-lg font-jakarta font-bold text-stone-900 tracking-tight">
          {t('Video Consultation', 'वीडियो परामर्श')}
        </h4>
        <p className="text-xs sm:text-[13px] font-jakarta text-stone-600 mt-1 leading-relaxed font-normal">
          {joinWindowConfig.lockEnabled
            ? t(
                `Your private video consultation is scheduled. Please click below to join Panditji ${joinWindowConfig.unlockMinutesBefore} minute${joinWindowConfig.unlockMinutesBefore === 1 ? '' : 's'} before your scheduled slot.`,
                `आपका निजी वीडियो परामर्श निर्धारित है। कृपया परामर्श समय से ${joinWindowConfig.unlockMinutesBefore} मिनट पूर्व नीचे दिए बटन से जुड़ें।`
              )
            : t(
                'Your private video consultation is scheduled. You can join the consultation room anytime using the button below.',
                'आपका निजी वीडियो परामर्श निर्धारित है। आप नीचे दिए बटन से किसी भी समय परामर्श कक्ष में जुड़ सकते हैं।'
              )}
        </p>
      </div>

      <div className="p-3 sm:p-3.5 rounded-xl bg-white border border-emerald-200/80 space-y-2.5 shadow-xs">
        {joinButton}
        {status.state === 'before' && status.opensAtLabel && (
          <div className="text-[11.5px] text-stone-600 text-center space-y-0.5 pt-0.5">
            <p>
              {t(
                `Join opens ${joinWindowConfig.unlockMinutesBefore} minute${joinWindowConfig.unlockMinutesBefore === 1 ? '' : 's'} before your slot (${status.opensAtLabel})`,
                `परामर्श समय से ${joinWindowConfig.unlockMinutesBefore} मिनट पूर्व खुलेगा (${status.opensAtLabel})`
              )}
            </p>
            {status.countdownText && (
              <p className="font-semibold text-amber-800 inline-flex items-center justify-center gap-1">
                <Clock className="w-3 h-3" />
                <span>{t(status.countdownText, status.countdownTextHi)}</span>
              </p>
            )}
          </div>
        )}
        {joinError && (
          <p className="text-[11px] text-rose-600 font-medium text-center">{joinError}</p>
        )}
      </div>
    </div>
  );
}
