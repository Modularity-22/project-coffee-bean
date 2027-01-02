import type { SQLiteBindValue } from 'expo-sqlite';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { BrewArt } from '@/components/BrewArt';
import { CoolingChart, FeelChart, FixChart, NotesChart } from '@/components/TasteCharts';
import {
  BeanCard,
  ChipRow,
  Columns,
  FilterRow,
  Grid,
  Icon,
  NoteChip,
  Screen,
  Section,
  TextLink,
} from '@/components/ui';
import { BREW_METHODS, recommendedBy } from '@/brew';
import { BEAN_LIST_SQL, useQuery, where, type BeanRow } from '@/db';
import { useWide } from '@/layout';
import {
  COFFEE_TYPES,
  ROASTS,
  methodOf,
  roastOf,
  tastingGuide,
  typeOf,
  type Sign,
} from '@/tasting';
import { colors, fonts, radius, space } from '@/theme';

type Condition = [sql: string, params: SQLiteBindValue[]];

/** Fewer beans than this say little about what is usual, so a wider group is used. */
const MIN_BEANS = 12;
const TILE = 92;

/** Share of beans with tasting notes that list a note in each flavour family. */
const shareSql = (condition: string) => `
  WITH s AS (SELECT b.id FROM bean b ${condition}
               ${condition ? 'AND' : 'WHERE'} EXISTS
                 (SELECT 1 FROM bean_flavor_note x WHERE x.bean_id = b.id))
  SELECT n.family_id AS id, 100.0 * count(DISTINCT s.id) / (SELECT count(*) FROM s) AS share
    FROM s JOIN bean_flavor_note x ON x.bean_id = s.id
    JOIN flavor_note n ON n.id = x.flavor_note_id
   GROUP BY n.family_id`;

const byId = (rows: { id: string; share: number }[]) =>
  Object.fromEntries(rows.map((r) => [r.id, r.share]));

