import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import initSqlJs from 'sql.js';
import type { CompanyFile, Dataset, ShopFile } from '../../packages/schema/types.ts';
import { buildGraph, toCypher, toJsonLd, toTurtle } from '../src/lib/graph.ts';
import { loadDataset, loadMenus, loadTaxonomy } from '../src/lib/load.ts';
import { TABLE_ORDER, buildTables, parseShopSource, slugify } from '../src/lib/rows.ts';
import { readMigrations, seedSql, sqlLiteral } from '../src/lib/sql.ts';
import { validateDataset, validateTaxonomy } from '../src/lib/validate.ts';

const sample = (): CompanyFile => ({
  id: 'test-roasters',
  name: 'Test Roasters',
  country: 'IN',
  website: 'https://example.com',
  has_cafes: true,
  sources: [{ url: 'https://example.com', retrieved: '2026-11-15' }],
  beans: [
    {
      id: 'house',
      name: "Owner's House Blend",
      forms: ['whole_bean', 'ground'],
      roast_level: 'medium',
      process: 'washed',
      blend: true,
      origins: [
        { country: 'IN', region: 'Chikmagalur', percent: 60 },
        { country: 'ET', percent: 40 },
      ],
      varieties: ['sln-795'],
      flavor_notes: ['dark-chocolate', 'almond'],
      url: 'https://example.com/house',
      retrieved: '2026-11-15',
    },
  ],
  cafes: [{ id: 'main', name: 'Main Street', city: 'Bengaluru', country: 'IN' }],
  menu: [
    {
      id: 'flat-white',
      drink: 'flat-white',
      name: 'Flat White',
      beans: ['house'],
      source: 'https://example.com/menu',
      retrieved: '2026-11-15',
    },
  ],
});

const datasetOf = (...companies: CompanyFile[]): Dataset => ({
  taxonomy: loadTaxonomy(),
  companies: companies.map((data) => ({ file: `${data.id}.yaml`, data })),
  shopBrands: [],
  shopFiles: [],
  shopMenus: [],
});

const sampleShops = (): ShopFile => ({
  district: 'Testpur',
  state: 'Haryana',
  country: 'IN',
  shops: [
    {
      id: 'test-roasters-main-street',
      name: 'Test Roasters',
      brand: 'test-roasters',
      cafe: 'test-roasters/main',
      area: 'Main Street',
      city: 'Testpur',
      latitude: 28.46,
      longitude: 77.08,
      evidence: 'official',
      sources: ['https://example.com/outlets', 'osm:node/1'],
      retrieved: '2026-12-17',
    },
    {
      id: 'corner-coffee',
      name: 'Corner Coffee',
      city: 'Testpur',
      latitude: 28.47,
      longitude: 77.09,
      evidence: 'map',
      sources: ['overture:5fd1d1d2-50e9-4e7f-9286-be7fa547dd23'],
      retrieved: '2026-12-17',
    },
  ],
});

const withShops = (shops: ShopFile): Dataset => ({
  ...datasetOf(sample()),
  shopBrands: [{ id: 'test-roasters', name: 'Test Roasters', company: 'test-roasters' }],
  shopFiles: [{ id: 'in/testpur', file: 'in/testpur.yaml', data: shops }],
});

test('the repository data is valid', () => {
  assert.deepEqual(validateDataset(loadDataset()), []);
});

test('a well-formed company passes validation', () => {
  assert.deepEqual(validateDataset(datasetOf(sample())), []);
});

test('instant coffee is rejected', () => {
  const company = sample();
  company.beans[0]!.name = 'Classic Instant Coffee';
  const errors = validateDataset(datasetOf(company));
  assert.ok(errors.some((e) => e.includes('instant')));

  const viaForm = sample();
  (viaForm.beans[0]!.forms as string[]) = ['instant'];
  assert.ok(validateDataset(datasetOf(viaForm)).length > 0);
});

test('unknown references are reported', () => {
  const company = sample();
  company.beans[0]!.flavor_notes = ['not-a-note'];
  company.beans[0]!.process = 'not-a-process';
  company.menu![0]!.beans = ['missing-bean'];
  company.country = 'ZZ';
  const errors = validateDataset(datasetOf(company)).join('\n');
  assert.match(errors, /"not-a-note" is not on the flavour wheel/);
  assert.match(errors, /unknown process/);
  assert.match(errors, /is not listed in this file/);
  assert.match(errors, /unknown country code/);
});

test('cafes are not allowed when has_cafes is false', () => {
  const company = sample();
  company.has_cafes = false;
  assert.ok(validateDataset(datasetOf(company)).some((e) => e.includes('has_cafes')));
});

