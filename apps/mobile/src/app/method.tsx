import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BrewArt } from '@/components/BrewArt';
import {
  BeanCard,
  Button,
  Columns,
  Empty,
  Fact,
  FilterRow,
  Grid,
  Loading,
  Screen,
  Section,
  TextLink,
} from '@/components/ui';
import { brewMethod, recommendedBy, suitedByRoast } from '@/brew';
import { BEAN_LIST_SQL, useQuery, where, type BeanRow } from '@/db';
import { useWide } from '@/layout';
import { colors, fonts, radius, space } from '@/theme';

const PAGE = 24;

/** One brewing method: how to brew it, and the beans that suit it. */
export default function MethodScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const m = brewMethod(id);
  const wide = useWide();
  const [roast, setRoast] = useState<string | null>(null);
  const [shown, setShown] = useState(PAGE);
  const [shownRec, setShownRec] = useState(PAGE);

  const none: [string, []] = ['0 = 1', []];
  const rec = where([m ? recommendedBy(m) : none]);
  const suits = where([m ? suitedByRoast(m) : none, roast && ['b.roast_level_id = ?', [roast]]]);
  const recommended = useQuery<BeanRow>(`${BEAN_LIST_SQL} ${rec.sql} ORDER BY b.name`, rec.params);
  const suited = useQuery<BeanRow>(`${BEAN_LIST_SQL} ${suits.sql} ORDER BY b.name`, suits.params);
  const roasts = useQuery<{ id: string; name: string }>(
    `SELECT id, name FROM roast_level WHERE id IN (${(m?.roasts ?? []).map(() => '?').join(', ') || "''"})
      ORDER BY sort_order`,
    m?.roasts ?? [],
  );

  if (!m) return <Empty text="Brewing method not found" />;
  if (!recommended || !suited || !roasts) return <Loading />;

  const hero = (
    <View style={[styles.hero, wide && styles.heroWide]}>
      <BrewArt method={m.id} size={wide ? 180 : 112} />
      <View style={[styles.heroText, wide && styles.heroTextWide]}>
        <Text style={fonts.display}>{m.name}</Text>
        <Text style={fonts.body}>{m.blurb}</Text>
      </View>
    </View>
  );
  const guide = (
    <View style={styles.guide}>
      <Text style={fonts.label}>A starting point</Text>
      <Fact label="Grind" value={m.grind} />
      <Fact label="Coffee to water" value={m.ratio} />
      <Fact label="Time" value={m.time} />
      <Fact label="Water" value={m.water} />
      <TextLink
        label="How it should taste"
        href={{ pathname: '/taste', params: { method: m.id, roast: m.roasts[0]! } }}
      />
    </View>
  );
  const lists = (
    <>
      <Section title={`Recommended by their roasters (${recommended.length})`}>
        {recommended.length === 0 ? (
          <Empty text={`No roaster here recommends ${m.name.toLowerCase()} for a bean yet.`} />
        ) : (
          <Grid columns={2}>
            {recommended.slice(0, shownRec).map((b) => (
              <BeanCard key={b.id} bean={b} />
            ))}
          </Grid>
        )}
        {recommended.length > shownRec ? (
          <Button
            label={`Show more (${recommended.length - shownRec} left)`}
            icon="chevron-down"
            onPress={() => setShownRec((n) => n + PAGE * 2)}
          />
        ) : null}
      </Section>

      <Section title={`Also suits its roast (${suited.length})`}>
        <Text style={fonts.muted}>
          {m.why} These are a general guide from the roast level, not the roaster’s own advice.
        </Text>
        {roasts.length > 1 ? (
          <FilterRow
            label="Roast"
            value={roast}
            onChange={(v) => {
              setRoast(v);
              setShown(PAGE);
            }}
            options={roasts.map((r) => ({ value: r.id, label: r.name }))}
          />
        ) : null}
        {suited.length === 0 ? <Empty text="No other beans match yet." /> : null}
        <Grid columns={2}>
          {suited.slice(0, shown).map((b) => (
            <BeanCard key={b.id} bean={b} />
          ))}
        </Grid>
        {suited.length > shown ? (
          <Button
            label={`Show more (${suited.length - shown} left)`}
            icon="chevron-down"
            onPress={() => setShown((n) => n + PAGE * 2)}
          />
        ) : null}
      </Section>
    </>
  );

  if (wide) {
    return (
      <Screen>
        <Columns
          main={lists}
          aside={
            <>
              {hero}
              {guide}
            </>
          }
        />
      </Screen>
    );
  }
  return (
    <Screen>
      {hero}
      {guide}
      {lists}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  heroWide: { flexDirection: 'column', alignItems: 'flex-start', marginTop: space.lg },
  heroText: { flex: 1, gap: space.xs },
  heroTextWide: { flex: 0 },
  guide: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.xs,
  },
});
