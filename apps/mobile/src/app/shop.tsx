import { useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Badge,
  Button,
  Card,
  ChipRow,
  Empty,
  Fact,
  Loading,
  MapCredit,
  Notice,
  Screen,
  Section,
  ShopCard,
  TextLink,
  Columns,
} from '@/components/ui';
import { EVIDENCE, SHOP_LIST_SQL, useQuery, type ShopRow } from '@/db';
import { useWide } from '@/layout';
import { colors, fonts, space } from '@/theme';

interface SourceRow {
  kind: 'web' | 'osm' | 'overture';
  ref: string;
}

/** Degrees of longitude are shorter than degrees of latitude away from the equator. */
const lonScale = (latitude: number) => Math.cos((latitude * Math.PI) / 180);

function metresBetween(a: ShopRow, b: ShopRow): number | null {
  if (a.latitude === null || a.longitude === null) return null;
  if (b.latitude === null || b.longitude === null) return null;
  const dLat = a.latitude - b.latitude;
  const dLon = (a.longitude - b.longitude) * lonScale(a.latitude);
  return Math.hypot(dLat, dLon) * 111_320;
}

const distanceLabel = (metres: number | null): string | null => {
  if (metres === null) return null;
  if (metres < 50) return 'under 50 m';
  return metres < 950 ? `${Math.round(metres / 50) * 50} m` : `${(metres / 1000).toFixed(1)} km`;
};

/** Searching by name finds the place's own page; a bare pin is the fallback. */
function mapsUrl(shop: ShopRow): string {
  const place = shop.address ?? shop.area;
  const query =
    place || shop.latitude === null
      ? [shop.name, shop.area, shop.address, shop.city].filter(Boolean).join(', ')
      : `${shop.latitude},${shop.longitude}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function SourceLine({ source }: { source: SourceRow }) {
  if (source.kind === 'overture') {
    return <Text style={fonts.muted}>Overture Maps listing</Text>;
  }
  const url = source.kind === 'osm' ? `https://www.openstreetmap.org/${source.ref}` : source.ref;
  const label = source.kind === 'osm' ? 'OpenStreetMap' : url.replace(/^https?:\/\/(www\.)?/, '');
  return (
    <Pressable accessibilityRole="link" hitSlop={6} onPress={() => Linking.openURL(url)}>
      <Text style={styles.source} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function ShopScreen() {
  const wide = useWide();
  const { id } = useLocalSearchParams<{ id: string }>();
  const shops = useQuery<ShopRow>(`${SHOP_LIST_SQL} WHERE s.id = ?`, [id]);
  const sources = useQuery<SourceRow>(
    'SELECT kind, ref FROM coffee_shop_source WHERE coffee_shop_id = ? ORDER BY position',
    [id],
  );
  const s = shops?.[0];
  const lat = s?.latitude ?? null;
  const lon = s?.longitude ?? null;
  const scale = lat === null ? 1 : lonScale(lat);
  const nearby = useQuery<ShopRow>(
    `${SHOP_LIST_SQL}
      WHERE s.latitude IS NOT NULL AND s.status = 'open' AND s.id <> ? AND ? IS NOT NULL
        AND (s.brand_id IS NULL OR s.brand_id <> ?)
      ORDER BY (s.latitude - ?) * (s.latitude - ?)
             + (s.longitude - ?) * (s.longitude - ?) * ?
      LIMIT 5`,
    [id, lat, s?.brand_id ?? '', lat, lat, lon, lon, scale * scale],
  );
  const outlets = useQuery<{ n: number }>(
    "SELECT count(*) AS n FROM coffee_shop WHERE brand_id = ? AND status <> 'closed'",
    [s?.brand_id ?? ''],
  );

  if (!shops || !sources || !nearby || !outlets) return <Loading />;
  if (!s) return <Empty text="Coffee shop not found" />;
  const others = (outlets[0]?.n ?? 0) - 1;

  const top = (
    <>
      <Text style={fonts.display}>{s.name}</Text>
      <Text style={fonts.body}>{[s.area, s.city].filter(Boolean).join(', ')}</Text>
      <ChipRow>
        <Badge label={EVIDENCE[s.evidence].label} tone={s.evidence === 'map' ? 'warn' : 'ok'} />
        {s.status === 'open' ? null : (
          <Badge label={s.status === 'closed' ? 'Closed' : 'Temporarily closed'} tone="warn" />
        )}
      </ChipRow>
      {s.evidence === 'map' ? <Notice text={EVIDENCE.map.detail} /> : null}

      <View>
        <Fact label="Address" value={s.address ?? 'Not recorded yet'} />
        {s.postcode && !s.address?.includes(s.postcode) ? (
          <Fact label="Postcode" value={s.postcode} />
        ) : null}
        <Fact
          label="District"
          value={s.district === s.state ? s.district : `${s.district}, ${s.state}`}
        />
      </View>
      <Button
        label="Open in Google Maps"
        icon="map-marker-outline"
        variant="primary"
        onPress={() => Linking.openURL(mapsUrl(s))}
      />
      {s.url ? (
        <Button label="Visit website" icon="open-in-new" onPress={() => Linking.openURL(s.url!)} />
      ) : null}

      {s.company_id && s.company ? (
        <Section title="Roaster">
          <Card
            href={{ pathname: '/company', params: { id: s.company_id } }}
            title={s.company}
            subtitle="Its beans and their flavour profiles"
          />
        </Section>
      ) : null}
    </>
  );
  const near = (
    <>
      {nearby.length > 0 ? (
        <Section title="Nearby">
          {nearby.map((n) => (
            <ShopCard key={n.id} shop={n} distance={distanceLabel(metresBetween(s, n))} />
          ))}
        </Section>
      ) : null}
    </>
  );
  const rest = (
    <>
      {s.brand_id && others > 0 ? (
        <TextLink
          label={`${others} more ${s.brand} ${others === 1 ? 'shop' : 'shops'} in this list`}
          href={{ pathname: '/chain', params: { id: s.brand_id } }}
        />
      ) : null}

      <Section title="Where this comes from">
        <Text style={fonts.muted}>
          {s.evidence === 'map' ? '' : `${EVIDENCE[s.evidence].detail} `}Read on {s.retrieved_on}.
        </Text>
        {sources.map((source) => (
          <SourceLine key={source.ref} source={source} />
        ))}
        {sources.some((x) => x.kind !== 'web') ? <MapCredit /> : null}
      </Section>
    </>
  );

  if (wide) {
    return (
      <Screen>
        <Columns
          main={
            <>
              {top}
              {rest}
            </>
          }
          aside={near}
        />
      </Screen>
    );
  }
  return (
    <Screen>
      {top}
      {near}
      {rest}
    </Screen>
  );
}

const styles = StyleSheet.create({
  source: { ...fonts.muted, color: colors.primary, paddingVertical: space.xs },
});
