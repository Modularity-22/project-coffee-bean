# Changelog

All notable changes to this project are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Code follows
[Semantic Versioning](https://semver.org); dataset releases are tagged by date (`data-YYYY.MM.DD`).

## [Unreleased]

### Added

- App: the Taste tab is now a tasting guide. Choose the brewing method, roast and type of coffee
  (washed, natural, honey, anaerobic, monsooned, robusta, with chicory) to see how the cup should
  feel, which notes to look for, how to taste it, what is normal and what should not be there. Four
  charts: the feel of the cup, the flavour families roasters list for such beans, what stands out as
  it cools, and a map for fixing a sour, bitter, weak or too strong cup. Beans and brewing methods
  link to it. Sources are in [docs/tasting-guide.md](docs/tasting-guide.md).

- App: a Brew tab with ten brewing methods (espresso, pour-over, French press, AeroPress, moka pot,
  South Indian filter, cold brew, drip machine, Turkish coffee and siphon), each with its own
  illustration and a starting recipe. A method's page lists the beans their roasters recommend for
  it, then others whose roast level generally suits it, labelled as a general guide.

- The web app can be installed like an app, on phones (Add to Home Screen, or Install on Android)
  and on desktops, and opens offline once visited. It has a web app manifest and icons, and its
  service worker keeps a copy of each build.
- A desktop layout for windows 1024 px and wider: a sidebar instead of the tab bar, a centred
  column, card grids, and two-column pages for beans, roasters, shops and drinks. Phones keep their
  layout.

- Coffee shops in Bengaluru: 550 shops in Bengaluru Urban, Bengaluru North and Bengaluru South. 124
  come from Café Coffee Day's, Third Wave Coffee's and Barista's own outlet lists, 26 from published
  guides and 400 from open maps only. 33 new brands, 9 of them linked to roasters in the database.
- Delhi NCR: the chains' outlet lists were read again on 2027-01-01. One new Third Wave Coffee, and
  five outlets (three Barista, two Third Wave) marked closed.
- Data: 55 more roasters from India (2027-01-02).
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

- App: the tagline under the logo on the start-up screen.
- App: the notices and "Unverified" badges saying that data was collected automatically.

### Security

- App: the dependencies no longer include versions of `css-select`, `css-what`, `domutils` and
  `minimatch` with known vulnerabilities. None of them was part of the built app.

### Fixed

- Web: "already open in another browser tab" when the installed app and a browser tab, or two tabs,
  were open at once. The web app now loads the read-only catalogue into memory with sql.js instead
  of expo-sqlite's private file storage, so nothing is locked. It also no longer reloads itself on
  the first visit, and removes the copies earlier versions stored.
