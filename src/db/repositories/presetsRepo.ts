// src/db/repositories/presetsRepo.ts
import { getDb } from '../database';
import { Preset, Task } from '../../types/models';
import { uid } from '../../logic/time';

interface PresetRow {
  id: string;
  name: string;
  slot_min: number;
  rest_min: number;
  cycles: number;
  tasks_json: string;
}

function rowToPreset(r: PresetRow): Preset {
  let tasks: Task[] = [];
  try {
    tasks = JSON.parse(r.tasks_json) as Task[];
  } catch {
    tasks = [];
  }
  return { id: r.id, name: r.name, slotMin: r.slot_min, restMin: r.rest_min, cycles: r.cycles, tasks };
}

export const presetsRepo = {
  list(): Preset[] {
    return getDb().getAllSync<PresetRow>('SELECT * FROM presets').map(rowToPreset);
  },

  add(input: Omit<Preset, 'id'>): Preset {
    const preset: Preset = { ...input, id: uid() };
    getDb().runSync(
      'INSERT INTO presets (id, name, slot_min, rest_min, cycles, tasks_json) VALUES (?, ?, ?, ?, ?, ?)',
      [preset.id, preset.name, preset.slotMin, preset.restMin, preset.cycles, JSON.stringify(preset.tasks)]
    );
    return preset;
  },

  remove(id: string): void {
    getDb().runSync('DELETE FROM presets WHERE id = ?', [id]);
  },
};
