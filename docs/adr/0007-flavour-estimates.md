# ADR 0007: Estimate flavour families for beans without tasting notes

Date: 2027-01-01 · Status: accepted

## Context

67 of the 225 beans have no tasting notes, because their roasters publish none. Their flavour
profile was an empty chart. People still want an idea of how such a coffee might taste, and most of
these beans have other facts that hint at it: where the coffee was grown, how it was processed, how
dark it was roasted, its variety, and words in its name such as "Whiskey Barrel" or "Pineapple".

Until now every value in the flavour profile was published by a roaster or counted from what it
published. An estimate is a different kind of thing, and must not be mistaken for the roaster's
description, by people or by anyone using the data.

## Decision

- Estimates are made at the family level only (the nine families of the flavour wheel), never as
  individual tasting notes. They have a strength of 1 to 3, like the note counts.
- The rules are data, in `data/taxonomy/flavor-estimates.yaml`: weights per roast level, process,
  country of origin, variety, and whole words in the bean's name or the roaster's description. The
  build adds the weights up per family, caps them at 3 and keeps the four strongest families.
- Only beans with no tasting notes are estimated. A roaster's own notes always win.
- Estimates live in their own tables, `bean_flavor_estimate` and `bean_flavor_estimate_basis`, and
  as `LIKELY_IN_FAMILY` edges in the graph. `bean_flavor_note` and the `bean_flavor_family` view are
  unchanged and still hold only what roasters published.
- The build also records, in plain words, what each estimate was based on ("its origin (Ethiopia)",
  "its natural process"). The app draws estimated families lighter and dashed, and its caption names
  that basis.
- Company files never get tasting notes that the roaster did not publish.

## Consequences

- Every bean now has a flavour profile to look at, and the app says how it was arrived at.
- The rules are broad tendencies (Ethiopian coffees tend to be floral and fruity, dark roasts
  roasted). They will be wrong for some coffees. Anyone can improve them by editing one file, and
  tests check that the rules only refer to known ids.
- Browsing by flavour, similar beans and the family counts on the Discover tab still use published
  notes only, so estimates never change what the data says roasters published.
- If a roaster publishes notes later, its estimate disappears on the next build.
