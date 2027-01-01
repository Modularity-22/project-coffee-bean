# ADR 0008: Coffee shop menus, one per brand, from the business itself

Date: 2027-01-01 · Status: accepted

## Context

People who find a coffee shop in the directory want to know what it serves. Menus exist today only
for companies in `data/companies/` (`menu` in a company file, the `menu_item` table), and
`menu_item.company_id` is required. Most coffee shops have no company file: Café Coffee Day, Barista,
Tim Hortons and Kenangan sell no beans in this database.

The easy sources are food-delivery and listing services such as Zomato and Swiggy. Their terms do not
allow their listings or menus to be copied, and this dataset is published under the ODbL, so they
cannot be used. What remains is what each business publishes itself: a menu page, a PDF or menu
images on its own website.

Nearly every chain serves one menu at all its outlets. Reading the same menu once per outlet would
multiply the work and the data by a hundred without adding anything.

## Decision

- A menu belongs to a **brand** (`data/shops/menus/<brand>.yaml`) or, for a shop with its own menu,
  to **one shop** (`data/shops/menus/<country>/<district>/<shop>.yaml`). The path says which, as the
  district files do. A shop's own menu replaces its brand's on that shop's page.
- The file lists the **pages** it was read from, each with its `url`, `retrieved` date and an
  optional `note` (which outlet, or that the page is only a selection), and under each page its
  **drinks**. Every drink therefore carries its source and date.
- Only **coffee drinks** are recorded: `name` as the menu writes it, `drink` (a type from
  `data/taxonomy/drink-types.yaml`, which gains `frappe`, `iced-cappuccino` and `iced-mocha`) and,
  only where the menu states them, `notes` (what is in the drink, in plain words of our own, not the
  menu's marketing copy), `flavor_notes` (flavours the menu names, a tasting note or a flavouring,
  as flavour-wheel ids) and `beans` (when the menu names a bean of the brand's company). Teas, hot
  chocolate, shakes, and drinks the menu does not say contain coffee are left out.
- **No prices.** They change often and differ between cities and outlets. The schema has no field for
  them and the validator rejects anything that looks like one.
- Sources must be the business's own. The validator rejects menus whose URL is on a delivery,
  listing or menu-copying site.
- The rows go in new tables, `shop_menu_item` (with a `brand_id` or a `coffee_shop_id`, never both),
  `shop_menu_item_flavor_note` and `shop_menu_item_bean`, and the view
  `shop_menu_item_flavor_family`. In the graph they are `ShopMenuItem` nodes, `SERVES`d by a
  `ShopBrand` or a `CoffeeShop`.

The alternative was to make `menu_item.company_id` optional and add a brand column. That changes the
meaning of a table whose rows can name a company's cafes and beans, and it would need a table rebuild
in SQLite. A company's own `menu` stays as it is, for drinks tied to its cafes.

## Consequences

- One file covers every outlet of a chain, and a menu can be checked against its source in minutes.
- Many small shops publish their menu only on social media or delivery apps. They stay without a
  menu until they publish one on their own site, or someone reads it from a photo of the shop's own
  printed menu.
- Some sites list names only (Kenangan) or a selection (Barista). The page `note` says so, and the
  app shows it.
- Menus change with the seasons, and `retrieved` dates each page. Seasonal drinks are left out where
  the menu marks them as limited, or noted when the menu keeps them.
