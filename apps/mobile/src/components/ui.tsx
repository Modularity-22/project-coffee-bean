import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Link, type Href } from 'expo-router';
import { useRef, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import {
  EVIDENCE,
  parseNotes,
  searchWithin,
  type BeanRow,
  type CompanyRow,
  type Note,
  type ShopGroup,
  type ShopRow,
} from '@/db';
import { CONTENT_MAX, CONTENT_PADDING, GRID_GAP, useColumns, useWide } from '@/layout';
import { colors, familyColor, fonts, radius, space } from '@/theme';

/** The app uses one icon set, Material Community Icons. */
export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
export const Icon = MaterialCommunityIcons;

export function Screen({ children }: { children: ReactNode }) {
  const wide = useWide();
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.screenContent, wide && listStyles.wide]}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

/** Desktop only: a main column and a narrower side column. Phones never use it. */
export function Columns({ main, aside }: { main: ReactNode; aside: ReactNode }) {
  return (
    <View style={styles.columns}>
      <View style={styles.columnMain}>{main}</View>
      <View style={styles.columnAside}>{aside}</View>
    </View>
  );
}

/**
 * Cards side by side on desktop (as many as fit at `minWidth`). On phones it
 * renders its children exactly as before, one under the other.
 */
export function Grid({
  children,
  minWidth,
  columns,
}: {
  children: ReactNode[];
  minWidth?: number;
  /** Fixed column count on desktop, e.g. 2 inside a Columns main column. */
  columns?: number;
}) {
  const fit = useColumns(minWidth);
  const cols = fit > 1 && columns ? columns : fit;
  if (cols === 1) return <>{children}</>;
  return (
    <View style={styles.grid}>
      {children.map((child, i) => (
        <View key={i} style={[styles.gridCell, { width: `${100 / cols}%` }]}>
          {child}
        </View>
      ))}
    </View>
  );
}

/**
 * Props that turn a FlatList into a grid on desktop; renderItem wraps items in
 * GridCell. Also give the list `key={cols}`: FlatList cannot change its column
 * count in place.
 */
export function gridProps(cols: number) {
  return cols > 1 ? { numColumns: cols, columnWrapperStyle: styles.gridRow } : {};
}
export function GridCell({ cols, children }: { cols: number; children: ReactNode }) {
  if (cols === 1) return <>{children}</>;
  return <View style={[styles.gridCell, { width: `${100 / cols}%` }]}>{children}</View>;
}

export function Loading() {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

export function Empty({ text }: { text: string }) {
  return <Text style={[fonts.muted, styles.empty]}>{text}</Text>;
}

export function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Text style={fonts.label} accessibilityRole="header">
          {title}
        </Text>
        {action}
      </View>
      {children}
    </View>
  );
}

export function TextLink({ label, href }: { label: string; href: Href }) {
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" hitSlop={8}>
        <Text style={styles.textLink}>{label}</Text>
      </Pressable>
    </Link>
  );
}

function Tappable({
  href,
  children,
  fill,
}: {
  href?: Href;
  children: ReactNode;
  /** Cards only: grow to fill a grid cell, so cards in a row line up. */
  fill?: boolean;
}) {
  if (!href) return <>{children}</>;
  return (
    <Link href={href} asChild>
      {/* On the web Link drops style functions, so it gets a plain style object instead. */}
      <Pressable
        accessibilityRole="link"
        style={
          Platform.OS === 'web'
            ? fill
              ? styles.fill
              : undefined
            : ({ pressed }) => pressed && styles.pressed
        }
      >
        {children}
      </Pressable>
    </Link>
  );
}

export function Card({
  href,
  title,
  subtitle,
  detail,
  children,
}: {
  href?: Href;
  title: string;
  subtitle?: string | null;
  detail?: string | null;
  children?: ReactNode;
}) {
  return (
    <Tappable href={href} fill>
      <View style={styles.card}>
        <View style={styles.cardRow}>
          <View style={styles.cardBody}>
            <Text style={fonts.heading}>{title}</Text>
            {subtitle ? <Text style={fonts.muted}>{subtitle}</Text> : null}
            {detail ? <Text style={[fonts.body, styles.cardDetail]}>{detail}</Text> : null}
            {children}
          </View>
          {href ? <Icon name="chevron-right" size={20} color={colors.border} /> : null}
        </View>
      </View>
    </Tappable>
  );
}

