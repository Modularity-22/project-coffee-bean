# Data model

The YAML files in `data/` are the source of truth. The relational database and the knowledge graph
are both generated from them and always describe the same facts.

## Company file reference (`data/companies/<id>.yaml`)

| Field                            | Required           | Meaning                                                                                                                |
| -------------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `id`                             | yes                | Permanent slug, same as the file name                                                                                  |
| `name`, `website`                | yes                | As the company writes them                                                                                             |
| `country`                        | yes                | ISO 3166-1 alpha-2 code of the company's home country. Quote `'NO'` (YAML reads bare `NO` as false)                    |
| `city`, `founded`, `description` | no                 | Only when a source states them                                                                                         |
| `has_cafes`                      | no                 | Whether the company runs its own cafes. Leave out when not known                                                       |
| `cafe_count_approx`              | no                 | Number of cafes the company reports                                                                                    |
| `verified`                       | no                 | `true` when a person checked the entry against its sources. Scraped drafts are `false`                                 |
| `sources[]`                      | yes                | `url`, `retrieved` (date read), optional `note`                                                                        |
| `beans[]`                        | yes (may be empty) | See below                                                                                                              |
| `cafes[]`                        | no                 | `id`, `name`, `city`, `country`, optional `address`, `latitude`, `longitude`, `url`                                    |
| `menu[]`                         | no                 | `id`, `drink` (id from `drink-types.yaml`), `name`, optional `cafe`, `notes`, `beans[]`, plus `source` and `retrieved` |

Bean fields: `id`, `name`, `forms` (`whole_bean`, `ground`), `url`, `retrieved` are required.
Optional: `roast_level`, `process`, `blend`, `decaf`, `origins[]` (`country`, `region`, `producer`,
`percent`), `varieties[]`, `altitude_m` (`min`, `max`), `flavor_notes[]` (flavour-wheel ids only),
`roaster_notes`, `serve` (`black`, `milk`, `either`), `brew_methods[]` (drink type ids),
`profile` (`sweetness`, `acidity`, `body`, `bitterness`, each 1–4, only when the roaster publishes
numbers), `availability` (`current`, `seasonal`, `discontinued`).

Leave `menu[].beans` out when the company does not publish which bean a drink uses. The database
then records `beans_known = false`, which is different from "uses no bean".

Menu items take the same `flavor_notes` and `profile` as beans. Ratings are columns on `bean`
and `menu_item`. `flavor_note` has `tier` (1 category, 2 group, 3 descriptor), `parent_id` and
`family_id` (the tier-1 category). See [flavour-vocabulary.md](flavour-vocabulary.md).
The views `bean_flavor_family`, `menu_item_flavor_family` and `shop_menu_item_flavor_family` give,
for each bean or drink, the number of its notes in each flavour-wheel family: the data behind the
app's flavour profile.

