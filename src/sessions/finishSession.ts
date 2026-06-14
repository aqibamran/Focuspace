// src/sessions/finishSession.ts — credits a finished session/block to stats,
// updates the owning Day Plan block, checks for whole-day completion, and
// routes to the right celebration. Centralized so active.tsx and block.tsx
// share identical completion behavior.
import { router } from 'expo-router';
import { SessionSummary } from '../types/models';
import { statsRepo } from '../db/repositories/statsRepo';
import { dayPlanRepo } from '../db/repositories/dayPlanRepo';
import { sessionRepo } from '../db/repositories/sessionRepo';
import { dayKey, minuteOfDay } from '../logic/time';
import { rescheduleBlockAlarms } from '../services/notifications';

const PENDING_KEY_DAY = 'pending_day_summary';
const PENDING_KEY_SESSION = 'pending_session_summary';

import { getDb } from '../db/database';

function stash(key: string, value: unknown): void {
  getDb().runSync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, JSON.stringify(value)]
  );
}
export function readStash<T>(key: string): T | null {
  const row = getDb().getFirstSync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
  if (!row) return null;
  getDb().runSync('DELETE FROM settings WHERE key = ?', [key]);
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return null;
  }
}

export const SESSION_SUMMARY_KEY = PENDING_KEY_SESSION;
export const DAY_SUMMARY_KEY = PENDING_KEY_DAY;

/** Credit a completed session/block run, then navigate to the celebration. */
export function finishSession(summary: SessionSummary, blockId: string | null): void {
  sessionRepo.clear();

  const credit = statsRepo.credit({
    label: summary.label,
    slots: summary.slots,
    minutes: summary.minutes,
    xp: summary.xp,
  });

  let newBadges = credit.newBadges;

  if (blockId) {
    dayPlanRepo.setStatus(blockId, 'done', summary.xp, summary.minutes);
    const today = dayKey();
    rescheduleBlockAlarms(dayPlanRepo.forDate(today));

    const blocks = dayPlanRepo.forDate(today);
    const unresolved = blocks.filter((b) => b.status === 'upcoming' || b.status === 'active');
    const done = blocks.filter((b) => b.status === 'done');

    if (unresolved.length === 0 && done.length > 0) {
      const perfect = done.length === blocks.length;
      const dayCredit = statsRepo.applyDayBonus(perfect);
      newBadges = [...new Set([...newBadges, ...dayCredit.newBadges])];
      stash(DAY_SUMMARY_KEY, {
        summary: {
          xp: summary.xp + dayCredit.bonus,
          bonus: dayCredit.bonus,
          minutes: done.reduce((s, b) => s + b.minutes, 0),
          blocksDone: done.length,
          blocksTotal: blocks.length,
        },
        newBadges,
      });
      router.replace('/session/day-complete');
      return;
    }
  }

  stash(SESSION_SUMMARY_KEY, { summary, newBadges, fromBlock: !!blockId });
  router.replace('/session/complete');
}

/** True if today's date rolled over since the block's date (used nowhere yet
 *  but exported for completeness of the data layer). */
export function isStale(blockDate: string): boolean {
  return blockDate !== dayKey() && minuteOfDay() >= 0;
}
