import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BrewArt } from '@/components/BrewArt';
import { Loading, Screen } from '@/components/ui';
import { BREW_METHODS, recommendedBy, suitedByRoast } from '@/brew';
import { useQuery } from '@/db';
import { useWide } from '@/layout';
import { colors, fonts, radius, space } from '@/theme';

/** How many beans each method has: recommended by the roaster, and suited by roast. */
const parts = BREW_METHODS.map((m) => {
  const [rec, recParams] = recommendedBy(m);
  const [suits, suitsParams] = suitedByRoast(m);
  return {
    sql: `SELECT ? AS id, (SELECT count(*) FROM bean b WHERE ${rec}) AS recommended,
                 (SELECT count(*) FROM bean b WHERE ${suits}) AS suits`,
    params: [m.id, ...recParams, ...suitsParams],
  };
});
const COUNT_SQL = parts.map((p) => p.sql).join(' UNION ALL ');
const COUNT_PARAMS = parts.flatMap((p) => p.params);

export default function BrewScreen() {
  const wide = useWide();
  const counts = useQuery<{ id: string; recommended: number; suits: number }>(
    COUNT_SQL,
    COUNT_PARAMS,
  );
  if (!counts) return <Loading />;
  const byId = new Map(counts.map((c) => [c.id, c]));

  return (
    <Screen>
      <Text style={fonts.title}>How do you brew?</Text>
      <Text style={fonts.body}>
        Pick your method to see the beans that suit it: first those their roaster recommends for it,
        then others whose roast generally works well.
      </Text>
      <View style={styles.grid}>
        {BREW_METHODS.map((m) => {
          const c = byId.get(m.id);
          return (
            <Link key={m.id} href={{ pathname: '/method', params: { id: m.id } }} asChild>
              <Pressable
                accessibilityRole="link"
                style={StyleSheet.flatten([styles.cell, wide && styles.cellWide])}
              >
                <View style={styles.card}>
                  <BrewArt method={m.id} size={wide ? 104 : 88} />
                  <Text style={styles.name} numberOfLines={1}>
                    {m.name}
                  </Text>
                  <Text style={styles.count}>
                    {c?.recommended
                      ? `${c.recommended} recommended`
                      : c?.suits
                        ? `${c.suits} suit the roast`
                        : 'No beans yet'}
                  </Text>
                </View>
              </Pressable>
            </Link>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: space.md,
    marginTop: space.sm,
  },
  cell: { width: '48.5%' },
  cellWide: { width: '18.6%' },
  card: {
    flexGrow: 1,
    alignItems: 'center',
    gap: space.xs,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: space.lg,
    paddingHorizontal: space.sm,
  },
  name: { ...fonts.heading, marginTop: space.xs },
  count: { fontSize: 12, color: colors.textMuted, fontVariant: ['tabular-nums'] },
});
