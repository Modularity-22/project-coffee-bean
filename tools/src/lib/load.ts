import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import type {
  CompanyFile,
  Dataset,
  ShopBrand,
  ShopFile,
  ShopMenuFile,
  Taxonomy,
} from '../../../packages/schema/types.ts';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
export const DATA_DIR = join(ROOT, 'data');
export const DIST_DIR = join(ROOT, 'dist');

function readYaml<T>(path: string): T {
  return parse(readFileSync(path, 'utf8')) as T;
}

export function loadTaxonomy(dataDir = DATA_DIR): Taxonomy {
  const dir = join(dataDir, 'taxonomy');
  return {
    flavorWheel: readYaml(join(dir, 'flavor-wheel.yaml')),
    flavorAliases: readYaml(join(dir, 'flavor-aliases.yaml')),
    sensory: readYaml(join(dir, 'sensory-attributes.yaml')),
    drinkTypes: readYaml(join(dir, 'drink-types.yaml')),
    processes: readYaml(join(dir, 'processes.yaml')),
    roastLevels: readYaml(join(dir, 'roast-levels.yaml')),
    varieties: readYaml(join(dir, 'varieties.yaml')),
    flavorEstimates: readYaml(join(dir, 'flavor-estimates.yaml')),
  };
}

/** Every .yaml file under `dir`, as paths relative to it with '/' separators, sorted. */
function yamlFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile() && e.name.endsWith('.yaml'))
    .map((e) => relative(dir, join(e.parentPath, e.name)).split(sep).join('/'))
    .sort();
}

/** data/shops/menus: a brand's menu at the top, one shop's in <country>/<district>/. */
export function loadMenus(dataDir = DATA_DIR): Dataset['shopMenus'] {
  const dir = join(dataDir, 'shops', 'menus');
  return yamlFiles(dir).map((file) => {
    const key = file.replace(/\.yaml$/, '');
    return {
      ...(key.includes('/') ? { shop: key } : { brand: key }),
      file: `menus/${file}`,
      data: readYaml<ShopMenuFile>(join(dir, file)),
    };
  });
}

/** data/shops/brands.yaml, every data/shops/<country>/<district>.yaml and the menus. */
export function loadShops(
  dataDir = DATA_DIR,
): Pick<Dataset, 'shopBrands' | 'shopFiles' | 'shopMenus'> {
  const dir = join(dataDir, 'shops');
  // Country folders are two-letter codes; data/shops/menus is not one.
  const countries = readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && /^[a-z]{2}$/.test(e.name))
    .map((e) => e.name)
    .sort();
  return {
    shopBrands: readYaml<ShopBrand[]>(join(dir, 'brands.yaml')),
    shopFiles: countries.flatMap((country) =>
      readdirSync(join(dir, country))
        .filter((f) => f.endsWith('.yaml'))
        .sort()
        .map((f) => ({
          id: `${country}/${f.replace(/\.yaml$/, '')}`,
          file: `${country}/${f}`,
          data: readYaml<ShopFile>(join(dir, country, f)),
        })),
    ),
    shopMenus: loadMenus(dataDir),
  };
}

export function loadDataset(dataDir = DATA_DIR): Dataset {
  const companiesDir = join(dataDir, 'companies');
  const files = readdirSync(companiesDir)
    .filter((f) => f.endsWith('.yaml'))
    .sort();
  return {
    taxonomy: loadTaxonomy(dataDir),
    companies: files.map((file) => ({
      file,
      data: readYaml<CompanyFile>(join(companiesDir, file)),
    })),
    ...loadShops(dataDir),
  };
}
