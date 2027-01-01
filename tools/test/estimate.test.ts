import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BeanEntry } from '../../packages/schema/types.ts';
import { estimateFamilies } from '../src/lib/estimate.ts';
import { loadDataset, loadTaxonomy } from '../src/lib/load.ts';
import { buildTables } from '../src/lib/rows.ts';
import { validateTaxonomy } from '../src/lib/validate.ts';

const taxonomy = loadTaxonomy();
const bean = (extra: Partial<BeanEntry>): BeanEntry => ({
  id: 'b',
  name: 'Plain',
  forms: ['whole_bean'],
  url: 'https://example.com/b',
  retrieved: '2027-01-01',
  ...extra,
});
const families = (b: BeanEntry, roaster = 'NL') =>
  Object.fromEntries(
    (estimateFamilies(b, roaster, taxonomy)?.families ?? []).map((f) => [f.id, f.strength]),
  );

test('beans with tasting notes are never estimated', () => {
  const b = bean({ origins: [{ country: 'ET' }], flavor_notes: ['jasmine'] });
  assert.equal(estimateFamilies(b, 'IN', taxonomy), null);
});

test('nothing known means no estimate', () => {
  assert.equal(estimateFamilies(bean({}), 'NL', taxonomy), null);
});

test('origin, process and roast add up, capped at 3, and say what they came from', () => {
  const b = bean({ origins: [{ country: 'ET' }], process: 'natural', roast_level: 'light' });
  assert.deepEqual(families(b), { fruity: 3, floral: 3, sweet: 1 });
  assert.deepEqual(estimateFamilies(b, 'NL', taxonomy)?.basis, [
    'its origin (Ethiopia)',
    'its natural process',
    'its light roast',
  ]);
});

test('the roaster’s country stands in only when no origin is given', () => {
  assert.deepEqual(families(bean({}), 'IN'), { 'nutty-cocoa': 1, spices: 1 });
  assert.deepEqual(families(bean({ origins: [{ country: 'KE' }] }), 'IN'), { fruity: 2 });
});

test('words in the name and description count, as whole words only', () => {
  assert.deepEqual(families(bean({ name: 'Whiskey Barrel Aged' })), {
    'sour-fermented': 2,
    other: 1,
  });
  assert.deepEqual(families(bean({ roaster_notes: '70% coffee and 30% chicory.' })), {
    roasted: 2,
  });
  // "Silver Oak" is a place, and "nut" is not in "Nutmeg Estate".
  assert.deepEqual(families(bean({ name: 'Silver Oak Blend' })), {});
  assert.deepEqual(families(bean({ name: 'Nutmeg Estate' })), { spices: 2 });
});

test('ignored phrases and words that repeat the process or variety are skipped', () => {
  assert.deepEqual(families(bean({ name: 'Mysore Nuggets Extra Bold' })), {});
  const honey = bean({ name: 'Estate Honey', process: 'honey' });
  assert.deepEqual(estimateFamilies(honey, 'NL', taxonomy)?.basis, ['its honey process']);
  const gesha = bean({ name: 'Altos Geisha', varieties: ['gesha'] });
  assert.deepEqual(estimateFamilies(gesha, 'NL', taxonomy)?.basis, ['its variety (Gesha)']);
});

test('at most four families are kept, strongest first', () => {
  const b = bean({
    name: 'Chocolate Cherry Spice',
    origins: [{ country: 'ET' }],
    process: 'honey',
    roast_level: 'dark',
  });
  const result = estimateFamilies(b, 'NL', taxonomy)!;
  assert.equal(result.families.length, 4);
  const strengths = result.families.map((f) => f.strength);
  assert.deepEqual(
    strengths,
    [...strengths].sort((a, b) => b - a),
  );
});

test('every bean without notes in the repository gets an estimate, stored apart', () => {
  const t = buildTables(loadDataset());
  const withNotes = new Set(t.bean_flavor_note.map((r) => r.bean_id));
  const estimated = new Set(t.bean_flavor_estimate.map((r) => r.bean_id));
  for (const id of estimated) assert.ok(!withNotes.has(id), `${id} has notes and an estimate`);
  const missing = t.bean.filter((b) => !withNotes.has(b.id) && !estimated.has(b.id));
  assert.deepEqual(
    missing.map((b) => b.id),
    [],
  );
  for (const id of estimated) {
    assert.ok(
      t.bean_flavor_estimate_basis.some((r) => r.bean_id === id),
      `${id} has no basis`,
    );
  }
});

test('mistakes in the rules file are caught', () => {
  const broken = structuredClone(taxonomy);
  broken.flavorEstimates.processes['not-a-process'] = { fruity: 1 };
  broken.flavorEstimates.origins['ET'] = { 'not-a-family': 1, floral: 5 };
  broken.flavorEstimates.words.push({ words: ['Bold'], families: { roasted: 1 } });
  const errors = validateTaxonomy(broken).join('\n');
  assert.match(errors, /"not-a-process" is not a known id/);
  assert.match(errors, /"not-a-family" is not a flavour family/);
  assert.match(errors, /weight 5 for "floral"/);
  assert.match(errors, /"Bold" must be lower case/);
});
