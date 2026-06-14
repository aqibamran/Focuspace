// src/components/Timeline.tsx — the Day Plan agenda timeline: hour gutter,
// positioned block cards, now-line, gap hints, overlap lanes.
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Block } from '../types/models';
import { Icon } from './Icon';
import { fmtClock, fmtHourLabel, fmtRange, fmtDur } from '../logic/time';

const START_MIN = 7 * 60;
const HOUR_H = 86;
const GUTTER = 60;

function y(min: number): number {
  return ((min - START_MIN) / 60) * HOUR_H;
}

interface LaidOutBlock extends Block {
  lanes: number;
  lane: number;
  warn: boolean;
}

/** Cluster overlapping blocks into side-by-side lanes (max 2). */
export function layoutBlocks(blocks: Block[]): LaidOutBlock[] {
  const sorted = [...blocks].sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);
  const out: LaidOutBlock[] = [];
  let cluster: Block[] = [];
  let clusterEnd = -1;
  const flush = () => {
    const lanes = Math.min(cluster.length, 2);
    cluster.forEach((b, i) =>
      out.push({
        ...b,
        lanes,
        lane: i % 2,
        warn: cluster.length > 1 && (b.status === 'upcoming' || b.status === 'active'),
      })
    );
    cluster = [];
  };
  for (const b of sorted) {
    if (cluster.length > 0 && b.startMin < clusterEnd) {
      cluster.push(b);
      clusterEnd = Math.max(clusterEnd, b.endMin);
    } else {
      if (cluster.length > 0) flush();
      cluster = [b];
      clusterEnd = b.endMin;
    }
  }
  if (cluster.length > 0) flush();
  return out;
}

function gaps(blocks: Block[]): { min: number; label: string }[] {
  const sorted = [...blocks].sort((a, b) => a.startMin - b.startMin);
  const out: { min: number; label: string }[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (!a || !b) continue;
    const gap = b.startMin - a.endMin;
    if (gap >= 30) out.push({ min: a.endMin + gap / 2, label: `${fmtDur(gap)} open` });
  }
  return out;
}

