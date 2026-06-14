// app/session/block.tsx — single-focus Day Plan block runner. Simplified
// active screen: block progress bar + ring, next *scheduled* block pill,
// pause/end. Credits via finishSession (XP scaled to minutes focused).
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../../src/theme/ThemeContext';
import { Ring, XPBar } from '../../src/components/Progress';
import { NextPill } from '../../src/components/Cards';
import { IconButton } from '../../src/components/Buttons';
import { Icon } from '../../src/components/Icon';
import { LoadingView, ErrorView } from '../../src/components/Primitives';

import { useBlockRunner } from '../../src/hooks/useBlockRunner';
import { dayPlanRepo } from '../../src/db/repositories/dayPlanRepo';
import { fmtTimer, fmtRange, fmtClock, dayKey } from '../../src/logic/time';
import { finishSession } from '../../src/sessions/finishSession';
import { SLOT_XP } from '../../src/logic/gamification';

export default function BlockRunScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const block = id ? dayPlanRepo.get(id) : null;

  const credit = (elapsedMin: number) => {
    if (!block) return;
    const xp = Math.max(1, Math.round((elapsedMin * SLOT_XP) / 10));
    finishSession({ xp, slots: 1, minutes: elapsedMin, label: block.name, fullPlan: true }, block.id);
  };

  const runner = useBlockRunner(credit);
  const { run, remainingMs, togglePause, stop } = runner;

  if (runner.loading) return <LoadingView />;
  if (!block) return <ErrorView message="This block no longer exists." onRetry={() => router.replace('/agenda')} />;
  if (!run) {
    router.replace('/agenda');
    return <LoadingView />;
  }

  const progress = 1 - remainingMs / run.totalMs;
  const after = dayPlanRepo
    .forDate(dayKey())
    .filter((b) => b.status === 'upcoming' && b.id !== block.id && b.startMin >= block.endMin)
    .sort((a, b) => a.startMin - b.startMin)[0];

  const handleEnd = () => {
    const result = stop();
    if (result && result.elapsedMin >= 1) credit(result.elapsedMin);
    else {
      // nothing meaningful done — leave block upcoming and bail
      dayPlanRepo.setStatus(block.id, block.status === 'active' ? 'upcoming' : block.status);
      router.replace('/agenda');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg, paddingTop: insets.top + 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 22, marginBottom: 10 }}>
        <IconButton icon="x" onPress={handleEnd} accessibilityLabel="End" />
        <Text style={{ flex: 1, textAlign: 'center', fontFamily: t.type.bodySemiBold, fontSize: 14, color: t.colors.inkSoft }}>
          Single focus
        </Text>
        <Text style={{ fontFamily: t.type.body, fontSize: 12, color: t.colors.inkFaint, minWidth: 70, textAlign: 'right', fontVariant: ['tabular-nums'] }}>
          {fmtRange(block.startMin, block.endMin)}
        </Text>
      </View>

      <View style={{ paddingHorizontal: 22 }}>
        <XPBar into={progress * 100} need={100} height={4} style={{ marginHorizontal: 4 }} />
      </View>

      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 26 }}>
        <Ring size={272} stroke={11} progress={progress} color={t.colors.primary}>
          <Text style={{ fontFamily: t.type.mono, fontSize: 56, color: t.colors.ink, fontVariant: ['tabular-nums'] }}>
            {fmtTimer(remainingMs)}
          </Text>
          <Text style={{ fontFamily: t.type.body, fontSize: 13, letterSpacing: 2, textTransform: 'uppercase', color: t.colors.inkFaint, marginTop: 9 }}>
            {run.running ? 'remaining' : 'paused'}
          </Text>
        </Ring>
        <View style={{ alignItems: 'center' }}>
          <Text style={{ fontFamily: t.type.body, fontSize: 12.5, letterSpacing: 1.4, textTransform: 'uppercase', color: t.colors.inkFaint, marginBottom: 5 }}>
            Now
          </Text>
          <Text style={{ fontFamily: t.type.display, fontSize: 28, color: t.colors.ink, textAlign: 'center', maxWidth: 300 }}>
            {block.name}
          </Text>
        </View>
      </View>

      <View style={{ alignItems: 'center', gap: 20, paddingBottom: insets.bottom + 16 }}>
        {after ? (
          <NextPill label="Next" taskColor={after.color} task={`${after.name} at ${fmtClock(after.startMin)}`} />
        ) : (
          <NextPill label="Last block" task="then you're done" />
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 30 }}>
          <View style={{ width: 52 }} />
          <Pressable
            onPress={togglePause}
            accessibilityLabel={run.running ? 'Pause' : 'Resume'}
            style={({ pressed }) => ({
              width: 74,
              height: 74,
              borderRadius: 37,
              backgroundColor: run.running ? t.colors.primary : t.colors.accent,
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ scale: pressed ? 0.94 : 1 }],
              shadowColor: run.running ? t.colors.primary : t.colors.accent,
              shadowOpacity: 0.4,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 10 },
              elevation: 8,
            })}
          >
            <Icon name={run.running ? 'pause' : 'play'} size={30} color={t.colors.onPrimary} />
          </Pressable>
          <Pressable onPress={handleEnd} style={{ alignItems: 'center', gap: 5, minWidth: 52, padding: 6 }}>
            <Icon name="x" size={20} color={t.colors.inkSoft} />
            <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 11.5, color: t.colors.inkSoft }}>End</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
