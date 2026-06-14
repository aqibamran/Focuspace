// src/components/Progress.tsx — Ring, XPBar, PlanStrip, CountUp.
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Animated, ViewStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { PlanSlot } from '../types/models';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function Ring({
  size = 280,
  stroke = 10,
  progress,
  color,
  children,
}: {
  size?: number;
  stroke?: number;
  progress: number;
  color?: string;
  children?: React.ReactNode;
}) {
  const t = useTheme();
  const c = color ?? t.colors.primary;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const clamped = Math.min(1, Math.max(0, progress));
  const anim = useRef(new Animated.Value(clamped)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: clamped, duration: 350, useNativeDriver: false }).start();
  }, [clamped]);
  const dashOffset = anim.interpolate({ inputRange: [0, 1], outputRange: [circ, 0] });
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={t.colors.ringTrack} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={c}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circ}`}
          strokeDashoffset={dashOffset}
        />
      </Svg>
      <View
        style={{
          position: 'absolute',
          top: stroke + 6,
          left: stroke + 6,
          right: stroke + 6,
          bottom: stroke + 6,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {children}
      </View>
    </View>
  );
}

export function XPBar({ into, need, height = 8, style }: { into: number; need: number; height?: number; style?: ViewStyle }) {
  const t = useTheme();
  return (
    <View style={[{ height, borderRadius: 999, backgroundColor: t.colors.ringTrack, overflow: 'hidden' }, style]}>
      <View
        style={{
          width: `${Math.min(100, (into / need) * 100)}%`,
          height: '100%',
          borderRadius: 999,
          backgroundColor: t.colors.accent,
        }}
      />
    </View>
  );
}

/** One tick per slot; rests are thinner. */
export function PlanStrip({ plan, idx }: { plan: PlanSlot[]; idx: number }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 3, marginHorizontal: 4 }}>
      {plan.map((slot, i) => {
        const isRest = slot.kind === 'rest';
        const done = i < idx;
        const now = i === idx;
        const color = isRest ? t.colors.rest : t.colors.primary;
        return (
          <View
            key={i}
            style={{
              flexGrow: isRest ? 1 : 2.4,
              flexBasis: 0,
              height: 4,
              borderRadius: 2,
              backgroundColor: done || now ? color : t.colors.ringTrack,
              opacity: done ? 0.45 : 1,
            }}
          />
        );
      })}
    </View>
  );
}

/** Animated count-up number (for XP bursts and stat cells). */
export function CountUp({
  to,
  duration = 1100,
  delay = 0,
  prefix = '',
  style,
}: {
  to: number;
  duration?: number;
  delay?: number;
  prefix?: string;
  style?: object;
}) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    let start: number | null = null;
    const tick = (ts: number) => {
      if (start === null) start = ts;
      const el = Math.max(0, ts - start - delay);
      const k = Math.min(1, el / duration);
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, duration, delay]);
  return <Text style={style}>{prefix}{v}</Text>;
}
