import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { SectionList, Text, View } from 'react-native';
import {
  Empty,
  FilterRow,
  Loading,
  MapCredit,
  SearchBox,
  ShopGroupCard,
  listStyles,
} from '@/components/ui';
import {
  SHOP_LIST_SQL,
  groupShops,
  shopSearch,
  useQuery,
  where,
  type ShopGroup,
  type ShopRow,
} from '@/db';
import { useColumns, useWide } from '@/layout';
import { fonts } from '@/theme';

type Kind = 'confirmed' | 'beans';

export default function ShopsScreen() {
  const cols = useColumns();
  const wide = useWide();
  const params = useLocalSearchParams<{ city?: string }>();
  const [search, setSearch] = useState('');
  const [city, setCity] = useState<string | null>(params.city ?? null);
  const [kind, setKind] = useState<Kind | null>(null);

  // Arriving from Discover with a city chosen.
  const [linked, setLinked] = useState(params.city);
  if (linked !== params.city) {
    setLinked(params.city);
    if (params.city) setCity(params.city);
  }

  const cities = useQuery<{ city: string }>(
    'SELECT city FROM coffee_shop GROUP BY city ORDER BY count(*) DESC, city',
  );
  const filter = where([
    ["s.status <> 'closed'", []],
    ...shopSearch(search),
    city && ['s.city = ?', [city]],
    kind === 'confirmed' && ["s.evidence <> 'map'", []],
    kind === 'beans' && ['b.company_id IS NOT NULL', []],
  ]);
  const rows = useQuery<ShopRow>(`${SHOP_LIST_SQL} ${filter.sql} ORDER BY s.id`, filter.params);

  const groups = groupShops(rows ?? []);
  // Cards go in rows of `cols`: one per row on phones, a grid on desktop.
  const inRows = <T,>(list: T[]) =>
    Array.from({ length: Math.ceil(list.length / cols) }, (_, i) =>
      list.slice(i * cols, i * cols + cols),
    );
  const sections = [
    { title: 'Chains', data: inRows(groups.filter((g) => g.shops.length > 1)) },
    { title: 'Other coffee shops', data: inRows(groups.filter((g) => g.shops.length === 1)) },
  ].filter((x) => x.data.length > 0);
  const card = (g: ShopGroup) => (
    <ShopGroupCard
      key={g.key}
      group={g}
      filter={{ city, search, confirmed: kind === 'confirmed' }}
    />
  );

  return (
    <SectionList
      style={listStyles.list}
      contentContainerStyle={[listStyles.content, wide && listStyles.wide]}
      keyboardShouldPersistTaps="handled"
      sections={sections}
      stickySectionHeadersEnabled={false}
      renderSectionHeader={({ section }) => (
        <Text style={[fonts.label, listStyles.sectionTitle]} accessibilityRole="header">
          {section.title}
        </Text>
      )}
      keyExtractor={(row) => row.map((g) => g.key).join('|')}
      renderItem={({ item: row }) =>
        cols === 1 ? (
          card(row[0]!)
        ) : (
          <View style={listStyles.gridRow}>
            {row.map((g) => (
              <View key={g.key} style={[listStyles.gridCell, { width: `${100 / cols}%` }]}>
                {card(g)}
              </View>
            ))}
          </View>
        )
      }
      ListHeaderComponent={
        <View style={listStyles.header}>
          <SearchBox
            value={search}
            onChangeText={setSearch}
            placeholder="Search by name, market, sector or city"
          />
          <FilterRow
            label="City"
            value={city}
            onChange={setCity}
            options={(cities ?? []).map((c) => ({ value: c.city, label: c.city }))}
          />
          <FilterRow<Kind>
            label="Show only"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'confirmed', label: 'Confirmed' },
              { value: 'beans', label: 'Sells its own beans' },
            ]}
          />
          {rows ? (
            <Text style={fonts.muted}>
              {rows.length} coffee {rows.length === 1 ? 'shop' : 'shops'}
              {city ? ` in ${city}` : ''}
            </Text>
          ) : null}
          <MapCredit />
        </View>
      }
      ListEmptyComponent={
        rows === null ? <Loading /> : <Empty text="No coffee shops match. Try clearing a filter." />
      }
    />
  );
}
