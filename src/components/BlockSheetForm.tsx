// src/components/BlockSheetForm.tsx — add/edit a Day Plan block. Renders inside
// a <Sheet>; emits a complete Block on save. Detects schedule conflicts live.
import React, { useMemo, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Block } from '../types/models';
import { TASK_COLORS } from '../theme/tokens';
import { uid, fmtClockAP, fmtDur, fmtRange, minuteOfDay, dayKey } from '../logic/time';
import { SectionLabel } from './Primitives';
import { Seg, Stepper, SwitchRow, ControlRow, TextField } from './Controls';
import { BigButton, GhostButton } from './Buttons';
import { Icon } from './Icon';

export interface BlockSheetFormProps {
  /** the block being edited, or null for a new block */
  initial: Block | null;
  /** other blocks today, for conflict detection */
  others: Block[];
  /** Quick task names, offered as quick-fill chips */
  taskNames: string[];
  onSave: (b: Block) => void;
  onDelete?: (id: string) => void;
  onStart?: (b: Block) => void;
}

function blankBlock(): Block {
  const start = Math.ceil((minuteOfDay() + 30) / 15) * 15;
  return {
    id: uid(),
    date: dayKey(),
    name: '',
    startMin: start,
    endMin: start + 45,
    type: 'single',
    color: TASK_COLORS[0],
    slotMin: 10,
    restMin: 2,
    cycles: 2,
    alarm: true,
    prealert: true,
    endNudge: false,
    status: 'upcoming',
    xp: 0,
    minutes: 0,
    alarmAtMin: null,
  };
}

export function BlockSheetForm({ initial, others, taskNames, onSave, onDelete, onStart }: BlockSheetFormProps) {
  const t = useTheme();
  const [d, setD] = useState<Block>(() => (initial ? { ...initial } : blankBlock()));
  const set = (patch: Partial<Block>) => setD((prev) => ({ ...prev, ...patch }));
  const dur = d.endMin - d.startMin;

  const conflict = useMemo(
    () =>
      others.find(
        (o) => o.id !== d.id && o.status !== 'missed' && d.startMin < o.endMin && o.startMin < d.endMin
      ) ?? null,
    [others, d.id, d.startMin, d.endMin]
  );

  const canSave = d.name.trim().length > 0;
  const startable = !!initial && (initial.status === 'upcoming' || initial.status === 'active');

  return (
    <View style={{ paddingTop: 4 }}>
      <SectionLabel style={{ marginTop: 16 }}>Task</SectionLabel>
      <TextField value={d.name} onChangeText={(name) => set({ name })} placeholder="What will you focus on?" />
      {taskNames.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 8 }}>
          {taskNames.map((n) => (
            <Pressable
              key={n}
              onPress={() => set({ name: n })}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: t.colors.surface2,
                borderWidth: 1,
                borderColor: t.colors.line,
              }}
            >
              <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 12, color: t.colors.inkSoft }}>{n}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <SectionLabel>Time</SectionLabel>
      <View style={{ backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.line, borderRadius: t.radii.lg, paddingHorizontal: 16 }}>
        <ControlRow icon="clock" label="Starts">
          <Stepper
            value={d.startMin}
            min={5 * 60}
            max={22 * 60}
            step={15}
            onChange={(v) => set({ startMin: v, endMin: v + dur })}
            format={fmtClockAP}
          />
        </ControlRow>
        <ControlRow icon="up" label="Duration" last>
          <Stepper value={dur} min={15} max={240} step={15} onChange={(v) => set({ endMin: d.startMin + v })} format={fmtDur} />
        </ControlRow>
      </View>

      <SectionLabel>Type</SectionLabel>
      <Seg
        value={d.type === 'switch' ? 'Switch session' : 'Single focus'}
        options={['Single focus', 'Switch session']}
        onChange={(v) => set({ type: v === 'Switch session' ? 'switch' : 'single' })}
      />
      {d.type === 'switch' ? (
        <View
          style={{
            marginTop: 10,
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.line,
            borderRadius: t.radii.lg,
            paddingHorizontal: 16,
          }}
        >
          <ControlRow icon="clock" label="Slot length">
            <Stepper value={d.slotMin} min={1} max={45} onChange={(v) => set({ slotMin: v })} format={(v) => `${v} min`} />
          </ControlRow>
          <ControlRow icon="moon" label="Rest between">
            <Stepper value={d.restMin} min={0} max={10} onChange={(v) => set({ restMin: v })} format={(v) => (v === 0 ? 'none' : `${v} min`)} />
          </ControlRow>
          <ControlRow icon="grid" label="Cycles" last>
            <Stepper value={d.cycles} min={1} max={8} onChange={(v) => set({ cycles: v })} format={(v) => `${v}×`} />
          </ControlRow>
        </View>
      ) : null}

      <SectionLabel>Reminders</SectionLabel>
      <View style={{ backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.line, borderRadius: t.radii.lg, paddingHorizontal: 16 }}>
        <SwitchRow icon="bell" label="Alarm at start" value={d.alarm} onChange={(v) => set({ alarm: v })} />
        <SwitchRow icon="clock" label="Pre-alert" detail="5 min before" value={d.prealert} onChange={(v) => set({ prealert: v })} />
        <SwitchRow icon="moon" label="End nudge" value={d.endNudge} onChange={(v) => set({ endNudge: v })} last />
      </View>

      <SectionLabel>Color</SectionLabel>
      <View style={{ flexDirection: 'row', gap: 13, paddingVertical: 6 }}>
        {TASK_COLORS.map((c) => (
          <Pressable
            key={c}
            onPress={() => set({ color: c })}
            accessibilityLabel="block color"
            style={{
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: c,
              borderWidth: c === d.color ? 2 : 0,
              borderColor: t.colors.ink,
            }}
          />
        ))}
      </View>

      {conflict ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 9,
            backgroundColor: t.colors.danger + '18',
            borderWidth: 1,
            borderColor: t.colors.danger + '66',
            borderRadius: 13,
            paddingHorizontal: 13,
            paddingVertical: 10,
            marginTop: 14,
          }}
        >
          <Icon name="bell" size={15} color={t.colors.danger} />
          <Text style={{ flex: 1, fontFamily: t.type.bodySemiBold, fontSize: 12.5, color: t.colors.danger }}>
            Overlaps “{conflict.name}” ({fmtRange(conflict.startMin, conflict.endMin)}) — move or shorten one of them
          </Text>
        </View>
      ) : null}

      <BigButton
        label="Save block"
        icon="check"
        onPress={() => onSave({ ...d, name: d.name.trim() })}
        disabled={!canSave}
        style={{ marginTop: 16 }}
      />
      {startable || initial ? (
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
          {startable && onStart ? (
            <GhostButton label="Start now" icon="play" onPress={() => onStart({ ...d, name: d.name.trim() })} />
          ) : null}
          {initial && onDelete ? (
            <GhostButton label="Delete" icon="trash" danger onPress={() => onDelete(d.id)} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
