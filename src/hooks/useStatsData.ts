// src/hooks/useStatsData.ts — read-model for Home and Progress screens.
import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Stats, HistoryEntry, DayMinutes } from '../types/models';
import { statsRepo } from '../db/repositories/statsRepo';

export interface StatsData {
  stats: Stats | null;
  badges: string[];
  week: DayMinutes[];
  history: HistoryEntry[];
  todayMinutes: number;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useStatsData(): StatsData {
  const [stats, setStats] = useState<Stats | null>(null);
  const [badges, setBadges] = useState<string[]>([]);
  const [week, setWeek] = useState<DayMinutes[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [todayMinutes, setTodayMinutes] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => {
    try {
      setStats(statsRepo.get());
      setBadges(statsRepo.earnedBadgeIds());
      setWeek(statsRepo.week(7));
      setHistory(statsRepo.history(10));
      setTodayMinutes(statsRepo.todayMinutes());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load stats');
    } finally {
      setLoading(false);
    }
  }, []);

  // Refresh whenever the screen regains focus (e.g. after a session).
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  useEffect(() => {
    reload();
  }, [reload]);

  return { stats, badges, week, history, todayMinutes, loading, error, reload };
}
