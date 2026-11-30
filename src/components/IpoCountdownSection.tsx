import { Calendar, Clock } from 'lucide-react';
import { useEffect, useState } from 'react';

const IPO_TARGET_STORAGE_KEY = 'clickbank_mint_ipo_target_v1';
const DEFAULT_IPO_TARGET_ISO = '2027-03-01T14:30:00.000Z';

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  reached: boolean;
}

function loadTargetTimestamp(): number {
  try {
    const raw = window.localStorage.getItem(IPO_TARGET_STORAGE_KEY);
    if (raw) {
      const parsed = Date.parse(raw);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return Date.parse(DEFAULT_IPO_TARGET_ISO);
}

function toLocalDateTimeInputValue(timestampMs: number): string {
  const date = new Date(timestampMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function computeCountdown(targetMs: number, nowMs: number): CountdownParts {
  const diff = Math.max(0, targetMs - nowMs);
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, reached: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, reached: false };
}

export function IpoCountdownSection() {
  const [targetMs, setTargetMs] = useState<number>(() => loadTargetTimestamp());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [editing, setEditing] = useState(false);
  const [draftDateTime, setDraftDateTime] = useState<string>(() =>
    toLocalDateTimeInputValue(loadTargetTimestamp())
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const parts = computeCountdown(targetMs, nowMs);
  const targetFormatted = new Date(targetMs).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const handleSaveTarget = () => {
    const parsed = Date.parse(draftDateTime);
    if (!Number.isFinite(parsed)) return;
    setTargetMs(parsed);
    try {
      window.localStorage.setItem(IPO_TARGET_STORAGE_KEY, new Date(parsed).toISOString());
    } catch {
      // Ignore storage errors
    }
    setEditing(false);
  };

  const handleResetDefault = () => {
    const defaultMs = Date.parse(DEFAULT_IPO_TARGET_ISO);
    setTargetMs(defaultMs);
    setDraftDateTime(toLocalDateTimeInputValue(defaultMs));
    try {
      window.localStorage.removeItem(IPO_TARGET_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setEditing(false);
  };

  const segments = [
    { label: 'Days', value: String(parts.days).padStart(2, '0') },
    { label: 'Hours', value: String(parts.hours).padStart(2, '0') },
    { label: 'Minutes', value: String(parts.minutes).padStart(2, '0') },
    { label: 'Seconds', value: String(parts.seconds).padStart(2, '0') },
  ];

  return (
    <section
      aria-label="IPO Launch Countdown"
      className="max-w-7xl mx-auto px-4 sm:px-8 pb-10 pt-2"
    >
      <div className="bg-[#131C26] border border-slate-800/90 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>Upcoming Public Launch</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-amber-400">
                Target Date: {targetFormatted}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Clock className="w-5 h-5 text-amber-400 shrink-0" />
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-100">
                IPO Launch Countdown
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              {parts.reached
                ? 'Target launch timestamp reached. Adjust the target date below for your next milestone window.'
                : 'Live countdown to your planned public launch window. Game coins and ClickBank Energy remain simulated and are not SEC-registered shares.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 shrink-0">
            <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
              {segments.map((seg) => (
                <div
                  key={seg.label}
                  className="min-w-[68px] sm:min-w-[78px] px-3 py-3 rounded-xl bg-[#0B1117] border border-slate-800 text-center"
                >
                  <span className="block font-mono tabular-nums text-2xl sm:text-3xl font-bold text-amber-400 leading-none">
                    {seg.value}
                  </span>
                  <span className="mt-1.5 block text-[11px] font-medium text-slate-400">
                    {seg.label}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setDraftDateTime(toLocalDateTimeInputValue(targetMs));
                setEditing((prev) => !prev);
              }}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg bg-[#0B1117] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{editing ? 'Close' : 'Set Target Date'}</span>
            </button>
          </div>
        </div>

        {editing && (
          <div className="mt-5 pt-5 border-t border-slate-800 flex flex-wrap items-end gap-3">
            <div>
              <label
                htmlFor="ipo-target-datetime"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Planned Target Date & Time
              </label>
              <input
                id="ipo-target-datetime"
                type="datetime-local"
                value={draftDateTime}
                onChange={(e) => setDraftDateTime(e.target.value)}
                className="min-h-[40px] px-3 py-2 rounded-lg bg-[#0B1117] border border-slate-700 text-xs font-mono text-slate-100 focus:outline-none focus:border-amber-400"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveTarget}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Save Target Date
            </button>

            <button
              type="button"
              onClick={handleResetDefault}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0B1117] hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Reset Default
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
