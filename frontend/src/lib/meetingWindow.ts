/**
 * IST (Asia/Kolkata, UTC+05:30) meeting join window & countdown helper.
 * Window opens 5 minutes before scheduled start and closes at (start + durationMinutes).
 */

export const MEETING_LINK =
  (typeof process !== 'undefined' &&
    (process.env?.NEXT_PUBLIC_MEETING_LINK || process.env?.MEETING_LINK)) ||
  'https://meet.google.com/bef-dybz-ziu';

export type MeetingWindowState = 'before' | 'open' | 'ended';

export interface MeetingWindowStatus {
  state: MeetingWindowState;
  opensAtLabel: string;
  countdownText: string;
  countdownTextHi: string;
  isUnderOneHour: boolean;
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export function parseScheduledISTStartMs(scheduledDate?: string, scheduledTime?: string): number | null {
  if (!scheduledDate || !scheduledTime) return null;
  const dateMatch = scheduledDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const timeMatch = scheduledTime.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!dateMatch || !timeMatch) return null;

  const year = parseInt(dateMatch[1], 10);
  const month = parseInt(dateMatch[2], 10);
  const day = parseInt(dateMatch[3], 10);
  let hours = parseInt(timeMatch[1], 10);
  const minutes = parseInt(timeMatch[2], 10);
  const period = (timeMatch[3] || '').toUpperCase();

  if (period === 'PM' && hours < 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;

  return Date.UTC(year, month - 1, day, hours, minutes, 0, 0) - IST_OFFSET_MS;
}

export function getMeetingWindowStatus(
  scheduledDate?: string,
  scheduledTime?: string,
  durationMinutes: number = 30,
  nowMs: number = Date.now(),
  options?: { lockEnabled?: boolean; unlockMinutesBefore?: number },
): MeetingWindowStatus {
  const lockEnabled = options?.lockEnabled !== false;
  const unlockMinutesBefore = Math.max(0, Number(options?.unlockMinutesBefore ?? 5));
  const startMs = parseScheduledISTStartMs(scheduledDate, scheduledTime);
  if (startMs === null) {
    return {
      state: lockEnabled ? 'before' : 'open',
      opensAtLabel: scheduledDate && scheduledTime ? `${scheduledDate}, ${scheduledTime} IST` : '',
      countdownText: '',
      countdownTextHi: '',
      isUnderOneHour: false,
    };
  }

  const windowStartMs = startMs - unlockMinutesBefore * 60 * 1000;
  const windowEndMs = startMs + Math.max(15, durationMinutes || 30) * 60 * 1000;

  const opensAtLabel =
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(windowStartMs)) + ' IST';

  if (nowMs >= windowEndMs) {
    return {
      state: 'ended',
      opensAtLabel,
      countdownText: '',
      countdownTextHi: '',
      isUnderOneHour: false,
    };
  }

  if (!lockEnabled || nowMs >= windowStartMs) {
    return {
      state: 'open',
      opensAtLabel,
      countdownText: '',
      countdownTextHi: '',
      isUnderOneHour: false,
    };
  }

  const diffSec = Math.max(0, Math.ceil((windowStartMs - nowMs) / 1000));
  const isUnderOneHour = diffSec < 3600;
  const days = Math.floor(diffSec / 86400);
  const hrs = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;

  let countdownText = '';
  let countdownTextHi = '';
  if (days > 0) {
    countdownText = `Opens in ${days}d ${hrs}h ${mins}m`;
    countdownTextHi = `${days} दिन ${hrs} घंटे ${mins} मिनट में खुलेगा`;
  } else if (hrs > 0) {
    countdownText = `Opens in ${hrs}h ${mins}m`;
    countdownTextHi = `${hrs} घंटे ${mins} मिनट में खुलेगा`;
  } else if (mins > 0) {
    countdownText = `Opens in ${mins}m ${secs}s`;
    countdownTextHi = `${mins} मिनट ${secs} सेकंड में खुलेगा`;
  } else {
    countdownText = `Opens in ${secs}s`;
    countdownTextHi = `${secs} सेकंड में खुलेगा`;
  }

  return {
    state: 'before',
    opensAtLabel,
    countdownText,
    countdownTextHi,
    isUnderOneHour,
  };
}
