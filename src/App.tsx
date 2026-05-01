import { useState, useEffect, useCallback } from 'react';
import {
  loadRecords,
  saveRecords,
  getTodayRecord,
  clockIn,
  clockOut,
  getMonthRecords,
  calcHours,
  calcMonthTotal,
} from './storage';
import type { ClockRecord, Tab } from './types';
import './App.css';

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

function formatTime(iso: string | null): string {
  if (!iso) return '--:--';
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function formatHours(h: number): string {
  const hrs = Math.floor(h);
  const mins = Math.round((h - hrs) * 60);
  return `${hrs}h${mins > 0 ? String(mins).padStart(2, '0') + 'm' : ''}`;
}

function useNow() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function ClockPage({
  records,
  onUpdate,
}: {
  records: ClockRecord[];
  onUpdate: (r: ClockRecord[]) => void;
}) {
  const now = useNow();
  const today = getTodayRecord(records);
  const hasIn = !!today?.clockIn;
  const hasOut = !!today?.clockOut;

  const dateStr = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 周${WEEKDAYS[now.getDay()]}`;
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

  const handleClick = () => {
    if (hasOut) return;
    if (!hasIn) {
      onUpdate(clockIn(records));
    } else {
      onUpdate(clockOut(records));
    }
  };

  const btnClass = hasOut ? 'done' : hasIn ? 'clock-out' : 'clock-in';
  const btnIcon = hasOut ? '✓' : hasIn ? '\u{1F6AA}' : '\u{1F3E2}';
  const btnText = hasOut ? '已完成' : hasIn ? '下班打卡' : '上班打卡';

  const worked = today?.clockIn && today?.clockOut ? calcHours(today) : 0;

  return (
    <div className="clock-page">
      <div className="date-display">
        <div className="date">{dateStr}</div>
        <div className="time">{timeStr}</div>
      </div>

      <div className="clock-btn-wrapper">
        <div className={`clock-btn-ring ${!hasOut && hasIn ? 'active' : ''}`} />
        <button className={`clock-btn ${btnClass}`} onClick={handleClick}>
          <span className="btn-icon">{btnIcon}</span>
          <span className="btn-label">{btnText}</span>
        </button>
      </div>

      <div className="today-card">
        <h3>今日记录</h3>
        <div className="today-status">
          <div className="status-item">
            <div className="label">上班</div>
            <div className={`value ${!hasIn ? 'empty' : ''}`}>
              {formatTime(today?.clockIn ?? null)}
            </div>
          </div>
          <div className="status-item">
            <div className="label">下班</div>
            <div className={`value ${!hasOut ? 'empty' : ''}`}>
              {formatTime(today?.clockOut ?? null)}
            </div>
          </div>
          <div className="status-item">
            <div className="label">时长</div>
            <div className={`value ${!worked ? 'empty' : ''}`}>
              {worked ? formatHours(worked) : '--'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function HistoryPage({ records }: { records: ClockRecord[] }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const prevMonth = () => {
    if (month === 1) { setYear(y => y - 1); setMonth(12); }
    else setMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (month === 12) { setYear(y => y + 1); setMonth(1); }
    else setMonth(m => m + 1);
  };

  const monthRecords = getMonthRecords(records, year, month);
  const total = calcMonthTotal(monthRecords);
  const days = monthRecords.filter(r => r.clockIn && r.clockOut).length;
  const avg = days > 0 ? total / days : 0;

  const sorted = [...monthRecords].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="history-page">
      <div className="month-selector">
        <button onClick={prevMonth}>&lt;</button>
        <span className="month-label">{year}年{month}月</span>
        <button onClick={nextMonth}>&gt;</button>
      </div>

      <div className="summary-card">
        <div className="summary-item">
          <div className="s-value">{days}</div>
          <div className="s-label">出勤天数</div>
        </div>
        <div className="summary-item">
          <div className="s-value">{formatHours(total)}</div>
          <div className="s-label">总工时</div>
        </div>
        <div className="summary-item">
          <div className="s-value">{avg ? formatHours(avg) : '--'}</div>
          <div className="s-label">日均</div>
        </div>
      </div>

      <div className="record-list">
        {sorted.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">{'\u{1F4CB}'}</div>
            <div>暂无打卡记录</div>
          </div>
        )}
        {sorted.map(r => {
          const d = new Date(r.date + 'T00:00:00');
          const h = calcHours(r);
          return (
            <div className="record-row" key={r.date}>
              <div>
                <span className="r-date">
                  {d.getDate()}日
                  <span className="weekday">周{WEEKDAYS[d.getDay()]}</span>
                </span>
              </div>
              <div className="r-times">
                <span>{formatTime(r.clockIn)}</span>
                <span>-</span>
                <span>{formatTime(r.clockOut)}</span>
              </div>
              <div className="r-hours">{h > 0 ? formatHours(h) : '--'}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function App() {
  const [records, setRecords] = useState<ClockRecord[]>(loadRecords);
  const [tab, setTab] = useState<Tab>('clock');

  const handleUpdate = useCallback((updated: ClockRecord[]) => {
    setRecords(updated);
    saveRecords(updated);
  }, []);

  return (
    <div className="app">
      <div className="header">
        <h1>打卡助手</h1>
      </div>
      <div className="tab-bar">
        <button className={tab === 'clock' ? 'active' : ''} onClick={() => setTab('clock')}>
          打卡
        </button>
        <button className={tab === 'history' ? 'active' : ''} onClick={() => setTab('history')}>
          月度统计
        </button>
      </div>
      <div className="content">
        {tab === 'clock' ? (
          <ClockPage records={records} onUpdate={handleUpdate} />
        ) : (
          <HistoryPage records={records} />
        )}
      </div>
    </div>
  );
}
