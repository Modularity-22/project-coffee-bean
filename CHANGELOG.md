# Changelog

All notable changes to this project are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Code follows
[Semantic Versioning](https://semver.org); dataset releases are tagged by date (`data-YYYY.MM.DD`).

## [Unreleased]

### Added

- Coffee shop menus: the coffee drinks of 7 chains (166 drinks), read only from each business's own
  website or menu images: Blue Tokai, Café Coffee Day, Tim Hortons, Roastery Coffee House, Kenangan
  Coffee, Matteo Coffea and a selection from Barista. A menu belongs to a brand
  (`data/shops/menus/<brand>.yaml`) or to one shop, records each drink's type, what is in it and the
  flavours the menu names, and never prices. New tables `shop_menu_item`,
  `shop_menu_item_flavor_note` and `shop_menu_item_bean`, the view `shop_menu_item_flavor_family`,
  graph nodes `ShopMenuItem`, and drink types `frappe`, `iced-cappuccino` and `iced-mocha`
  ([ADR 0008](docs/adr/0008-coffee-shop-menus.md)).
- App: shop and chain pages show the chain's coffee menu, grouped by kind of drink, with where and
  when it was read.

- Coffee shops in Bengaluru: 550 shops in Bengaluru Urban, Bengaluru North and Bengaluru South. 124
  come from Café Coffee Day's, Third Wave Coffee's and Barista's own outlet lists, 26 from published
  guides and 400 from open maps only. 33 new brands, 9 of them linked to roasters in the database.
- Delhi NCR: the chains' outlet lists were read again on 2027-01-01. One new Third Wave Coffee, and
  five outlets (three Barista, two Third Wave) marked closed.
- Data: 105 more roasters from India (2027-01-01).

- Flavour estimates for the 67 beans whose roasters list no tasting notes, from their origin,
  process, roast, variety and the words in their name. The rules are in
  `data/taxonomy/flavor-estimates.yaml`; results go in the new tables `bean_flavor_estimate` and
  `bean_flavor_estimate_basis` and the graph edge `LIKELY_IN_FAMILY`, apart from published notes.
  The app draws them lighter and says what they were based on.

- Coffee shop directory: 657 shops in Delhi NCR (`data/shops/`), each with its sources and how sure we
  are of it. 386 are confirmed by the business or a published guide; 271 come from open maps only and
  say so. New tables `district`, `shop_brand`, `coffee_shop` and `coffee_shop_source`, and new graph
  nodes `CoffeeShop`, `ShopBrand` and `District`.
- App: a Shops tab with search and filters by city and confirmed shops. A chain is listed once and
  opens a page with all its locations. Each shop has a page with its address, sources and nearby
  shops, and shops also appear on roaster pages, in search and on Discover.
- Caarabi and Roastery Coffee House are now recorded as running cafes. Kaffa Cerrado and Rossette
  Coffee Lab went from "no cafes" to "not known".
- Issue form for adding, confirming or correcting a coffee shop.
- Relational schema for companies, beans, origins, varieties, flavour notes, cafes and menu items.
- Data validator, including the rule that keeps instant coffee out.
- Builders for PostgreSQL, SQLite and the knowledge graph (Cypher, CSV, Turtle, JSON-LD).
- Flavour, drink, process, roast and variety taxonomies.
- First batch of 14 roasters, checked against their own websites on 2026-11-15.
- Scraper (`npm run scrape`) that drafts company files from Shopify and WooCommerce shop feeds,
  with a company list for India.
- India: 28 companies checked by hand and 13 scraped drafts.
- `has_cafes` may be left out when it is not known.
- Strict flavour vocabulary: tasting notes must be terms of the SCA/WCR Coffee Taster's Flavor
  Wheel, with an alias list for roasters' own words; sweetness, acidity, body and bitterness on
  a 1–4 scale, recorded only as published. Applies to beans and cafe drinks.
- Uniform flavour profile on every bean and drink page: a radar of the nine flavour-wheel
  families (counted from the roaster's notes), four attribute meters, and roast, "have it" and
  "brew with", with missing values shown as missing. Database views `bean_flavor_family` and
  `menu_item_flavor_family` hold the same counts.
- All tasting notes re-read with one method: process sentences skipped, adjectives dropped,
  plurals and British spellings understood. Numeric ratings on any scale convert to 1–4.
- Blue Tokai: 16 beans with their published ratings.
- Interface polish following the unslop review method by Damir Sokolovsky (github.com/heydamir/unslop):
  sentence-case labels, weights 400–600, one accent, one icon set, sized corners instead of pills,
  and secondary-style external links.
- The scraper reads robots.txt (RFC 9309: agent groups, Allow and Disallow, `*` and `$`, longest
  match) and skips anything a site closes to crawlers. Its user agent links to this repository.
- CI checks that the app's bundled database matches the data, and lints and type-checks the app.
- README rewritten as the project page: aims, current coverage, roadmap and ways to help.
- The app's web version is published to GitHub Pages on every change to the app or its data. A
  small service worker supplies the cross-origin isolation that the in-browser database needs,
  since Pages cannot set response headers.
- Fixed: on the web, opening a link to the app in a tab that already showed it could say "already
  open in another browser tab". "Try again" on that message now works too.
- The app moves to Expo 58.1. New Expo releases are checked monthly and no longer fail pull requests.
- Start-up animation with the logo (native splash, then an animated intro while the catalogue
  opens), a redesigned home page (logo hero, bean of the day, flavour families, learn-to-taste
  card), a branded header and a new tab bar. The app icon now uses the logo mark.
- Fixed: the web build could overwrite its open database ("no such table", "Error finalizing
  statement"). A second browser tab now shows a clear message instead of a blank page.
- Expo (React Native) app: Discover home with search, browsing by flavour family, country and
  origin; filters for roasters and beans; similar beans; offline.
- Project governance, contribution guide, issue and pull request templates, CI.

### Changed

- Coffee shops around Bengaluru's airport, Devanahalli and Bidadi are filed under the city Bengaluru,
  with the place in their area, instead of under the names of nearby villages.
- App: coffee shop headings and counts no longer say "Delhi NCR", and search understands "Bangalore"
  and "BLR".
- App: the flavour families chart is now a wheel of nine fixed slices instead of a radar, so a coffee
  with notes in only a few families no longer looks like a broken line.

### Removed

- App: the notices and "Unverified" badges saying that data was collected automatically.

### Security

- App: the dependencies no longer include versions of `css-select`, `css-what`, `domutils` and
  `minimatch` with known vulnerabilities. None of them was part of the built app.
