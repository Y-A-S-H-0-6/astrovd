/**
 * Timezone-safe IST (Asia/Kolkata) calendar date utilities.
 * Ensures all admin meeting & slot dates use YYYY-MM-DD in IST with zero UTC off-by-one-day drift.
 */

export function getISTTodayString(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function addDaysToDateString(baseDateStr: string, offsetDays: number): string {
  const parts = (baseDateStr || getISTTodayString()).split('-').map(Number);
  const year = parts[0] || 2026;
  const month = (parts[1] || 1) - 1;
  const day = parts[2] || 1;
  const d = new Date(Date.UTC(year, month, day + offsetDays));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const da = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${da}`;
}
