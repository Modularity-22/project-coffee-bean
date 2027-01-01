import { Link, usePathname, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Mark } from '@/components/Brand';
import { Icon, type IconName } from '@/components/ui';
import { useInstall } from '@/install';
import { SIDEBAR_WIDTH } from '@/layout';
import { colors, fonts, radius, space } from '@/theme';

/** Desktop navigation: the same five sections as the phone's tab bar. */
const SECTIONS: { href: Href; label: string; idle: IconName; active: IconName; match: RegExp }[] = [
  { href: '/', label: 'Discover', idle: 'compass-outline', active: 'compass', match: /^\/$/ },
  {
    href: '/shops',
    label: 'Shops',
    idle: 'map-marker-outline',
    active: 'map-marker',
    match: /^\/(shops|shop|chain)\b/,
  },
  {
    href: '/roasters',
    label: 'Roasters',
    idle: 'storefront-outline',
    active: 'storefront',
    match: /^\/(roasters|company|drink)\b/,
  },
  {
    href: '/beans',
    label: 'Beans',
    idle: 'seed-outline',
    active: 'seed',
    match: /^\/(beans|bean|flavour|note)\b/,
  },
  {
    href: '/brew',
    label: 'Brew',
    idle: 'coffee-maker-outline',
    active: 'coffee-maker',
    match: /^\/(brew|method)\b/,
  },
  { href: '/taste', label: 'Taste', idle: 'coffee-outline', active: 'coffee', match: /^\/taste\b/ },
];

const REPO = 'https://github.com/Modularity-22/project-coffee-bean';

/** A row that highlights on hover. Styles sit on an inner View because Link's asChild drops style functions. */
function Row({
  active,
  children,
  style,
}: {
  active?: boolean;
  children: ReactNode;
  style?: object;
}) {
  const [hover, setHover] = useState(false);
  return (
    <View
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={[
        styles.item,
        style,
        hover && !active && styles.itemHover,
        active && styles.itemActive,
      ]}
    >
      {children}
    </View>
  );
}

export function Sidebar() {
  const path = usePathname();
  const install = useInstall();
  return (
    <View style={styles.bar} accessibilityRole="navigation">
      <Link href="/" asChild>
        <Pressable accessibilityRole="link" style={styles.brand}>
          <Mark size={40} />
          <Text style={styles.name}>Project Coffee Bean</Text>
        </Pressable>
      </Link>

      <View style={styles.nav}>
        {SECTIONS.map((s) => {
          const on = s.match.test(path);
          return (
            <Link key={s.label} href={s.href} asChild>
              <Pressable accessibilityRole="link" accessibilityState={{ selected: on }}>
                <Row active={on}>
                  <Icon
                    name={on ? s.active : s.idle}
                    size={22}
                    color={on ? colors.primary : colors.textMuted}
                  />
                  <Text style={[styles.label, on && styles.labelActive]}>{s.label}</Text>
                </Row>
              </Pressable>
            </Link>
          );
        })}
      </View>

      <View style={styles.foot}>
        {install.kind === 'prompt' ? (
          <Pressable accessibilityRole="button" onPress={install.install}>
            <Row style={styles.install}>
              <Icon name="download-outline" size={20} color={colors.primary} />
              <Text style={styles.installText}>Install the app</Text>
            </Row>
          </Pressable>
        ) : null}
        <Text style={fonts.muted}>An open database, built by coffee people.</Text>
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(REPO)}>
          <Text style={styles.repo}>Source and data on GitHub</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    width: SIDEBAR_WIDTH,
    backgroundColor: colors.surface,
    borderRightWidth: 1,
    borderRightColor: colors.border,
    paddingHorizontal: space.md,
    paddingTop: space.lg,
    paddingBottom: space.lg,
  },
  brand: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.sm,
    marginBottom: space.xl,
  },
  name: { ...fonts.heading, fontSize: 17 },
  nav: { gap: space.xs },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    height: 44,
    paddingHorizontal: space.md,
    borderRadius: radius.control,
  },
  itemHover: { backgroundColor: colors.background },
  itemActive: { backgroundColor: colors.chip },
  label: { fontSize: 15, color: colors.textMuted, fontWeight: '500' },
  labelActive: { color: colors.primary },
  foot: { marginTop: 'auto', gap: space.sm, paddingHorizontal: space.sm },
  install: {
    height: 40,
    marginHorizontal: -space.sm,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: space.sm,
  },
  installText: { color: colors.primary, fontWeight: '500', fontSize: 14 },
  repo: { color: colors.primary, fontSize: 13, fontWeight: '500' },
});
