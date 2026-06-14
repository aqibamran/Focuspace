// src/components/Cards.tsx — PresetCard, NextBlockCard, StatCell, NextPill,
// RoutineCard: composed card patterns shared across screens.
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Preset, Routine, Block } from '../types/models';
import { Icon } from './Icon';
import { Card, Chip, TaskDot } from './Primitives';
import { Ring } from './Progress';
import { fmtRange, fmtDur } from '../logic/time';

export function PresetCard({ preset, onStart }: { preset: Preset; onStart: () => void }) {
  const t = useTheme();
  const total = preset.cycles * preset.tasks.length * preset.slotMin;
  return (
    <Pressable onPress={onStart} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }] })}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: t.radii.lg, padding: 14 }}>
        <View style={{ gap: 3 }}>
          {preset.tasks.slice(0, 4).map((task) => (
            <TaskDot key={task.id} color={task.color} />
          ))}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 15.5, color: t.colors.ink }}>{preset.name}</Text>
          <Text style={{ fontFamily: t.type.body, fontSize: 12.5, color: t.colors.inkSoft, marginTop: 2 }}>
            {preset.tasks.length} tasks · {preset.slotMin} min slots · {total} min
          </Text>
        </View>
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: t.colors.primaryTint,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="play" size={16} color={t.colors.primary} />
        </View>
      </Card>
    </Pressable>
  );
}

export function NextBlockCard({
  next,
  doneCount,
  totalCount,
  countdown,
  onPress,
}: {
  next: Block | null;
  doneCount: number;
  totalCount: number;
  countdown: string | null;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }], marginTop: 12 })}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: t.radii.lg, padding: 12 }}>
        <Ring size={46} stroke={5} progress={totalCount ? doneCount / totalCount : 0}>
          <Text style={{ fontFamily: t.type.bodyBold, fontSize: 11, color: t.colors.ink, fontVariant: ['tabular-nums'] }}>
            {doneCount}/{totalCount}
          </Text>
        </Ring>
        <View style={{ flexShrink: 1 }}>
          <Text
            style={{
              fontFamily: t.type.bodyBold,
              fontSize: 10.5,
              letterSpacing: 1,
              textTransform: 'uppercase',
              color: t.colors.inkFaint,
            }}
          >
            Today's plan{next ? ' · next' : ''}
          </Text>
          <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 15.5, color: t.colors.ink, marginTop: 3 }} numberOfLines={1}>
            {next ? next.name : 'All blocks resolved'}
          </Text>
          {next ? (
            <Text style={{ fontFamily: t.type.body, fontSize: 12.5, color: t.colors.inkSoft, marginTop: 1, fontVariant: ['tabular-nums'] }}>
              {fmtRange(next.startMin, next.endMin)}
            </Text>
          ) : null}
        </View>
        <View style={{ marginLeft: 'auto', alignItems: 'flex-end', gap: 7 }}>
          {countdown ? <Chip icon="bell" tone="accent">{countdown}</Chip> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 13, color: t.colors.primary }}>View day</Text>
            <Icon name="chevR" size={14} color={t.colors.primary} />
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

export function StatCell({ value, caption }: { value: React.ReactNode; caption: string }) {
  const t = useTheme();
  return (
    <Card style={{ flex: 1, alignItems: 'center', paddingVertical: 14, paddingHorizontal: 6, borderRadius: 16 }}>
      <Text style={{ fontFamily: t.type.displayBold, fontSize: 22, color: t.colors.ink, fontVariant: ['tabular-nums'] }}>
        {value}
      </Text>
      <Text style={{ fontFamily: t.type.body, fontSize: 11.5, color: t.colors.inkSoft, marginTop: 3 }}>{caption}</Text>
    </Card>
  );
}

export function NextPill({ label, taskColor, task }: { label: string; taskColor?: string; task: string }) {
  const t = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: t.colors.surface,
        borderWidth: 1,
        borderColor: t.colors.line,
        borderRadius: t.radii.pill,
        paddingHorizontal: 16,
        paddingVertical: 8,
      }}
    >
      <Text
        style={{
          fontFamily: t.type.bodySemiBold,
          fontSize: 12,
          textTransform: 'uppercase',
          letterSpacing: 0.8,
          color: t.colors.inkFaint,
        }}
      >
        {label}
      </Text>
      {taskColor ? <TaskDot color={taskColor} /> : null}
      <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 13.5, color: t.colors.ink }} numberOfLines={1}>
        {task}
      </Text>
    </View>
  );
}

export function RoutineCard({
  routine,
  onApply,
  onDelete,
}: {
  routine: Routine;
  onApply: () => void;
  onDelete: () => void;
}) {
  const t = useTheme();
  const focus = routine.blocks.reduce((s, b) => s + (b.endMin - b.startMin), 0);
  return (
    <Card style={{ borderRadius: t.radii.lg, padding: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 15.5, color: t.colors.ink }}>{routine.name}</Text>
        <Text style={{ fontFamily: t.type.body, fontSize: 12, color: t.colors.inkSoft }}>
          {routine.blocks.length} blocks · {fmtDur(focus)} focus
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 3, height: 10, marginTop: 11, marginBottom: 12 }}>
        {routine.blocks.map((b, i) => (
          <View
            key={i}
            style={{
              flexGrow: b.endMin - b.startMin,
              flexBasis: 0,
              borderRadius: 4,
              backgroundColor: b.color + '99',
            }}
          />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable
          onPress={onApply}
          style={({ pressed }) => ({
            flex: 1,
            paddingVertical: 9,
            borderRadius: 11,
            backgroundColor: t.colors.primaryTint,
            alignItems: 'center',
            opacity: pressed ? 0.7 : 1,
            minHeight: 38,
            justifyContent: 'center',
          })}
        >
          <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 13, color: t.colors.primary }}>Use today</Text>
        </Pressable>
        <Pressable
          onPress={onDelete}
          style={({ pressed }) => ({
            paddingVertical: 9,
            paddingHorizontal: 14,
            borderRadius: 11,
            backgroundColor: t.colors.surface2,
            borderWidth: 1,
            borderColor: t.colors.line,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Icon name="trash" size={15} color={t.colors.danger} />
        </Pressable>
      </View>
    </Card>
  );
}
