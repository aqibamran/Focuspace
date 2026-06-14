// src/db/repositories/dayPlanRepo.ts — Day Plan blocks for a given date.
import { getDb } from '../database';
import { Block, BlockStatus, BlockType } from '../../types/models';

interface BlockRow {
  id: string;
  date: string;
  name: string;
  start_min: number;
  end_min: number;
  type: string;
  color: string;
  slot_min: number;
  rest_min: number;
  cycles: number;
  alarm: number;
  prealert: number;
  end_nudge: number;
  status: string;
  xp: number;
  minutes: number;
  alarm_at_min: number | null;
}

function rowToBlock(r: BlockRow): Block {
  return {
    id: r.id,
    date: r.date,
    name: r.name,
    startMin: r.start_min,
    endMin: r.end_min,
    type: r.type as BlockType,
    color: r.color,
    slotMin: r.slot_min,
    restMin: r.rest_min,
    cycles: r.cycles,
    alarm: r.alarm === 1,
    prealert: r.prealert === 1,
    endNudge: r.end_nudge === 1,
    status: r.status as BlockStatus,
    xp: r.xp,
    minutes: r.minutes,
    alarmAtMin: r.alarm_at_min,
  };
}

export const dayPlanRepo = {
  forDate(date: string): Block[] {
    return getDb()
      .getAllSync<BlockRow>('SELECT * FROM blocks WHERE date = ? ORDER BY start_min ASC', [date])
      .map(rowToBlock);
  },

  get(id: string): Block | null {
    const row = getDb().getFirstSync<BlockRow>('SELECT * FROM blocks WHERE id = ?', [id]);
    return row ? rowToBlock(row) : null;
  },

  upsert(b: Block): void {
    getDb().runSync(
      `INSERT INTO blocks (id, date, name, start_min, end_min, type, color, slot_min, rest_min,
        cycles, alarm, prealert, end_nudge, status, xp, minutes, alarm_at_min)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
        date=excluded.date, name=excluded.name, start_min=excluded.start_min, end_min=excluded.end_min,
        type=excluded.type, color=excluded.color, slot_min=excluded.slot_min, rest_min=excluded.rest_min,
        cycles=excluded.cycles, alarm=excluded.alarm, prealert=excluded.prealert, end_nudge=excluded.end_nudge,
        status=excluded.status, xp=excluded.xp, minutes=excluded.minutes, alarm_at_min=excluded.alarm_at_min`,
      [
        b.id,
        b.date,
        b.name,
        b.startMin,
        b.endMin,
        b.type,
        b.color,
        b.slotMin,
        b.restMin,
        b.cycles,
        b.alarm ? 1 : 0,
        b.prealert ? 1 : 0,
        b.endNudge ? 1 : 0,
        b.status,
        b.xp,
        b.minutes,
        b.alarmAtMin,
      ]
    );
  },

  remove(id: string): void {
    getDb().runSync('DELETE FROM blocks WHERE id = ?', [id]);
  },

  setStatus(id: string, status: BlockStatus, xp = 0, minutes = 0): void {
    getDb().runSync('UPDATE blocks SET status = ?, xp = ?, minutes = ? WHERE id = ?', [status, xp, minutes, id]);
  },

  snooze(id: string, alarmAtMin: number): void {
    getDb().runSync('UPDATE blocks SET alarm_at_min = ? WHERE id = ?', [alarmAtMin, id]);
  },

  /** First block whose (possibly snoozed) alarm time has arrived. */
  due(date: string, nowMin: number): Block | null {
    const blocks = this.forDate(date);
    return (
      blocks.find(
        (b) =>
          (b.status === 'upcoming' || b.status === 'active') &&
          b.alarm &&
          nowMin >= (b.alarmAtMin ?? b.startMin) &&
          nowMin < b.endMin
      ) ?? null
    );
  },

  /** Mark expired upcoming/active blocks as missed; returns true if changed. */
  sweepMissed(date: string, nowMin: number): boolean {
    const res = getDb().runSync(
      "UPDATE blocks SET status = 'missed' WHERE date = ? AND status IN ('upcoming','active') AND end_min <= ?",
      [date, Math.floor(nowMin)]
    );
    return res.changes > 0;
  },

  replaceDate(date: string, blocks: Block[]): void {
    const db = getDb();
    db.withTransactionSync(() => {
      db.runSync('DELETE FROM blocks WHERE date = ?', [date]);
      blocks.forEach((b) => this.upsert(b));
    });
  },
};
