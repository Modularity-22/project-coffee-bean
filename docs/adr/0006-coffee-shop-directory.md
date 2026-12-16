# ADR 0006: A coffee shop directory, separate from company cafes

Date: 2026-12-17 · Status: accepted

## Context

People also want to know where to drink good coffee near them, starting with Delhi and its
surroundings (the National Capital Region). Most coffee shops do not sell their own beans, so they
have no company file, and the `cafe` table requires one.

No open source lists them all and keeps them current. Checked on 2026-12-17 against the outlet lists
of five chains, open map data was badly out of date. Overture Maps has about 200 Café Coffee Day
listings in the region where the chain's own finder shows about 40, and only 24 of 139 confident
listings were within 250 m of a real outlet.

## Decision

- Shops go in `data/shops/<country>/<district>.yaml`, one file per district, with a short brand list
  in `data/shops/brands.yaml`. They become the tables `district`, `shop_brand`, `coffee_shop` and
  `coffee_shop_source`.
- `cafe` is unchanged. It still holds a company's own venues and their menus. `coffee_shop.cafe_id`
  links the two when they are the same place, and `shop_brand.company_id` links a chain to its beans.
- Every shop records its best `evidence`: `official` (the business's own site or outlet list),
  `guide` (named in a published guide) or `map` (open maps only). The app labels `map` entries
  "Not confirmed yet".
- For a brand with an `outlets_url`, only shops on that list are recorded.
- No phone numbers or emails. On map listings of small shops they are often the owner's own. The
  validator rejects anything that looks like a phone number.

The alternative was to make `cafe.company_id` optional and add the new columns there. That would
have changed the meaning of an existing table that menus, and later tasting logs, depend on.

## Consequences

- Shops that sell no beans can be listed without inventing a company entry.
- Users see how sure we are, and unconfirmed entries are an easy first contribution.
- Two tables can describe the same place. The validator checks the link, but a contributor has to
  set it.
- Shops open and close often, so the list ages faster than the bean data. `retrieved` dates each
  entry. Re-reading the official lists automatically is possible later work.
