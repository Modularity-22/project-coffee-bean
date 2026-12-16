import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import {
  Empty,
  FilterRow,
  Loading,
  MapCredit,
  SearchBox,
  ShopCard,
  listStyles,
} from '@/components/ui';
import { SHOP_LIST_SQL, shopSearch, useQuery, where, type ShopRow } from '@/db';
import { fonts } from '@/theme';

type Kind = 'confirmed' | 'beans';

export default function ShopsScreen() {
  const params = useLocalSearchParams<{ city?: string; brand?: string }>();
  const [search, setSearch] = useState('');
  const [city, setCity] = useState<string | null>(params.city ?? null);
  const [brand, setBrand] = useState<string | null>(params.brand ?? null);
  const [kind, setKind] = useState<Kind | null>(null);

  // Arriving from Discover with a city, or from a roaster with its brand.
  const arrival = `${params.city ?? ''}|${params.brand ?? ''}`;
  const [linked, setLinked] = useState(arrival);
  if (linked !== arrival) {
    setLinked(arrival);
    if (params.city || params.brand) {
      setCity(params.city ?? null);
      setBrand(params.brand ?? null);
      setKind(null);
      setSearch('');
    }
  }

  const cities = useQuery<{ city: string }>(
    'SELECT city FROM coffee_shop GROUP BY city ORDER BY count(*) DESC, city',
  );
  const brands = useQuery<{ id: string; name: string }>(
    `SELECT b.id, b.name FROM coffee_shop s JOIN shop_brand b ON b.id = s.brand_id
      GROUP BY b.id, b.name HAVING count(*) >= 4 OR b.id = ? ORDER BY count(*) DESC, b.name`,
    [brand ?? ''],
  );
  const filter = where([
    ["s.status <> 'closed'", []],
    ...shopSearch(search),
    city && ['s.city = ?', [city]],
    brand && ['s.brand_id = ?', [brand]],
    kind === 'confirmed' && ["s.evidence <> 'map'", []],
    kind === 'beans' && ['b.company_id IS NOT NULL', []],
  ]);
  const rows = useQuery<ShopRow>(
    `${SHOP_LIST_SQL} ${filter.sql} ORDER BY s.area IS NULL, s.area, s.name, s.id`,
    filter.params,
  );

  return (
    <FlatList
      style={listStyles.list}
      contentContainerStyle={listStyles.content}
      keyboardShouldPersistTaps="handled"
      data={rows ?? []}
      keyExtractor={(s) => s.id}
      renderItem={({ item }) => <ShopCard shop={item} />}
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
          <FilterRow
            label="Chain"
            value={brand}
            onChange={setBrand}
            options={(brands ?? []).map((b) => ({ value: b.id, label: b.name }))}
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