For beans without tasting notes, the build fills `bean_flavor_estimate` (`bean_id`, `family_id`,
`strength` 1–3) and `bean_flavor_estimate_basis` (what the estimate was based on, in order) from the
rules in `data/taxonomy/flavor-estimates.yaml`. These rows are never entered by hand and never mixed
into `bean_flavor_note`. See [flavour-vocabulary.md](flavour-vocabulary.md#beans-without-tasting-notes).

## Coffee shop file reference

`data/shops/<country>/<district>.yaml` holds the coffee shops of one district. How the entries are
collected is described in [coffee-shops.md](coffee-shops.md).

| Field                                        | Required | Meaning                                                                                                              |
| -------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------- |
| `district`, `state`, `country`               | yes      | The district this file covers. `country` matches the folder name                                                     |
| `shops[].id`                                 | yes      | Permanent slug, unique in the file                                                                                   |
| `shops[].name`, `city`                       | yes      | Name on the shop, and the city people would say it is in                                                             |
| `shops[].brand`                              | no       | Id from `data/shops/brands.yaml`, for chains and for roasters in this database                                       |
| `shops[].cafe`                               | no       | `<company>/<cafe>` when a company file already lists this place                                                      |
| `shops[].area`, `address`, `postcode`, `url` | no       | Market, mall, sector or neighbourhood; street address; the shop's own page                                           |
| `shops[].latitude`, `longitude`              | no       | Both or neither                                                                                                      |
| `shops[].status`                             | no       | `open` (default), `temporarily-closed`, `closed`                                                                     |
| `shops[].evidence`                           | yes      | `official` (own site or outlet list), `guide` (published guide) or `map` (open maps only, not confirmed)             |
| `shops[].sources[]`                          | yes      | Page URLs, `osm:node/123` (OpenStreetMap) or `overture:<id>` (Overture Maps). `official` and `guide` need a page URL |
| `shops[].retrieved`                          | yes      | Date the sources were read                                                                                           |

`data/shops/brands.yaml` lists brands: `id`, `name`, optional `company` (when its beans are in
`data/companies/`) and `outlets_url` (its own outlet list, when that was used).

## Coffee shop menu reference

`data/shops/menus/<brand>.yaml` is the menu served across a brand's shops, and
`data/shops/menus/<country>/<district>/<shop>.yaml` the menu of one shop, which replaces its brand's
there. Only coffee drinks, and only from the business's own website or published menu. Never prices.
See [ADR 0008](adr/0008-coffee-shop-menus.md).

| Field                     | Required | Meaning                                                                                              |
| ------------------------- | -------- | ---------------------------------------------------------------------------------------------------- |
| `pages[]`                 | yes      | The menu pages, PDFs or menu images the drinks were read from                                        |
| `pages[].url`             | yes      | The business's own page. Delivery, listing and menu-copying sites are rejected                       |
| `pages[].retrieved`       | yes      | Date the page was read                                                                               |
| `pages[].note`            | no       | Which outlet or section the page covers, or that it shows only a selection                           |
| `pages[].drinks[].id`     | yes      | Slug, unique in the file                                                                             |
| `drinks[].name`           | yes      | As the menu writes it                                                                                |
| `drinks[].drink`          | yes      | Id from `drink-types.yaml`                                                                           |
| `drinks[].notes`          | no       | What is in the drink, as the menu states it, in plain words. Not the menu's marketing copy           |
| `drinks[].flavor_notes[]` | no       | Flavours the menu names (a tasting note, or a flavouring such as vanilla). Flavour-wheel ids only    |
| `drinks[].beans[]`        | no       | Bean ids from the brand's company file, when the menu names the bean. Only for brands with a company |

## Relational schema

Defined in [`db/migrations/`](../db/migrations), applied in file-name order. The same SQL runs on
PostgreSQL and SQLite. Primary keys are text slugs (`blue-tokai`, `blue-tokai/kolli-berri-estate`)
so that ids stay the same across rebuilds.

```
country ◀── company ──▶ source
               │
               ├──▶ bean ──▶ roast_level, process
               │     ├──▶ bean_origin ──▶ origin ──▶ country
               │     ├──▶ bean_variety ──▶ variety
               │     ├──▶ bean_flavor_note ──▶ flavor_note (wheel term) ──▶ parent term, family
               │     ├──▶ bean_flavor_estimate ──▶ flavor_note (family), only without notes
               │     └──▶ bean_brew_method ──▶ drink_type
               ├──▶ cafe
               └──▶ menu_item ──▶ drink_type
                        ├──▶ menu_item_bean ──▶ bean
                        └──▶ menu_item_flavor_note ──▶ flavor_note

coffee_shop ──▶ district ──▶ country
     ├──▶ shop_brand ──▶ company (when the brand's beans are listed)
     ├──▶ cafe (when a company file lists the same place)
     └──▶ coffee_shop_source

shop_menu_item ──▶ shop_brand or coffee_shop, drink_type
     ├──▶ shop_menu_item_flavor_note ──▶ flavor_note
     └──▶ shop_menu_item_bean ──▶ bean (when the menu names it)
```

### Example queries

Beans with any chocolate note, and who roasts them:

```sql
SELECT c.name AS roaster, b.name AS bean, n.name AS note
  FROM bean b
  JOIN company c ON c.id = b.company_id
  JOIN bean_flavor_note bfn ON bfn.bean_id = b.id
  JOIN flavor_note n ON n.id = bfn.flavor_note_id
 WHERE n.family_id = 'nutty-cocoa'
 ORDER BY roaster, bean;
```

Cafe drinks and the beans in them, where published:

```sql
SELECT c.name AS company, m.name AS drink, b.name AS bean
  FROM menu_item m
  JOIN company c ON c.id = m.company_id
  LEFT JOIN menu_item_bean mb ON mb.menu_item_id = m.id
  LEFT JOIN bean b ON b.id = mb.bean_id;
```

Confirmed coffee shops in Gurugram, and how many beans the brand sells in this database:

```sql
SELECT s.name, s.area, s.evidence, count(b.id) AS beans
  FROM coffee_shop s
  LEFT JOIN shop_brand sb ON sb.id = s.brand_id
  LEFT JOIN bean b ON b.company_id = sb.company_id
 WHERE s.city = 'Gurugram' AND s.evidence <> 'map' AND s.status = 'open'
 GROUP BY s.id, s.name, s.area, s.evidence
 ORDER BY s.area, s.name;
```

What a shop serves: its own menu if it has one, otherwise its brand's:

```sql
SELECT m.name, d.name AS type, m.notes, m.source_url
  FROM coffee_shop s
  JOIN shop_menu_item m
    ON m.coffee_shop_id = s.id
    OR (m.brand_id = s.brand_id
        AND NOT EXISTS (SELECT 1 FROM shop_menu_item o WHERE o.coffee_shop_id = s.id))
  JOIN drink_type d ON d.id = m.drink_type_id
 WHERE s.id = 'in/delhi/blue-tokai-chhatarpur'
 ORDER BY m.position;
```

## Knowledge graph

See [ontology.md](ontology.md).

## Planned: tasting logs

Not built yet; recorded in [ADR 0003](adr/0003-tasting-logs.md) so the current model leaves room for it.
