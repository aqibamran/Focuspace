// src/hooks/useSessionEngine.ts — drives a running switch session: deadline-
// based ticking, background catch-up, pause/skip/end, persistence, feedback.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { ActiveSession, SessionSummary } from '../types/models';
import { catchUp, pauseSession, resumeSession, advanceSession, nextFocusSlot } from '../logic/planner';
import { sessionRepo } from '../db/repositories/sessionRepo';
import { feedback } from '../services/feedback';
import { armSlotSwitch, cancelAll } from '../services/notifications';

export interface SessionEngine {
  session: ActiveSession | null;
  loading: boolean;
  /** ms remaining in the current slot (live) */
  remainingMs: number;
  togglePause: () => void;
  skip: () => void;
  /** End early. Returns the summary to credit (null if nothing was done). */
  end: () => SessionSummary | null;
}

export function summaryOf(s: ActiveSession): SessionSummary {
  return {
    xp: s.xp,
    slots: s.completedFocus,
    minutes: Math.round(s.completedFocus * s.config.slotMin),
    label: s.label,
    fullPlan: !!s.fullPlan,
  };
}

export function useSessionEngine(onFinished: (s: ActiveSession) => void): SessionEngine {
  useKeepAwake();
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [remainingMs, setRemainingMs] = useState(0);
  const finishedRef = useRef(false);

  // Load + catch up on mount and whenever the app returns to the foreground.
  useEffect(() => {
    const sync = () => {
      const stored = sessionRepo.get();
      if (!stored) {
        setSession(null);
        setLoading(false);
        return;
      }
      const { session: next, events } = catchUp(stored, Date.now());
      if (events.length > 0) sessionRepo.save(next);
      setSession(next);
      setLoading(false);
    };
    sync();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') sync();
    });
    return () => sub.remove();
  }, []);

  // Tick: 250ms while running.
  useEffect(() => {
    if (!session || !session.running || session.finished) return;
    const t = setInterval(() => {
      setSession((prev) => {
        if (!prev || !prev.running || prev.finished) return prev;
        const { session: next, events } = catchUp(prev, Date.now());
        if (events.length > 0) {
          sessionRepo.save(next);
          const last = events[events.length - 1];
          if (last === 'finish') feedback.finish();
          else if (last === 'rest') feedback.rest();
          else feedback.slotSwitch();
          if (!next.finished && next.slotEndsAt !== null) {
            const after = nextFocusSlot(next.plan, next.idx);
            armSlotSwitch(next.slotEndsAt, after?.task ?? 'done');
          }
        }
        return next;
      });
    }, 250);
    return () => clearInterval(t);
  }, [session?.running, session?.finished, session?.idx]);

  // Live remaining readout.
  useEffect(() => {
    if (!session) return;
    if (!session.running || session.slotEndsAt === null) {
      setRemainingMs(session.remainingMs);
      return;
    }
    const t = setInterval(() => {
      setRemainingMs(Math.max(0, (session.slotEndsAt ?? 0) - Date.now()));
    }, 200);
    setRemainingMs(Math.max(0, session.slotEndsAt - Date.now()));
    return () => clearInterval(t);
  }, [session?.slotEndsAt, session?.running, session?.remainingMs]);

  // Finish exactly once.
  useEffect(() => {
    if (session?.finished && !finishedRef.current) {
      finishedRef.current = true;
      sessionRepo.clear();
      cancelAll();
      onFinished(session);
    }
  }, [session?.finished]);

  const togglePause = useCallback(() => {
    setSession((prev) => {
      if (!prev || prev.finished) return prev;
      const next = prev.running ? pauseSession(prev, Date.now()) : resumeSession(prev, Date.now());
      sessionRepo.save(next);
      if (!next.running) cancelAll();
      return next;
    });
    feedback.tap();
  }, []);

  const skip = useCallback(() => {
    setSession((prev) => {
      if (!prev || prev.finished) return prev;
      const next = advanceSession(prev, false, Date.now());
      if (!next.finished) sessionRepo.save(next);
      return next;
    });
    feedback.tap();
  }, []);

  const end = useCallback((): SessionSummary | null => {
    if (!session) return null;
    sessionRepo.clear();
    cancelAll();
    if (session.completedFocus === 0 && !session.blockId) return null;
    return summaryOf(session);
  }, [session]);

  return { session, loading, remainingMs, togglePause, skip, end };
}