/** A flavour note with its family colour: the signature, used only where taste is shown. */
export function NoteChip({ note, href }: { note: Note; href?: Href }) {
  return (
    <Tappable href={href}>
      <View style={styles.noteChip}>
        <View style={[styles.dot, { backgroundColor: familyColor(note.family) }]} />
        <Text style={styles.noteText}>{note.name}</Text>
      </View>
    </Tappable>
  );
}

/** Quiet text tag. Tone carries meaning only: ok = checked, warn = worth checking first. */
export function Badge({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'neutral' | 'ok' | 'warn';
}) {
  const fg = tone === 'ok' ? colors.ok : tone === 'warn' ? colors.warn : colors.textMuted;
  const bg = tone === 'warn' ? colors.warnBg : tone === 'ok' ? '#E8F1EA' : colors.chip;
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color: fg }]}>{label}</Text>
    </View>
  );
}

export function BeanCard({ bean, showRoaster = true }: { bean: BeanRow; showRoaster?: boolean }) {
  const notes = parseNotes(bean.notes);
  const meta = [showRoaster ? bean.company : null, bean.roast, bean.process].filter(Boolean);
  return (
    <Card
      href={{ pathname: '/bean', params: { id: bean.id } }}
      title={bean.name}
      subtitle={meta.join(' · ')}
    >
      {notes.length > 0 ? (
        <View style={[styles.chipRow, styles.cardDetail]}>
          {notes.slice(0, 4).map((n) => (
            <NoteChip key={n.name} note={n} />
          ))}
        </View>
      ) : null}
    </Card>
  );
}

export function cafesLabel(c: Pick<CompanyRow, 'has_cafes' | 'cafe_count_approx'>): string {
  if (c.has_cafes === null) return 'Cafes not known yet';
  if (!c.has_cafes) return 'No cafes';
  if (!c.cafe_count_approx) return 'Runs cafes';
  return c.cafe_count_approx === 1 ? '1 cafe' : `About ${c.cafe_count_approx} cafes`;
}

export function CompanyCard({ company }: { company: CompanyRow }) {
  return (
    <Card
      href={{ pathname: '/company', params: { id: company.id } }}
      title={company.name}
      subtitle={[company.city, company.country].filter(Boolean).join(', ')}
    >
      <View style={[styles.chipRow, styles.cardDetail]}>
        <Badge label={`${company.bean_count} ${company.bean_count === 1 ? 'bean' : 'beans'}`} />
        {company.has_cafes ? <Badge label={cafesLabel(company)} /> : null}
      </View>
    </Card>
  );
}

function ShopBadges({ shop }: { shop: ShopRow }) {
  const closed = shop.status !== 'open';
  if (!closed && shop.evidence !== 'map') return null;
  return (
    <View style={[styles.chipRow, styles.cardDetail]}>
      {closed ? (
        <Badge label={shop.status === 'closed' ? 'Closed' : 'Temporarily closed'} tone="warn" />
      ) : null}
      {shop.evidence === 'map' ? <Badge label={EVIDENCE.map.label} tone="warn" /> : null}
    </View>
  );
}

/** One shop, by name. */
export function ShopCard({ shop, distance }: { shop: ShopRow; distance?: string | null }) {
  const place = [shop.area, shop.city].filter(Boolean).join(', ');
  return (
    <Card
      href={{ pathname: '/shop', params: { id: shop.id } }}
      title={shop.name}
      subtitle={[place, distance].filter(Boolean).join(' · ')}
    >
      <ShopBadges shop={shop} />
    </Card>
  );
}

