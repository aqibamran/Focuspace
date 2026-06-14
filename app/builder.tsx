// app/builder.tsx — Quick session builder: task list (add/remove/reorder),
// slot/rest/cycle steppers, optional save-as-preset, then start.
import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { router } from 'expo-router';

import { useTheme } from '../src/theme/ThemeContext';
import { Screen, SectionLabel, TaskDot } from '../src/components/Primitives';
import { Stepper, ControlRow, TextField } from '../src/components/Controls';
import { BigButton, IconButton, MiniButton } from '../src/components/Buttons';
import { Icon } from '../src/components/Icon';

import { tasksRepo } from '../src/db/repositories/tasksRepo';
import { presetsRepo } from '../src/db/repositories/presetsRepo';
import { settingsRepo } from '../src/db/repositories/settingsRepo';
import { Task } from '../src/types/models';
import { startQuickSession } from '../src/sessions/SessionController';
import { feedback } from '../src/services/feedback';

export default function BuilderScreen() {
  const t = useTheme();
  const initialRhythm = settingsRepo.getRhythm();
  const [tasks, setTasks] = useState<Task[]>(() => tasksRepo.list());
  const [draft, setDraft] = useState('');
  const [slotMin, setSlotMin] = useState(initialRhythm.slotMin);
  const [restMin, setRestMin] = useState(initialRhythm.restMin);
  const [cycles, setCycles] = useState(initialRhythm.cycles);
  const [saveAsPreset, setSaveAsPreset] = useState(false);
  const [presetName, setPresetName] = useState('');

  const canStart = tasks.length >= 2;
  const totalMin = cycles * tasks.length * slotMin + Math.max(0, cycles * tasks.length - 1) * restMin;

  const addTask = () => {
    const name = draft.trim();
    if (!name) return;
    const task = tasksRepo.add(name);
    setTasks(tasksRepo.list());
    setDraft('');
    feedback.tap();
  };
  const removeTask = (id: string) => {
    tasksRepo.remove(id);
    setTasks(tasksRepo.list());
  };
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= tasks.length) return;
    const next = [...tasks];
    const a = next[i];
    const b = next[j];
    if (!a || !b) return;
    next[i] = b;
    next[j] = a;
    setTasks(next);
    tasksRepo.reorder(next);
  };

  const start = () => {
    settingsRepo.saveRhythm({ slotMin, restMin, cycles });
    let label = 'Custom session';
    if (saveAsPreset && presetName.trim()) {
      label = presetName.trim();
      presetsRepo.add({ name: label, slotMin, restMin, cycles, tasks });
    }
    feedback.tap();
    startQuickSession({ slotMin, restMin, cycles, tasks }, label);
  };

  return (
    <Screen bottomPad={40}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
        <IconButton icon="chevL" onPress={() => router.back()} accessibilityLabel="Back" />
        <Text style={{ fontFamily: t.type.display, fontSize: 18, color: t.colors.ink }}>New session</Text>
        <View style={{ width: 40 }} />
      </View>

      <SectionLabel>
        Tasks to rotate <Text style={{ textTransform: 'none', letterSpacing: 0, fontFamily: t.type.body }}>(2 or more)</Text>
      </SectionLabel>
      <View style={{ gap: 8 }}>
        {tasks.map((task, i) => (
          <View
            key={task.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 11,
              backgroundColor: t.colors.surface,
              borderWidth: 1,
              borderColor: t.colors.line,
              borderRadius: 14,
              paddingVertical: 11,
              paddingLeft: 15,
              paddingRight: 12,
            }}
          >
            <TaskDot color={task.color} />
            <Text style={{ flex: 1, fontFamily: t.type.bodyMedium, fontSize: 15, color: t.colors.ink }}>{task.name}</Text>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              <MiniButton icon="up" onPress={() => move(i, -1)} disabled={i === 0} accessibilityLabel="Move up" />
              <MiniButton icon="down" onPress={() => move(i, 1)} disabled={i === tasks.length - 1} accessibilityLabel="Move down" />
              <MiniButton icon="trash" onPress={() => removeTask(task.id)} danger accessibilityLabel="Remove" />
            </View>
          </View>
        ))}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextField value={draft} onChangeText={setDraft} placeholder="Add a task…" onSubmitEditing={addTask} style={{ flex: 1 }} />
          <MiniButton icon="plus" onPress={addTask} disabled={!draft.trim()} solid accessibilityLabel="Add task" />
        </View>
      </View>

      <SectionLabel>Rhythm</SectionLabel>
      <View style={{ backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.line, borderRadius: t.radii.lg, paddingHorizontal: 16 }}>
        <ControlRow icon="clock" label="Slot length">
          <Stepper value={slotMin} min={1} max={45} onChange={setSlotMin} format={(v) => `${v} min`} />
        </ControlRow>
        <ControlRow icon="moon" label="Rest between">
          <Stepper value={restMin} min={0} max={10} onChange={setRestMin} format={(v) => (v === 0 ? 'none' : `${v} min`)} />
        </ControlRow>
        <ControlRow icon="grid" label="Cycles" last>
          <Stepper value={cycles} min={1} max={8} onChange={setCycles} format={(v) => `${v}×`} />
        </ControlRow>
      </View>

      <Text style={{ fontFamily: t.type.body, fontSize: 13.5, color: t.colors.inkSoft, textAlign: 'center', marginTop: 14 }}>
        {tasks.length} tasks × {cycles} cycles · about{' '}
        <Text style={{ fontFamily: t.type.bodySemiBold, color: t.colors.ink }}>{totalMin} min</Text>
      </Text>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 14 }}>
        <Pressable onPress={() => setSaveAsPreset((s) => !s)}>
          <View
            style={{
              width: 22,
              height: 22,
              borderRadius: 6,
              borderWidth: 1.5,
              borderColor: saveAsPreset ? t.colors.primary : t.colors.line,
              backgroundColor: saveAsPreset ? t.colors.primary : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {saveAsPreset ? <Icon name="check" size={14} color={t.colors.onPrimary} /> : null}
          </View>
        </Pressable>
        <Text style={{ fontFamily: t.type.body, fontSize: 14, color: t.colors.inkSoft }}>Save as preset</Text>
      </View>
      {saveAsPreset ? (
        <TextField value={presetName} onChangeText={setPresetName} placeholder="Preset name" style={{ marginTop: 10 }} />
      ) : null}

      <BigButton label="Start session" icon="play" onPress={start} disabled={!canStart} style={{ marginTop: 22 }} />
      {!canStart ? (
        <Text style={{ fontFamily: t.type.body, fontSize: 12.5, color: t.colors.inkFaint, textAlign: 'center', marginTop: 10 }}>
          Add at least 2 tasks to alternate between
        </Text>
      ) : null}
    </Screen>
  );
}
