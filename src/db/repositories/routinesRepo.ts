// src/db/repositories/routinesRepo.ts — reusable day templates.
import { getDb } from '../database';
import { Block, Routine, RoutineBlock } from '../../types/models';
import { uid } from '../../logic/time';

interface RoutineRow {
  id: string;
  name: string;
  blocks_json: string;
}

function rowToRoutine(r: RoutineRow): Routine {
  let blocks: RoutineBlock[] = [];
  try {
    blocks = JSON.parse(r.blocks_json) as RoutineBlock[];
  } catch {
    blocks = [];
  }
  return { id: r.id, name: r.name, blocks };
}

export const routinesRepo = {
  list(): Routine[] {
    return getDb().getAllSync<RoutineRow>('SELECT * FROM routines').map(rowToRoutine);
  },

  add(name: string, blocks: RoutineBlock[]): Routine {
    const routine: Routine = { id: uid(), name, blocks };
    getDb().runSync('INSERT INTO routines (id, name, blocks_json) VALUES (?, ?, ?)', [
      routine.id,
      routine.name,
      JSON.stringify(routine.blocks),
    ]);
    return routine;
  },

  remove(id: string): void {
    getDb().runSync('DELETE FROM routines WHERE id = ?', [id]);
  },

  /** Materialize a routine onto a date. Blocks already past `nowMin` (same
   *  day) come in as missed so history stays honest. */
  toBlocks(routine: Routine, date: string, nowMin: number | null): Block[] {
    return routine.blocks.map((rb) => ({
      ...rb,
      id: uid(),
      date,
      alarm: true,
      prealert: true,
      endNudge: false,
      status: nowMin !== null && nowMin >= rb.endMin ? 'missed' : 'upcoming',
      xp: 0,
      minutes: 0,
      alarmAtMin: null,
    }));
  },
};
