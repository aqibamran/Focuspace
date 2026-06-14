// src/db/repositories/sessionRepo.ts — persistence for the active session so
// it survives the app being backgrounded or killed.
import { getDb } from '../database';
import { ActiveSession } from '../../types/models';

export const sessionRepo = {
  get(): ActiveSession | null {
    const row = getDb().getFirstSync<{ json: string }>('SELECT json FROM active_session WHERE id = 1');
    if (!row) return null;
    try {
      return JSON.parse(row.json) as ActiveSession;
    } catch {
      return null;
    }
  },

  save(s: ActiveSession): void {
    getDb().runSync(
      'INSERT INTO active_session (id, json) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET json = excluded.json',
      [JSON.stringify(s)]
    );
  },

  clear(): void {
    getDb().runSync('DELETE FROM active_session WHERE id = 1');
  },
};
