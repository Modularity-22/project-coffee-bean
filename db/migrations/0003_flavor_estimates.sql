-- Estimated flavour families for beans whose roaster lists no tasting notes.
-- Filled by the build from data/taxonomy/flavor-estimates.yaml and never
-- entered by hand. Kept apart from bean_flavor_note, which holds only what
-- roasters published. See docs/adr/0007-flavour-estimates.md.

CREATE TABLE bean_flavor_estimate (
  bean_id   TEXT NOT NULL REFERENCES bean (id),
  family_id TEXT NOT NULL REFERENCES flavor_note (id),  -- a family: a tier 1 term of the wheel
  strength  INTEGER NOT NULL CHECK (strength BETWEEN 1 AND 3),
  PRIMARY KEY (bean_id, family_id)
);

-- What an estimate was based on, in order, e.g. 'its natural process'.
CREATE TABLE bean_flavor_estimate_basis (
  bean_id  TEXT NOT NULL REFERENCES bean (id),
  position INTEGER NOT NULL,
  basis    TEXT NOT NULL,
  PRIMARY KEY (bean_id, position)
);