/** One shop of a chain, by place, for lists where every name would be the same. */
export function LocationCard({ shop }: { shop: ShopRow }) {
  const ownName = shop.name === shop.brand ? null : shop.name;
  const address = shop.area ? shop.address : null;
  // Most addresses already end with the city.
  const city = address?.includes(shop.city) ? null : shop.city;
  return (
    <Card
      href={{ pathname: '/shop', params: { id: shop.id } }}
      title={shop.area ?? shop.address ?? shop.city}
      subtitle={[ownName, city].filter(Boolean).join(' · ')}
    >
      {address ? (
        <Text style={fonts.muted} numberOfLines={2}>
          {address}
        </Text>
      ) : null}
      <ShopBadges shop={shop} />
    </Card>
  );
}

/** A chain as one card that opens its locations, or a single shop. */
export function ShopGroupCard({
  group,
  filter,
}: {
  group: ShopGroup;
  filter: { city?: string | null; search?: string; confirmed?: boolean };
}) {
  const { key, name, shops } = group;
  if (shops.length === 1) return <ShopCard shop={shops[0]!} />;

  const perCity = new Map<string, number>();
  for (const s of shops) perCity.set(s.city, (perCity.get(s.city) ?? 0) + 1);
  const cities = [...perCity].sort((a, b) => b[1] - a[1]);
  const where =
    cities.length === 1
      ? `${shops.length} locations in ${cities[0]![0]}`
      : `${shops.length} locations · ${cities
          .slice(0, 3)
          .map(([city, n]) => `${city} ${n}`)
          .join(', ')}${cities.length > 3 ? ' and more' : ''}`;
  const confirmed = shops.filter((s) => s.evidence !== 'map').length;
  const q = searchWithin(filter.search ?? '', name);
  return (
    <Card
      href={{
        pathname: '/chain',
        params: {
          id: key,
          ...(filter.city ? { city: filter.city } : {}),
          ...(q ? { q } : {}),
          ...(filter.confirmed ? { confirmed: '1' } : {}),
        },
      }}
      title={name}
      subtitle={where}
    >
      {confirmed < shops.length ? (
        <View style={[styles.chipRow, styles.cardDetail]}>
          {confirmed === 0 ? (
            <Badge label={EVIDENCE.map.label} tone="warn" />
          ) : (
            <Badge label={`${confirmed} of ${shops.length} confirmed`} />
          )}
        </View>
      ) : null}
    </Card>
  );
}

/** Credit the open map licences ask for; shown wherever their places are. */
export function MapCredit() {
  return (
    <Pressable
      accessibilityRole="link"
      hitSlop={6}
      onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')}
    >
      <Text style={fonts.muted}>
        Map data © OpenStreetMap contributors and Overture Maps Foundation
      </Text>
    </Pressable>
  );
}

