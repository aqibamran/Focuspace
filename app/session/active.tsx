// app/session/active.tsx — the switch-session runner (ring, slot strip,
// next-up pill, pause/skip/end). Routes to complete / day-complete on finish.
import React, { useRef } from 'react';
import { View, Text, Animated, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../../src/theme/ThemeContext';
import { Ring, PlanStrip } from '../../src/components/Progress';
import { NextPill } from '../../src/components/Cards';
import { IconButton } from '../../src/components/Buttons';
import { Icon } from '../../src/components/Icon';
import { LoadingView } from '../../src/components/Primitives';

import { useSessionEngine, summaryOf } from '../../src/hooks/useSessionEngine';
import { nextFocusSlot } from '../../src/logic/planner';
import { fmtTimer } from '../../src/logic/time';
import { finishSession } from '../../src/sessions/finishSession';
import { ActiveSession } from '../../src/types/models';

export default function ActiveSessionScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();

  const onFinished = (s: ActiveSession) => finishSession(summaryOf(s), s.blockId);
  const engine = useSessionEngine(onFinished);
  const { session, remainingMs, togglePause, skip, end } = engine;

  if (engine.loading) return <LoadingView />;
  if (!session) {
    router.replace('/');
    return <LoadingView />;
  }

  const slot = session.plan[session.idx];
  if (!slot) return <LoadingView />;
  const isRest = slot.kind === 'rest';
  const next = nextFocusSlot(session.plan, session.idx);
  const totalMs = slot.min * 60000;
  const progress = 1 - remainingMs / totalMs;

  const handleEnd = () => {
    const summary = end();
    if (summary) finishSession(summary, session.blockId);
    else router.replace(session.blockId ? '/agenda' : '/');
  };

  return (
    <View style={{ flex: 1, backgroundColor: isRest ? t.colors.restTint : t.colors.bg, paddingTop: insets.top + 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 22, marginBottom: 14 }}>
        <IconButton icon="x" onPress={handleEnd} accessibilityLabel="End session" />
        <Text style={{ flex: 1, textAlign: 'center', fontFamily: t.type.bodySemiBold, fontSize: 14, color: t.colors.inkSoft }}>
          {isRest ? 'Rest' : `Slot ${slot.focusIndex} of ${slot.totalFocus}`}
        </Text>
        <Text style={{ fontFamily: t.type.body, fontSize: 12, color: t.colors.inkFaint, minWidth: 40, textAlign: 'right' }}>
          {`Cycle ${slot.cycle}`}
        </Text>
      </View>

      <View style={{ paddingHorizontal: 22 }}>
        <PlanStrip plan={session.plan} idx={session.idx} />
      </View>

      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 26 }}>
        <Ring size={272} stroke={11} progress={progress} color={isRest ? t.colors.rest : t.colors.primary}>
          <Text
            style={{
              fontFamily: t.type.mono,
              fontSize: 56,
              color: t.colors.ink,
              fontVariant: ['tabular-nums'],
            }}
          >
            {fmtTimer(remainingMs)}
          </Text>
          <Text style={{ fontFamily: t.type.body, fontSize: 13, letterSpacing: 2, textTransform: 'uppercase', color: t.colors.inkFaint, marginTop: 9 }}>
            {session.running ? (isRest ? 'breathe' : 'remaining') : 'paused'}
          </Text>
        </Ring>

        <TaskName key={session.idx} name={isRest ? 'Rest' : slot.task ?? ''} eyebrow={isRest ? 'Take a breath' : 'Now'} rest={isRest} />
      </View>

      <View style={{ alignItems: 'center', gap: 20, paddingBottom: insets.bottom + 16 }}>
        {next ? (
          <NextPill label="Next up" taskColor={next.color} task={next.task ?? ''} />
        ) : (
          <NextPill label="Last slot" task="then you're done" />
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 30 }}>
          <CtlButton icon="skip" label="Skip" onPress={skip} />
          <Pressable
            onPress={togglePause}
            accessibilityLabel={session.running ? 'Pause' : 'Resume'}
            style={({ pressed }) => ({
              width: 74,
              height: 74,
              borderRadius: 37,
              backgroundColor: session.running ? t.colors.primary : t.colors.accent,
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ scale: pressed ? 0.94 : 1 }],
              shadowColor: session.running ? t.colors.primary : t.colors.accent,
              shadowOpacity: 0.4,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 10 },
              elevation: 8,
            })}
          >
            <Icon name={session.running ? 'pause' : 'play'} size={30} color={t.colors.onPrimary} />
          </Pressable>
          <CtlButton icon="x" label="End" onPress={handleEnd} />
        </View>
      </View>
    </View>
  );
}

function CtlButton({ icon, label, onPress }: { icon: 'skip' | 'x'; label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={{ alignItems: 'center', gap: 5, minWidth: 52, padding: 6 }}>
      <Icon name={icon} size={20} color={t.colors.inkSoft} />
      <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 11.5, color: t.colors.inkSoft, letterSpacing: 0.4 }}>{label}</Text>
    </Pressable>
  );
}

function TaskName({ name, eyebrow, rest }: { name: string; eyebrow: string; rest: boolean }) {
  const t = useTheme();
  const anim = useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    anim.setValue(0);
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, damping: 16, stiffness: 180 }).start();
  }, [name]);
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] });
  return (
    <Animated.View style={{ alignItems: 'center', opacity: anim, transform: [{ translateY }] }}>
      <Text style={{ fontFamily: t.type.body, fontSize: 12.5, letterSpacing: 1.4, textTransform: 'uppercase', color: t.colors.inkFaint, marginBottom: 5 }}>
        {eyebrow}
      </Text>
      <Text
        style={{
          fontFamily: t.type.display,
          fontSize: 28,
          color: rest ? t.colors.rest : t.colors.ink,
          textAlign: 'center',
          maxWidth: 300,
        }}
      >
        {name}
      </Text>
    </Animated.View>
  );
}
