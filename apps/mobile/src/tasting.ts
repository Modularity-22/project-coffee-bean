import type { SQLiteBindValue } from 'expo-sqlite';
import { BREW_METHODS, CHICORY, brewMethod, type BrewMethodId } from '@/brew';

/**
 * The Taste tab's guide: what a cup should feel and taste like for a brewing
 * method, a roast and a type of coffee, what is normal, and what is a fault.
 *
 * Two kinds of information meet on that screen and are labelled apart:
 * - the notes to look for are counted from the roasters' own tasting notes;
 * - everything in this file is general guidance. docs/tasting-guide.md lists
 *   the sources and explains how the feel values are put together.
 */

/** What you notice, and what it means. */
export type Sign = [notice: string, meaning: string];

/** The app's four attributes on its 1-4 scale (ATTRIBUTES and SCALE in theme.ts). */
export type AttributeId = 'acidity' | 'sweetness' | 'body' | 'bitterness';
type Feel = Record<AttributeId, number>;

export type Problem = 'sour' | 'bitter' | 'weak' | 'strong';

interface MethodTaste {
  expect: string;
  /** With a medium roast, before the roast and the type of coffee shift it. */
  feel: Feel;
  steps: [title: string, text: string][];
  normal: Sign[];
  faults: Sign[];
  /** What to change in the brew when the cup is off. */
  fix: Record<Problem, string>;
}

