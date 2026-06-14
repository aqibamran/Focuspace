// src/hooks/useBlockRunner.ts — countdown for a single-focus Day Plan block.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { BlockRun } from '../types/models';
import { settingsRepo } from '../db/repositories/settingsRepo';
import { feedback } from '../services/feedback';

export interface BlockRunner {
  run: BlockRun | null;
  loading: boolean;
  remainingMs: number;
  togglePause: () => void;
  /** Stop and report elapsed focus minutes. */
  stop: () => { elapsedMin: number; completed: boolean } | null;
}

export function startBlockRun(blockId: string, durationMin: number): void {
  const totalMs = durationMin * 60000;
  settingsRepo.saveBlockRun({
    blockId,
    totalMs,
    endsAt: Date.now() + totalMs,
    remainingMs: totalMs,
    running: true,
  });
}

export function useBlockRunner(onComplete: (elapsedMin: number) => void): BlockRunner {
  useKeepAwake();
  const [run, setRun] = useState<BlockRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [remainingMs, setRemainingMs] = useState(0);
  const doneRef = useRef(false);

  useEffect(() => {
    const sync = () => {
      setRun(settingsRepo.getBlockRun());
      setLoading(false);
    };
    sync();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') sync();
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!run) return;
    const compute = () =>
      run.running && run.endsAt !== null ? Math.max(0, run.endsAt - Date.now()) : run.remainingMs;
    setRemainingMs(compute());
    if (!run.running) return;
    const t = setInterval(() => {
      const rem = compute();
      setRemainingMs(rem);
      if (rem <= 0 && !doneRef.current) {
        doneRef.current = true;
        feedback.finish();
        settingsRepo.saveBlockRun(null);
        onComplete(Math.round(run.totalMs / 60000));
      }
    }, 250);
    return () => clearInterval(t);
  }, [run]);

  const togglePause = useCallback(() => {
    setRun((prev) => {
      if (!prev) return prev;
      const next: BlockRun = prev.running
        ? { ...prev, running: false, remainingMs: prev.endsAt !== null ? Math.max(0, prev.endsAt - Date.now()) : prev.remainingMs, endsAt: null }
        : { ...prev, running: true, endsAt: Date.now() + prev.remainingMs };
      settingsRepo.saveBlockRun(next);
      return next;
    });
    feedback.tap();
  }, []);

  const stop = useCallback(() => {
    if (!run) return null;
    const rem = run.running && run.endsAt !== null ? Math.max(0, run.endsAt - Date.now()) : run.remainingMs;
    const elapsedMin = Math.round((run.totalMs - rem) / 60000);
    settingsRepo.saveBlockRun(null);
    return { elapsedMin, completed: rem <= 0 };
  }, [run]);

  return { run, loading, remainingMs, togglePause, stop };
}
