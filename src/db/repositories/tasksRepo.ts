// src/db/repositories/tasksRepo.ts — the Quick-mode rotating task list.
import { getDb } from '../database';
import { Task } from '../../types/models';
import { uid } from '../../logic/time';
import { TASK_COLORS } from '../../theme/tokens';

interface TaskRow {
  id: string;
  name: string;
  color: string;
  position: number;
}

export const tasksRepo = {
  list(): Task[] {
    return getDb()
      .getAllSync<TaskRow>('SELECT * FROM tasks ORDER BY position ASC')
      .map(({ id, name, color }) => ({ id, name, color }));
  },

  add(name: string): Task {
    const db = getDb();
    const row = db.getFirstSync<{ n: number }>('SELECT COUNT(*) AS n FROM tasks');
    const position = row?.n ?? 0;
    const task: Task = { id: uid(), name, color: TASK_COLORS[position % TASK_COLORS.length] ?? '#8A9B8E' };
    db.runSync('INSERT INTO tasks (id, name, color, position) VALUES (?, ?, ?, ?)', [
      task.id,
      task.name,
      task.color,
      position,
    ]);
    return task;
  },

  remove(id: string): void {
    getDb().runSync('DELETE FROM tasks WHERE id = ?', [id]);
    this.normalize();
  },

  /** Persist a full reorder (list comes back from the UI already ordered). */
  reorder(tasks: Task[]): void {
    const db = getDb();
    db.withTransactionSync(() => {
      tasks.forEach((t, i) => db.runSync('UPDATE tasks SET position = ? WHERE id = ?', [i, t.id]));
    });
  },

  normalize(): void {
    const tasks = this.list();
    this.reorder(tasks);
  },
};