/** One entry per brewing method: adding a method without one is a type error. */
const METHODS: Record<BrewMethodId, MethodTaste> = {
  espresso: {
    expect: 'Espresso is small, thick and intense, with all its flavour in a few sips.',
    feel: { acidity: 2.6, sweetness: 2.5, body: 3.6, bitterness: 2.8 },
    steps: [
      ['Stir it', 'The shot settles into layers, so stir before you sip.'],
      ['Smell it at once', 'Hold it close. In such a small cup the aroma fades quickly.'],
      ['Take two small sips', 'The first one is often a shock. Judge the second.'],
      ['Find the middle', 'Look for sweetness between the bright start and the bitter end.'],
      ['Wait a minute', 'Cocoa or fruit should linger. A dry, ashy mouth is a bad sign.'],
    ],
    normal: [['An intense first sip', 'Espresso is several times as strong as filter coffee.']],
    faults: [
      ['Sour and salty, then gone', 'The water ran through too fast and took too little with it.'],
    ],
    fix: {
      sour: 'Grind finer, or let a little more water through.',
      bitter: 'Grind coarser, or stop the shot sooner.',
      weak: 'Use more coffee, or stop the shot sooner.',
      strong: 'Let the shot run a little longer, or add hot water.',
    },
  },
  'pour-over': {
    expect: 'A pour-over is light and clear, with flavours you can pick apart.',
    feel: { acidity: 2.8, sweetness: 2.6, body: 1.4, bitterness: 1.7 },
    steps: [
      ['Smell it twice', 'Once over the dry grounds, once over the cup. Much of flavour is smell.'],
      ['Let it cool a little', 'Very hot coffee mostly tastes roasted. Give it a few minutes.'],
      ['Slurp', 'A quick, noisy sip spreads the coffee and its aroma through your mouth.'],
      [
        'Name it, broad to narrow',
        'Fruit, flower, nut or chocolate? If it is fruit, berry or citrus?',
      ],
      ['Check the finish', 'It should end clean and a little sweet, like good tea.'],
    ],
    normal: [
      [
        'A thin, tea-like feel',
        'Paper holds back oils and fine particles. Light is not the same as weak.',
      ],
    ],
    faults: [['Paper', 'Rinse the filter with hot water before you add the coffee.']],
    fix: {
      sour: 'Grind finer, or pour more slowly.',
      bitter: 'Grind coarser, or pour a little faster.',
      weak: 'Use more coffee for the same water.',
      strong: 'Use more water for the same coffee.',
    },
  },
  'french-press': {
    expect: 'A French press is full and round, because the coffee’s oils stay in the cup.',
    feel: { acidity: 2.1, sweetness: 2.4, body: 3.2, bitterness: 2.2 },
    steps: [
      ['Break the crust', 'Part the floating grounds with a spoon and smell what comes up.'],
      ['Let it settle', 'After pressing, wait a minute for the fine grounds to sink.'],
      ['Feel the weight', 'Roll it around your mouth. Look for something creamy or buttery.'],
      [
        'Look for the sweet side',
        'Chocolate, nuts and brown sugar show up more easily than flowers.',
      ],
      ['Leave the last sip', 'That is where the sediment is.'],
    ],
    normal: [
      ['A cloudy cup with a little silt', 'A metal filter lets oils and fine particles through.'],
    ],
    faults: [
      ['Gritty all the way down', 'The grind is too fine, or it was pressed too hard.'],
      ['Harsh, like stewed tea', 'It sat on the grounds. Pour it all out after pressing.'],
    ],
    fix: {
      sour: 'Steep it a minute longer, or grind a little finer.',
      bitter: 'Steep it for less time, or grind coarser.',
      weak: 'Use more coffee for the same water.',
      strong: 'Use less coffee, or add hot water to the cup.',
    },
  },
  aeropress: {
    expect: 'An AeroPress cup is clean like a pour-over, with a little more weight.',
    feel: { acidity: 2.4, sweetness: 2.6, body: 2.4, bitterness: 1.9 },
    steps: [
      ['Taste it as pressed', 'If your recipe makes a concentrate, try a sip before adding water.'],
      ['Add water to suit', 'A splash at a time. Stop when you can tell the flavours apart.'],
      ['Slurp', 'A quick, noisy sip spreads the coffee and its aroma through your mouth.'],
      ['Compare the two halves', 'Is it bright first and sweet after, or the other way round?'],
      ['Check the finish', 'It should be short, clean and sweet.'],
    ],
    normal: [['Very strong before you add water', 'Many recipes make a concentrate on purpose.']],
    faults: [['A bitter edge at the end', 'It was pressed past the hiss. Stop when you hear air.']],
    fix: {
      sour: 'Steep it longer, or grind finer.',
      bitter: 'Press sooner, or grind coarser.',
      weak: 'Use more coffee, or add less water afterwards.',
      strong: 'Add hot water, a splash at a time.',
    },
  },
  'moka-pot': {
    expect: 'A moka pot is dark, strong and heavy, between filter coffee and espresso.',
    feel: { acidity: 2.1, sweetness: 2.1, body: 3.2, bitterness: 3.0 },
    steps: [
      ['Stir the pot', 'The first coffee to rise is stronger than the last.'],
      ['Smell it', 'Look for cocoa, toast and roasted nuts.'],
      ['Sip it small', 'Drink it like a long espresso, or add hot water or milk.'],
      ['Look behind the bitterness', 'Dark chocolate or toasted nut should follow it.'],
      ['Check the finish', 'Long and cocoa-like is good. Burnt or metallic is not.'],
    ],
    normal: [
      ['A firm, dark-chocolate bitterness', 'Strong coffee has more of everything, this too.'],
    ],
    faults: [['Burnt or metallic', 'The heat was too high, or it stayed on after it gurgled.']],
    fix: {
      sour: 'Lower the heat so it rises slowly, or grind a little finer.',
      bitter: 'Start with hot water, and take it off as soon as it gurgles.',
      weak: 'Fill the basket level with coffee.',
      strong: 'Add hot water or milk to the cup.',
    },
  },
  'south-indian-filter': {
    expect: 'The decoction is thick, dark and bittersweet, made to be softened with hot milk.',
    feel: { acidity: 1.4, sweetness: 2.2, body: 3.5, bitterness: 2.9 },
    steps: [
      ['Taste a few drops first', 'On its own the decoction should be strong and bittersweet.'],
      ['Smell it', 'Look for cocoa, toast and spice, and caramel if it has chicory.'],
      ['Add hot milk', 'A little at a time, until the coffee still comes through clearly.'],
      ['Pour it between two cups', 'The froth makes it lighter and brings it to drinking heat.'],
      ['Taste again', 'Milk should round off the bitterness and leave a long, toasty finish.'],
    ],
    normal: [
      ['Little acidity once the milk is in', 'Milk softens any brightness. That is the style.'],
    ],
    faults: [['Burnt or stale', 'The decoction was boiled or reheated. Heat the milk instead.']],
    fix: {
      sour: 'Grind finer, or press the grounds down a little so it drips slowly.',
      bitter: 'Grind a little coarser, or choose a blend with less chicory.',
      weak: 'Use more coffee, or add less milk.',
      strong: 'Add more hot milk.',
    },
  },
  'cold-brew': {
    expect: 'Cold brew is smooth and round, with little acidity or bitterness.',
    feel: { acidity: 1.5, sweetness: 2.7, body: 2.6, bitterness: 1.6 },
    steps: [
      ['Dilute it first', 'If it is a concentrate, add water, milk or ice before you judge it.'],
      ['Give it a few minutes', 'Cold holds the aroma back. Let it warm slightly, then smell.'],
      ['Hold it in your mouth', 'As it warms, chocolate, caramel or even flowers come forward.'],
      ['Check the sweetness', 'It should taste naturally sweet, without sugar.'],
      ['Check the finish', 'Smooth and short. It should not dry your mouth.'],
    ],
    normal: [
      [
        'A quiet, mellow cup',
        'The same coffee tastes less sour and less bitter brewed cold than hot.',
      ],
    ],
    faults: [
      ['Woody or muddy', 'It steeped too long, or needs a finer filter.'],
      ['Fizzy or vinegary', 'It has gone off. Throw it away.'],
    ],
    fix: {
      sour: 'Steep it a few hours longer.',
      bitter: 'Steep it for less time, or grind coarser.',
      weak: 'Add less water or ice to the concentrate.',
      strong: 'Dilute it with water or milk.',
    },
  },
  'batch-brew': {
    expect: 'Drip coffee is even and easy, with some brightness and a medium weight.',
    feel: { acidity: 2.4, sweetness: 2.4, body: 2.0, bitterness: 2.1 },
    steps: [
      ['Swirl the jug', 'The first coffee through is stronger than the last.'],
      ['Taste it fresh', 'Try it soon after brewing, before a hotplate changes it.'],
      ['Slurp', 'A quick, noisy sip spreads the coffee and its aroma through your mouth.'],
      ['Look for balance', 'No part should stick out: not sharp, not harsh, not watery.'],
      ['Taste it again later', 'A good batch is still sweet when it is lukewarm.'],
    ],
    normal: [['Softer than a hand-poured cup', 'A full jug evens the flavours out.']],
    faults: [['Stewed or burnt', 'It sat on the hotplate. Keep it in a flask instead.']],
    fix: {
      sour: 'Grind finer, or brew a fuller jug.',
      bitter: 'Grind coarser.',
      weak: 'Use more coffee for the same water.',
      strong: 'Use less coffee for the same water.',
    },
  },
  turkish: {
    expect: 'Turkish coffee is thick, dark and strong, with the grounds still in the cup.',
    feel: { acidity: 2.0, sweetness: 2.0, body: 3.7, bitterness: 2.9 },
    steps: [
      ['Wait for it', 'Give the grounds two or three minutes to sink.'],
      ['Smell the foam', 'Look for cocoa, toast and spice, and cardamom if it was added.'],
      ['Sip from the top', 'Take small sips and do not stir it again.'],
      ['Feel the thickness', 'It should be velvety, not sandy.'],
      ['Stop at the sludge', 'The last part of the cup is grounds.'],
    ],
    normal: [
      ['A thick, powdery texture', 'It is not filtered, so very fine grounds stay in the cup.'],
    ],
    faults: [
      ['Flat and ashy', 'It came to a full boil. Take it off as the foam rises.'],
      ['Sandy mouthfuls', 'The grind is not fine enough, or it had no time to settle.'],
    ],
    fix: {
      sour: 'Heat it more slowly, so it brews for longer.',
      bitter: 'Take it off the heat sooner, before it boils.',
      weak: 'Use more coffee for the same water.',
      strong: 'Use a little more water, and serve water on the side.',
    },
  },
  siphon: {
    expect: 'A siphon cup is very clean and delicate, like a pour-over with a silkier feel.',
    feel: { acidity: 2.7, sweetness: 2.6, body: 1.9, bitterness: 1.7 },
    steps: [
      ['Smell it as it drops', 'Most of the aroma comes off as the coffee falls back down.'],
      ['Let it cool', 'It comes out very hot. Wait until you can sip it comfortably.'],
      ['Slurp', 'A quick, noisy sip spreads the coffee and its aroma through your mouth.'],
      ['Look for delicate notes', 'Flowers, citrus and stone fruit are easiest to find here.'],
      ['Check the finish', 'Clean and silky, with nothing heavy left behind.'],
    ],
    normal: [['Light, but not watery', 'The filter takes out the grounds and much of the oil.']],
    faults: [
      ['Flat and harsh', 'It stayed on the heat too long.'],
      ['Old coffee or cloth', 'A cloth filter needs a thorough rinse after every brew.'],
    ],
    fix: {
      sour: 'Leave it on the heat a little longer, or grind finer.',
      bitter: 'Take it off the heat sooner, or grind coarser.',
      weak: 'Use more coffee for the same water.',
      strong: 'Use less coffee for the same water.',
    },
  },
};

