import { LIVE_START_MINUTES } from '../data/sampleData';

/** 65 → "01:05" */
export function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Wall-clock time during the live tour: tour start + video time ("10:06 AM"). */
export function clockAt(tourTime: number, withMeridiem = true) {
  const total = LIVE_START_MINUTES + Math.floor(tourTime / 60);
  const h24 = Math.floor(total / 60) % 24;
  const m = String(total % 60).padStart(2, '0');
  const h = ((h24 + 11) % 12) + 1;
  return withMeridiem ? `${h}:${m} ${h24 < 12 ? 'AM' : 'PM'}` : `${h}:${m}`;
}

export function nowClock(d = new Date()) {
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}
