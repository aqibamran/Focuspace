// app/(tabs)/index.tsx — Home. Quick / Day Plan modes share this screen; the
// segmented control swaps to the agenda. Quick body = goal ring + presets.
import React, { useCallback, useState } from 'react';
import { View, Text } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import { useTheme } from '../../src/theme/ThemeContext';
import { Screen, Card, Chip, SectionLabel, LoadingView, ErrorView } from '../../src/components/Primitives';
import { Seg } from '../../src/components/Controls';
import { Ring } from '../../src/components/Progress';
import { PresetCard, NextBlockCard } from '../../src/components/Cards';
import { BigButton } from '../../src/components/Buttons';

import { useStatsData } from '../../src/hooks/useStatsData';
import { presetsRepo } from '../../src/db/repositories/presetsRepo';
import { dayPlanRepo } from '../../src/db/repositories/dayPlanRepo';
import { Block, Preset } from '../../src/types/models';
import { dayKey, minuteOfDay, fmtDur, levelGreeting } from '../../src/logic/homeData';
import { levelFromXp } from '../../src/logic/gamification';
import { startQuickSession } from '../../src/sessions/SessionController';
import { feedback } from '../../src/services/feedback';

export default function HomeScreen() {
  const t = useTheme();
  const { stats, todayMinutes, loading, error, reload } = useStatsData();
  const [presets, setPresets] = useState<Preset[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);

  useFocusEffect(
    useCallback(() => {
      setPresets(presetsRepo.list());
      setBlocks(dayPlanRepo.forDate(dayKey()));
    }, [])
  );

  if (loading) return <LoadingView />;
  if (error || !stats) return <ErrorView message={error ?? 'No stats'} onRetry={reload} />;

  const lvl = levelFromXp(stats.xp);
  const now = minuteOfDay();
  const next =
    blocks
      .filter((b) => (b.status === 'upcoming' || b.status === 'active') && now < b.endMin)
      .sort((a, b) => a.startMin - b.startMin)[0] ?? null;
  const doneCount = blocks.filter((b) => b.status === 'done').length;
  const countdown = next ? (now >= next.startMin ? 'now' : `in ${fmtDur(Math.ceil(next.startMin - now))}`) : null;
  const goalPct = Math.min(1, todayMinutes / stats.goalMin);

  const startPreset = (p: Preset) => {
    feedback.tap();
    startQuickSession({ slotMin: p.slotMin, restMin: p.restMin, cycles: p.cycles, tasks: p.tasks }, p.name);
  };

  return (
    <Screen>
      <Seg value="Quick" options={['Quick', 'Day Plan']} onChange={(v) => v === 'Day Plan' && router.push('/agenda')} />

      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginTop: 20 }}>
        <View style={{ flexShrink: 1, paddingRight: 12 }}>
          <Text style={{ fontFamily: t.type.body, fontSize: 13, color: t.colors.inkSoft, marginBottom: 4 }}>
            {levelGreeting()}
          </Text>
          <Text style={{ fontFamily: t.type.display, fontSize: 30, color: t.colors.ink, lineHeight: 34 }}>
            Ready to switch it up?
          </Text>
        </View>
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 26,
            backgroundColor: t.colors.primaryTint,
            borderWidth: 1.5,
            borderColor: t.colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontFamily: t.type.displayBold, fontSize: 19, color: t.colors.primary, lineHeight: 20 }}>
            {lvl.level}
          </Text>
          <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 8.5, letterSpacing: 1, color: t.colors.primary }}>
            LVL
          </Text>
        </View>
      </View>

      {blocks.length > 0 ? (
        <NextBlockCard
          next={next}
          doneCount={doneCount}
          totalCount={blocks.length}
          countdown={countdown}
          onPress={() => router.push('/agenda')}
        />
      ) : null}

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 12 }}>
        <Ring size={86} stroke={8} progress={goalPct} color={t.colors.accent}>
          <Text style={{ fontFamily: t.type.displayBold, fontSize: 23, color: t.colors.ink }}>{todayMinutes}</Text>
          <Text style={{ fontFamily: t.type.body, fontSize: 10.5, color: t.colors.inkSoft }}>min</Text>
        </Ring>
        <View style={{ gap: 9, flexShrink: 1 }}>
          <Text style={{ fontFamily: t.type.body, fontSize: 14.5, color: t.colors.inkSoft }}>
            <Text style={{ fontFamily: t.type.bodySemiBold, color: t.colors.ink }}>
              {todayMinutes} of {stats.goalMin} min
            </Text>{' '}
            focused today
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Chip icon="flame" tone="accent">{`${stats.streak}-day streak`}</Chip>
            <Chip icon="bolt">{`${lvl.into}/${lvl.need} XP`}</Chip>
          </View>
        </View>
      </Card>

      <BigButton label="Build a session" icon="plus" onPress={() => router.push('/builder')} style={{ marginTop: 14 }} />

      {presets.length > 0 ? (
        <>
          <SectionLabel>Your presets</SectionLabel>
          <View style={{ gap: 10 }}>
            {presets.map((p) => (
              <PresetCard key={p.id} preset={p} onStart={() => startPreset(p)} />
            ))}
          </View>
        </>
      ) : null}
    </Screen>
  );
}
