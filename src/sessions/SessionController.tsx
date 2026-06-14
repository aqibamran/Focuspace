// src/sessions/SessionController.tsx — a tiny imperative bridge so any screen
// can launch a switch session or single-focus block run, then route to the
// right runner. Session/run state lives in SQLite; this just kicks things off
// and navigates. Keeps screens free of orchestration logic.
import { router } from 'expo-router';
import { Block, SessionConfig, Task } from '../types/models';
import { createSession } from '../logic/planner';
import { sessionRepo } from '../db/repositories/sessionRepo';
import { tasksRepo } from '../db/repositories/tasksRepo';
import { dayPlanRepo } from '../db/repositories/dayPlanRepo';
import { startBlockRun } from '../hooks/useBlockRunner';
import { rescheduleBlockAlarms } from '../services/notifications';
import { dayKey } from '../logic/time';

/** Start a standalone Quick / preset switch session. */
export function startQuickSession(config: SessionConfig, label: string): void {
  sessionRepo.save(createSession(config, label, null));
  router.push('/session/active');
}

/** Start a Day Plan block. Switch blocks rotate the saved Quick task list. */
export function startBlock(block: Block): void {
  // mark active so the agenda + alarm watcher know we're running it
  dayPlanRepo.setStatus(block.id, 'active');
  rescheduleBlockAlarms(dayPlanRepo.forDate(dayKey()));
  if (block.type === 'switch') {
    const tasks = pickTasks();
    const config: SessionConfig = {
      slotMin: block.slotMin,
      restMin: block.restMin,
      cycles: block.cycles,
      tasks,
    };
    sessionRepo.save(createSession(config, block.name, block.id));
    router.push('/session/active');
  } else {
    startBlockRun(block.id, block.endMin - block.startMin);
    router.push({ pathname: '/session/block', params: { id: block.id } });
  }
}

function pickTasks(): Task[] {
  const tasks = tasksRepo.list();
  if (tasks.length >= 2) return tasks;
  // Fallback so a switch block always has something to rotate.
  return [
    { id: 'fallback1', name: 'Focus A', color: '#8A9B8E' },
    { id: 'fallback2', name: 'Focus B', color: '#C9A36A' },
  ];
}
