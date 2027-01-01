# Coffee shops

`data/shops/` lists places to drink coffee, whether or not they sell their own beans. Two areas are
covered so far:

- **Delhi and the National Capital Region (NCR):** Delhi, Gurugram, Noida, Greater Noida, Ghaziabad,
  Faridabad and the outer districts. 658 shops, first read on 2026-12-17. The chains' outlet lists
  were read again on 2027-01-01.
- **Bengaluru:** the districts of Bengaluru Urban, Bengaluru North and Bengaluru South. 550 shops,
  read on 2027-01-01.

**1,208 shops in all.** 537 are confirmed: 447 by the business's own site or outlet list and 90 by a
published guide. The other 671 were found only on open maps and are marked `evidence: map`. Run
`npm run stats` for the count per district.

No list like this is ever complete. Shops open and close every week, and small ones often appear
nowhere that can be read openly.

## What counts as a coffee shop

A place people go to for coffee: specialty cafes, roastery cafes, coffee chains and traditional
coffee houses.

Left out on purpose:

- General cafes and restaurants with no sign that coffee is their focus
- Tea chains, coffee vending kiosks, brew pubs and internet cafes
- Kiosks inside private offices that the public cannot enter

## Where the entries come from

| Source                                                                                                                                                                                                                                                                                                                                                                               | Evidence   | Notes                                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | --------------------------------------------------------------------------- |
| Outlet lists of [Blue Tokai](https://stores.bluetokaicoffee.com/), [Third Wave Coffee](https://stores.thirdwavecoffeeroasters.com/), [Barista](https://stores.barista.co.in/), [Café Coffee Day](https://www.cafecoffeeday.com/store-locator) and [Costa Coffee](https://www.costacoffee.in/store-locator)                                                                           | `official` | No other shops of these brands are recorded                                 |
| Guides by [Time Out Delhi](https://www.timeout.com/delhi/restaurants/the-best-coffee-shops-in-delhi), [Outlook Traveller](https://www.outlooktraveller.com/ot-pours/7-unique-coffee-experiences-in-delhi-you-need-to-try), [District](https://www.district.in/blog/specialty-coffee-destinations-gurugram), SHEE Power and Stanza Living. Each shop links to the guides that name it | `guide`    | Address and position added from a matching map listing, where there was one |
| Guides to Bengaluru by [Time Out](https://www.timeout.com/bangalore/restaurants/best-cafes), [District](https://www.district.in/blog/speciality-coffee-places-bangalore), [Outlook Traveller](https://www.outlooktraveller.com/amp/story/destinations/india/experiences/food-and-drink/places-to-visit-in-bengaluru-for-the-best-coffee), Curly Tales, LBB and Homegrown             | `guide`    | Only their picks where coffee is the point, not bakeries or restaurants     |
| [OpenStreetMap](https://www.openstreetmap.org/copyright)                                                                                                                                                                                                                                                                                                                             | `map`      | Coffee shops edited since 2023, or also listed in Overture                  |
| [Overture Maps](https://overturemaps.org/) places, release 2026-12-16.0                                                                                                                                                                                                                                                                                                              | `map`      | Coffee listings with a confidence of 0.75 or more, or also in OpenStreetMap |

Brands such as Starbucks, Tim Hortons and Nothing Before Coffee are `map` entries because their
store finders do not allow automated reading. Their websites were not worked around.

Café Coffee Day's pages also embed a much longer list that still includes cafes that have closed
(about 250 in Karnataka, against the 424 cafes the company reported across India for FY26). Only the
outlets its store finder returns are used.

Bengaluru has no Blue Tokai or Costa Coffee shops yet. On 2027-01-01 Blue Tokai's outlet finder had a
security certificate that expired on 2026-12-24, and Costa's did not respond. Their map listings were
not used instead, because open maps keep many closed outlets. They will be added once their lists can
be read.

Zomato, Swiggy, Google Maps and similar services are never used: their terms do not allow their
listings or menus to be copied into an open database.

### How far to trust a map listing

Open maps rarely remove a closed shop. For four chains, we checked how many map listings were within
250 m of an outlet on the chain's own list:

| Map listings      |    Matched | Share |
| ----------------- | ---------: | ----: |
| Café Coffee Day   |  24 of 139 |   17% |
| Barista           |   20 of 51 |   39% |
| Third Wave Coffee |   24 of 36 |   67% |
| Costa Coffee      |   35 of 46 |   76% |
| **All four**      | 103 of 272 |   38% |

That is why a map listing alone is never called confirmed, and why weaker listings were dropped.

### Area, city and position

- `area` is the market, mall, sector or neighbourhood in the shop's name or address. When neither
  says, it is the nearest neighbourhood on the map.
- `city` is the name people use. Delhi is one file, not split into its districts.
- Bengaluru shops are filed by district using the boundaries in Overture Maps (divisions, release
  2026-12-16.0). Shops outside the three Bengaluru districts, such as in Hosur, are left out.
  All their `city` is Bengaluru, including the airport, Devanahalli and Bidadi; `area` says which.
- A chain's own coordinates were dropped when they contradicted its address. Such shops have no
  `latitude` and `longitude` until someone adds them.

## Menus

`data/shops/menus/` holds what the shops serve: the coffee drinks on a chain's menu
(`<brand>.yaml`), or on one shop's own menu (`<country>/<district>/<shop>.yaml`), which replaces its
chain's on that shop's page. Read on 2027-01-01:

| Chain                 | Drinks | Read from                                                                       |
| --------------------- | -----: | ------------------------------------------------------------------------------- |
| Roastery Coffee House |     36 | [Its cafe menu](https://roasterycoffee.co.in/menu/), published as page images   |
| Tim Hortons           |     30 | [Its India menu](https://timhortonsindia.com/menu-list)                         |
| Café Coffee Day       |     29 | [Its menu boards](https://www.cafecoffeeday.com/cafe-menu/food), as images      |
| Blue Tokai            |     25 | [Its cafe menu](https://menu.bluetokaicoffee.com/), which also names the blends |
| Kenangan Coffee       |     20 | [Its India menu](https://kenanganglobal.com/in/menu), names only                |
| Matteo Coffea         |     20 | [Its coffee page](https://www.matteocoffea.com/coffee.html), dated 2018         |
| Barista               |      6 | [Its drinks page](https://www.barista.co.in/drink-products), a selection of 15  |

Only coffee drinks are recorded: teas, hot chocolate and shakes are left out, and so is any drink the
menu does not say contains coffee. `notes` say what is in a drink in plain words, from what the menu
states. Prices are never recorded: they change often and differ between outlets.

Not read, and why:

- **Starbucks India** shows its menu only inside online ordering, behind bot protection, like its
  store finder.
- **Costa Coffee India**'s site did not respond on 2027-01-01.
- **Third Wave Coffee**, **Subko**, **ARAKU** and **The Coffee Bean & Tea Leaf** publish no cafe menu
  on their own sites (ARAKU describes its cafe menus only in general terms).

Menus from Zomato, Swiggy, magicpin, EazyDiner, Google Maps and similar services are never used: their
terms do not allow copying, and the validator rejects them. A menu must come from the business itself:
its website, a PDF it publishes, or its own menu images.

## Confirm, correct or add a shop

The most useful thing you can do is confirm a `map` entry near you.

- **No Git needed:** open a
  [Coffee shop](https://github.com/Modularity-22/project-coffee-bean/issues/new?template=coffee-shop.yml)
  issue.
- **With Git:** edit the district file. To confirm a shop, add a page that shows it is open (its own
  website is best) to `sources`, set `evidence` to `official` or `guide`, and update `retrieved`.
- **Closed for good:** set `status: closed`. Do not delete the entry, because ids are permanent.
- **Another city:** add `data/shops/<country>/<district>.yaml`. Use only sources whose licence allows
  it. Google Maps, Zomato and similar services do not allow copying their listings.

Leave out phone numbers and email addresses. Run `npm run validate` before you open the pull request.

The fields are described in [data-model.md](data-model.md#coffee-shop-file-reference), and the
reasons for this design in [ADR 0006](adr/0006-coffee-shop-directory.md).
