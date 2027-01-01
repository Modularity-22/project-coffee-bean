import { useLocalSearchParams } from 'expo-router';
import { Linking, Text } from 'react-native';
import {
  Badge,
  BeanCard,
  Button,
  Card,
  ChipRow,
  Empty,
  Loading,
  LocationCard,
  Screen,
  Section,
  TextLink,
  cafesLabel,
  Columns,
  Grid,
} from '@/components/ui';
import {
  BEAN_LIST_SQL,
  COMPANY_LIST_SQL,
  SHOP_LIST_SQL,
  useQuery,
  type BeanRow,
  type CompanyRow,
  type ShopRow,
} from '@/db';
import { useWide } from '@/layout';
import { fonts } from '@/theme';

interface CafeRow {
  id: string;
  name: string;
  city: string;
  country: string;
  address: string | null;
  shop_id: string | null;
}

/** A chain can have dozens of shops; the rest are one tap away. */
const SHOPS_SHOWN = 5;

interface MenuRow {
  id: string;
  name: string;
  drink: string;
  beans_known: number;
}

export default function CompanyScreen() {
  const wide = useWide();
  const { id } = useLocalSearchParams<{ id: string }>();
  const company = useQuery<CompanyRow>(`${COMPANY_LIST_SQL} WHERE c.id = ?`, [id]);
  const beans = useQuery<BeanRow>(`${BEAN_LIST_SQL} WHERE b.company_id = ? ORDER BY b.name`, [id]);
  const cafes = useQuery<CafeRow>(
    `SELECT f.id, f.name, f.city, co.name AS country, f.address, s.id AS shop_id
       FROM cafe f JOIN country co ON co.code = f.country_code
       LEFT JOIN coffee_shop s ON s.cafe_id = f.id
      WHERE f.company_id = ? ORDER BY co.name, f.city, f.name`,
    [id],
  );
  const menu = useQuery<MenuRow>(
    `SELECT m.id, m.name, d.name AS drink, m.beans_known
       FROM menu_item m JOIN drink_type d ON d.id = m.drink_type_id
      WHERE m.company_id = ? ORDER BY m.name`,
    [id],
  );

  // Shops already listed as one of the company's cafes are linked from there.
  const shops = useQuery<ShopRow>(
    `${SHOP_LIST_SQL} WHERE b.company_id = ? AND s.cafe_id IS NULL AND s.status <> 'closed'
      ORDER BY s.city, s.area IS NULL, s.area, s.id`,
    [id],
  );

  if (!company || !beans || !cafes || !menu || !shops) return <Loading />;
  const c = company[0];
  if (!c) return <Empty text="Roaster not found" />;
  const place = [c.city, c.country].filter(Boolean).join(', ');

  const header = (
    <>
      <Text style={fonts.display}>{c.name}</Text>
      <ChipRow>
        <Badge label={place} />
        {c.founded_year ? <Badge label={`Since ${c.founded_year}`} /> : null}
        <Badge label={cafesLabel(c)} />
        {c.verified ? <Badge label="Verified" tone="ok" /> : null}
      </ChipRow>
      {c.description ? <Text style={fonts.body}>{c.description}</Text> : null}
      <Button label="Visit website" icon="open-in-new" onPress={() => Linking.openURL(c.website)} />
    </>
  );
  const beanList = (
    <Section title={`Beans (${beans.length})`}>
      <Grid columns={2}>
        {beans.map((b) => (
          <BeanCard key={b.id} bean={b} showRoaster={false} />
        ))}
      </Grid>
    </Section>
  );
  const more = (
    <>
      {cafes.length > 0 || (c.has_cafes && shops.length === 0) ? (
        <Section title="Cafes">
          {cafes.length === 0 ? <Empty text="Individual cafes have not been recorded yet" /> : null}
          {cafes.map((f) => (
            <Card
              key={f.id}
              href={f.shop_id ? { pathname: '/shop', params: { id: f.shop_id } } : undefined}
              title={f.name}
              subtitle={`${f.city}, ${f.country}`}
              detail={f.address}
            />
          ))}
          {c.cafe_count_approx && cafes.length > 0 && c.cafe_count_approx > cafes.length ? (
            <Text style={fonts.muted}>
              Showing {cafes.length} of about {c.cafe_count_approx}
            </Text>
          ) : null}
        </Section>
      ) : null}

      {shops.length > 0 ? (
        <Section
          title={`Coffee shops (${shops.length})`}
          action={
            shops.length > SHOPS_SHOWN ? (
              <TextLink
                label="See all"
                href={{ pathname: '/chain', params: { id: shops[0]!.brand_id! } }}
              />
            ) : null
          }
        >
          {shops.slice(0, SHOPS_SHOWN).map((s) => (
            <LocationCard key={s.id} shop={s} />
          ))}
        </Section>
      ) : null}

      {menu.length > 0 ? (
        <Section title="Drinks">
          {menu.map((m) => (
            <Card
              key={m.id}
              href={{ pathname: '/drink', params: { id: m.id } }}
              title={m.name}
              subtitle={m.beans_known ? m.drink : `${m.drink} · bean not published`}
            />
          ))}
        </Section>
      ) : null}
    </>
  );

  if (wide) {
    return (
      <Screen>
        <Columns
          main={
            <>
              {header}
              {beanList}
            </>
          }
          aside={more}
        />
      </Screen>
    );
  }
  return (
    <Screen>
      {header}
      {beanList}
      {more}
    </Screen>
  );
}
