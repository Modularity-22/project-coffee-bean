import { useSQLiteContext, type SQLiteBindValue } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { DATABASE_VERSION } from './db-version';

/**
 * The bundled, read-only catalogue built by `npm run build:sqlite` at the repo
 * root. Its on-device copy is named after a fingerprint of its content and is
 * copied only when that file does not exist yet. Copying over a database that
 * is open (on every start, or from a second browser tab) is what caused the
 * "no such table" and "Error finalizing statement" errors on the web.
 */
export const DATABASE_NAME = `coffee-${DATABASE_VERSION}.db`;
export const DATABASE_ASSET = require('../assets/data/coffee.db');
export const DATABASE_SOURCE = { assetId: DATABASE_ASSET, forceOverwrite: false };

/** Runs a read query and re-runs it when the SQL or parameters change. */
export function useQuery<T>(sql: string, params: SQLiteBindValue[] = []): T[] | null {
  const db = useSQLiteContext();
  const [rows, setRows] = useState<T[] | null>(null);
  const key = JSON.stringify(params);

  useEffect(() => {
    let active = true;
    db.getAllAsync<T>(sql, JSON.parse(key) as SQLiteBindValue[])
      .then((result) => {
        if (active) setRows(result);
      })
      .catch((error) => {
        console.error('Query failed', error);
        if (active) setRows([]);
      });
    return () => {
      active = false;
    };
  }, [db, sql, key]);

  return rows;
}

export interface CompanyRow {
  id: string;
  name: string;
  city: string | null;
  country_code: string;
  country: string;
  website: string;
  description: string | null;
  founded_year: number | null;
  has_cafes: number | null; // null = not known
  cafe_count_approx: number | null;
  verified: number;
  bean_count: number;
}

export interface BeanRow {
  id: string;
  name: string;
  company_id: string;
  company: string;
  roast: string | null;
  process: string | null;
  /** "Name|family-id" pairs joined by ";;", in the roaster's order. */
  notes: string | null;
}

export interface Note {
  name: string;
  family: string;
}

export const parseNotes = (packed: string | null): Note[] =>
  (packed ?? '')
    .split(';;')
    .filter(Boolean)
    .map((pair) => {
      const [name = '', family = ''] = pair.split('|');
      return { name, family };
    });

export const COMPANY_LIST_SQL = `
  SELECT c.id, c.name, c.city, c.country_code, co.name AS country, c.website, c.description,
         c.founded_year, c.has_cafes, c.cafe_count_approx, c.verified,
         (SELECT count(*) FROM bean b WHERE b.company_id = c.id) AS bean_count
    FROM company c JOIN country co ON co.code = c.country_code`;

export const BEAN_LIST_SQL = `
  SELECT b.id, b.name, b.company_id, c.name AS company, r.name AS roast, p.name AS process,
         (SELECT group_concat(pair, ';;') FROM (
            SELECT n.name || '|' || n.family_id AS pair FROM bean_flavor_note bfn
              JOIN flavor_note n ON n.id = bfn.flavor_note_id
             WHERE bfn.bean_id = b.id ORDER BY bfn.position)) AS notes
    FROM bean b
    JOIN company c ON c.id = b.company_id
    LEFT JOIN roast_level r ON r.id = b.roast_level_id
    LEFT JOIN process p ON p.id = b.process_id`;

/** How sure we are that a coffee shop exists, from the best source found for it. */
export const EVIDENCE = {
  official: {
    label: 'Listed by the business',
    detail: 'Listed by the business itself, on its website or outlet finder.',
  },
  guide: { label: 'Named in a guide', detail: 'Named in a published guide to coffee shops.' },
  map: {
    label: 'Not confirmed yet',
    detail:
      'Found on open maps only, which often keep places that have closed. Check before you go.',
  },
} as const;

export interface ShopRow {
  id: string;
  name: string;
  area: string | null;
  city: string;
  address: string | null;
  postcode: string | null;
  latitude: number | null;
  longitude: number | null;
  url: string | null;
  status: 'open' | 'temporarily-closed' | 'closed';
  evidence: keyof typeof EVIDENCE;
  retrieved_on: string;
  district: string;
  state: string;
  brand_id: string | null;
  brand: string | null;
  /** Set when the shop's brand is a roaster in this database. */
  company_id: string | null;
  company: string | null;
}

export const SHOP_LIST_SQL = `
  SELECT s.id, s.name, s.area, s.city, s.address, s.postcode, s.latitude, s.longitude, s.url,
         s.status, s.evidence, s.retrieved_on, d.name AS district, d.state,
         s.brand_id, b.name AS brand, b.company_id, c.name AS company
    FROM coffee_shop s
    JOIN district d ON d.id = s.district_id
    LEFT JOIN shop_brand b ON b.id = s.brand_id
    LEFT JOIN company c ON c.id = b.company_id`;

