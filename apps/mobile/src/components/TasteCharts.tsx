import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Defs, Ellipse, Line, Marker, Path } from 'react-native-svg';
import type { Problem, TastingGuide } from '@/tasting';
import { FAMILIES, colors, familyColor, fonts, radius, space } from '@/theme';

/**
 * The Taste tab's charts. Every value is also written out next to its mark, so
 * the drawings are hidden from screen readers and nothing depends on colour.
 */

const HIDDEN = {
  'aria-hidden': true,
  importantForAccessibility: 'no-hide-descendants',
} as const;
const pct = (v: number) => `${v}%` as const;

/** Half the width of the expected range, on the 1-4 scale. */
const SPREAD = 0.4;
const onScale = (v: number) => ((Math.min(4, Math.max(1, v)) - 1) / 3) * 100;

/** Where the cup should sit on each attribute: a range with its middle marked. */
export function FeelChart({ feel }: { feel: TastingGuide['feel'] }) {
  return (
    <View style={styles.panel}>
      {feel.map((f) => {
        const from = onScale(f.value - SPREAD);
        const to = onScale(f.value + SPREAD);
        return (
          <View key={f.id} style={styles.feelRow}>
            <View style={styles.feelHead}>
              <Text style={fonts.heading}>{f.name}</Text>
              <Text style={[fonts.body, styles.feelWord]}>{f.word}</Text>
            </View>
            <View {...HIDDEN}>
              <View style={styles.track}>
                <View style={styles.trackLine} />
                <View style={[styles.range, { left: pct(from), width: pct(to - from) }]} />
                <View style={[styles.mark, { left: pct(onScale(f.value)) }]} />
              </View>
              <View style={styles.ends}>
                <Text style={styles.small}>{f.ends[0]}</Text>
                <Text style={styles.small}>{f.ends[1]}</Text>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Families listed by fewer beans than this are named in a sentence instead of drawn. */
const RARE = 10;

/** How many beans list a note in each flavour family, against all beans with notes. */
export function NotesChart({
  shares,
  usual,
}: {
  shares: Record<string, number>;
  usual: Record<string, number>;
}) {
  const ranked = FAMILIES.map((f) => ({ ...f, share: Math.round(shares[f.id] ?? 0) })).sort(
    (a, b) => b.share - a.share,
  );
  const shown = ranked.filter((f) => f.share >= RARE);
  const rare = ranked.filter((f) => f.share < RARE);
  return (
    <View style={styles.panel}>
      {shown.map((f) => (
        <View key={f.id} style={styles.barRow}>
          <View style={styles.barHead}>
            <View style={[styles.dot, { backgroundColor: familyColor(f.id) }]} />
            <Text style={styles.barName}>{f.short}</Text>
          </View>
          <View style={styles.barTrack} {...HIDDEN}>
            <View style={[styles.bar, { width: pct(Math.min(100, f.share)) }]} />
            <View style={[styles.usual, { left: pct(Math.min(100, usual[f.id] ?? 0)) }]} />
          </View>
          <Text style={styles.barValue}>{f.share}%</Text>
        </View>
      ))}
      <View style={styles.legend} {...HIDDEN}>
        <View style={styles.legendMark} />
        <Text style={styles.small}>Average of all coffees here</Text>
      </View>
      {rare.length > 0 ? (
        <Text style={fonts.muted}>
          Don’t go looking for: {rare.map((f) => f.short.toLowerCase()).join(', ')}. Fewer than 1 in{' '}
          {100 / RARE} of these coffees list them.
        </Text>
      ) : null}
    </View>
  );
}

// From left to right as the cup cools. The two taste ranges are the serving
// temperatures measured in docs/tasting-guide.md; 70 °C is where most people
// find black coffee too hot.
const HOT = 76;
const COOL = 28;
const atTemp = (t: number) => ((HOT - t) / (HOT - COOL)) * 100;
const COOLING = [
  { name: 'Too hot for most people', from: HOT, to: 70, color: colors.border },
  { name: 'Roasted and bitter', from: 62, to: 50, color: colors.chart },
  { name: 'Sweet and bright', from: 44, to: 31, color: colors.chart },
];
const TICKS = [70, 60, 50, 40, 30];

/** What is easiest to taste as a hot cup cools. */
export function CoolingChart() {
  return (
    <View style={styles.panel}>
      {COOLING.map((c) => (
        <View key={c.name} style={styles.coolRow}>
          <View style={styles.coolHead}>
            <Text style={styles.coolName}>{c.name}</Text>
            <Text style={styles.coolTemp}>
              {c.from === HOT ? `Above ${c.to} °C` : `${c.from} to ${c.to} °C`}
            </Text>
          </View>
          <View style={styles.coolTrack} {...HIDDEN}>
            {TICKS.map((t) => (
              <View key={t} style={[styles.coolGrid, { left: pct(atTemp(t)) }]} />
            ))}
            <View
              style={[
                styles.coolBar,
                {
                  left: pct(atTemp(c.from)),
                  width: pct(atTemp(c.to) - atTemp(c.from)),
                  backgroundColor: c.color,
                },
              ]}
            />
          </View>
        </View>
      ))}
      <View style={styles.axis} {...HIDDEN}>
        {TICKS.map((t) => (
          <Text key={t} style={[styles.axisLabel, { left: pct(atTemp(t)) }]}>
            {t}°
          </Text>
        ))}
      </View>
    </View>
  );
}

const PROBLEMS: {
  id: Problem;
  label: string;
  title: string;
  why: string;
  /** Centre of its label on the map, in percent, and the label's width. */
  x: number;
  y: number;
  w: number;
}[] = [
  {
    id: 'sour',
    label: 'Sour',
    title: 'Sour, sharp or salty',
    why: 'The water took too little out of the coffee.',
    x: 12,
    y: 50,
    w: 68,
  },
  {
    id: 'bitter',
    label: 'Bitter',
    title: 'Bitter, harsh or drying',
    why: 'The water took too much out of the coffee.',
    x: 88,
    y: 50,
    w: 68,
  },
  {
    id: 'strong',
    label: 'Too strong',
    title: 'Too strong to tell the flavours apart',
    why: 'There is too little water for the coffee.',
    x: 50,
    y: 10,
    w: 96,
  },
  {
    id: 'weak',
    label: 'Watery',
    title: 'Thin and watery',
    why: 'There is too much water for the coffee.',
    x: 50,
    y: 90,
    w: 96,
  },
];
const MAP_HEIGHT = 250;
const SPOT_HEIGHT = 36;

/** A map of what is wrong with a cup. Picking a problem shows the way back to the middle. */
export function FixChart({ fix }: { fix: Record<Problem, string> }) {
  const [picked, setPicked] = useState<Problem>('sour');
  const [width, setWidth] = useState(0);
  const p = PROBLEMS.find((x) => x.id === picked)!;
  const cx = width / 2;
  const cy = MAP_HEIGHT / 2;
  const rx = 46;
  const ry = 34;
  // The arrow runs from just past the label to the edge of the middle.
  const from = { x: (p.x / 100) * width, y: (p.y / 100) * MAP_HEIGHT };
  const dx = Math.sign(cx - from.x);
  const dy = Math.sign(cy - from.y);
  const start = {
    x: from.x + dx * (p.w / 2 + 6),
    y: from.y + dy * (SPOT_HEIGHT / 2 + 6),
  };
  const end = { x: cx - dx * (rx + 5), y: cy - dy * (ry + 5) };
  return (
    <View style={styles.panel}>
      <View
        style={styles.map}
        onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      >
        {width > 0 ? (
          <View style={StyleSheet.absoluteFill} {...HIDDEN}>
            <Svg width={width} height={MAP_HEIGHT}>
              <Defs>
                <Marker
                  id="tip"
                  viewBox="0 0 10 10"
                  refX={8}
                  refY={5}
                  markerWidth={6}
                  markerHeight={6}
                  orient="auto"
                >
                  <Path d="M 0 0 L 10 5 L 0 10 z" fill={colors.primary} />
                </Marker>
              </Defs>
              <Line x1={0} y1={cy} x2={width} y2={cy} stroke={colors.border} />
              <Line x1={cx} y1={0} x2={cx} y2={MAP_HEIGHT} stroke={colors.border} />
              <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#E8F1EA" />
              <Line
                x1={start.x}
                y1={start.y}
                x2={end.x}
                y2={end.y}
                stroke={colors.primary}
                strokeWidth={2}
                markerEnd="url(#tip)"
              />
            </Svg>
          </View>
        ) : null}
        <Text style={[styles.small, styles.mapCentre]}>Balanced</Text>
        {PROBLEMS.map((x) => {
          const on = x.id === picked;
          return (
            <View
              key={x.id}
              style={[styles.mapSpot, { left: pct(x.x), top: pct(x.y) }]}
              pointerEvents="box-none"
            >
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                hitSlop={8}
                onPress={() => setPicked(x.id)}
                style={[styles.spot, { width: x.w }, on && styles.spotOn]}
              >
                <Text style={[styles.spotText, on && styles.spotTextOn]}>{x.label}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
      <View style={styles.answer} accessibilityLiveRegion="polite">
        <Text style={fonts.heading}>{p.title}</Text>
        <Text style={fonts.muted}>{p.why}</Text>
        <Text style={fonts.body}>{fix[picked]}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.md,
  },
  small: { fontSize: 12, color: colors.textMuted },

  feelRow: { gap: space.xs },
  feelHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: space.md,
  },
  feelWord: { flexShrink: 1, textAlign: 'right' },
  track: { height: 20, justifyContent: 'center' },
  trackLine: { height: 4, borderRadius: 2, backgroundColor: colors.chip },
  range: {
    position: 'absolute',
    height: 12,
    top: 4,
    borderRadius: 6,
    backgroundColor: colors.attribute,
    opacity: 0.35,
  },
  mark: {
    position: 'absolute',
    width: 16,
    height: 16,
    top: 2,
    marginLeft: -8,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.surface,
    backgroundColor: colors.attribute,
  },
  ends: { flexDirection: 'row', justifyContent: 'space-between' },

  barRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  barHead: { width: 112, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  // The same dot as on note chips. It only links the two: the name says which family it is.
  dot: { width: 8, height: 8, borderRadius: 4 },
  barName: { flexShrink: 1, fontSize: 14, color: colors.text },
  barTrack: { flex: 1, height: 20, justifyContent: 'center' },
  bar: {
    height: 14,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: colors.chart,
  },
  usual: {
    position: 'absolute',
    top: 0,
    width: 2,
    height: 20,
    marginLeft: -1,
    backgroundColor: colors.text,
    // Keeps the mark readable on a dark bar.
    outlineWidth: 1,
    outlineStyle: 'solid',
    outlineColor: colors.surface,
  },
  barValue: {
    width: 40,
    textAlign: 'right',
    fontSize: 14,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  legend: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  legendMark: { width: 2, height: 14, backgroundColor: colors.text },

  coolRow: { gap: space.xs },
  coolHead: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
  coolName: { flexShrink: 1, fontSize: 14, color: colors.text },
  coolTemp: { fontSize: 13, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  coolTrack: { height: 16, justifyContent: 'center' },
  coolGrid: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: colors.border },
  coolBar: { position: 'absolute', top: 2, height: 12, borderRadius: 4 },
  axis: { height: 16, marginTop: -space.sm },
  axisLabel: {
    position: 'absolute',
    width: 40,
    marginLeft: -20,
    textAlign: 'center',
    fontSize: 12,
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },

  map: { height: MAP_HEIGHT, justifyContent: 'center' },
  mapCentre: { textAlign: 'center', color: colors.ok, fontWeight: '500' },
  // A zero-size anchor, so the label is centred on its point whatever its width.
  mapSpot: {
    position: 'absolute',
    width: 0,
    height: 0,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  spot: {
    height: SPOT_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  spotOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  spotText: { fontSize: 14, color: colors.text },
  spotTextOn: { color: colors.onPrimary, fontWeight: '500' },
  answer: {
    gap: space.xs,
    paddingTop: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
