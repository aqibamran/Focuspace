// src/logic/homeData.ts — small presentational helpers for Home.
export { dayKey, minuteOfDay, fmtDur } from './time';

export function levelGreeting(d: Date = new Date()): string {
  const h = d.getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}
