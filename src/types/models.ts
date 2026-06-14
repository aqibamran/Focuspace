// src/types/models.ts — TypeScript models for every persisted entity.

export interface Task {
  id: string;
  name: string;
  color: string;
}

export interface SessionConfig {
  slotMin: number;
  restMin: number;
  cycles: number;
  tasks: Task[];
}

export interface Preset {
  id: string;
  name: string;
  slotMin: number;
  restMin: number;
  cycles: number;
  tasks: Task[];
}

export type SlotKind = 'focus' | 'rest';

export interface PlanSlot {
  kind: SlotKind;
  min: number;
  cycle: number;
  /** focus slots only */
  task?: string;
  color?: string;
  focusIndex?: number;
  totalFocus?: number;
}

/** A running (or paused) switch session. Countdown is deadline-based so it
 *  survives backgrounding: while running, `slotEndsAt` (epoch ms) is
 *  authoritative; while paused, `remainingMs` is. */
export interface ActiveSession {
  label: string;
  config: SessionConfig;
  plan: PlanSlot[];
  idx: number;
  running: boolean;
  finished: boolean;
  slotEndsAt: number | null;
  remainingMs: number;
  completedFocus: number;
  skipped: number;
  xp: number;
  startedAt: number;
  /** set when this session runs inside a Day Plan block */
  blockId: string | null;
  fullPlan?: boolean;
}

export type BlockType = 'single' | 'switch';
export type BlockStatus = 'upcoming' | 'active' | 'done' | 'missed';

export interface Block {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  name: string;
  /** minutes from midnight */
  startMin: number;
  endMin: number;
  type: BlockType;
  color: string;
  slotMin: number;
  restMin: number;
  cycles: number;
  alarm: boolean;
  prealert: boolean;
  endNudge: boolean;
  status: BlockStatus;
  /** XP credited when done */
  xp: number;
  /** focus minutes credited when done */
  minutes: number;
  /** snoozed alarm time (minutes from midnight), overrides startMin */
  alarmAtMin: number | null;
}

export type RoutineBlock = Pick<
  Block,
  'name' | 'startMin' | 'endMin' | 'type' | 'color' | 'slotMin' | 'restMin' | 'cycles'
>;

export interface Routine {
  id: string;
  name: string;
  blocks: RoutineBlock[];
}

export interface Stats {
  xp: number;
  streak: number;
  lastDay: string | null;
  totalSlots: number;
  totalFocusMin: number;
  sessions: number;
  bestSessionSlots: number;
  earlyBird: boolean;
  perfectDay: boolean;
  goalMin: number;
}

export interface HistoryEntry {
  id: number;
  date: string;
  label: string;
  slots: number;
  minutes: number;
  xp: number;
}

export interface DayMinutes {
  day: string;
  minutes: number;
}

export interface SessionSummary {
  xp: number;
  slots: number;
  minutes: number;
  label: string;
  fullPlan: boolean;
}

export interface DaySummary {
  xp: number;
  bonus: number;
  minutes: number;
  blocksDone: number;
  blocksTotal: number;
}

/** Single-focus block runner (deadline-based like ActiveSession). */
export interface BlockRun {
  blockId: string;
  totalMs: number;
  endsAt: number | null;
  remainingMs: number;
  running: boolean;
}

export interface LevelInfo {
  level: number;
  into: number;
  need: number;
}
