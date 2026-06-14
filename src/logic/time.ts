// src/logic/time.ts — date & duration helpers (pure).

export function dayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

export function daysAgoKey(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return dayKey(d);
}

/** minutes from midnight, fractional */
export function minuteOfDay(d: Date = new Date()): number {
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
}

export function fmtClock(min: number): string {
  const m = Math.round(min);
  const h = Math.floor(m / 60) % 24;
  return `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')}`;
}

export function fmtClockAP(min: number): string {
  return `${fmtClock(min)} ${Math.round(min) % 1440 < 720 ? 'AM' : 'PM'}`;
}

export function fmtRange(startMin: number, endMin: number): string {
  return `${fmtClock(startMin)} – ${fmtClock(endMin)}`;
}

export function fmtDur(min: number): string {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

export function fmtHourLabel(h: number): string {
  return `${((h + 11) % 12) + 1} ${h < 12 ? 'AM' : 'PM'}`;
}

/** mm:ss for countdowns */
export function fmtTimer(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function todayTitle(): string {
  return new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

export function uid(): string {
  return 'id' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
