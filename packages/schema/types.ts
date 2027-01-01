// Shapes of the YAML files under data/. Kept in step with company.schema.json.

export interface SourceRef {
  url: string;
  retrieved: string;
  note?: string;
}

export interface BeanOrigin {
  country: string;
  region?: string;
  producer?: string;
  percent?: number;
}

export interface BeanEntry {
  id: string;
  name: string;
  forms: Array<'whole_bean' | 'ground'>;
  roast_level?: string;
  process?: string;
  blend?: boolean;
  decaf?: boolean;
  origins?: BeanOrigin[];
  varieties?: string[];
  altitude_m?: { min?: number; max?: number };
  /** Ids from data/taxonomy/flavor-wheel.yaml. */
  flavor_notes?: string[];
  roaster_notes?: string;
  profile?: SensoryProfile;
  serve?: 'black' | 'milk' | 'either';
  /** Drink type ids the roaster recommends. */
  brew_methods?: string[];
  url: string;
  availability?: 'current' | 'seasonal' | 'discontinued';
  retrieved: string;
}

export interface CafeEntry {
  id: string;
  name: string;
  city: string;
  country: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  url?: string;
}

export interface MenuEntry {
  id: string;
  drink: string;
  name: string;
  cafe?: string;
  notes?: string;
  flavor_notes?: string[];
  profile?: SensoryProfile;
  beans?: string[];
  source: string;
  retrieved: string;
}

export interface CompanyFile {
  id: string;
  name: string;
  country: string;
  city?: string;
  founded?: number;
  website: string;
  description?: string;
  /** Leave out when it is not known whether the company runs cafes. */
  has_cafes?: boolean;
  cafe_count_approx?: number;
  status?: 'active' | 'closed';
  verified?: boolean;
  sources: SourceRef[];
  beans: BeanEntry[];
  cafes?: CafeEntry[];
  menu?: MenuEntry[];
}

/** An entry in data/shops/brands.yaml. */
export interface ShopBrand {
  id: string;
  name: string;
  /** Company id, when the brand's beans are in data/companies. */
  company?: string;
  /** The brand's own list of outlets, when it was read. */
  outlets_url?: string;
}

export interface ShopEntry {
  id: string;
  name: string;
  brand?: string;
  /** '<company>/<cafe>' when a company file already lists this place. */
  cafe?: string;
  area?: string;
  city: string;
  address?: string;
  postcode?: string;
  latitude?: number;
  longitude?: number;
  url?: string;
  status?: 'open' | 'temporarily-closed' | 'closed';
  evidence: 'official' | 'guide' | 'map';
  /** Page URLs, osm:node/123 or overture:<id>. */
  sources: string[];
  retrieved: string;
}

/** data/shops/<country>/<district>.yaml. Kept in step with shops.schema.json. */
export interface ShopFile {
  district: string;
  state: string;
  country: string;
  shops: ShopEntry[];
}

/** A coffee drink on a shop menu. */
export interface ShopMenuDrink {
  id: string;
  /** As the menu writes it. */
  name: string;
  /** Id from data/taxonomy/drink-types.yaml. */
  drink: string;
  /** What is in it, as the menu states it. */
  notes?: string;
  /** Flavours the menu names; flavour-wheel ids. */
  flavor_notes?: string[];
  /** Bean ids from the brand's company file, when the menu names the bean. */
  beans?: string[];
}

/** One menu page or PDF and the drinks read from it. */
export interface ShopMenuPage {
  url: string;
  retrieved: string;
  note?: string;
  drinks: ShopMenuDrink[];
}

/** data/shops/menus/**.yaml. Kept in step with menu.schema.json. */
export interface ShopMenuFile {
  pages: ShopMenuPage[];
}

/** 1 low, 2 medium, 3 medium-high, 4 high; only as published. */
export interface SensoryProfile {
  sweetness?: number;
  acidity?: number;
  body?: number;
  bitterness?: number;
}

export interface WheelNode {
  id: string;
  name: string;
  children?: WheelNode[];
}

export interface SensoryScale {
  attributes: Array<{ id: string; name: string; description: string }>;
  scale: Array<{ value: number; name: string }>;
  scale_words: Record<string, number>;
}

/** Flavour family id (tier 1 of the wheel) -> weight. */
export type FamilyWeights = Record<string, number>;

/** data/taxonomy/flavor-estimates.yaml */
export interface FlavorEstimateRules {
  roast_levels: Record<string, FamilyWeights>;
  processes: Record<string, FamilyWeights>;
  /** By ISO country code. */
  origins: Record<string, FamilyWeights>;
  varieties: Record<string, FamilyWeights>;
  words: Array<{ words: string[]; families: FamilyWeights }>;
  /** Phrases removed before words are looked for, such as 'extra bold' (a size grade). */
  ignore?: string[];
}

export interface Taxonomy {
  flavorWheel: WheelNode[];
  /** Roaster word -> wheel id, or null for words that are not flavours. */
  flavorAliases: Record<string, string | null>;
  sensory: SensoryScale;
  drinkTypes: Array<{ id: string; name: string; category: string; description?: string }>;
  processes: Array<{ id: string; name: string; description?: string }>;
  roastLevels: Array<{ id: string; name: string; sort_order: number }>;
  varieties: Array<{ id: string; name: string; species: string }>;
  flavorEstimates: FlavorEstimateRules;
}

export interface Dataset {
  taxonomy: Taxonomy;
  companies: Array<{ file: string; data: CompanyFile }>;
  shopBrands: ShopBrand[];
  /** `id` is the district id, '<country>/<district>', taken from the path. */
  shopFiles: Array<{ id: string; file: string; data: ShopFile }>;
  /**
   * Menus, from the path: data/shops/menus/<brand>.yaml is a brand's menu and
   * data/shops/menus/<country>/<district>/<shop>.yaml one shop's.
   */
  shopMenus: Array<{ brand?: string; shop?: string; file: string; data: ShopMenuFile }>;
}