function BlockCard({ b, onPress }: { b: LaidOutBlock; onPress: () => void }) {
  const t = useTheme();
  const height = Math.max(32, ((b.endMin - b.startMin) / 60) * HOUR_H - 5);
  const compact = height < 54;
  const narrow = b.lanes > 1;
  const colored = (b.status === 'upcoming' || b.status === 'active') && !b.warn;

  const statusChip = (() => {
    if (b.status === 'done') return <Icon name="check" size={14} color={t.colors.primary} />;
    if (b.status === 'missed') return <StatusPill label="Missed" bg={t.colors.surface2} fg={t.colors.inkFaint} border={t.colors.line} />;
    if (b.status === 'active') return <StatusPill label="Now" bg={t.colors.primary} fg={t.colors.onPrimary} />;
    return null;
  })();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        position: 'absolute',
        top: y(b.startMin),
        height,
        left: `${b.lane * (100 / b.lanes)}%`,
        width: `${100 / b.lanes}%`,
        paddingRight: narrow && b.lane === 0 ? 4 : 0,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <View
        style={{
          flex: 1,
          borderRadius: 14,
          paddingHorizontal: 12,
          paddingVertical: 8,
          overflow: 'hidden',
          backgroundColor: b.warn
            ? t.colors.surface
            : b.status === 'done'
              ? t.colors.surface2
              : colored
                ? b.color + '22'
                : 'transparent',
          borderWidth: b.status === 'missed' || b.warn ? 1.5 : 1,
          borderStyle: b.status === 'missed' ? 'dashed' : 'solid',
          borderColor: b.warn
            ? t.colors.danger
            : b.status === 'missed'
              ? t.colors.inkFaint
              : b.status === 'active'
                ? t.colors.primary
                : colored
                  ? b.color
                  : t.colors.line,
          opacity: b.status === 'done' ? 0.6 : b.status === 'missed' ? 0.75 : 1,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name={b.type === 'switch' ? 'shuffle' : 'target'} size={13} color={t.colors.inkSoft} />
          <Text
            numberOfLines={narrow ? 2 : 1}
            style={{
              flexShrink: 1,
              fontFamily: t.type.bodySemiBold,
              fontSize: 13.5,
              color: b.status === 'missed' ? t.colors.inkSoft : t.colors.ink,
              textDecorationLine: b.status === 'done' ? 'line-through' : 'none',
            }}
          >
            {b.name}
          </Text>
          <View style={{ marginLeft: 'auto' }}>{statusChip}</View>
        </View>
        {!compact ? (
          <View style={{ flexDirection: 'row', gap: 5, marginTop: 3, flexWrap: 'wrap' }}>
            {!(b.warn && narrow) ? (
              <Text style={{ fontFamily: t.type.body, fontSize: 11, color: t.colors.inkSoft }}>
                {fmtRange(b.startMin, b.endMin)}
              </Text>
            ) : null}
            {b.type === 'switch' && !narrow ? (
              <Text style={{ fontFamily: t.type.body, fontSize: 11, color: t.colors.inkSoft }}>
                · {b.slotMin} min slots
              </Text>
            ) : null}
            {b.warn ? <StatusPill label="Overlaps" bg={t.colors.danger + '24'} fg={t.colors.danger} /> : null}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

function StatusPill({ label, bg, fg, border }: { label: string; bg: string; fg: string; border?: string }) {
  const t = useTheme();
  return (
    <View
      style={{
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 999,
        backgroundColor: bg,
        borderWidth: border ? 1 : 0,
        borderColor: border,
      }}
    >
      <Text style={{ fontFamily: t.type.bodyBold, fontSize: 9.5, letterSpacing: 0.6, textTransform: 'uppercase', color: fg }}>
        {label}
      </Text>
    </View>
  );
}

export function Timeline({
  blocks,
  nowMin,
  onPressBlock,
}: {
  blocks: Block[];
  nowMin: number;
  onPressBlock: (id: string) => void;
}) {
  const t = useTheme();
  const laid = layoutBlocks(blocks);
  const maxEnd = blocks.length ? Math.max(...blocks.map((b) => b.endMin)) : 13 * 60;
  const endMin = Math.max(Math.max(13.3 * 60, maxEnd + 40), nowMin + 30);
  const hours: number[] = [];
  for (let h = 7; h * 60 <= endMin; h++) hours.push(h);

  return (
    <View style={{ height: y(endMin), marginTop: 6 }}>
      {hours.map((h) => (
        <View
          key={h}
          style={{
            position: 'absolute',
            top: y(h * 60) - 8,
            left: 0,
            right: 0,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Text
            style={{
              width: GUTTER - 14,
              textAlign: 'right',
              fontFamily: t.type.bodySemiBold,
              fontSize: 10.5,
              color: t.colors.inkFaint,
              fontVariant: ['tabular-nums'],
            }}
          >
            {fmtHourLabel(h)}
          </Text>
          <View style={{ flex: 1, height: 1, backgroundColor: t.colors.line }} />
        </View>
      ))}

      <View style={{ position: 'absolute', left: GUTTER, right: 2, top: 0, bottom: 0 }}>
        {laid.map((b) => (
          <BlockCard key={b.id} b={b} onPress={() => onPressBlock(b.id)} />
        ))}
        {gaps(blocks).map((g, i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              top: y(g.min) - 8,
              left: '12%',
              right: '12%',
              alignItems: 'center',
            }}
          >
            <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 11, color: t.colors.inkFaint }}>{g.label}</Text>
          </View>
        ))}
      </View>

      {nowMin >= START_MIN && nowMin <= endMin ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: y(nowMin) - 9,
            left: 0,
            right: 0,
            flexDirection: 'row',
            alignItems: 'center',
            zIndex: 6,
          }}
        >
          <View
            style={{
              backgroundColor: t.colors.accent,
              borderRadius: 7,
              paddingHorizontal: 7,
              paddingVertical: 2.5,
              marginRight: 6,
            }}
          >
            <Text style={{ fontFamily: t.type.bodyBold, fontSize: 10.5, color: '#fff', fontVariant: ['tabular-nums'] }}>
              {fmtClock(nowMin)}
            </Text>
          </View>
          <View style={{ flex: 1, height: 2, borderRadius: 1, backgroundColor: t.colors.accent }} />
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: t.colors.accent, marginLeft: -1 }} />
        </View>
      ) : null}
    </View>
  );
}
