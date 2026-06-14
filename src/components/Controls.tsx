// src/components/Controls.tsx — Stepper, Seg(mented control), SwitchRow, TextField.
import React from 'react';
import { View, Text, Pressable, TextInput, Switch, ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Icon, IconName } from './Icon';

export function Stepper({
  value,
  onChange,
  min = 0,
  max = 99,
  step = 1,
  format = (v: number) => String(v),
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: (v: number) => string;
}) {
  const t = useTheme();
  const btn = (icon: IconName, disabled: boolean, onPress: () => void) => (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityLabel={icon === 'minus' ? 'decrease' : 'increase'}
      style={({ pressed }) => ({
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: t.colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.3 : pressed ? 0.7 : 1,
        elevation: 1,
        shadowColor: t.colors.shadow,
        shadowOpacity: 1,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 1 },
      })}
    >
      <Icon name={icon} size={15} color={t.colors.inkSoft} />
    </Pressable>
  );
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: t.colors.surface2,
        borderRadius: t.radii.pill,
        borderWidth: 1,
        borderColor: t.colors.line,
        padding: 3,
      }}
    >
      {btn('minus', value <= min, () => onChange(Math.max(min, value - step)))}
      <Text
        style={{
          minWidth: 64,
          textAlign: 'center',
          fontFamily: t.type.bodySemiBold,
          fontSize: 13.5,
          color: t.colors.ink,
          fontVariant: ['tabular-nums'],
        }}
      >
        {format(value)}
      </Text>
      {btn('plus', value >= max, () => onChange(Math.min(max, value + step)))}
    </View>
  );
}

export function Seg({
  value,
  options,
  onChange,
  style,
}: {
  value: string;
  options: string[];
  onChange: (v: string) => void;
  style?: ViewStyle;
}) {
  const t = useTheme();
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          gap: 4,
          padding: 4,
          backgroundColor: t.colors.surface2,
          borderWidth: 1,
          borderColor: t.colors.line,
          borderRadius: t.radii.pill,
        },
        style,
      ]}
    >
      {options.map((o) => {
        const active = o === value;
        return (
          <Pressable
            key={o}
            onPress={() => onChange(o)}
            style={{
              flex: 1,
              paddingVertical: 10,
              borderRadius: t.radii.pill,
              backgroundColor: active ? t.colors.primaryTint : 'transparent',
              alignItems: 'center',
              minHeight: 40,
              justifyContent: 'center',
            }}
          >
            <Text
              style={{
                fontFamily: t.type.bodySemiBold,
                fontSize: 13.5,
                color: active ? t.colors.primary : t.colors.inkFaint,
              }}
            >
              {o}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A settings row: icon + label on the left, control on the right. */
export function ControlRow({
  icon,
  label,
  children,
  detail,
  last,
}: {
  icon: IconName;
  label: string;
  children: React.ReactNode;
  detail?: string;
  last?: boolean;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: t.colors.line,
        minHeight: 56,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, flexShrink: 1 }}>
        <Icon name={icon} size={17} color={t.colors.inkFaint} />
        <Text style={{ fontFamily: t.type.bodyMedium, fontSize: 14.5, color: t.colors.ink }}>{label}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {detail ? (
          <Text style={{ fontFamily: t.type.body, fontSize: 12.5, color: t.colors.inkSoft }}>{detail}</Text>
        ) : null}
        {children}
      </View>
    </View>
  );
}

export function SwitchRow({
  icon,
  label,
  value,
  onChange,
  detail,
  last,
}: {
  icon: IconName;
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  detail?: string;
  last?: boolean;
}) {
  const t = useTheme();
  return (
    <ControlRow icon={icon} label={label} detail={detail} last={last}>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: t.colors.ringTrack, true: t.colors.primary }}
        thumbColor="#FFFFFF"
      />
    </ControlRow>
  );
}

export function TextField({
  value,
  onChangeText,
  placeholder,
  onSubmitEditing,
  style,
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  onSubmitEditing?: () => void;
  style?: ViewStyle;
}) {
  const t = useTheme();
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={t.colors.inkFaint}
      onSubmitEditing={onSubmitEditing}
      returnKeyType="done"
      style={[
        {
          borderWidth: 1.5,
          borderColor: t.colors.line,
          backgroundColor: t.colors.surface,
          color: t.colors.ink,
          borderRadius: 12,
          paddingHorizontal: 14,
          paddingVertical: 11,
          fontFamily: t.type.body,
          fontSize: 14.5,
          minHeight: 44,
        },
        style,
      ]}
    />
  );
}
