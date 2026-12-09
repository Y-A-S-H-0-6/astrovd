/**
 * Parse a 12-hour ("10:00 AM", "04:30 PM") or 24-hour ("16:30") time string
 * into minutes since midnight. Returns -1 if invalid.
 */
export function parseSlotTimeToMinutes(timeStr: string): number {
  const raw = (timeStr || '').trim().toUpperCase();
  if (!raw) return -1;

  const amPmMatch = raw.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (amPmMatch) {
    let hours = Number(amPmMatch[1]);
    const mins = Number(amPmMatch[2]);
    const period = amPmMatch[3];
    if (hours === 12) hours = 0;
    if (period === 'PM') hours += 12;
    return hours * 60 + mins;
  }

  const h24Match = raw.match(/^(\d{1,2}):(\d{2})$/);
  if (h24Match) {
    return Number(h24Match[1]) * 60 + Number(h24Match[2]);
  }

  return -1;
}

/**
 * Returns true if the given slot date ("YYYY-MM-DD") and time ("10:00 AM")
 * is in the past relative to the current local date & time.
 */
export function isSlotTimePassed(dateStr: string, timeStr: string, now = new Date()): boolean {
  if (!dateStr || !timeStr) return false;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return false;

  const [year, month, day] = parts;
  const slotDayStart = new Date(year, month - 1, day).getTime();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  if (slotDayStart < todayStart) return true;
  if (slotDayStart > todayStart) return false;

  const totalMins = parseSlotTimeToMinutes(timeStr);
  if (totalMins < 0) return false;

  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const slotDateTime = new Date(year, month - 1, day, hours, mins, 0, 0).getTime();
  return now.getTime() >= slotDateTime;
}

