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
import { SHOP_LIST_SQL, groupShops, shopSearch, useQuery, where, type ShopRow } from '@/db';
import { fonts } from '@/theme';

type Kind = 'confirmed' | 'beans';

export default function ShopsScreen() {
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
  const sections = [
    { title: 'Chains', data: groups.filter((g) => g.shops.length > 1) },
    { title: 'Other coffee shops', data: groups.filter((g) => g.shops.length === 1) },
  ].filter((x) => x.data.length > 0);

  return (
    <SectionList
      style={listStyles.list}
      contentContainerStyle={listStyles.content}
      keyboardShouldPersistTaps="handled"
      sections={sections}
      stickySectionHeadersEnabled={false}
      renderSectionHeader={({ section }) => (
        <Text style={[fonts.label, listStyles.sectionTitle]} accessibilityRole="header">
          {section.title}
        </Text>
      )}
      keyExtractor={(g) => g.key}
      renderItem={({ item }) => (
        <ShopGroupCard group={item} filter={{ city, search, confirmed: kind === 'confirmed' }} />
      )}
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
              {city ? ` in ${city}` : ' in Delhi NCR'}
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