interface Shift {
  id: string;
  label: string;
  /** One sentence on what it does to the cup. */
  line: string;
  /** Added to the method's feel. */
  shift: Partial<Feel>;
  normal: Sign[];
  faults: Sign[];
}

const UNDERDEVELOPED: Sign = [
  'Grass, hay or raw peas',
  'The beans were not roasted through. Brewing cannot fix it.',
];

/** Roast levels, by roast_level id. Omni is not a darkness, so it is left out. */
export const ROASTS: Shift[] = [
  {
    id: 'light',
    label: 'Light',
    line: 'A light roast keeps the most of the bean itself: fruit, flowers and bright acidity.',
    shift: { acidity: 0.9, sweetness: -0.1, body: -0.5, bitterness: -0.6 },
    normal: [
      ['Juicy acidity', 'In a light roast, brightness like citrus or berries is the point.'],
    ],
    faults: [UNDERDEVELOPED],
  },
  {
    id: 'medium-light',
    label: 'Medium-light',
    line: 'A medium-light roast is still fruity, with some caramel underneath.',
    shift: { acidity: 0.5, body: -0.2, bitterness: -0.3 },
    normal: [['Gentle brightness, like apple or peach', 'Fruit still leads at this roast.']],
    faults: [UNDERDEVELOPED],
  },
  {
    id: 'medium',
    label: 'Medium',
    line: 'A medium roast balances fruit with caramel, nuts and chocolate.',
    shift: {},
    normal: [['Fruit and chocolate together', 'A medium roast sits between the two.']],
    faults: [['Flat, like cardboard', 'The beans are probably old. Look for a roast date.']],
  },
  {
    id: 'medium-dark',
    label: 'Medium-dark',
    line: 'A medium-dark roast leans towards chocolate, nuts and caramel, with low acidity.',
    shift: { acidity: -0.4, body: 0.4, bitterness: 0.5 },
    normal: [['Some bitterness, like dark chocolate', 'It comes with the longer roast.']],
    faults: [['Ash that covers everything', 'The beans were scorched, or roasted too dark.']],
  },
  {
    id: 'dark',
    label: 'Dark',
    line: 'A dark roast tastes mostly of roasting: dark chocolate, toast and smoke.',
    shift: { acidity: -0.8, sweetness: -0.3, body: 0.5, bitterness: 1.0 },
    normal: [['Bitterness and a little smoke', 'Both come from the roast and belong here.']],
    faults: [
      ['Charcoal', 'The beans were scorched, or roasted too dark.'],
      ['Old cooking oil', 'Dark beans are oily and the oil turns rancid. Buy small bags.'],
    ],
  },
];

