/** 65 → "01:05" — elapsed time in a recording, never a time of day. */
export function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** 960 → "4:00 PM" (minutes after midnight). */
export function formatClock(minutes: number, withMeridiem = true) {
  const h24 = Math.floor(minutes / 60) % 24;
  const m = String(Math.floor(minutes) % 60).padStart(2, '0');
  const h = ((h24 + 11) % 12) + 1;
  return withMeridiem ? `${h}:${m} ${h24 < 12 ? 'AM' : 'PM'}` : `${h}:${m}`;
}

/** Time of day during a live tour: the tour's start plus elapsed video time. */
export function clockAt(startMinutes: number, tourTime: number, withMeridiem = true) {
  return formatClock(startMinutes + Math.floor(tourTime / 60), withMeridiem);
}

export function nowClock(d = new Date()) {
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}
