import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import type {
  CompanyFile,
  Dataset,
  ShopBrand,
  ShopFile,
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

/** data/shops/brands.yaml and every data/shops/<country>/<district>.yaml. */
export function loadShops(dataDir = DATA_DIR): Pick<Dataset, 'shopBrands' | 'shopFiles'> {
  const dir = join(dataDir, 'shops');
  const countries = readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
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
