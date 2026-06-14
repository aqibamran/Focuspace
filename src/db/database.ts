// src/db/database.ts — SQLite bootstrap. ALL schema & migrations live here;
// screens never touch SQL (they go through src/db/repositories/*).
import * as SQLite from 'expo-sqlite';
import { TASK_COLORS } from '../theme/tokens';
import { uid, dayKey } from '../logic/time';

let db: SQLite.SQLiteDatabase | null = null;

/** Ordered migrations; PRAGMA user_version tracks progress. Append new
 *  statements as new array entries — never edit shipped ones. */
const MIGRATIONS: string[] = [
  `
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    position INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS presets (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    slot_min INTEGER NOT NULL,
    rest_min INTEGER NOT NULL,
    cycles INTEGER NOT NULL,
    tasks_json TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS stats (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    xp INTEGER NOT NULL DEFAULT 0,
    streak INTEGER NOT NULL DEFAULT 0,
    last_day TEXT,
    total_slots INTEGER NOT NULL DEFAULT 0,
    total_focus_min INTEGER NOT NULL DEFAULT 0,
    sessions INTEGER NOT NULL DEFAULT 0,
    best_session_slots INTEGER NOT NULL DEFAULT 0,
    early_bird INTEGER NOT NULL DEFAULT 0,
    perfect_day INTEGER NOT NULL DEFAULT 0,
    goal_min INTEGER NOT NULL DEFAULT 60
  );
  CREATE TABLE IF NOT EXISTS day_minutes (
    day TEXT PRIMARY KEY NOT NULL,
    minutes INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS badges (
    id TEXT PRIMARY KEY NOT NULL,
    earned_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    label TEXT NOT NULL,
    slots INTEGER NOT NULL,
    minutes INTEGER NOT NULL,
    xp INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS blocks (
    id TEXT PRIMARY KEY NOT NULL,
    date TEXT NOT NULL,
    name TEXT NOT NULL,
    start_min INTEGER NOT NULL,
    end_min INTEGER NOT NULL,
    type TEXT NOT NULL DEFAULT 'single',
    color TEXT NOT NULL,
    slot_min INTEGER NOT NULL DEFAULT 10,
    rest_min INTEGER NOT NULL DEFAULT 2,
    cycles INTEGER NOT NULL DEFAULT 2,
    alarm INTEGER NOT NULL DEFAULT 1,
    prealert INTEGER NOT NULL DEFAULT 1,
    end_nudge INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'upcoming',
    xp INTEGER NOT NULL DEFAULT 0,
    minutes INTEGER NOT NULL DEFAULT 0,
    alarm_at_min INTEGER
  );
  CREATE INDEX IF NOT EXISTS idx_blocks_date ON blocks(date);
  CREATE TABLE IF NOT EXISTS routines (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    blocks_json TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS active_session (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    json TEXT NOT NULL
  );
  `,
];

export function getDb(): SQLite.SQLiteDatabase {
  if (!db) {
    db = SQLite.openDatabaseSync('cadence.db');
    db.execSync('PRAGMA journal_mode = WAL;');
    migrate(db);
    seedIfEmpty(db);
  }
  return db;
}

function migrate(d: SQLite.SQLiteDatabase): void {
  const row = d.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  for (let i = version; i < MIGRATIONS.length; i++) {
    d.execSync('BEGIN;');
    try {
      d.execSync(MIGRATIONS[i]!);
      d.execSync(`PRAGMA user_version = ${i + 1};`);
      d.execSync('COMMIT;');
    } catch (e) {
      d.execSync('ROLLBACK;');
      throw e;
    }
  }
}

