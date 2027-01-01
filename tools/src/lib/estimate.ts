import type { BeanEntry, FamilyWeights, Taxonomy } from '../../../packages/schema/types.ts';
import { countryName } from './validate.ts';

/** Likely flavour families of a bean, and what they were estimated from. */
export interface FlavorEstimate {
  /** Strongest first. Strength is 1 to 3, like the number of notes in a family. */
  families: Array<{ id: string; strength: number }>;
  /** Plain phrases such as 'its natural process', in the order the rules were applied. */
  basis: string[];
}

const MAX_FAMILIES = 4;
const MAX_STRENGTH = 3;

/** Lower case, no accents, words separated by single spaces, padded for whole-word search. */
const words = (text: string) =>
  ` ${text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()} `;

const joinList = (items: string[]) =>
  items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

/**
 * Estimates the flavour families of a bean whose roaster lists no tasting
 * notes, from data/taxonomy/flavor-estimates.yaml. Returns null when the bean
 * has notes of its own or when no rule applies. Deterministic.
 */
export function estimateFamilies(
  bean: BeanEntry,
  roasterCountry: string,
  taxonomy: Taxonomy,
): FlavorEstimate | null {
  if (bean.flavor_notes?.length) return null;
  const rules = taxonomy.flavorEstimates;
  const applied: Array<{ weights: FamilyWeights; basis: string }> = [];
  const apply = (weights: FamilyWeights | undefined, basis: string) => {
    if (weights) applied.push({ weights, basis });
  };

  const grown = [...new Set((bean.origins ?? []).map((o) => o.country))].filter(
    (c) => rules.origins[c],
  );
  if (grown.length) {
    const merged: FamilyWeights = {};
    for (const c of grown) {
      for (const [f, w] of Object.entries(rules.origins[c]!)) merged[f] = (merged[f] ?? 0) + w;
    }
    const names = joinList(grown.map((c) => countryName(c) ?? c));
    apply(merged, `its ${grown.length > 1 ? 'origins' : 'origin'} (${names})`);
  } else if (!bean.origins?.length && rules.origins[roasterCountry]) {
    apply(
      rules.origins[roasterCountry],
      `its roaster’s country (${countryName(roasterCountry) ?? roasterCountry})`,
    );
  }

  if (bean.process) {
    const name = taxonomy.processes.find((p) => p.id === bean.process)?.name ?? bean.process;
    apply(rules.processes[bean.process], `its ${name.toLowerCase()} process`);
  }
  if (bean.roast_level) {
    const name = taxonomy.roastLevels.find((r) => r.id === bean.roast_level)?.name;
    apply(
      rules.roast_levels[bean.roast_level],
      `its ${(name ?? bean.roast_level).toLowerCase()} roast`,
    );
  }
  const varieties = (bean.varieties ?? []).filter((v) => rules.varieties[v]);
  if (varieties.length) {
    const merged: FamilyWeights = {};
    for (const v of varieties) {
      for (const [f, w] of Object.entries(rules.varieties[v]!)) merged[f] = (merged[f] ?? 0) + w;
    }
    const names = varieties.map((v) => taxonomy.varieties.find((x) => x.id === v)?.name ?? v);
    apply(merged, `its ${varieties.length > 1 ? 'varieties' : 'variety'} (${joinList(names)})`);
  }

  // Drop phrases that say nothing about flavour, and words that only repeat
  // the process or a variety already counted above.
  const strip = (text: string) =>
    (rules.ignore ?? []).reduce((t, phrase) => t.replaceAll(words(phrase), ' '), words(text));
  const name = strip(bean.name);
  const description = strip(bean.roaster_notes ?? '');
  const recorded = words(
    [
      taxonomy.processes.find((p) => p.id === bean.process)?.name ?? '',
      ...varieties.map((v) => taxonomy.varieties.find((x) => x.id === v)?.name ?? v),
    ].join(' '),
  );
  for (const group of rules.words) {
    // "Geisha" in the name of a Gesha-variety coffee says nothing new.
    if (group.words.some((w) => recorded.includes(words(w)))) continue;
    const found = (text: string) => group.words.find((w) => text.includes(words(w)));
    const inName = found(name);
    const inDescription = inName ? undefined : found(description);
    if (inName) apply(group.families, `“${inName}” in its name`);
    else if (inDescription)
      apply(group.families, `“${inDescription}” in the roaster’s description`);
  }

  const order = taxonomy.flavorWheel.map((f) => f.id);
  const score = new Map<string, number>();
  for (const { weights } of applied) {
    for (const [f, w] of Object.entries(weights)) score.set(f, (score.get(f) ?? 0) + w);
  }
  const families = [...score]
    .filter(([, s]) => s >= 1)
    .sort((a, b) => b[1] - a[1] || order.indexOf(a[0]) - order.indexOf(b[0]))
    .slice(0, MAX_FAMILIES)
    .map(([id, s]) => ({ id, strength: Math.min(MAX_STRENGTH, s) }));
  if (!families.length) return null;
  // Only mention what moved a family that was kept.
  const kept = new Set(families.map((f) => f.id));
  const basis = applied
    .filter(({ weights }) => Object.keys(weights).some((f) => kept.has(f)))
    .map((a) => a.basis);
  return { families, basis };
}