/** A horizontally scrolling row of single-choice filters. Tapping the active one clears it. */
export function FilterRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string; color?: string }[];
  value: T | null;
  onChange: (value: T | null) => void;
}) {
  const scroll = useRef<ScrollViewInstance>(null);
  const placed = useRef(false);
  if (options.length === 0) return null;
  return (
    <View style={styles.filterRow} accessibilityLabel={`${label} filter`}>
      <Text style={styles.filterLabel}>{label}</Text>
      <ScrollView
        ref={scroll}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterScroll}
      >
        {options.map((o) => {
          const active = o.value === value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                placed.current = true;
                onChange(active ? null : o.value);
              }}
              // A choice made before the screen opened may be out of sight.
              onLayout={(e) => {
                if (!active || placed.current) return;
                placed.current = true;
                const x = Math.max(0, e.nativeEvent.layout.x - 72);
                scroll.current?.scrollTo({ x, animated: false });
              }}
              style={[styles.filterChip, active && styles.filterChipActive]}
            >
              {o.color ? <View style={[styles.dot, { backgroundColor: o.color }]} /> : null}
              <Text style={[styles.filterText, active && styles.filterTextActive]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return <View style={styles.chipRow}>{children}</View>;
}

export function Fact({ label, value }: { label: string; value?: string | number | null }) {
  if (value === null || value === undefined || value === '') return null;
  return (
    <View style={styles.fact}>
      <Text style={[fonts.muted, styles.factLabel]}>{label}</Text>
      <Text style={[fonts.body, styles.factValue]}>{value}</Text>
    </View>
  );
}

export function Notice({ text }: { text: string }) {
  return (
    <View style={styles.notice}>
      <Icon name="alert-circle-outline" size={18} color={colors.warn} />
      <Text style={[fonts.muted, styles.noticeText]}>{text}</Text>
    </View>
  );
}

/**
 * Primary is the accent fill, for the one main action on a screen. Secondary
 * (the default) is a quiet raised surface with a hairline.
 */
export function Button({
  label,
  icon,
  onPress,
  variant = 'secondary',
}: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
}) {
  const primary = variant === 'primary';
  const fg = primary ? colors.onPrimary : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.buttonPrimary : styles.buttonSecondary,
        pressed && styles.pressed,
      ]}
    >
      {icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function SearchBox({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
}) {
  return (
    <View style={styles.search}>
      <Icon name="magnify" size={18} color={colors.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        style={styles.searchInput}
      />
      {value ? (
        <Pressable accessibilityLabel="Clear search" hitSlop={12} onPress={() => onChangeText('')}>
          <Icon name="close-circle" size={18} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

export const listStyles = StyleSheet.create({
  list: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xl * 2 },
  /** Added on desktop: a centred column of readable width. */
  wide: {
    width: '100%',
    maxWidth: CONTENT_MAX,
    alignSelf: 'center',
    paddingHorizontal: CONTENT_PADDING,
    paddingTop: space.xl,
  },
  header: { gap: space.md },
  sectionTitle: { marginTop: space.sm },
  gridRow: { flexDirection: 'row', marginHorizontal: -GRID_GAP / 2 },
  gridCell: { paddingHorizontal: GRID_GAP / 2 },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  screenContent: { padding: space.lg, gap: space.md, paddingBottom: space.xl * 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl },
  empty: { textAlign: 'center', paddingVertical: space.lg },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: space.xl },
  columnMain: { flex: 3, minWidth: 0, gap: space.md },
  columnAside: { flex: 2, minWidth: 0, gap: space.md },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: GRID_GAP,
    marginHorizontal: -GRID_GAP / 2,
  },
  gridRow: { marginHorizontal: -GRID_GAP / 2 },
  gridCell: { paddingHorizontal: GRID_GAP / 2 },
  section: { gap: space.sm, marginTop: space.lg },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  textLink: { color: colors.primary, fontWeight: '500', fontSize: 14 },
  card: {
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.lg,
  },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  cardBody: { flex: 1, gap: space.xs },
  cardDetail: { marginTop: space.xs },
  pressed: { opacity: 0.7 },
  fill: { flexGrow: 1 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  noteChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.xs,
    paddingVertical: space.xs,
    paddingHorizontal: space.sm,
  },
  noteText: { color: colors.text, fontSize: 13, fontWeight: '400' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  badge: {
    borderRadius: radius.xs,
    paddingVertical: space.xs,
    paddingHorizontal: space.sm,
  },
  badgeText: { fontSize: 12, fontWeight: '500', fontVariant: ['tabular-nums'] },
  filterRow: { gap: space.sm },
  filterLabel: { fontSize: 13, fontWeight: '500', color: colors.textMuted },
  filterScroll: { gap: space.sm, paddingRight: space.lg },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 36,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: space.md,
  },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { color: colors.text, fontSize: 14, fontWeight: '400' },
  filterTextActive: { color: colors.onPrimary, fontWeight: '500' },
  fact: { flexDirection: 'row', gap: space.md, paddingVertical: space.xs },
  factLabel: { width: 96 },
  factValue: { flex: 1 },
  notice: {
    flexDirection: 'row',
    gap: space.sm,
    backgroundColor: colors.warnBg,
    borderRadius: radius.md,
    padding: space.md,
  },
  noticeText: { flex: 1, color: colors.warn },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: 44,
    borderRadius: radius.control,
    paddingHorizontal: space.lg,
  },
  buttonPrimary: { backgroundColor: colors.primary },
  buttonSecondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  buttonText: { fontWeight: '500', fontSize: 15 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.control,
    paddingHorizontal: space.md,
    minHeight: 44,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.text, paddingVertical: space.sm },
});
