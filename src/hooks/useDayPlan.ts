// src/hooks/useDayPlan.ts — today's blocks with live status sweeping,
// notification scheduling, and CRUD that screens can call directly.
import { useCallback, useEffect, useState } from 'react';
import { Block, Routine } from '../types/models';
import { dayPlanRepo } from '../db/repositories/dayPlanRepo';
import { routinesRepo } from '../db/repositories/routinesRepo';
import { dayKey, minuteOfDay } from '../logic/time';
import { rescheduleBlockAlarms } from '../services/notifications';

export interface DayPlanApi {
  blocks: Block[];
  loading: boolean;
  error: string | null;
  nowMin: number;
  reload: () => void;
  save: (b: Block) => void;
  remove: (id: string) => void;
  snooze: (id: string, minutes: number) => void;
  markMissed: (id: string) => void;
  applyRoutine: (r: Routine) => void;
  saveAsRoutine: (name: string) => void;
}

export function useDayPlan(): DayPlanApi {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nowMin, setNowMin] = useState(() => minuteOfDay());
  const today = dayKey();

  const reload = useCallback(() => {
    try {
      const m = minuteOfDay();
      dayPlanRepo.sweepMissed(today, m);
      const next = dayPlanRepo.forDate(today);
      setBlocks(next);
      setError(null);
      rescheduleBlockAlarms(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load day plan');
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => {
    reload();
  }, [reload]);

  // Minute ticker: moves the now-line and sweeps missed blocks.
  useEffect(() => {
    const t = setInterval(() => {
      const m = minuteOfDay();
      setNowMin(m);
      if (dayPlanRepo.sweepMissed(today, m)) {
        setBlocks(dayPlanRepo.forDate(today));
      }
    }, 15000);
    return () => clearInterval(t);
  }, [today]);

  const save = useCallback(
    (b: Block) => {
      const status = minuteOfDay() >= b.endMin && b.status !== 'done' ? 'missed' : b.status;
      dayPlanRepo.upsert({ ...b, status });
      reload();
    },
    [reload]
  );

  const remove = useCallback(
    (id: string) => {
      dayPlanRepo.remove(id);
      reload();
    },
    [reload]
  );

  const snooze = useCallback(
    (id: string, minutes: number) => {
      dayPlanRepo.snooze(id, minuteOfDay() + minutes);
      reload();
    },
    [reload]
  );

  const markMissed = useCallback(
    (id: string) => {
      dayPlanRepo.setStatus(id, 'missed');
      reload();
    },
    [reload]
  );

  const applyRoutine = useCallback(
    (r: Routine) => {
      dayPlanRepo.replaceDate(today, routinesRepo.toBlocks(r, today, minuteOfDay()));
      reload();
    },
    [today, reload]
  );

  const saveAsRoutine = useCallback(
    (name: string) => {
      if (blocks.length === 0) return;
      routinesRepo.add(
        name,
        blocks.map(({ name: n, startMin, endMin, type, color, slotMin, restMin, cycles }) => ({
          name: n,
          startMin,
          endMin,
          type,
          color,
          slotMin,
          restMin,
          cycles,
        }))
      );
    },
    [blocks]
  );

  return { blocks, loading, error, nowMin, reload, save, remove, snooze, markMissed, applyRoutine, saveAsRoutine };
}

/** Lightweight "is a block due?" check for the global alarm watcher. */
export function getDueBlock(): Block | null {
  return dayPlanRepo.due(dayKey(), minuteOfDay());
}
