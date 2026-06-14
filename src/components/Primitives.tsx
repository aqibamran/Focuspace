// src/components/Primitives.tsx — layout & display primitives shared by all
// screens: Screen scaffold, Card, Chip, TaskDot, SectionLabel, state views.
import React from 'react';
import { View, Text, ScrollView, ActivityIndicator, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { Icon, IconName } from './Icon';

/** Scrollable screen scaffold with safe-area padding and the app background. */
export function Screen({
  children,
  scroll = true,
  style,
  bottomPad = 120,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  style?: ViewStyle;
  bottomPad?: number;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const base: ViewStyle = {
    flex: 1,
    backgroundColor: t.colors.bg,
  };
  const pad: ViewStyle = {
    paddingTop: insets.top + 10,
    paddingHorizontal: t.spacing.xl,
    paddingBottom: bottomPad,
  };
  if (!scroll) {
    return <View style={[base, pad, { paddingBottom: insets.bottom + 16 }, style]}>{children}</View>;
  }
  return (
    <ScrollView style={base} contentContainerStyle={[pad, style]} showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const t = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: t.colors.surface,
          borderRadius: t.radii.xl,
          borderWidth: 1,
          borderColor: t.colors.line,
          padding: t.spacing.lg,
          shadowColor: t.colors.shadow,
          shadowOpacity: 1,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 2 },
          elevation: 2,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Chip({
  icon,
  children,
  tone,
}: {
  icon?: IconName;
  children: React.ReactNode;
  tone?: 'accent';
}) {
  const t = useTheme();
  const accent = tone === 'accent';
  const fg = accent ? t.colors.accent : t.colors.inkSoft;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: t.radii.pill,
        backgroundColor: accent ? t.colors.accentTint : t.colors.surface2,
        borderWidth: 1,
        borderColor: accent ? t.colors.accent : t.colors.line,
        alignSelf: 'flex-start',
      }}
    >
      {icon ? <Icon name={icon} size={14} color={fg} /> : null}
      <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 12, color: fg }}>{children}</Text>
    </View>
  );
}

export function TaskDot({ color, size = 9 }: { color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />;
}

export function SectionLabel({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  const t = useTheme();
  return (
    <Text
      style={[
        {
          fontFamily: t.type.bodySemiBold,
          fontSize: 12.5,
          textTransform: 'uppercase',
          letterSpacing: 1.1,
          color: t.colors.inkFaint,
          marginTop: 26,
          marginBottom: 10,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function LoadingView() {
  const t = useTheme();
  return (
    <View style={[styles.center, { backgroundColor: t.colors.bg }]}>
      <ActivityIndicator color={t.colors.primary} size="large" />
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const t = useTheme();
  return (
    <View style={[styles.center, { backgroundColor: t.colors.bg, padding: 32 }]}>
      <Icon name="bell" size={28} color={t.colors.danger} />
      <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 15, color: t.colors.ink, marginTop: 12, textAlign: 'center' }}>
        Something went wrong
      </Text>
      <Text style={{ fontFamily: t.type.body, fontSize: 13, color: t.colors.inkSoft, marginTop: 6, textAlign: 'center' }}>
        {message}
      </Text>
      {onRetry ? (
        <Text
          onPress={onRetry}
          style={{ fontFamily: t.type.bodySemiBold, fontSize: 14, color: t.colors.primary, marginTop: 16, padding: 8 }}
        >
          Try again
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
