// src/db/repositories/settingsRepo.ts — typed key/value access (JSON in SQLite).
import { getDb } from '../database';
import { BlockRun } from '../../types/models';

function getJSON<T>(key: string, fallback: T): T {
  const row = getDb().getFirstSync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
  if (!row) return fallback;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return fallback;
  }
}

function setJSON<T>(key: string, value: T | null): void {
  if (value === null) {
    getDb().runSync('DELETE FROM settings WHERE key = ?', [key]);
  } else {
    getDb().runSync(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      [key, JSON.stringify(value)]
    );
  }
}

export interface QuickRhythm {
  slotMin: number;
  restMin: number;
  cycles: number;
}

const DEFAULT_RHYTHM: QuickRhythm = { slotMin: 10, restMin: 2, cycles: 4 };

export const settingsRepo = {
  getRhythm(): QuickRhythm {
    return getJSON<QuickRhythm>('quick_rhythm', DEFAULT_RHYTHM);
  },
  saveRhythm(r: QuickRhythm): void {
    setJSON('quick_rhythm', r);
  },
  getBlockRun(): BlockRun | null {
    return getJSON<BlockRun | null>('block_run', null);
  },
  saveBlockRun(run: BlockRun | null): void {
    setJSON('block_run', run);
  },
};
