import type { ClockRecord } from './types';

const STORAGE_KEY = 'time-clock-records';

export function loadRecords(): ClockRecord[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}

export function saveRecords(records: ClockRecord[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

export function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function getTodayRecord(records: ClockRecord[]): ClockRecord | undefined {
  return records.find(r => r.date === getTodayKey());
}

export function clockIn(records: ClockRecord[]): ClockRecord[] {
  const today = getTodayKey();
  const existing = records.find(r => r.date === today);
  if (existing) {
    if (!existing.clockIn) existing.clockIn = new Date().toISOString();
    return [...records];
  }
  return [...records, { date: today, clockIn: new Date().toISOString(), clockOut: null }];
}

export function clockOut(records: ClockRecord[]): ClockRecord[] {
  const today = getTodayKey();
  return records.map(r =>
    r.date === today ? { ...r, clockOut: new Date().toISOString() } : r
  );
}

export function getMonthRecords(records: ClockRecord[], year: number, month: number): ClockRecord[] {
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  return records.filter(r => r.date.startsWith(prefix));
}

export function calcHours(record: ClockRecord): number {
  if (!record.clockIn || !record.clockOut) return 0;
  const diff = new Date(record.clockOut).getTime() - new Date(record.clockIn).getTime();
  return Math.max(0, diff / (1000 * 60 * 60));
}

export function calcMonthTotal(records: ClockRecord[]): number {
  return records.reduce((sum, r) => sum + calcHours(r), 0);
}
