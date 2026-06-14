// app/agenda.tsx — Day Plan agenda: timeline, header ring, FAB add, edit sheet,
// routines sheet. Lives outside the tabs so the timeline gets full height, but
// keeps a Quick/Day Plan segmented control to hop back Home.
import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../src/theme/ThemeContext';
import { Screen, Card, Chip, SectionLabel, LoadingView, ErrorView } from '../src/components/Primitives';
import { Seg } from '../src/components/Controls';
import { Ring } from '../src/components/Progress';
import { Timeline } from '../src/components/Timeline';
import { Sheet } from '../src/components/Sheet';
import { BlockSheetForm } from '../src/components/BlockSheetForm';
import { RoutineCard } from '../src/components/Cards';
import { BigButton, GhostButton, IconButton } from '../src/components/Buttons';
import { Icon } from '../src/components/Icon';

import { useDayPlan } from '../src/hooks/useDayPlan';
import { routinesRepo } from '../src/db/repositories/routinesRepo';
import { tasksRepo } from '../src/db/repositories/tasksRepo';
import { Block, Routine } from '../src/types/models';
import { todayTitle, fmtDur } from '../src/logic/time';
import { startBlock } from '../src/sessions/SessionController';
import { feedback } from '../src/services/feedback';

export default function AgendaScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const plan = useDayPlan();
  const [editing, setEditing] = useState<Block | null | 'new'>(null);
  const [routinesOpen, setRoutinesOpen] = useState(false);
  const [routines, setRoutines] = useState<Routine[]>([]);

  if (plan.loading) return <LoadingView />;
  if (plan.error) return <ErrorView message={plan.error} onRetry={plan.reload} />;

  const doneCount = plan.blocks.filter((b) => b.status === 'done').length;
  const plannedMin = plan.blocks.filter((b) => b.status !== 'missed').reduce((s, b) => s + (b.endMin - b.startMin), 0);

  const openRoutines = () => {
    setRoutines(routinesRepo.list());
    setRoutinesOpen(true);
  };

  const handleSave = (b: Block) => {
    plan.save(b);
    setEditing(null);
  };
  const handleDelete = (id: string) => {
    plan.remove(id);
    setEditing(null);
  };
  const handleStart = (b: Block) => {
    setEditing(null);
    feedback.tap();
    startBlock(b);
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <Screen bottomPad={120}>
        <Seg value="Day Plan" options={['Quick', 'Day Plan']} onChange={(v) => v === 'Quick' && router.replace('/')} />

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 18, marginBottom: 14 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: t.type.body, fontSize: 13, color: t.colors.inkSoft, marginBottom: 2 }}>Today</Text>
            <Text style={{ fontFamily: t.type.display, fontSize: 24, color: t.colors.ink }}>{todayTitle()}</Text>
          </View>
          <IconButton icon="copy" onPress={openRoutines} size={36} accessibilityLabel="Routines" />
          {plan.blocks.length > 0 ? (
            <Ring size={50} stroke={5.5} progress={doneCount / plan.blocks.length}>
              <Text style={{ fontFamily: t.type.bodyBold, fontSize: 11.5, color: t.colors.ink, fontVariant: ['tabular-nums'] }}>
                {`${doneCount}/${plan.blocks.length}`}
              </Text>
            </Ring>
          ) : null}
        </View>

        {plan.blocks.length > 0 ? (
          <View style={{ flexDirection: 'row', marginBottom: 4 }}>
            <Chip icon="clock">{`${fmtDur(plannedMin)} planned`}</Chip>
          </View>
        ) : null}

        {plan.blocks.length === 0 ? (
          <EmptyDay onAdd={() => setEditing('new')} />
        ) : (
          <Timeline blocks={plan.blocks} nowMin={plan.nowMin} onPressBlock={(id) => setEditing(plan.blocks.find((b) => b.id === id) ?? null)} />
        )}
      </Screen>

      {plan.blocks.length > 0 ? (
        <Pressable
          onPress={() => setEditing('new')}
          accessibilityLabel="Add block"
          style={({ pressed }) => ({
            position: 'absolute',
            right: 20,
            bottom: (insets.bottom > 0 ? insets.bottom : 16) + 12,
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: t.colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: t.colors.primary,
            shadowOpacity: 0.45,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 8 },
            elevation: 8,
            transform: [{ scale: pressed ? 0.92 : 1 }],
          })}
        >
          <Icon name="plus" size={24} color={t.colors.onPrimary} />
        </Pressable>
      ) : null}

      <Sheet visible={editing !== null} title={editing === 'new' || !editing ? 'New block' : 'Edit block'} onClose={() => setEditing(null)}>
        {editing !== null ? (
          <BlockSheetForm
            initial={editing === 'new' ? null : editing}
            others={plan.blocks}
            taskNames={tasksRepo.list().map((x) => x.name)}
            onSave={handleSave}
            onDelete={handleDelete}
            onStart={handleStart}
          />
        ) : null}
      </Sheet>

      <Sheet visible={routinesOpen} title="Routines" subtitle="Apply a saved day, then tweak it" onClose={() => setRoutinesOpen(false)}>
        <View style={{ gap: 10, paddingTop: 12 }}>
          {routines.map((r) => (
            <RoutineCard
              key={r.id}
              routine={r}
              onApply={() => {
                plan.applyRoutine(r);
                setRoutinesOpen(false);
              }}
              onDelete={() => {
                routinesRepo.remove(r.id);
                setRoutines(routinesRepo.list());
              }}
            />
          ))}
          {plan.blocks.length > 0 ? (
            <GhostButton
              label="Save current day as routine"
              icon="copy"
              onPress={() => {
                plan.saveAsRoutine(`My day ${routines.length + 1}`);
                setRoutines(routinesRepo.list());
              }}
              style={{ flex: undefined }}
            />
          ) : null}
          <Text style={{ fontFamily: t.type.body, fontSize: 12, color: t.colors.inkFaint, textAlign: 'center', marginTop: 4 }}>
            Applying a routine replaces today's plan.
          </Text>
        </View>
      </Sheet>
    </View>
  );
}

function EmptyDay({ onAdd }: { onAdd: () => void }) {
  const t = useTheme();
  return (
    <Card style={{ alignItems: 'center', padding: 26, marginTop: 40 }}>
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: t.colors.primaryTint,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 14,
        }}
      >
        <Icon name="calendar" size={26} color={t.colors.primary} />
      </View>
      <Text style={{ fontFamily: t.type.display, fontSize: 21, color: t.colors.ink }}>Plan your day</Text>
      <Text style={{ fontFamily: t.type.body, fontSize: 13.5, color: t.colors.inkSoft, textAlign: 'center', marginTop: 6, lineHeight: 20 }}>
        Block out focus time and Cadence will nudge you when it's time to start.
      </Text>
      <BigButton label="Add first block" icon="plus" onPress={onAdd} style={{ marginTop: 18, alignSelf: 'stretch' }} />
    </Card>
  );
}
