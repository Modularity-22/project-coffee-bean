import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import {
  Card,
  Empty,
  FilterRow,
  Loading,
  LocationCard,
  MapCredit,
  SearchBox,
  listStyles,
} from '@/components/ui';
import { MenuSection } from '@/components/Menu';
import {
  MENU_SQL,
  SHOP_LIST_SQL,
  shopSearch,
  useQuery,
  where,
  type MenuDrinkRow,
  type ShopRow,
} from '@/db';
import { fonts } from '@/theme';

/** Every location of one chain, starting from the filters used in the Shops tab. */
export default function ChainScreen() {
  const params = useLocalSearchParams<{
    id: string;
    city?: string;
    q?: string;
    confirmed?: string;
  }>();
  const [search, setSearch] = useState(params.q ?? '');
  const [city, setCity] = useState<string | null>(params.city ?? null);
  const [kind, setKind] = useState<'confirmed' | null>(params.confirmed ? 'confirmed' : null);

  const chain = useQuery<{
    name: string;
    company_id: string | null;
    company: string | null;
    mapped: number;
    total: number;
  }>(
    `SELECT b.name, b.company_id, c.name AS company, count(*) AS total,
            sum(s.evidence = 'map') AS mapped
       FROM shop_brand b JOIN coffee_shop s ON s.brand_id = b.id AND s.status <> 'closed'
       LEFT JOIN company c ON c.id = b.company_id
      WHERE b.id = ? GROUP BY b.id, b.name, b.company_id, c.name`,
    [params.id],
  );
  const cities = useQuery<{ city: string; n: number }>(
    `SELECT city, count(*) AS n FROM coffee_shop WHERE brand_id = ? AND status <> 'closed'
      GROUP BY city ORDER BY n DESC, city`,
    [params.id],
  );
  const menu = useQuery<MenuDrinkRow>(`${MENU_SQL} WHERE m.brand_id = ? ORDER BY m.position`, [
    params.id,
  ]);
  const filter = where([
    ['s.brand_id = ?', [params.id]],
    ["s.status <> 'closed'", []],
    ...shopSearch(search),
    city && ['s.city = ?', [city]],
    kind && ["s.evidence <> 'map'", []],
  ]);
  const rows = useQuery<ShopRow>(
    `${SHOP_LIST_SQL} ${filter.sql} ORDER BY s.city, s.area IS NULL, s.area, s.id`,
    filter.params,
  );

  if (!chain || !cities || !menu) return <Loading />;
  const c = chain[0];
  if (!c) return <Empty text="Coffee chain not found" />;
  const mixed = c.mapped > 0 && c.mapped < c.total;

  return (
    <FlatList
      style={listStyles.list}
      contentContainerStyle={listStyles.content}
      keyboardShouldPersistTaps="handled"
      data={rows ?? []}
      keyExtractor={(s) => s.id}
      renderItem={({ item }) => <LocationCard shop={item} />}
      ListHeaderComponent={
        <View style={listStyles.header}>
          <Text style={fonts.display}>{c.name}</Text>
          {c.company_id && c.company ? (
            <Card
              href={{ pathname: '/company', params: { id: c.company_id } }}
              title="See its beans"
              subtitle={c.company}
            />
          ) : null}
          <MenuSection drinks={menu} initial={6} />
          {menu.length > 0 ? (
            <Text style={[fonts.label, listStyles.sectionTitle]} accessibilityRole="header">
              Locations
            </Text>
          ) : null}
          {c.total > 8 || search ? (
            <SearchBox
              value={search}
              onChangeText={setSearch}
              placeholder="Search by market, mall or sector"
            />
          ) : null}
          {cities.length > 1 ? (
            <FilterRow
              label="City"
              value={city}
              onChange={setCity}
              options={cities.map((x) => ({ value: x.city, label: `${x.city} (${x.n})` }))}
            />
          ) : null}
          {mixed || kind ? (
            <FilterRow
              label="Show only"
              value={kind}
              onChange={setKind}
              options={[{ value: 'confirmed', label: 'Confirmed' }]}
            />
          ) : null}
          {rows ? (
            <Text style={fonts.muted}>
              {rows.length} {rows.length === 1 ? 'location' : 'locations'}
              {city ? ` in ${city}` : ''}
            </Text>
          ) : null}
          <MapCredit />
        </View>
      }
      ListEmptyComponent={
        rows === null ? <Loading /> : <Empty text="No locations match. Try clearing a filter." />
      }
    />
  );
}
