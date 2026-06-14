// src/logic/planner.ts — pure session-plan building & advancing.
// The countdown is deadline-based (slotEndsAt epoch ms) so a backgrounded or
// killed app recomputes the correct state on resume via catchUp().
import { ActiveSession, PlanSlot, SessionConfig } from '../types/models';
import { SLOT_XP, SESSION_BONUS } from './gamification';

/** Flat slot list: focus slots cycling through tasks, rests interleaved
 *  (never first, never last). */
export function buildPlan(cfg: SessionConfig): PlanSlot[] {
  const plan: PlanSlot[] = [];
  const totalFocus = cfg.cycles * cfg.tasks.length;
  let f = 0;
  for (let c = 0; c < cfg.cycles; c++) {
    for (const t of cfg.tasks) {
      if (plan.length > 0 && cfg.restMin > 0) {
        plan.push({ kind: 'rest', min: cfg.restMin, cycle: c + 1 });
      }
      f++;
      plan.push({
        kind: 'focus',
        min: cfg.slotMin,
        task: t.name,
        color: t.color,
        cycle: c + 1,
        focusIndex: f,
        totalFocus,
      });
    }
  }
  return plan;
}

export function nextFocusSlot(plan: PlanSlot[], idx: number): PlanSlot | null {
  for (let i = idx + 1; i < plan.length; i++) {
    const s = plan[i];
    if (s && s.kind === 'focus') return s;
  }
  return null;
}

export function createSession(cfg: SessionConfig, label: string, blockId: string | null = null): ActiveSession {
  const plan = buildPlan(cfg);
  const first = plan[0];
  if (!first) throw new Error('Cannot start a session with an empty plan');
  const durMs = first.min * 60000;
  return {
    label,
    config: cfg,
    plan,
    idx: 0,
    running: true,
    finished: false,
    slotEndsAt: Date.now() + durMs,
    remainingMs: durMs,
    completedFocus: 0,
    skipped: 0,
    xp: 0,
    startedAt: Date.now(),
    blockId,
  };
}

/** Move to the next slot. `completed` = the current slot ran to zero.
 *  `carryMs` lets catchUp() preserve overshoot from background time. */
export function advanceSession(s: ActiveSession, completed: boolean, now: number, carryMs = 0): ActiveSession {
  const cur = s.plan[s.idx];
  if (!cur) return s;
  let { xp, completedFocus, skipped } = s;
  if (cur.kind === 'focus') {
    if (completed) {
      xp += SLOT_XP;
      completedFocus++;
    } else {
      skipped++;
    }
  }
  const nextIdx = s.idx + 1;
  if (nextIdx >= s.plan.length) {
    const totalFocus = s.plan.filter((p) => p.kind === 'focus').length;
    const fullPlan = completedFocus >= totalFocus;
    if (fullPlan) xp += SESSION_BONUS;
    return {
      ...s,
      xp,
      completedFocus,
      skipped,
      finished: true,
      running: false,
      slotEndsAt: null,
      remainingMs: 0,
      fullPlan,
    };
  }
  const next = s.plan[nextIdx];
  const durMs = (next ? next.min : 0) * 60000;
  const remaining = Math.max(0, durMs - carryMs);
  return {
    ...s,
    xp,
    completedFocus,
    skipped,
    idx: nextIdx,
    remainingMs: remaining,
    slotEndsAt: s.running ? now + remaining : null,
  };
}

export type SessionEvent = 'switch' | 'rest' | 'finish';

/** Re-sync a running session to wall-clock `now`, advancing through any slots
 *  that elapsed while the app was backgrounded. Returns fired events so the
 *  caller can play feedback (only the most recent matters after a long gap). */
export function catchUp(s: ActiveSession, now: number): { session: ActiveSession; events: SessionEvent[] } {
  const events: SessionEvent[] = [];
  if (!s.running || s.finished || s.slotEndsAt === null) return { session: s, events };
  let cur = s;
  let guard = 0;
  while (cur.running && !cur.finished && cur.slotEndsAt !== null && cur.slotEndsAt <= now && guard < 200) {
    guard++;
    const overshoot = now - cur.slotEndsAt;
    cur = advanceSession(cur, true, now, overshoot);
    if (cur.finished) events.push('finish');
    else {
      const slot = cur.plan[cur.idx];
      events.push(slot && slot.kind === 'rest' ? 'rest' : 'switch');
    }
  }
  if (cur !== s && !cur.finished) {
    cur = { ...cur, remainingMs: cur.slotEndsAt !== null ? Math.max(0, cur.slotEndsAt - now) : cur.remainingMs };
  }
  return { session: cur, events };
}

export function pauseSession(s: ActiveSession, now: number): ActiveSession {
  if (!s.running || s.slotEndsAt === null) return s;
  return { ...s, running: false, remainingMs: Math.max(0, s.slotEndsAt - now), slotEndsAt: null };
}

export function resumeSession(s: ActiveSession, now: number): ActiveSession {
  if (s.running || s.finished) return s;
  return { ...s, running: true, slotEndsAt: now + s.remainingMs };
}
