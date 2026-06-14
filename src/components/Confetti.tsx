// src/components/Confetti.tsx — falling confetti for celebration screens.
import React, { useEffect, useMemo, useRef } from 'react';
import { View, Animated, Dimensions, Easing } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

interface Piece {
  left: number;
  size: number;
  color: string;
  round: boolean;
  delay: number;
  dur: number;
  drift: number;
}

function PieceView({ p }: { p: Piece }) {
  const fall = useRef(new Animated.Value(0)).current;
  const { height } = Dimensions.get('window');
  useEffect(() => {
    Animated.timing(fall, {
      toValue: 1,
      duration: p.dur,
      delay: p.delay,
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();
  }, []);
  const translateY = fall.interpolate({ inputRange: [0, 1], outputRange: [-16, height * 0.95] });
  const translateX = fall.interpolate({ inputRange: [0, 1], outputRange: [0, p.drift] });
  const rotate = fall.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '540deg'] });
  const opacity = fall.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 0.9, 0.3] });
  return (
    <Animated.View
      style={{
        position: 'absolute',
        top: 0,
        left: `${p.left}%`,
        width: p.size,
        height: p.size * (p.round ? 1 : 0.6),
        borderRadius: p.round ? p.size / 2 : 1,
        backgroundColor: p.color,
        transform: [{ translateY }, { translateX }, { rotate }],
        opacity,
      }}
    />
  );
}

export function Confetti({ count = 38 }: { count?: number }) {
  const t = useTheme();
  const pieces = useMemo<Piece[]>(() => {
    const cols = [t.colors.primary, t.colors.accent, t.colors.rest, t.colors.inkSoft];
    return Array.from({ length: count }, (_, i) => ({
      left: Math.random() * 100,
      size: 5 + Math.random() * 6,
      color: cols[i % cols.length] ?? t.colors.primary,
      round: Math.random() > 0.5,
      delay: Math.random() * 1600,
      dur: 2400 + Math.random() * 2000,
      drift: (Math.random() - 0.5) * 120,
    }));
  }, [count]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
      {pieces.map((p, i) => (
        <PieceView key={i} p={p} />
      ))}
    </View>
  );
}