export interface CoffeeType extends Shift {
  /** Condition on `bean b`; null when the type is not known. */
  sql: [string, SQLiteBindValue[]] | null;
}

export const COFFEE_TYPES: CoffeeType[] = [
  {
    id: 'any',
    label: 'Not sure',
    line: '',
    shift: {},
    normal: [],
    faults: [],
    sql: null,
  },
  {
    id: 'washed',
    label: 'Washed',
    line: 'Washed beans are dried without the fruit, so the cup is clean and crisp.',
    shift: { acidity: 0.3, body: -0.2 },
    normal: [['Crisp and simple, without jammy fruit', 'The fruit was washed off before drying.']],
    faults: [['Vinegar', 'The beans fermented too long before they were washed.']],
    sql: ["b.process_id = 'washed'", []],
  },
  {
    id: 'natural',
    label: 'Natural',
    line: 'Natural beans dry inside the fruit, which makes them fuller, sweeter and more like berries.',
    shift: { acidity: -0.2, sweetness: 0.4, body: 0.3 },
    normal: [['Ripe fruit, even a little like wine', 'It comes from drying inside the fruit.']],
    faults: [
      ['Vinegar or rotting fruit', 'The beans fermented too far. Ripe is good, rotten is not.'],
    ],
    sql: ["b.process_id = 'natural'", []],
  },
  {
    id: 'honey',
    label: 'Honey',
    line: 'Honey-processed beans dry with some fruit left on, for a rounder, sweeter cup.',
    shift: { sweetness: 0.4, body: 0.2 },
    normal: [
      ['Sweet, but not of honey', 'The name is for the sticky fruit layer left on the bean.'],
    ],
    faults: [['Vinegar or rotting fruit', 'The beans fermented too far while drying.']],
    sql: ["b.process_id = 'honey'", []],
  },
  {
    id: 'fermented',
    label: 'Anaerobic or experimental',
    line: 'A controlled fermentation turns the fruit up: tropical, winey, sometimes like sweets.',
    shift: { acidity: 0.1, sweetness: 0.3, body: 0.3 },
    normal: [['Loud, unusual fruit, rum or wine', 'The extra fermentation is there to add it.']],
    faults: [['Nail polish, vinegar or rot', 'The fermentation went too far.']],
    sql: [
      "b.process_id IN ('experimental', 'anaerobic-natural', 'anaerobic-washed', 'carbonic-maceration')",
      [],
    ],
  },
  {
    id: 'monsooned',
    label: 'Monsooned',
    line: 'Monsooned beans swell in humid monsoon winds, and turn heavy and mellow.',
    shift: { acidity: -1.1, body: 0.6, bitterness: 0.1 },
    normal: [['Earth, wood and spice, hardly any acidity', 'This is the classic monsooned taste.']],
    faults: [
      ['Mould or a damp sack', 'The beans were stored badly. Earthy is right, musty is not.'],
    ],
    sql: ["b.process_id = 'monsooned'", []],
  },
  {
    id: 'robusta',
    label: 'Robusta or blend',
    line: 'Robusta is heavier and more bitter than arabica, and less sweet.',
    shift: { acidity: -0.7, sweetness: -0.5, body: 0.6, bitterness: 0.7 },
    normal: [['Grain, wood and firm bitterness', 'Robusta is like that, and has more caffeine.']],
    faults: [['Burnt rubber', 'Poor robusta. A good one tastes of nuts, grain and cocoa.']],
    sql: [
      `(EXISTS (SELECT 1 FROM bean_variety v WHERE v.bean_id = b.id AND v.variety_id = 'robusta')
        OR lower(b.name) LIKE '%robusta%')`,
      [],
    ],
  },
  {
    id: 'chicory',
    label: 'With chicory',
    line: 'Chicory root makes the cup thicker and darker, with a bittersweet, caramel edge.',
    shift: { acidity: -0.6, sweetness: 0.2, body: 0.5, bitterness: 0.5 },
    normal: [['Woody caramel that is not coffee', 'That is the roasted chicory root.']],
    faults: [
      ['Bitter, with little coffee flavour', 'The blend has a lot of chicory. Try one with less.'],
    ],
    sql: [CHICORY, []],
  },
];

