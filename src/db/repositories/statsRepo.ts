// src/db/repositories/statsRepo.ts — lifetime stats, badges, weekly minutes,
// history; plus the three "credit" operations (session, single block, day bonus).
import { getDb } from '../database';
import { Stats, HistoryEntry, DayMinutes } from '../../types/models';
import { dayKey, daysAgoKey } from '../../logic/time';
import { newlyEarnedBadges, DAY_BONUS } from '../../logic/gamification';

interface StatsRow {
  xp: number;
  streak: number;
  last_day: string | null;
  total_slots: number;
  total_focus_min: number;
  sessions: number;
  best_session_slots: number;
  early_bird: number;
  perfect_day: number;
  goal_min: number;
}

function rowToStats(r: StatsRow): Stats {
  return {
    xp: r.xp,
    streak: r.streak,
    lastDay: r.last_day,
    totalSlots: r.total_slots,
    totalFocusMin: r.total_focus_min,
    sessions: r.sessions,
    bestSessionSlots: r.best_session_slots,
    earlyBird: r.early_bird === 1,
    perfectDay: r.perfect_day === 1,
    goalMin: r.goal_min,
  };
}

function writeStats(s: Stats): void {
  getDb().runSync(
    `UPDATE stats SET xp=?, streak=?, last_day=?, total_slots=?, total_focus_min=?,
     sessions=?, best_session_slots=?, early_bird=?, perfect_day=?, goal_min=? WHERE id=1`,
    [
      s.xp,
      s.streak,
      s.lastDay,
      s.totalSlots,
      s.totalFocusMin,
      s.sessions,
      s.bestSessionSlots,
      s.earlyBird ? 1 : 0,
      s.perfectDay ? 1 : 0,
      s.goalMin,
    ]
  );
}

function earnBadges(stats: Stats): string[] {
  const db = getDb();
  const earned = db.getAllSync<{ id: string }>('SELECT id FROM badges').map((r) => r.id);
  const fresh = newlyEarnedBadges(stats, earned);
  for (const id of fresh) {
    db.runSync('INSERT OR IGNORE INTO badges (id, earned_at) VALUES (?, ?)', [id, new Date().toISOString()]);
  }
  return fresh;
}

export interface CreditInput {
  label: string;
  slots: number;
  minutes: number;
  xp: number;
}

export const statsRepo = {
  get(): Stats {
    const row = getDb().getFirstSync<StatsRow>('SELECT * FROM stats WHERE id = 1');
    if (!row) throw new Error('stats row missing — db not seeded');
    return rowToStats(row);
  },

  earnedBadgeIds(): string[] {
    return getDb().getAllSync<{ id: string }>('SELECT id FROM badges').map((r) => r.id);
  },

  week(days = 7): DayMinutes[] {
    const db = getDb();
    const out: DayMinutes[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const day = daysAgoKey(i);
      const row = db.getFirstSync<{ minutes: number }>('SELECT minutes FROM day_minutes WHERE day = ?', [day]);
      out.push({ day, minutes: row?.minutes ?? 0 });
    }
    return out;
  },

  history(limit = 30): HistoryEntry[] {
    return getDb().getAllSync<HistoryEntry>(
      'SELECT id, date, label, slots, minutes, xp FROM history ORDER BY id DESC LIMIT ?',
      [limit]
    );
  },

  setGoal(goalMin: number): void {
    getDb().runSync('UPDATE stats SET goal_min = ? WHERE id = 1', [goalMin]);
  },

  /** Credit a finished quick/switch session or a single-focus block run.
   *  Returns updated stats + any newly earned badge ids. */
  credit(input: CreditInput): { stats: Stats; newBadges: string[] } {
    const db = getDb();
    let result: { stats: Stats; newBadges: string[] } = { stats: this.get(), newBadges: [] };
    db.withTransactionSync(() => {
      const prev = this.get();
      const today = dayKey();
      let streak = prev.streak;
      if (prev.lastDay !== today) {
        streak = prev.lastDay === daysAgoKey(1) ? streak + 1 : 1;
      }
      const next: Stats = {
        ...prev,
        xp: prev.xp + input.xp,
        streak,
        lastDay: today,
        totalSlots: prev.totalSlots + input.slots,
        totalFocusMin: prev.totalFocusMin + input.minutes,
        sessions: prev.sessions + 1,
        bestSessionSlots: Math.max(prev.bestSessionSlots, input.slots),
        earlyBird: prev.earlyBird || new Date().getHours() < 9,
      };
      writeStats(next);
      db.runSync(
        'INSERT INTO day_minutes (day, minutes) VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET minutes = minutes + excluded.minutes',
        [today, input.minutes]
      );
      db.runSync('INSERT INTO history (date, label, slots, minutes, xp) VALUES (?, ?, ?, ?, ?)', [
        today,
        input.label,
        input.slots,
        input.minutes,
        input.xp,
      ]);
      result = { stats: next, newBadges: earnBadges(next) };
    });
    return result;
  },

  /** Day-plan completion bonus; +DAY_BONUS XP only on a perfect day. */
  applyDayBonus(perfect: boolean): { stats: Stats; newBadges: string[]; bonus: number } {
    const bonus = perfect ? DAY_BONUS : 0;
    const db = getDb();
    let result = { stats: this.get(), newBadges: [] as string[], bonus };
    db.withTransactionSync(() => {
      const prev = this.get();
      const next: Stats = { ...prev, xp: prev.xp + bonus, perfectDay: prev.perfectDay || perfect };
      writeStats(next);
      result = { stats: next, newBadges: earnBadges(next), bonus };
    });
    return result;
  },

  todayMinutes(): number {
    const row = getDb().getFirstSync<{ minutes: number }>('SELECT minutes FROM day_minutes WHERE day = ?', [
      dayKey(),
    ]);
    return row?.minutes ?? 0;
  },
};