test('helpers', () => {
  assert.equal(slugify('Finca Liquidámbar, La Paz'), 'finca-liquidambar-la-paz');
  assert.equal(sqlLiteral("O'Neil"), "'O''Neil'");
  assert.equal(sqlLiteral(null), 'NULL');
  assert.equal(sqlLiteral(true), 'TRUE');
});

test('rows are built with stable ids', () => {
  const t = buildTables(datasetOf(sample()));
  assert.equal(t.bean[0]!.id, 'test-roasters/house');
  assert.equal(t.bean[0]!.sold_ground, true);
  assert.equal(t.bean_origin.length, 2);
  assert.equal(t.menu_item[0]!.beans_known, true);
  assert.deepEqual(
    t.country.map((c) => c.code),
    ['ET', 'IN'],
  );
});

test('schema and seed load into PostgreSQL', async () => {
  const tables = buildTables(loadDataset());
  const db = new PGlite();
  await db.exec(readMigrations());
  await db.exec(seedSql(tables));
  for (const name of TABLE_ORDER) {
    const result = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM ${name}`);
    assert.equal(result.rows[0]!.n, tables[name].length, name);
  }
  // A typical query: which beans taste of a given note family?
  const result = await db.query(
    `SELECT b.name FROM bean b
       JOIN bean_flavor_note bfn ON bfn.bean_id = b.id
       JOIN flavor_note n ON n.id = bfn.flavor_note_id
      WHERE n.family_id = 'nutty-cocoa'`,
  );
  assert.ok(result.rows.length > 0);
  // The uniform profile view counts notes per flavour family.
  const families = await db.query<{ n: number }>(
    'SELECT count(*)::int AS n FROM bean_flavor_family WHERE notes > 0',
  );
  assert.ok(families.rows[0]!.n > 0);
  await db.close();
});

test('schema and seed load into SQLite with the same row counts', async () => {
  const tables = buildTables(loadDataset());
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  db.run('PRAGMA foreign_keys = ON;');
  db.run(readMigrations());
  db.run(seedSql(tables));
  for (const name of TABLE_ORDER) {
    const n = db.exec(`SELECT count(*) FROM ${name}`)[0]!.values[0]![0];
    assert.equal(n, tables[name].length, name);
  }
  assert.equal(db.exec('PRAGMA foreign_key_check;').length, 0);
  db.close();
});

test('the graph mirrors the relational data', () => {
  const tables = buildTables(datasetOf(sample()));
  const graph = buildGraph(tables);
  const count = (label: string) => graph.nodes.filter((n) => n.label === label).length;
  assert.equal(count('Company'), 1);
  assert.equal(count('Bean'), 1);
  assert.equal(count('Origin'), 2);
  const types = new Set(graph.edges.map((e) => e.type));
  for (const type of ['ROASTS', 'SOURCED_FROM', 'HAS_NOTE', 'OPERATES', 'SERVES', 'USES_BEAN']) {
    assert.ok(types.has(type), type);
  }
  // Every edge must point at nodes that exist.
  const keys = new Set(graph.nodes.map((n) => `${n.label}:${n.id}`));
  for (const e of graph.edges) {
    assert.ok(keys.has(`${e.from.label}:${e.from.id}`), `missing ${e.from.label}:${e.from.id}`);
    assert.ok(keys.has(`${e.to.label}:${e.to.id}`), `missing ${e.to.label}:${e.to.id}`);
  }
  assert.match(toCypher(graph), /MERGE \(n:Bean \{id: 'test-roasters\/house'\}\)/);
  assert.match(toCypher(graph), /Owner\\'s House Blend/);
  assert.match(toTurtle(graph), /pcb:usesBean/);
  const jsonld = toJsonLd(graph) as { '@graph': unknown[] };
  assert.equal(jsonld['@graph'].length, graph.nodes.length);
});

test('flavour notes must be flavour-wheel terms', () => {
  const company = sample();
  company.beans[0]!.flavor_notes = ['jaggery', 'creamy'];
  const errors = validateDataset(datasetOf(company)).join('\n');
  assert.match(errors, /"jaggery" is not on the flavour wheel; use "brown-sugar"/);
  assert.match(errors, /"creamy" is not on the flavour wheel; it describes texture/);

  const drink = sample();
  drink.menu![0]!.flavor_notes = ['mango'];
  assert.match(
    validateDataset(datasetOf(drink)).join('\n'),
    /menu item "flat-white": "mango".*use "other-fruit"/,
  );
});

test('sensory attributes use the 1-4 scale and brew methods are drink types', () => {
  const company = sample();
  company.beans[0]!.profile = { sweetness: 5 };
  company.beans[0]!.brew_methods = ['kettle'];
  const errors = validateDataset(datasetOf(company)).join('\n');
  assert.match(errors, /must be <= 4/);

  const ok = sample();
  ok.beans[0]!.profile = { sweetness: 2, acidity: 3, body: 4, bitterness: 1 };
  ok.beans[0]!.serve = 'either';
  ok.beans[0]!.brew_methods = ['espresso', 'moka-pot'];
  assert.deepEqual(validateDataset(datasetOf(ok)), []);
  const t = buildTables(datasetOf(ok));
  assert.equal(t.bean[0]!.body, 4);
  assert.equal(t.bean_brew_method.length, 2);
});

test('taxonomy typos are caught', () => {
  const taxonomy = loadTaxonomy();
  taxonomy.drinkTypes.push({
    id: 'x',
    name: 'X',
    category: 'other',
    description: 'a',
    'served hot.': null,
  } as never);
  assert.ok(validateTaxonomy(taxonomy).some((e) => e.includes('unexpected key')));
});

test('coffee shops become rows and graph nodes linked to their brand, company and cafe', () => {
  const dataset = withShops(sampleShops());
  assert.deepEqual(validateDataset(dataset), []);
  const t = buildTables(dataset);
  assert.equal(t.district[0]!.id, 'in/testpur');
  assert.equal(t.coffee_shop[0]!.id, 'in/testpur/test-roasters-main-street');
  assert.equal(t.coffee_shop[1]!.status, 'open');
  assert.equal(t.coffee_shop[1]!.brand_id, null);
  assert.equal(t.coffee_shop_source.length, 3);
  assert.deepEqual(parseShopSource('osm:node/1'), { kind: 'osm', ref: 'node/1' });
  assert.deepEqual(parseShopSource('https://a.b/c'), { kind: 'web', ref: 'https://a.b/c' });

  const graph = buildGraph(t);
  const keys = new Set(graph.nodes.map((n) => `${n.label}:${n.id}`));
  for (const e of graph.edges) {
    assert.ok(keys.has(`${e.from.label}:${e.from.id}`), `missing ${e.from.label}:${e.from.id}`);
    assert.ok(keys.has(`${e.to.label}:${e.to.id}`), `missing ${e.to.label}:${e.to.id}`);
  }
  const types = graph.edges.map((e) => e.type);
  assert.equal(types.filter((x) => x === 'HAS_OUTLET').length, 1);
  assert.equal(types.filter((x) => x === 'OWNS_BRAND').length, 1);
  assert.equal(types.filter((x) => x === 'SAME_PLACE_AS').length, 1);
});

test('coffee shop mistakes are caught', () => {
  const check = (change: (f: ShopFile) => void): string => {
    const file = sampleShops();
    change(file);
    return validateDataset(withShops(file)).join('\n');
  };
  assert.match(
    check((f) => (f.shops[0]!.sources = ['osm:node/1'])),
    /evidence "official" needs the page/,
  );
  assert.match(
    check((f) => (f.shops[1]!.address = 'Shop 4, call 98765 43210')),
    /phone number/,
  );
  assert.match(
    check((f) => (f.shops[1]!.latitude = 26.9)),
    /km from the other shops/,
  );
  assert.match(
    check((f) => (f.shops[1]!.id = f.shops[0]!.id)),
    /duplicate shop id/,
  );
  assert.match(
    check((f) => (f.shops[1]!.brand = 'nobody')),
    /unknown brand "nobody"/,
  );
  assert.match(
    check((f) => (f.shops[0]!.cafe = 'test-roasters/nowhere')),
    /unknown cafe/,
  );
  assert.match(
    check((f) => delete f.shops[1]!.longitude),
    /longitude/,
  );
  assert.match(
    check((f) => (f.country = 'AE')),
    /must match the folder name/,
  );
});

const sampleMenus = (): Dataset['shopMenus'] => [
  {
    brand: 'test-roasters',
    file: 'menus/test-roasters.yaml',
    data: {
      pages: [
        {
          url: 'https://example.com/menu',
          retrieved: '2027-01-01',
          drinks: [
            {
              id: 'flat-white',
              name: 'Flat White',
              drink: 'flat-white',
              notes: 'Espresso and steamed milk.',
              beans: ['house'],
            },
            {
              id: 'vanilla-latte',
              name: 'Vanilla Latte',
              drink: 'latte',
              flavor_notes: ['vanilla'],
            },
          ],
        },
      ],
    },
  },
  {
    shop: 'in/testpur/corner-coffee',
    file: 'menus/in/testpur/corner-coffee.yaml',
    data: {
      pages: [
        {
          url: 'https://corner.example/menu.pdf',
          retrieved: '2027-01-01',
          drinks: [{ id: 'filter-coffee', name: 'Filter Coffee', drink: 'south-indian-filter' }],
        },
      ],
    },
  },
];

const withMenus = (menus = sampleMenus()): Dataset => ({
  ...withShops(sampleShops()),
  shopMenus: menus,
});

test('menus become rows and graph nodes for a brand or a single shop', () => {
  const dataset = withMenus();
  assert.deepEqual(validateDataset(dataset), []);
  const t = buildTables(dataset);
  assert.deepEqual(
    t.shop_menu_item.map((r) => [r.id, r.brand_id, r.coffee_shop_id, r.position]),
    [
      ['test-roasters/flat-white', 'test-roasters', null, 1],
      ['test-roasters/vanilla-latte', 'test-roasters', null, 2],
      ['in/testpur/corner-coffee/filter-coffee', null, 'in/testpur/corner-coffee', 1],
    ],
  );
  assert.equal(t.shop_menu_item[0]!.source_url, 'https://example.com/menu');
  assert.deepEqual(t.shop_menu_item_bean, [
    { shop_menu_item_id: 'test-roasters/flat-white', bean_id: 'test-roasters/house' },
  ]);
  assert.equal(t.shop_menu_item_flavor_note[0]!.flavor_note_id, 'vanilla');

  const graph = buildGraph(t);
  const keys = new Set(graph.nodes.map((n) => `${n.label}:${n.id}`));
  for (const e of graph.edges) {
    assert.ok(keys.has(`${e.from.label}:${e.from.id}`), `missing ${e.from.label}:${e.from.id}`);
    assert.ok(keys.has(`${e.to.label}:${e.to.id}`), `missing ${e.to.label}:${e.to.id}`);
  }
  const serves = graph.edges.filter((e) => e.type === 'SERVES' && e.to.label === 'ShopMenuItem');
  assert.deepEqual(
    serves.map((e) => e.from.label),
    ['ShopBrand', 'ShopBrand', 'CoffeeShop'],
  );
  assert.ok(graph.edges.some((e) => e.type === 'USES_BEAN' && e.from.label === 'ShopMenuItem'));
});

test('menu mistakes are caught', () => {
  const check = (change: (m: Dataset['shopMenus']) => void): string => {
    const menus = sampleMenus();
    change(menus);
    return validateDataset(withMenus(menus)).join('\n');
  };
  const drink = (m: Dataset['shopMenus']) => m[0]!.data.pages[0]!.drinks[0]!;
  assert.match(
    check((m) => (m[0]!.brand = 'nobody')),
    /"nobody" is not in shops\/brands.yaml/,
  );
  assert.match(
    check((m) => (m[1]!.shop = 'in/testpur/nowhere')),
    /no shop "in\/testpur\/nowhere"/,
  );
  assert.match(
    check((m) => (drink(m).drink = 'kettle')),
    /unknown drink type "kettle"/,
  );
  assert.match(
    check((m) => (drink(m).flavor_notes = ['jaggery'])),
    /"jaggery" is not on the flavour wheel; use "brown-sugar"/,
  );
  assert.match(
    check((m) => (drink(m).notes = 'Espresso and milk, ₹240')),
    /leave prices out/,
  );
  assert.match(
    check((m) => (m[0]!.data.pages[0]!.url = 'https://www.zomato.com/ncr/x/menu')),
    /not from www.zomato.com/,
  );
  assert.match(
    check((m) => (drink(m).beans = ['missing'])),
    /bean "missing" is not in companies\/test-roasters.yaml/,
  );
  assert.match(
    check((m) => (m[1]!.data.pages[0]!.drinks[0]!.beans = ['house'])),
    /beans can only be named for a brand whose company is in data\/companies/,
  );
  assert.match(
    check((m) => m[0]!.data.pages[0]!.drinks.push({ ...drink(m) })),
    /duplicate drink id/,
  );
  assert.match(
    check((m) => Object.assign(drink(m), { price: 240 })),
    /must NOT have additional properties/,
  );
});

test('menu files are found by path: a brand at the top, a shop in its district folder', () => {
  const dir = mkdtempSync(join(tmpdir(), 'menus-'));
  try {
    const menus = join(dir, 'shops', 'menus');
    mkdirSync(join(menus, 'in', 'testpur'), { recursive: true });
    const yaml =
      'pages:\n  - url: https://example.com\n    retrieved: 2027-01-01\n    drinks: []\n';
    writeFileSync(join(menus, 'test-roasters.yaml'), yaml);
    writeFileSync(join(menus, 'in', 'testpur', 'corner-coffee.yaml'), yaml);
    assert.deepEqual(
      loadMenus(dir).map(({ brand, shop, file }) => ({ brand, shop, file })),
      [
        {
          brand: undefined,
          shop: 'in/testpur/corner-coffee',
          file: 'menus/in/testpur/corner-coffee.yaml',
        },
        { brand: 'test-roasters', shop: undefined, file: 'menus/test-roasters.yaml' },
      ],
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