/** Whatever the cup, this should not be in it. */
const ALWAYS_WRONG: Sign = [
  'Medicine or sticking plaster',
  'A taint from processing or storage. Brewing cannot fix it.',
];

/** What each attribute is, from its low end to its high end, in words people can taste. */
export const FEEL: {
  id: AttributeId;
  name: string;
  ends: [low: string, high: string];
  words: [string, string, string, string];
}[] = [
  {
    id: 'acidity',
    name: 'Acidity',
    ends: ['Mellow', 'Bright'],
    words: [
      'Hardly any',
      'Gentle, like a ripe apple',
      'Lively, like an orange',
      'Bright, like lemon or berries',
    ],
  },
  {
    id: 'sweetness',
    name: 'Sweetness',
    ends: ['Dry', 'Sweet'],
    words: [
      'Dry, little sweetness',
      'Light, like a plain biscuit',
      'Clear, like caramel',
      'Strong, like honey or ripe fruit',
    ],
  },
  {
    id: 'body',
    name: 'Body',
    ends: ['Light', 'Heavy'],
    words: [
      'Light, like tea',
      'Smooth, like thin milk',
      'Round, like full milk',
      'Thick, like cream',
    ],
  },
  {
    id: 'bitterness',
    name: 'Bitterness',
    ends: ['Soft', 'Strong'],
    words: [
      'Hardly any',
      'Mild, like milk chocolate',
      'Firm, like dark chocolate',
      'Strong, like cocoa powder',
    ],
  },
];

