// src/components/Buttons.tsx — BigButton, GhostButton, IconButton, MiniButton.
import React from 'react';
import { Pressable, Text, ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Icon, IconName } from './Icon';

export function BigButton({
  label,
  icon,
  onPress,
  disabled,
  style,
}: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        {
          backgroundColor: t.colors.primary,
          borderRadius: t.radii.lg,
          paddingVertical: 17,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 9,
          opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
          minHeight: 54,
        },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={20} color={t.colors.onPrimary} /> : null}
      <Text style={{ fontFamily: t.type.display, fontSize: 17, color: t.colors.onPrimary }}>{label}</Text>
    </Pressable>
  );
}

export function GhostButton({
  label,
  icon,
  onPress,
  danger,
  style,
}: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  danger?: boolean;
  style?: ViewStyle;
}) {
  const t = useTheme();
  const fg = danger ? t.colors.danger : t.colors.inkSoft;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: pressed ? t.colors.surface2 : t.colors.surface,
          borderWidth: 1,
          borderColor: t.colors.line,
          borderRadius: t.radii.lg - 2,
          paddingVertical: 14,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          flex: 1,
          minHeight: 48,
        },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={16} color={fg} /> : null}
      <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 14.5, color: fg }}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  size = 40,
  accessibilityLabel,
}: {
  icon: IconName;
  onPress: () => void;
  size?: number;
  accessibilityLabel: string;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      hitSlop={6}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1,
        borderColor: t.colors.line,
        backgroundColor: pressed ? t.colors.surface2 : t.colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
      })}
    >
      <Icon name={icon} size={size / 2.1} color={t.colors.inkSoft} />
    </Pressable>
  );
}

export function MiniButton({
  icon,
  onPress,
  disabled,
  danger,
  solid,
  accessibilityLabel,
}: {
  icon: IconName;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
  solid?: boolean;
  accessibilityLabel: string;
}) {
  const t = useTheme();
  const size = solid ? 44 : 34;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      hitSlop={6}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: solid ? 11 : 9,
        backgroundColor: solid ? t.colors.primary : pressed ? t.colors.line : t.colors.surface2,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.3 : 1,
      })}
    >
      <Icon
        name={icon}
        size={16}
        color={solid ? t.colors.onPrimary : danger ? t.colors.danger : t.colors.inkSoft}
      />
    </Pressable>
  );
}
