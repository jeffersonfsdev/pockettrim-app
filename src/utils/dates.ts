/**
 * Returns today's date in YYYY-MM-DD format (local time).
 */
export function getTodayISO(): string {
  const now = new Date();
  return toLocalDateISO(now);
}

/**
 * Returns a Date object's local YYYY-MM-DD string.
 */
export function toLocalDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Adds N days to today and returns YYYY-MM-DD.
 */
export function addDaysFromTodayISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalDateISO(d);
}

/**
 * Returns current ISO-8601 timestamp (YYYY-MM-DDTHH:MM:SS.sssZ).
 */
export function nowTimestampISO(): string {
  return new Date().toISOString();
}

/**
 * Formats YYYY-MM-DD to DD/MM/YYYY.
 */
export function formatDateBR(isoDate: string): string {
  if (!isoDate) return '';
  const datePart = isoDate.split('T')[0];
  const [y, m, d] = datePart.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

/**
 * Formats YYYY-MM-DD to short DD/MM or "Hoje" / "Amanhã".
 */
export function formatDueDateLabel(isoDate: string): string {
  const today = getTodayISO();
  const tomorrow = addDaysFromTodayISO(1);
  if (isoDate === today) return 'Hoje';
  if (isoDate === tomorrow) return 'Amanhã';
  const [, m, d] = isoDate.split('-');
  return d && m ? `${d}/${m}` : isoDate;
}

/**
 * Formats an ISO timestamp to DD/MM/YYYY HH:mm.
 */
export function formatDateTimeBR(isoTimestamp: string): string {
  if (!isoTimestamp) return '';
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return isoTimestamp;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year} ${hours}:${mins}`;
}

/**
 * Returns start and end YYYY-MM-DD for the current month.
 */
export function getCurrentMonthRange(): { start: string; end: string } {
  const now = new Date();
  const start = toLocalDateISO(new Date(now.getFullYear(), now.getMonth(), 1));
  const end = toLocalDateISO(new Date(now.getFullYear(), now.getMonth() + 1, 0));
  return { start, end };
}

/**
 * Returns start and end YYYY-MM-DD for the previous month.
 */
export function getPreviousMonthRange(): { start: string; end: string } {
  const now = new Date();
  const start = toLocalDateISO(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const end = toLocalDateISO(new Date(now.getFullYear(), now.getMonth(), 0));
  return { start, end };
}
