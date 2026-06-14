// app/session/complete.tsx — quick/switch (and single-block) completion.
// XP count-up, level-up tag, stat grid, XP bar, newly-earned badges, confetti.
import React from 'react';
import { View, Text } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../../src/theme/ThemeContext';
import { Confetti } from '../../src/components/Confetti';
import { CountUp, XPBar } from '../../src/components/Progress';
import { StatCell } from '../../src/components/Cards';
import { BigButton } from '../../src/components/Buttons';
import { Icon } from '../../src/components/Icon';
import { LoadingView } from '../../src/components/Primitives';

import { readStash, SESSION_SUMMARY_KEY } from '../../src/sessions/finishSession';
import { statsRepo } from '../../src/db/repositories/statsRepo';
import { levelFromXp, BADGES } from '../../src/logic/gamification';
import { SessionSummary } from '../../src/types/models';

interface Payload {
  summary: SessionSummary;
  newBadges: string[];
  fromBlock: boolean;
}

export default function CompleteScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [payload] = React.useState<Payload | null>(() => readStash<Payload>(SESSION_SUMMARY_KEY));

  if (!payload) {
    router.replace('/');
    return <LoadingView />;
  }

  const { summary, newBadges, fromBlock } = payload;
  const stats = statsRepo.get();
  const lvl = levelFromXp(stats.xp);
  const prevLvl = levelFromXp(stats.xp - summary.xp);
  const leveledUp = lvl.level > prevLvl.level;

  const done = () => router.replace(fromBlock ? '/agenda' : '/');

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg, paddingTop: insets.top + 50, paddingHorizontal: 22 }}>
      <Confetti count={38} />
      <View style={{ flex: 1, alignItems: 'center' }}>
        <View
          style={{
            width: 76,
            height: 76,
            borderRadius: 38,
            backgroundColor: t.colors.primaryTint,
            borderWidth: 2,
            borderColor: t.colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="check" size={34} color={t.colors.primary} />
        </View>
        <Text style={{ fontFamily: t.type.display, fontSize: 28, color: t.colors.ink, marginTop: 18 }}>
          {summary.fullPlan ? 'Session complete' : 'Nice work'}
        </Text>
        <Text style={{ fontFamily: t.type.body, fontSize: 14, color: t.colors.inkSoft, marginTop: 2 }}>{summary.label}</Text>

        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 7, marginTop: 22 }}>
          <CountUp
            to={summary.xp}
            prefix="+"
            style={{ fontFamily: t.type.displayBold, fontSize: 52, color: t.colors.accent, fontVariant: ['tabular-nums'] }}
          />
          <Text style={{ fontFamily: t.type.displayBold, fontSize: 16, color: t.colors.accent, letterSpacing: 1 }}>XP</Text>
        </View>
        {leveledUp ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              marginTop: 12,
              backgroundColor: t.colors.accentTint,
              paddingHorizontal: 14,
              paddingVertical: 6,
              borderRadius: 999,
            }}
          >
            <Icon name="bolt" size={15} color={t.colors.accent} />
            <Text style={{ fontFamily: t.type.bodyBold, fontSize: 13, color: t.colors.accent }}>{`Level ${lvl.level} reached!`}</Text>
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 26, alignSelf: 'stretch' }}>
          <StatCell value={<CountUp to={summary.slots} delay={500} style={{ fontFamily: t.type.displayBold, fontSize: 22, color: t.colors.ink }} />} caption="slots done" />
          <StatCell value={<CountUp to={summary.minutes} delay={650} style={{ fontFamily: t.type.displayBold, fontSize: 22, color: t.colors.ink }} />} caption="focus min" />
          <StatCell
            value={
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <Icon name="flame" size={20} color={t.colors.ink} />
                <Text style={{ fontFamily: t.type.displayBold, fontSize: 22, color: t.colors.ink }}>{stats.streak}</Text>
              </View>
            }
            caption="day streak"
          />
        </View>

        <View style={{ alignSelf: 'stretch', marginTop: 22 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 }}>
            <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 12.5, color: t.colors.inkSoft }}>{`Level ${lvl.level}`}</Text>
            <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 12.5, color: t.colors.inkSoft }}>{`${lvl.into} / ${lvl.need} XP`}</Text>
          </View>
          <XPBar into={lvl.into} need={lvl.need} />
        </View>

        {newBadges.length > 0 ? (
          <View style={{ alignSelf: 'stretch', marginTop: 20, gap: 8 }}>
            {newBadges.map((bid) => {
              const b = BADGES.find((x) => x.id === bid);
              if (!b) return null;
              return (
                <View
                  key={bid}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    backgroundColor: t.colors.surface,
                    borderWidth: 1,
                    borderColor: t.colors.accent + '88',
                    borderRadius: 14,
                    padding: 12,
                  }}
                >
                  <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: t.colors.accentTint, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name={b.icon as never} size={16} color={t.colors.accent} />
                  </View>
                  <View>
                    <Text style={{ fontFamily: t.type.bodyBold, fontSize: 14, color: t.colors.ink }}>{b.name}</Text>
                    <Text style={{ fontFamily: t.type.body, fontSize: 12, color: t.colors.inkSoft }}>{b.desc}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}
      </View>

      <View style={{ paddingBottom: insets.bottom + 16, paddingTop: 22 }}>
        <BigButton label="Done" icon="check" onPress={done} />
      </View>
    </View>
  );
}
