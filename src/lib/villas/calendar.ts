import { addDays } from "@/lib/ical";

export interface MonthKey {
  year: number;
  /** 1–12 */
  month: number;
}

export interface CalendarCell {
  date: string;
  day: number;
  inMonth: boolean;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function monthKeyString(key: MonthKey): string {
  return `${pad2(key.year).padStart(4, "0")}-${pad2(key.month)}`;
}

/** Parse `?month=YYYY-MM`, falling back to the current month in Watamu. */
export function parseMonthKey(
  raw: string | undefined,
  fallbackYyyyMm: string,
): MonthKey {
  const candidate = raw && /^\d{4}-\d{2}$/.test(raw) ? raw : fallbackYyyyMm;
  const year = Number(candidate.slice(0, 4));
  const month = Number(candidate.slice(5, 7));
  if (year < 2000 || year > 2100 || month < 1 || month > 12) {
    const fbYear = Number(fallbackYyyyMm.slice(0, 4));
    const fbMonth = Number(fallbackYyyyMm.slice(5, 7));
    return { year: fbYear, month: fbMonth };
  }
  return { year, month };
}

export function shiftMonth(key: MonthKey, delta: number): MonthKey {
  const date = new Date(Date.UTC(key.year, key.month - 1 + delta, 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}

/** First and last day of the month (inclusive) as `YYYY-MM-DD`. */
export function monthBounds(key: MonthKey): { start: string; end: string } {
  const start = `${String(key.year).padStart(4, "0")}-${pad2(key.month)}-01`;
  const next = shiftMonth(key, 1);
  const nextStart = `${String(next.year).padStart(4, "0")}-${pad2(next.month)}-01`;
  return { start, end: addDays(nextStart, -1) };
}

/** Six-week Monday-first grid covering the month (always 42 cells). */
export function monthGrid(key: MonthKey): CalendarCell[] {
  const first = `${String(key.year).padStart(4, "0")}-${pad2(key.month)}-01`;
  const dayOfWeek = new Date(
    Date.UTC(key.year, key.month - 1, 1),
  ).getUTCDay();
  const offset = (dayOfWeek + 6) % 7; // Monday = 0
  const gridStart = addDays(first, -offset);
  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i += 1) {
    const date = addDays(gridStart, i);
    const cellMonth = Number(date.slice(5, 7));
    cells.push({
      date,
      day: Number(date.slice(8, 10)),
      inMonth: cellMonth === key.month,
    });
  }
  return cells;
}