const clamp = (v: number) => Math.min(4, Math.max(1, v));

export interface TastingGuide {
  expect: string[];
  /** Set when the method's usual roasts do not include this one. */
  unusual: string | null;
  feel: { id: AttributeId; name: string; ends: [string, string]; value: number; word: string }[];
  steps: [string, string][];
  normal: Sign[];
  faults: Sign[];
  fix: Record<Problem, string>;
}

export const DEFAULT_CUP = { method: 'pour-over', roast: 'medium', type: 'any' } as const;

export const roastOf = (id: string | undefined): Shift =>
  ROASTS.find((r) => r.id === id) ?? ROASTS.find((r) => r.id === DEFAULT_CUP.roast)!;
export const typeOf = (id: string | undefined): CoffeeType =>
  COFFEE_TYPES.find((t) => t.id === id) ?? COFFEE_TYPES[0]!;
export const methodOf = (id: string | undefined) =>
  brewMethod(id) ?? brewMethod(DEFAULT_CUP.method)!;

/** The guide for one cup. Unknown ids fall back to the default cup. */
export function tastingGuide(methodId: string, roastId: string, typeId: string): TastingGuide {
  const brew = methodOf(methodId);
  const method = METHODS[brew.id];
  const roast = roastOf(roastId);
  const type = typeOf(typeId);
  return {
    expect: [method.expect, roast.line, type.line].filter(Boolean),
    unusual: brew.roasts.includes(roast.id) ? null : `This is a less usual pairing. ${brew.why}`,
    feel: FEEL.map(({ id, name, ends, words }) => {
      const value = clamp(method.feel[id] + (roast.shift[id] ?? 0) + (type.shift[id] ?? 0));
      return { id, name, ends, value, word: words[Math.round(value) - 1]! };
    }),
    steps: method.steps,
    normal: [...method.normal, ...roast.normal, ...type.normal],
    faults: [...method.faults, ...roast.faults, ...type.faults, ALWAYS_WRONG],
    fix: method.fix,
  };
}

/** The cup to open the guide with for one bean, from what its roaster says about it. */
export function cupForBean(bean: {
  name: string;
  notes: string | null;
  roast: string | null;
  process: string | null;
  varieties: string[];
  brewMethods: string[];
}): { method?: string; roast?: string; type?: string } {
  const text = `${bean.name} ${bean.notes ?? ''}`.toLowerCase();
  const robusta = bean.varieties.includes('Robusta') || bean.name.toLowerCase().includes('robusta');
  const type = text.includes('chicory')
    ? 'chicory'
    : robusta
      ? 'robusta'
      : ['washed', 'natural', 'honey', 'monsooned'].includes(bean.process ?? '')
        ? bean.process!
        : /anaerobic|carbonic|experimental/.test(bean.process ?? '')
          ? 'fermented'
          : undefined;
  const method = BREW_METHODS.find((m) => bean.brewMethods.includes(m.id))?.id;
  const roast = ROASTS.find((r) => r.id === bean.roast)?.id;
  return {
    ...(method ? { method } : {}),
    ...(roast ? { roast } : {}),
    ...(type ? { type } : {}),
  };
}