function seedIfEmpty(d: SQLite.SQLiteDatabase): void {
  const stats = d.getFirstSync<{ id: number }>('SELECT id FROM stats WHERE id = 1');
  if (!stats) {
    d.runSync('INSERT INTO stats (id) VALUES (1)');
  }
  const taskCount = d.getFirstSync<{ n: number }>('SELECT COUNT(*) AS n FROM tasks');
  if ((taskCount?.n ?? 0) === 0) {
    const defaults = ['Write report', 'Study Spanish', 'Tidy desk'];
    defaults.forEach((name, i) => {
      d.runSync('INSERT INTO tasks (id, name, color, position) VALUES (?, ?, ?, ?)', [
        uid(),
        name,
        TASK_COLORS[i % TASK_COLORS.length] ?? '#8A9B8E',
        i,
      ]);
    });
  }
  const presetCount = d.getFirstSync<{ n: number }>('SELECT COUNT(*) AS n FROM presets');
  if ((presetCount?.n ?? 0) === 0) {
    const mk = (names: string[]) =>
      JSON.stringify(
        names.map((name, i) => ({ id: uid(), name, color: TASK_COLORS[i % TASK_COLORS.length] }))
      );
    d.runSync('INSERT INTO presets (id, name, slot_min, rest_min, cycles, tasks_json) VALUES (?, ?, ?, ?, ?, ?)', [
      uid(),
      'Deep work mix',
      10,
      2,
      4,
      mk(['Spec draft', 'Code review', 'Inbox zero']),
    ]);
    d.runSync('INSERT INTO presets (id, name, slot_min, rest_min, cycles, tasks_json) VALUES (?, ?, ?, ?, ?, ?)', [
      uid(),
      'Morning admin',
      5,
      1,
      3,
      mk(['Email', 'Day planning']),
    ]);
  }
  const routineCount = d.getFirstSync<{ n: number }>('SELECT COUNT(*) AS n FROM routines');
  if ((routineCount?.n ?? 0) === 0) {
    const weekday = JSON.stringify([
      { name: 'Deep work mix', startMin: 540, endMin: 630, type: 'switch', color: TASK_COLORS[1], slotMin: 10, restMin: 2, cycles: 2 },
      { name: 'Emails', startMin: 660, endMin: 690, type: 'single', color: TASK_COLORS[2], slotMin: 10, restMin: 2, cycles: 2 },
      { name: 'Project block', startMin: 780, endMin: 870, type: 'single', color: TASK_COLORS[0], slotMin: 10, restMin: 2, cycles: 2 },
    ]);
    d.runSync('INSERT INTO routines (id, name, blocks_json) VALUES (?, ?, ?)', [uid(), 'Weekday', weekday]);
  }

  seedTodayBlocksIfEmpty(d);
}

/** Seed a believable day plan for today on first launch, anchored to the
 *  real clock so there's always an upcoming block to demo the alarm flow.
 *  Statuses are derived later by the agenda's missed-sweep; we just place a
 *  couple in the past (done/missed) and a few ahead. */
function seedTodayBlocksIfEmpty(d: SQLite.SQLiteDatabase): void {
  const today = dayKey();
  const existing = d.getFirstSync<{ n: number }>('SELECT COUNT(*) AS n FROM blocks WHERE date = ?', [today]);
  if ((existing?.n ?? 0) > 0) return;

  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  // First upcoming block starts a few minutes out, rounded to the next 5.
  const soon = Math.ceil((nowMin + 4) / 5) * 5;

  type Seed = {
    name: string; start: number; end: number; type: 'single' | 'switch';
    colorIdx: number; status: 'done' | 'missed' | 'upcoming'; slot?: number; rest?: number; cycles?: number;
  };
  const seeds: Seed[] = [
    { name: 'Morning warm-up', start: soon - 120, end: soon - 75, type: 'single', colorIdx: 0, status: 'done' },
    { name: 'Deep work mix', start: soon, end: soon + 60, type: 'switch', colorIdx: 1, status: 'upcoming', slot: 10, rest: 2, cycles: 2 },
    { name: 'Emails', start: soon + 90, end: soon + 120, type: 'single', colorIdx: 2, status: 'upcoming' },
    { name: 'Spanish drills', start: soon + 150, end: soon + 195, type: 'switch', colorIdx: 3, status: 'upcoming', slot: 5, rest: 1, cycles: 2 },
  ];

  for (const s of seeds) {
    if (s.end <= 0 || s.start >= 24 * 60) continue;
    const isDone = s.status === 'done';
    d.runSync(
      `INSERT INTO blocks (id, date, name, start_min, end_min, type, color, slot_min, rest_min,
        cycles, alarm, prealert, end_nudge, status, xp, minutes, alarm_at_min)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uid(),
        today,
        s.name,
        Math.max(0, s.start),
        s.end,
        s.type,
        TASK_COLORS[s.colorIdx % TASK_COLORS.length] ?? '#8A9B8E',
        s.slot ?? 10,
        s.rest ?? 2,
        s.cycles ?? 2,
        1,
        1,
        0,
        s.status,
        isDone ? 30 : 0,
        isDone ? s.end - s.start : 0,
        null,
      ]
    );
  }
}
