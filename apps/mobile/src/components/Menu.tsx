import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, ChipRow, NoteChip, Section, TextLink } from '@/components/ui';
import { parseNotes, type MenuDrinkRow } from '@/db';
import { colors, fonts, space } from '@/theme';

/** Drink-type categories in the order a menu reads, and the heading of each group. */
const GROUPS = [
  { category: 'espresso', title: 'Espresso and black coffee' },
  { category: 'espresso-milk', title: 'With milk' },
  { category: 'filter', title: 'Filter and brewed' },
  { category: 'cold', title: 'Cold' },
  { category: 'other', title: 'House specials' },
] as const;

const parseBeans = (packed: string | null) =>
  parseNotes(packed).map(({ name: id, family: name }) => ({ id, name }));

/** 'https://www.example.com/menu/' → 'example.com/menu' */
const shortUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

function Drink({ drink, first }: { drink: MenuDrinkRow; first: boolean }) {
  const flavours = parseNotes(drink.flavours);
  return (
    <View style={[styles.drink, !first && styles.divider]}>
      <Text style={styles.name}>{drink.name}</Text>
      {drink.notes ? <Text style={fonts.muted}>{drink.notes}</Text> : null}
      {flavours.length > 0 ? (
        <ChipRow>
          {flavours.map((n) => (
            <NoteChip key={n.name} note={n} />
          ))}
        </ChipRow>
      ) : null}
      {parseBeans(drink.beans).map((b) => (
        <TextLink
          key={b.id}
          label={`Made with ${b.name}`}
          href={{ pathname: '/bean', params: { id: b.id } }}
        />
      ))}
    </View>
  );
}

/**
 * The coffee drinks on a shop's or a chain's menu, grouped by kind of drink,
 * with where and when the menu was read. Long menus start folded to `initial`.
 */
export function MenuSection({
  drinks,
  initial = 8,
  chainWide = false,
}: {
  drinks: MenuDrinkRow[];
  initial?: number;
  /** True when a shop shows its chain's menu rather than its own. */
  chainWide?: boolean;
}) {
  const [open, setOpen] = useState(false);
  if (drinks.length === 0) return null;

  // Group order first; the sort is stable, so each group keeps the menu's own order.
  const rank = (category: string) => GROUPS.findIndex((g) => g.category === category);
  const sorted = [...drinks].sort((a, b) => rank(a.category) - rank(b.category));
  const visible = open ? sorted : sorted.slice(0, initial);
  const groups = GROUPS.map((g) => ({
    ...g,
    shown: visible.filter((d) => d.category === g.category),
  })).filter((g) => g.shown.length > 0);

  const sources = [...new Map(drinks.map((d) => [d.source_url, d])).values()];
  const dates = [...new Set(drinks.map((d) => d.retrieved_on))].sort();
  const hidden = sorted.length - visible.length;

  return (
    <Section title={`Coffee menu (${drinks.length})`}>
      {chainWide ? (
        <Text style={fonts.muted}>
          The chain&apos;s menu. A single outlet may not serve every drink.
        </Text>
      ) : null}
      {groups.map((g) => (
        <Card key={g.category} title={g.title}>
          {g.shown.map((d, i) => (
            <Drink key={d.id} drink={d} first={i === 0} />
          ))}
        </Card>
      ))}
      {hidden > 0 || open ? (
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => setOpen(!open)}
          style={styles.toggle}
        >
          <Text style={styles.toggleText}>
            {open ? 'Show fewer' : `Show all ${drinks.length} drinks`}
          </Text>
        </Pressable>
      ) : null}
      <Text style={fonts.muted}>
        From the business&apos;s own menu, read on {dates.join(' and ')}. Coffee drinks only,
        without prices.
      </Text>
      {sources.map((s) => (
        <View key={s.source_url} style={styles.source}>
          <Pressable
            accessibilityRole="link"
            hitSlop={6}
            onPress={() => Linking.openURL(s.source_url)}
          >
            <Text style={styles.link} numberOfLines={1}>
              {shortUrl(s.source_url)}
            </Text>
          </Pressable>
          {s.source_note ? <Text style={fonts.muted}>{s.source_note}</Text> : null}
        </View>
      ))}
    </Section>
  );
}

const styles = StyleSheet.create({
  drink: { gap: space.xs, paddingVertical: space.sm },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  name: { ...fonts.body, fontWeight: '500' },
  toggle: { alignSelf: 'flex-start', paddingVertical: space.xs },
  toggleText: { color: colors.primary, fontWeight: '500', fontSize: 14 },
  source: { gap: 2 },
  link: { ...fonts.muted, color: colors.primary, paddingVertical: space.xs },
});
