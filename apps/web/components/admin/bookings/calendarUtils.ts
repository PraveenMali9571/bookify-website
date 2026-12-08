/**
 * Pure IST (Asia/Kolkata) calendar and date arithmetic utilities.
 * Keeps date-only YYYY-MM-DD keys separate from timestamps to avoid timezone shifts.
 */

export function getTodayIstDateKey(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function getCurrentIstMonthKey(now: Date = new Date()): string {
  return getTodayIstDateKey(now).slice(0, 7);
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = parseInt(yStr, 10);
  const monthIdx = parseInt(mStr, 10) - 1;
  const shifted = new Date(Date.UTC(year, monthIdx + deltaMonths, 1));
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatMonthTitle(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const d = new Date(Date.UTC(parseInt(yStr, 10), parseInt(mStr, 10) - 1, 1));
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

/**
 * Shifts a YYYY-MM-DD dateKey by deltaDays using pure UTC calendar arithmetic
 * so month, year, and leap-year boundaries never shift across timezones.
 */
export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [yStr, mStr, dStr] = dateKey.split('-');
  const dt = new Date(Date.UTC(parseInt(yStr, 10), parseInt(mStr, 10) - 1, parseInt(dStr, 10) + deltaDays));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatReadableDateTitle(dateKey: string): string {
  const [yStr, mStr, dStr] = dateKey.split('-');
  const dt = new Date(Date.UTC(parseInt(yStr, 10), parseInt(mStr, 10) - 1, parseInt(dStr, 10)));
  if (isNaN(dt.getTime())) return dateKey;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dt);
}

export interface CalendarGridCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

/**
 * Builds a Sunday-through-Saturday month grid with 4, 5, or 6 week rows as needed.
 */
export function buildMonthCalendarGrid(monthKey: string): CalendarGridCell[] {
  const [yStr, mStr] = monthKey.split('-');
  const year = parseInt(yStr, 10);
  const monthIdx = parseInt(mStr, 10) - 1;

  const firstDay = new Date(Date.UTC(year, monthIdx, 1));
  const lastDay = new Date(Date.UTC(year, monthIdx + 1, 0));

  const startDow = firstDay.getUTCDay(); // 0=Sun..6=Sat
  const endDow = lastDay.getUTCDay();
  const totalDays = lastDay.getUTCDate();
  const totalCells = startDow + totalDays + (6 - endDow);

  const cells: CalendarGridCell[] = [];
  const gridStart = new Date(firstDay.getTime() - startDow * 86400000);

  for (let i = 0; i < totalCells; i++) {
    const cellDate = new Date(gridStart.getTime() + i * 86400000);
    const y = cellDate.getUTCFullYear();
    const m = String(cellDate.getUTCMonth() + 1).padStart(2, '0');
    const dayNum = cellDate.getUTCDate();
    const dStr = String(dayNum).padStart(2, '0');
    const dateKey = `${y}-${m}-${dStr}`;
    cells.push({
      dateKey,
      dayNumber: dayNum,
      inCurrentMonth: dateKey.startsWith(monthKey),
    });
  }

  return cells;
}
