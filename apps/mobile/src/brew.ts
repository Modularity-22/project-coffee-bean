import type { SQLiteBindValue } from 'expo-sqlite';

export type BrewMethodId =
  | 'espresso'
  | 'pour-over'
  | 'french-press'
  | 'aeropress'
  | 'moka-pot'
  | 'south-indian-filter'
  | 'cold-brew'
  | 'batch-brew'
  | 'turkish'
  | 'siphon';

/**
 * Brewing methods for the Brew tab. Ids are drink types from
 * data/taxonomy/drink-types.yaml, so they match the brew methods roasters
 * recommend (bean_brew_method).
 *
 * The guide values are common starting points, not rules, and `roasts` are the
 * roast levels that generally suit a method. Beans matched by roast are shown
 * apart from those the roaster itself recommends, and say so.
 */
export interface BrewMethod {
  id: BrewMethodId;
  name: string;
  /** One line on what it makes. */
  blurb: string;
  grind: string;
  ratio: string;
  time: string;
  water: string;
  /** roast_level ids that generally suit the method. */
  roasts: string[];
  /** Why those roasts, in one sentence. */
  why: string;
}

export const BREW_METHODS: BrewMethod[] = [
  {
    id: 'espresso',
    name: 'Espresso',
    blurb: 'A short, intense shot pushed through fine coffee under pressure.',
    grind: 'Fine',
    ratio: '1 : 2 (18 g in, 36 g out)',
    time: '25 to 30 seconds',
    water: '90 to 96 °C',
    roasts: ['medium', 'medium-dark', 'dark', 'omni'],
    why: 'Medium to dark roasts give espresso its body and sweetness, and omni roasts are made for both.',
  },
  {
    id: 'pour-over',
    name: 'Pour-over',
    blurb: 'Water poured by hand through a paper filter: clean, clear and bright.',
    grind: 'Medium-fine',
    ratio: '1 : 16 (15 g to 250 ml)',
    time: '2½ to 3½ minutes',
    water: '92 to 96 °C',
    roasts: ['light', 'medium-light', 'medium', 'omni'],
    why: 'Lighter roasts keep the fruit and floral notes that a paper filter shows off.',
  },
  {
    id: 'french-press',
    name: 'French press',
    blurb: 'Coffee steeped in water, then pressed: full-bodied and rich.',
    grind: 'Coarse',
    ratio: '1 : 15 (30 g to 450 ml)',
    time: '4 minutes, then press',
    water: '93 to 96 °C',
    roasts: ['medium', 'medium-dark', 'dark'],
    why: 'Medium and darker roasts suit its heavy, chocolatey cup.',
  },
  {
    id: 'aeropress',
    name: 'AeroPress',
    blurb: 'A quick press that forgives almost any recipe.',
    grind: 'Fine to medium',
    ratio: '1 : 14 (15 g to 210 ml)',
    time: '1 to 2 minutes',
    water: '80 to 92 °C',
    roasts: ['light', 'medium-light', 'medium', 'medium-dark', 'omni'],
    why: 'It works with most roasts; very dark ones can turn bitter.',
  },
  {
    id: 'moka-pot',
    name: 'Moka pot',
    blurb: 'Stovetop coffee pushed up by steam: strong and bold.',
    grind: 'Fine, a little coarser than espresso',
    ratio: 'Fill the basket level; water up to the valve',
    time: '4 to 5 minutes on medium heat',
    water: 'Start with hot water',
    roasts: ['medium', 'medium-dark', 'dark'],
    why: 'Medium to dark roasts stand up to its strong, concentrated brew.',
  },
  {
    id: 'south-indian-filter',
    name: 'South Indian filter',
    blurb: 'A slow-dripped decoction, mixed with hot milk and sugar.',
    grind: 'Fine',
    ratio: 'About 20 g to 100 ml for the decoction',
    time: '15 to 20 minutes to drip',
    water: 'Just off the boil',
    roasts: ['medium-dark', 'dark'],
    why: 'Darker roasts and coffee–chicory blends give the strong decoction that milk needs.',
  },
  {
    id: 'cold-brew',
    name: 'Cold brew',
    blurb: 'Steeped cold for hours: smooth, sweet and low in bitterness.',
    grind: 'Coarse',
    ratio: '1 : 8 as a concentrate, then dilute',
    time: '12 to 18 hours',
    water: 'Cold or room temperature',
    roasts: ['medium', 'medium-dark', 'dark'],
    why: 'Medium and darker roasts bring out its chocolatey sweetness.',
  },
  {
    id: 'batch-brew',
    name: 'Drip machine',
    blurb: 'Filter coffee by the jug, brewed by a machine.',
    grind: 'Medium',
    ratio: '1 : 16 (60 g to 1 litre)',
    time: '4 to 6 minutes',
    water: 'Set by the machine',
    roasts: ['medium-light', 'medium', 'omni'],
    why: 'Medium-light to medium roasts give a balanced cup by the jug.',
  },
  {
    id: 'turkish',
    name: 'Turkish coffee',
    blurb: 'Powder-fine coffee heated in a cezve and served unfiltered.',
    grind: 'Extra fine, like powder',
    ratio: '1 : 10 (7 g to 70 ml)',
    time: 'Heat until it foams; do not boil',
    water: 'Cold, heated with the coffee',
    roasts: ['medium-dark', 'dark'],
    why: 'Darker roasts suit its thick, strong cup.',
  },
  {
    id: 'siphon',
    name: 'Siphon',
    blurb: 'Vapour pressure and a vacuum: theatrical and very clean.',
    grind: 'Medium',
    ratio: '1 : 15 (20 g to 300 ml)',
    time: '1 to 1½ minutes of contact',
    water: 'Kept just below boiling',
    roasts: ['light', 'medium-light', 'medium'],
    why: 'Lighter roasts show its clarity best.',
  },
];

export const brewMethod = (id: string | undefined): BrewMethod | undefined =>
  BREW_METHODS.find((m) => m.id === id);

export const CHICORY = `(lower(b.name) LIKE '%chicory%' OR lower(coalesce(b.roaster_notes, '')) LIKE '%chicory%')`;

/** SQL conditions on `bean b`: the roaster recommends the method. */
export const recommendedBy = (m: BrewMethod): [string, SQLiteBindValue[]] => [
  'EXISTS (SELECT 1 FROM bean_brew_method x WHERE x.bean_id = b.id AND x.drink_type_id = ?)',
  [m.id],
];

/**
 * SQL conditions on `bean b`: not recommended for the method by its roaster,
 * but its roast generally suits it. Coffee with chicory only suits the South
 * Indian filter.
 */
export function suitedByRoast(m: BrewMethod): [string, SQLiteBindValue[]] {
  const [rec, recParams] = recommendedBy(m);
  const roasts = `b.roast_level_id IN (${m.roasts.map(() => '?').join(', ')})`;
  const match =
    m.id === 'south-indian-filter' ? `(${roasts} OR ${CHICORY})` : `${roasts} AND NOT ${CHICORY}`;
  return [`NOT ${rec} AND ${match}`, [...recParams, ...m.roasts]];
}