/** What a cup should taste and feel like, by brewing method, roast and type of coffee. */
export default function TasteScreen() {
  const params = useLocalSearchParams<{ method?: string; roast?: string; type?: string }>();
  const router = useRouter();
  const wide = useWide();

  const method = methodOf(params.method);
  const roast = roastOf(params.roast);
  const type = typeOf(params.type);
  const guide = tastingGuide(method.id, roast.id, type.id);

  // The tab stays mounted, so a cup opened from a bean or a method starts a new
  // visit: back at the top, with its choices in view. Choosing here does not.
  const current = [method.id, roast.id, type.id].join();
  const [visit, setVisit] = useState({ cup: current, picked: current, count: 0 });
  if (visit.cup !== current)
    setVisit({
      ...visit,
      cup: current,
      count: current === visit.picked ? visit.count : visit.count + 1,
    });
  const pick = (next: { method?: string; roast?: string; type?: string }) => {
    const cup = { method: method.id, roast: roast.id, type: type.id, ...next };
    setVisit((v) => ({ ...v, picked: [cup.method, cup.roast, cup.type].join() }));
    router.setParams(cup);
  };

  // Notes to look for: this roast and type if enough beans list notes, else one of the two.
  const ofRoast: Condition = ['b.roast_level_id = ?', [roast.id]];
  const ofType: Condition = type.sql ?? ['1 = 1', []];
  const counts = useQuery<{ both: number; type: number; roast: number }>(
    `SELECT coalesce(sum((${ofRoast[0]}) AND (${ofType[0]})), 0) AS both,
            coalesce(sum(${ofType[0]}), 0) AS type, coalesce(sum(${ofRoast[0]}), 0) AS roast
       FROM bean b WHERE EXISTS (SELECT 1 FROM bean_flavor_note x WHERE x.bean_id = b.id)`,
    [...ofRoast[1], ...ofType[1], ...ofType[1], ...ofRoast[1]],
  )?.[0];
  const group =
    !type.sql || !counts || counts.both >= MIN_BEANS
      ? 'both'
      : counts.type >= MIN_BEANS
        ? 'type'
        : 'roast';
  const scope = where([group !== 'type' && ofRoast, group !== 'roast' && type.sql]);
  const shares = useQuery<{ id: string; share: number }>(shareSql(scope.sql), scope.params);
  const usual = useQuery<{ id: string; share: number }>(shareSql(''));
  const notes = useQuery<{ id: string; name: string; family: string }>(
    `SELECT n.id, n.name, n.family_id AS family
       FROM bean b JOIN bean_flavor_note x ON x.bean_id = b.id
       JOIN flavor_note n ON n.id = x.flavor_note_id
       ${scope.sql} AND n.tier > 1 AND n.name NOT LIKE 'Other%'
      GROUP BY n.id ORDER BY count(DISTINCT b.id) DESC, n.name LIMIT 8`,
    scope.params,
  );

  // Recommended for the method by their roasters, those most like this cup first.
  const tries = where([recommendedBy(method)]);
  const beans = useQuery<BeanRow>(
    `${BEAN_LIST_SQL} ${tries.sql}
      ORDER BY coalesce(${ofType[0]}, 0) + coalesce(${ofRoast[0]}, 0) DESC,
               coalesce(${ofType[0]}, 0) DESC, notes IS NULL, b.name LIMIT 4`,
    [...tries.params, ...ofType[1], ...ofRoast[1], ...ofType[1]],
  );

  const typeName = type.label.toLowerCase();
  const cup = [method.name, `${roast.label} roast`, type.sql && type.label]
    .filter(Boolean)
    .join(' · ');
  const source = !counts
    ? null
    : group === 'both'
      ? `Counted from the roasters’ own notes on ${counts.both} ${roast.label.toLowerCase()} roasts${
          type.sql ? ` (${typeName})` : ''
        }.`
      : `Too few beans here match both choices, so this counts the roasters’ own notes on ${
          group === 'type'
            ? `${counts.type} coffees of any roast (${typeName})`
            : `${counts.roast} ${roast.label.toLowerCase()} roasts of any type`
        }.`;

  const picker = (
    <View style={styles.picker}>
      <MethodPicker value={method.id} onChange={(id) => pick({ method: id })} wide={wide} />
      <FilterRow
        label="Roast"
        value={roast.id}
        onChange={(id) => id && pick({ roast: id })}
        options={ROASTS.map((r) => ({ value: r.id, label: r.label }))}
      />
      <FilterRow
        label="Type of coffee"
        value={type.id}
        onChange={(id) => id && pick({ type: id })}
        options={COFFEE_TYPES.map((t) => ({ value: t.id, label: t.label }))}
      />
    </View>
  );
  const expect = (
    <View style={styles.expect}>
      <Text style={styles.expectTitle}>{cup}</Text>
      <Text style={styles.expectText}>{guide.expect.join(' ')}</Text>
      {guide.unusual ? <Text style={styles.expectNote}>{guide.unusual}</Text> : null}
    </View>
  );
  const feel = (
    <Section title="How it should feel">
      <FeelChart feel={guide.feel} />
      <Text style={fonts.muted}>
        A general guide to the usual range, not a measurement. Before milk or sugar.
      </Text>
    </Section>
  );
  const look = (
    <Section title="Notes to look for">
      {shares && usual ? <NotesChart shares={byId(shares)} usual={byId(usual)} /> : null}
      {notes && notes.length > 0 ? (
        <ChipRow>
          {notes.map((n) => (
            <NoteChip key={n.id} note={n} href={{ pathname: '/note', params: { id: n.id } }} />
          ))}
        </ChipRow>
      ) : null}
      {source ? <Text style={fonts.muted}>{source}</Text> : null}
    </Section>
  );
  const steps = (
    <Section title="How to taste it">
      <View style={styles.panel}>
        {guide.steps.map(([title, text], i) => (
          <View key={title} style={styles.step}>
            <View style={styles.number}>
              <Text style={styles.numberText}>{i + 1}</Text>
            </View>
            <View style={styles.stepBody}>
              <Text style={fonts.heading}>{title}</Text>
              <Text style={fonts.muted}>{text}</Text>
            </View>
          </View>
        ))}
      </View>
    </Section>
  );
  const cooling =
    method.id === 'cold-brew' ? null : (
      <Section title="Taste it again as it cools">
        <CoolingChart />
        <Text style={fonts.muted}>
          Roasted and bitter notes stand out while the cup is hot. Sweetness and acidity are easier
          to find once it is just warm.
        </Text>
      </Section>
    );
  const signs = (
    <>
      <Section title="Normal, not a fault">
        <Signs items={guide.normal} ok />
      </Section>
      <Section title="What should not be there">
        <Signs items={guide.faults} />
      </Section>
    </>
  );
  const fix = (
    <Section title="Something off? Fix the next cup">
      <FixChart fix={guide.fix} />
    </Section>
  );
  const tryNext = (
    <Section
      title="Beans to try it with"
      action={
        <TextLink
          label={`All for ${method.name}`}
          href={{ pathname: '/method', params: { id: method.id } }}
        />
      }
    >
      <Text style={fonts.muted}>
        Recommended for {method.name} by their roasters, the closest to your cup first.
      </Text>
      <Grid columns={2}>
        {(beans ?? []).map((b) => (
          <BeanCard key={b.id} bean={b} />
        ))}
      </Grid>
    </Section>
  );

  return (
    <Screen key={visit.count}>
      <Text style={fonts.title}>How should it taste?</Text>
      <Text style={fonts.body}>
        Choose what is in your cup to see what to look for, and what should not be there.
      </Text>
      {picker}
      {wide ? (
        <Columns
          main={
            <>
              {expect}
              {feel}
              {look}
              {signs}
              {tryNext}
            </>
          }
          aside={
            <>
              {steps}
              {cooling}
              {fix}
            </>
          }
        />
      ) : (
        <>
          {expect}
          {feel}
          {look}
          {steps}
          {cooling}
          {signs}
          {fix}
          {tryNext}
        </>
      )}
    </Screen>
  );
}

