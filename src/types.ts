export interface ClockRecord {
  date: string; // YYYY-MM-DD
  clockIn: string | null; // ISO string
  clockOut: string | null; // ISO string
}

export type Tab = 'clock' | 'history';
