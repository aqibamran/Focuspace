// app/session/alarm.tsx — full-screen "It's time" block alarm. Concentric
// breathing rings + Start / Snooze 5 / Skip.
import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, Easing } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../../src/theme/ThemeContext';
import { Ring } from '../../src/components/Progress';
import { Chip, LoadingView } from '../../src/components/Primitives';
import { NextPill } from '../../src/components/Cards';
import { BigButton, GhostButton } from '../../src/components/Buttons';
import { Icon } from '../../src/components/Icon';

import { dayPlanRepo } from '../../src/db/repositories/dayPlanRepo';
import { fmtRange } from '../../src/logic/time';
import { startBlock } from '../../src/sessions/SessionController';
import { feedback } from '../../src/services/feedback';
import { minuteOfDay } from '../../src/logic/time';

function BreathingRing({ size, color, delay }: { size: number; color: string; delay: number }) {
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.04, duration: 1600, delay, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.5,
        borderColor: color,
        transform: [{ scale }],
      }}
    />
  );
}

export default function AlarmScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const block = id ? dayPlanRepo.get(id) : null;

  useEffect(() => {
    feedback.slotSwitch();
  }, []);

  if (!block) {
    router.replace('/agenda');
    return <LoadingView />;
  }

  const dur = block.endMin - block.startMin;

  const onStart = () => {
    feedback.tap();
    startBlock(block);
  };
  const onSnooze = () => {
    dayPlanRepo.snooze(block.id, minuteOfDay() + 5);
    router.replace('/agenda');
  };
  const onSkip = () => {
    dayPlanRepo.setStatus(block.id, 'missed');
    router.replace('/agenda');
  };

  const ringColor = (op: string) => t.colors.primary + op;

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg, paddingTop: insets.top + 40, paddingHorizontal: 26, alignItems: 'center' }}>
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' }}>
        <BreathingRing size={330} color={ringColor('30')} delay={0} />
        <BreathingRing size={470} color={ringColor('20')} delay={400} />
        <BreathingRing size={620} color={ringColor('12')} delay={800} />
      </View>

      <Chip icon="bell" tone="accent">It's time</Chip>
      <Text style={{ fontFamily: t.type.display, fontSize: 36, color: t.colors.ink, marginTop: 14, textAlign: 'center' }}>
        {block.name}
      </Text>
      <View style={{ marginTop: 14 }}>
        <NextPill
          label={fmtRange(block.startMin, block.endMin)}
          taskColor={block.color}
          task={block.type === 'switch' ? 'Switch session' : 'Single focus'}
        />
      </View>

      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Ring size={196} stroke={10} progress={0}>
          <Text style={{ fontFamily: t.type.mono, fontSize: 42, color: t.colors.ink, fontVariant: ['tabular-nums'] }}>
            {`${String(dur).padStart(2, '0')}:00`}
          </Text>
          <Text style={{ fontFamily: t.type.body, fontSize: 13, letterSpacing: 2, textTransform: 'uppercase', color: t.colors.inkFaint, marginTop: 6 }}>
            scheduled
          </Text>
        </Ring>
      </View>

      <View style={{ width: '100%', gap: 10, paddingBottom: insets.bottom + 16 }}>
        <BigButton label="Start block" icon="play" onPress={onStart} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <GhostButton label="Snooze 5 min" icon="moon" onPress={onSnooze} />
          <GhostButton label="Skip block" icon="skip" onPress={onSkip} />
        </View>
      </View>
    </View>
  );
}
