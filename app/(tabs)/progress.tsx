// app/(tabs)/progress.tsx — XP/level, weekly chart, badge grid, history.
import React from 'react';
import { View, Text } from 'react-native';

import { useTheme } from '../../src/theme/ThemeContext';
import { Screen, Card, SectionLabel, LoadingView, ErrorView } from '../../src/components/Primitives';
import { XPBar } from '../../src/components/Progress';
import { Icon } from '../../src/components/Icon';
import { useStatsData } from '../../src/hooks/useStatsData';
import { levelFromXp, BADGES } from '../../src/logic/gamification';

const WEEK_LABELS = 'SMTWTFS';

export default function ProgressScreen() {
  const t = useTheme();
  const { stats, badges, week, history, loading, error, reload } = useStatsData();

  if (loading) return <LoadingView />;
  if (error || !stats) return <ErrorView message={error ?? 'No stats'} onRetry={reload} />;

  const lvl = levelFromXp(stats.xp);
  const maxMin = Math.max(stats.goalMin, ...week.map((d) => d.minutes), 1);

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 22 }}>
        <View>
          <Text style={{ fontFamily: t.type.body, fontSize: 13, color: t.colors.inkSoft, marginBottom: 4 }}>Progress</Text>
          <Text style={{ fontFamily: t.type.display, fontSize: 30, color: t.colors.ink }}>{`Level ${lvl.level}`}</Text>
        </View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            paddingHorizontal: 14,
            paddingVertical: 9,
            borderRadius: 999,
            backgroundColor: t.colors.accentTint,
          }}
        >
          <Icon name="flame" size={20} color={t.colors.accent} />
          <Text style={{ fontFamily: t.type.displayBold, fontSize: 17, color: t.colors.accent }}>{stats.streak}</Text>
        </View>
      </View>

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 }}>
          <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 12.5, color: t.colors.inkSoft }}>{`${lvl.into} / ${lvl.need} XP`}</Text>
          <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 12.5, color: t.colors.inkSoft }}>{`Level ${lvl.level + 1} next`}</Text>
        </View>
        <XPBar into={lvl.into} need={lvl.need} height={10} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 }}>
          <Stat value={`${stats.totalSlots}`} label="slots" />
          <Stat value={`${Math.floor(stats.totalFocusMin / 60)}h ${stats.totalFocusMin % 60}m`} label="focused" />
          <Stat value={`${stats.sessions}`} label="sessions" />
        </View>
      </Card>

      <SectionLabel>This week</SectionLabel>
      <Card>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end', height: 110 }}>
          {week.map((d, i) => {
            const today = i === week.length - 1;
            const h = Math.max(d.minutes > 0 ? 8 : 3, (d.minutes / maxMin) * 100);
            const dayIdx = new Date(d.day + 'T00:00:00').getDay();
            return (
              <View key={d.day} style={{ flex: 1, alignItems: 'center', gap: 6, height: '100%' }}>
                <View style={{ flex: 1, width: '100%', justifyContent: 'flex-end' }}>
                  <View
                    style={{
                      width: '100%',
                      height: `${h}%`,
                      borderRadius: 6,
                      backgroundColor: today ? t.colors.primary : t.colors.ringTrack,
                    }}
                  />
                </View>
                <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 11, color: today ? t.colors.primary : t.colors.inkFaint }}>
                  {WEEK_LABELS[dayIdx]}
                </Text>
              </View>
            );
          })}
        </View>
        <Text style={{ fontFamily: t.type.body, fontSize: 12, color: t.colors.inkFaint, marginTop: 10, textAlign: 'center' }}>
          {`Daily goal: ${stats.goalMin} min`}
        </Text>
      </Card>

      <SectionLabel>Badges</SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {BADGES.map((b) => {
          const earned = badges.includes(b.id);
          return (
            <Card
              key={b.id}
              style={{
                width: '47.5%',
                padding: 14,
                opacity: earned ? 1 : 0.55,
              }}
            >
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: earned ? t.colors.accentTint : t.colors.surface2,
                  borderWidth: 1.5,
                  borderColor: earned ? t.colors.accent : t.colors.line,
                }}
              >
                <Icon name={earned ? b.icon as never : 'lock'} size={18} color={earned ? t.colors.accent : t.colors.inkFaint} />
              </View>
              <Text style={{ fontFamily: t.type.bodyBold, fontSize: 13.5, color: t.colors.ink, marginTop: 9 }}>{b.name}</Text>
              <Text style={{ fontFamily: t.type.body, fontSize: 11.5, color: t.colors.inkSoft, marginTop: 2 }}>{b.desc}</Text>
            </Card>
          );
        })}
      </View>

      {history.length > 0 ? (
        <>
          <SectionLabel>Recent sessions</SectionLabel>
          <View style={{ gap: 8 }}>
            {history.map((h) => (
              <Card key={h.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 13, borderRadius: 14, padding: 12 }}>
                <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 12, color: t.colors.inkFaint, minWidth: 38, fontVariant: ['tabular-nums'] }}>
                  {h.date.slice(5).replace('-', '/')}
                </Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 14, color: t.colors.ink }} numberOfLines={1}>
                    {h.label}
                  </Text>
                  <Text style={{ fontFamily: t.type.body, fontSize: 12, color: t.colors.inkSoft }}>
                    {`${h.slots} slots · ${h.minutes} min`}
                  </Text>
                </View>
                <Text style={{ fontFamily: t.type.bodyBold, fontSize: 13, color: t.colors.accent }}>{`+${h.xp} XP`}</Text>
              </Card>
            ))}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  const t = useTheme();
  return (
    <View>
      <Text style={{ fontFamily: t.type.displayBold, fontSize: 16, color: t.colors.ink }}>{value}</Text>
      <Text style={{ fontFamily: t.type.body, fontSize: 13, color: t.colors.inkSoft }}>{label}</Text>
    </View>
  );
}