/** A coffee drink on a shop's or a chain's menu (data/shops/menus). */
export interface MenuDrinkRow {
  id: string;
  name: string;
  notes: string | null;
  drink: string;
  /** espresso, espresso-milk, filter, cold or other: how the menu is grouped. */
  category: string;
  source_url: string;
  source_note: string | null;
  retrieved_on: string;
  /** "Name|family-id" pairs joined by ";;", as the menu lists them. */
  flavours: string | null;
  /** "bean-id|Bean name" pairs joined by ";;", when the menu names the bean. */
  beans: string | null;
}

export const MENU_SQL = `
  SELECT m.id, m.name, m.notes, d.name AS drink, d.category, m.source_url, m.source_note,
         m.retrieved_on,
         (SELECT group_concat(pair, ';;') FROM (
            SELECT n.name || '|' || n.family_id AS pair FROM shop_menu_item_flavor_note f
              JOIN flavor_note n ON n.id = f.flavor_note_id
             WHERE f.shop_menu_item_id = m.id ORDER BY f.position)) AS flavours,
         (SELECT group_concat(pair, ';;') FROM (
            SELECT b.id || '|' || b.name AS pair FROM shop_menu_item_bean mb
              JOIN bean b ON b.id = mb.bean_id
             WHERE mb.shop_menu_item_id = m.id ORDER BY b.name)) AS beans
    FROM shop_menu_item m JOIN drink_type d ON d.id = m.drink_type_id`;

/** A shop's own menu if it has one, otherwise its chain's. Params: shop id, brand id, shop id. */
export const SHOP_MENU_SQL = `${MENU_SQL}
  WHERE m.coffee_shop_id = ?
     OR (m.brand_id = ? AND NOT EXISTS (
          SELECT 1 FROM shop_menu_item o WHERE o.coffee_shop_id = ?))
  ORDER BY m.position`;

// Everyday names that differ from the ones in the data.
const SHOP_ALIASES: Record<string, string> = {
  gurgaon: 'gurugram',
  ggn: 'gurugram',
  bangalore: 'bengaluru',
  blr: 'bengaluru',
  ccd: 'cafe coffee day',
  cp: 'connaught place',
  gk: 'greater kailash',
  gk1: 'greater kailash 1',
  gk2: 'greater kailash 2',
  nsp: 'netaji subhash place',
  nfc: 'new friends colony',
};

/**
 * One condition per word, so "blue tokai saket" finds that outlet. The id is
 * searched too: it is the name without accents or apostrophes, so "cafe coffee
 * day" finds "Café Coffee Day".
 */
export function shopSearch(query: string): [sql: string, params: SQLiteBindValue[]][] {
  return searchWords(query).map((w) => [
    `(s.id || ' ' || s.name || ' ' || coalesce(s.area, '') || ' ' || s.city || ' '
      || coalesce(s.address, '')) LIKE ?`,
    [`%${w}%`],
  ]);
}

function searchWords(query: string): string[] {
  return query
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’%_]/g, '')
    .toLowerCase()
    .split(/[\s,]+/)
    .filter(Boolean)
    .flatMap((w) => (SHOP_ALIASES[w] ?? w).split(' '));
}

/** What is left of a search once the chain's own name is taken out: "ccd saket" → "saket". */
export function searchWithin(query: string, chain: string): string {
  const own = searchWords(chain);
  return searchWords(query)
    .filter((w) => !own.some((o) => o.startsWith(w)))
    .join(' ');
}

/** Shops that trade under one name, or a single shop. */
export interface ShopGroup {
  key: string;
  name: string;
  shops: ShopRow[];
}

/** Puts each name in the list once: chains first, largest first, then single shops by name. */
export function groupShops(shops: ShopRow[]): ShopGroup[] {
  const groups = new Map<string, ShopGroup>();
  for (const s of shops) {
    const key = s.brand_id ?? s.id;
    const group = groups.get(key);
    if (group) {
      group.shops.push(s);
      group.name = s.brand ?? group.name;
    } else {
      groups.set(key, { key, name: s.name, shops: [s] });
    }
  }
  return [...groups.values()].sort(
    (a, b) =>
      b.shops.length - a.shops.length ||
      a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }),
  );
}

/** Builds "WHERE a AND b" from the conditions that are switched on. */
export function where(
  conditions: ([sql: string, params: SQLiteBindValue[]] | false | '' | null | undefined)[],
) {
  const active = conditions.filter(Boolean) as [string, SQLiteBindValue[]][];
  return {
    sql: active.length ? `WHERE ${active.map(([sql]) => `(${sql})`).join(' AND ')}` : '',
    params: active.flatMap(([, params]) => params),
  };
}
