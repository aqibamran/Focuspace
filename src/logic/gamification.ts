// src/logic/gamification.ts — XP curve, levels, badge definitions (pure).
import { Stats, LevelInfo } from '../types/models';

export const SLOT_XP = 10; // per completed focus slot
export const SESSION_BONUS = 25; // finishing a full quick session
export const DAY_BONUS = 50; // completing every block in a day plan

export function xpNeed(level: number): number {
  return 70 + (level - 1) * 35;
}

export function levelFromXp(xp: number): LevelInfo {
  let level = 1;
  let rem = Math.max(0, xp);
  while (rem >= xpNeed(level)) {
    rem -= xpNeed(level);
    level++;
  }
  return { level, into: rem, need: xpNeed(level) };
}

export interface BadgeDef {
  id: string;
  icon: string;
  name: string;
  desc: string;
  test: (s: Stats) => boolean;
}

export const BADGES: BadgeDef[] = [
  { id: 'first', icon: 'check', name: 'First steps', desc: 'Finish your first session', test: (s) => s.sessions >= 1 },
  { id: 'deep', icon: 'bolt', name: 'Deep diver', desc: '10+ slots in one session', test: (s) => s.bestSessionSlots >= 10 },
  { id: 'streak7', icon: 'flame', name: 'Seven alight', desc: 'A 7-day streak', test: (s) => s.streak >= 7 },
  { id: 'slots100', icon: 'grid', name: 'Century', desc: '100 slots completed', test: (s) => s.totalSlots >= 100 },
  { id: 'focus500', icon: 'clock', name: 'Five hundred', desc: '500 focus minutes total', test: (s) => s.totalFocusMin >= 500 },
  { id: 'early', icon: 'sun', name: 'Early bird', desc: 'Finish a session before 9 am', test: (s) => s.earlyBird },
  { id: 'perfect', icon: 'calendar', name: 'Perfect Day', desc: 'Complete every block in a day plan', test: (s) => s.perfectDay },
];

export function newlyEarnedBadges(stats: Stats, alreadyEarned: string[]): string[] {
  return BADGES.filter((b) => !alreadyEarned.includes(b.id) && b.test(stats)).map((b) => b.id);
}