/** Brewing methods with their illustrations: a scrolling row on phones, one row on desktop. */
function MethodPicker({
  value,
  onChange,
  wide,
}: {
  value: string;
  onChange: (id: string) => void;
  wide: boolean;
}) {
  const scroll = useRef<ScrollViewInstance>(null);
  const placed = useRef(false);
  const tiles = BREW_METHODS.map((m) => {
    const on = m.id === value;
    return (
      <Pressable
        key={m.id}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        onPress={() => onChange(m.id)}
        style={[styles.tile, wide ? styles.tileWide : styles.tilePhone, on && styles.tileOn]}
      >
        <BrewArt method={m.id} size={56} />
        <Text style={[styles.tileText, on && styles.tileTextOn]} numberOfLines={2}>
          {m.name}
        </Text>
      </Pressable>
    );
  });
  return (
    <View style={styles.methods} accessibilityLabel="Brewing method">
      <Text style={styles.pickerLabel}>Brewing method</Text>
      {wide ? (
        <View style={styles.tiles}>{tiles}</View>
      ) : (
        <ScrollView
          ref={scroll}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tiles}
          // Opened from a bean or a method, the chosen tile may be out of sight.
          onContentSizeChange={() => {
            if (placed.current) return;
            placed.current = true;
            const i = BREW_METHODS.findIndex((m) => m.id === value);
            scroll.current?.scrollTo({
              x: Math.max(0, i - 1) * (TILE + space.sm),
              animated: false,
            });
          }}
        >
          {tiles}
        </ScrollView>
      )}
    </View>
  );
}

function Signs({ items, ok }: { items: Sign[]; ok?: boolean }) {
  return (
    <View style={styles.panel}>
      {items.map(([notice, meaning]) => (
        <View key={notice} style={styles.sign}>
          <Icon
            name={ok ? 'check-circle-outline' : 'alert-circle-outline'}
            size={20}
            color={ok ? colors.ok : colors.warn}
          />
          <View style={styles.stepBody}>
            <Text style={fonts.heading}>{notice}</Text>
            <Text style={fonts.muted}>{meaning}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  picker: { gap: space.md, marginTop: space.sm },
  methods: { gap: space.sm },
  pickerLabel: { fontSize: 13, fontWeight: '500', color: colors.textMuted },
  tiles: { flexDirection: 'row', gap: space.sm },
  tile: {
    alignItems: 'center',
    gap: space.xs,
    paddingVertical: space.sm,
    paddingHorizontal: space.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  tilePhone: { width: TILE },
  tileWide: { flex: 1, minWidth: 0 },
  tileOn: { borderColor: colors.primary, backgroundColor: colors.primary },
  tileText: { fontSize: 12, lineHeight: 16, textAlign: 'center', color: colors.text },
  tileTextOn: { color: colors.onPrimary, fontWeight: '500' },
  expect: {
    gap: space.xs,
    marginTop: space.lg,
    padding: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.chip,
  },
  expectTitle: { ...fonts.label },
  expectText: { fontSize: 17, lineHeight: 25, color: colors.text },
  expectNote: { ...fonts.muted, marginTop: space.xs },
  panel: {
    gap: space.lg,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.lg,
  },
  step: { flexDirection: 'row', gap: space.md },
  number: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { color: colors.primary, fontWeight: '500', fontVariant: ['tabular-nums'] },
  stepBody: { flex: 1, gap: 2 },
  sign: { flexDirection: 'row', gap: space.md },
});
