# Knowledge graph

`npm run build:graph` writes the graph to `dist/graph/` in four formats:

| File                     | Use                                                          |
| ------------------------ | ------------------------------------------------------------ |
| `graph.cypher`           | Run in Neo4j (Browser or `cypher-shell`) to create the graph |
| `nodes.csv`, `edges.csv` | Any other graph tool, or spreadsheets                        |
| `graph.ttl`              | RDF Turtle                                                   |
| `graph.jsonld`           | RDF as JSON-LD                                               |

## Node types

`Company`, `Bean`, `Origin`, `Country`, `Variety`, `Process`, `RoastLevel`, `FlavorNote`, `Cafe`,
`DrinkType`, `MenuItem`, `CoffeeShop`, `ShopBrand`, `District`, `ShopMenuItem`. Every node has an
`id` (the same slug as in the relational database) and usually a `name`. Bean and MenuItem nodes
carry `sweetness`, `acidity`, `body` and `bitterness` (1–4) when published. FlavorNote nodes are the
flavour-wheel terms, with a `tier`. ShopMenuItem nodes are drinks on a coffee shop's menu, with
`notes`, `position`, `source_url` and `retrieved_on`.

## Relationships

| Relationship       | From → To                              | Properties                                              |
| ------------------ | -------------------------------------- | ------------------------------------------------------- |
| `ROASTS`           | Company → Bean                         |                                                         |
| `SOURCED_FROM`     | Bean → Origin                          | `percent` (blends, when published)                      |
| `LOCATED_IN`       | Company, Origin, Cafe → Country        |                                                         |
| `HAS_VARIETY`      | Bean → Variety                         |                                                         |
| `PROCESSED_BY`     | Bean → Process                         |                                                         |
| `ROASTED_TO`       | Bean → RoastLevel                      |                                                         |
| `HAS_NOTE`         | Bean → FlavorNote                      | `position` (order the roaster lists it)                 |
| `LIKELY_IN_FAMILY` | Bean → FlavorNote (a family)           | `strength` 1–3; estimated, only for beans without notes |
| `SUBNOTE_OF`       | FlavorNote → FlavorNote                | term to its broader term on the flavour wheel           |
| `OPERATES`         | Company → Cafe                         |                                                         |
| `SERVES`           | Company or Cafe → MenuItem             |                                                         |
| `IS_A`             | MenuItem → DrinkType                   |                                                         |
| `USES_BEAN`        | MenuItem → Bean                        | only when the company publishes it                      |
| `BREWED_AS`        | Bean → DrinkType                       | brew methods the roaster recommends                     |
| `HAS_NOTE`         | MenuItem → FlavorNote                  | `position`                                              |
| `LOCATED_IN`       | CoffeeShop → District → Country        |                                                         |
| `HAS_OUTLET`       | ShopBrand → CoffeeShop                 |                                                         |
| `OWNS_BRAND`       | Company → ShopBrand                    |                                                         |
| `SAME_PLACE_AS`    | CoffeeShop → Cafe                      | the shop is also listed in a company file               |
| `SERVES`           | ShopBrand or CoffeeShop → ShopMenuItem | a brand's menu, or one shop's own                       |
| `IS_A`             | ShopMenuItem → DrinkType               |                                                         |
| `HAS_NOTE`         | ShopMenuItem → FlavorNote              | `position`; flavours the menu names                     |
| `USES_BEAN`        | ShopMenuItem → Bean                    | only when the menu names the bean                       |

## Example Cypher

Beans that share at least two flavour notes with a given bean:

```cypher
MATCH (b:Bean {id: 'the-barn/inku'})-[:HAS_NOTE]->(n)<-[:HAS_NOTE]-(other:Bean)
WITH other, count(n) AS shared, collect(n.name) AS notes
WHERE shared >= 2
RETURN other.name, shared, notes ORDER BY shared DESC;
```

Roasters with cafes in a country, and what they roast:

```cypher
MATCH (c:Company)-[:OPERATES]->(:Cafe)-[:LOCATED_IN]->(:Country {id: 'AE'})
MATCH (c)-[:ROASTS]->(b:Bean)
RETURN DISTINCT c.name, collect(DISTINCT b.name);
```

Coffee shops in a district that belong to a roaster in the database, and what it roasts:

```cypher
MATCH (c:Company)-[:OWNS_BRAND]->(:ShopBrand)-[:HAS_OUTLET]->(s:CoffeeShop)-[:LOCATED_IN]->(:District {id: 'in/gurugram'})
MATCH (c)-[:ROASTS]->(b:Bean)
RETURN c.name, collect(DISTINCT s.area) AS areas, collect(DISTINCT b.name) AS beans;
```

Coffee shops in a district whose menu has a cold brew:

```cypher
MATCH (b:ShopBrand)-[:HAS_OUTLET]->(s:CoffeeShop)-[:LOCATED_IN]->(:District {id: 'in/bengaluru-urban'})
MATCH (b)-[:SERVES]->(m:ShopMenuItem)-[:IS_A]->(:DrinkType {id: 'cold-brew'})
RETURN b.name, collect(DISTINCT m.name) AS drinks, count(DISTINCT s) AS shops;
```

## RDF

- Vocabulary prefix `pcb:` = `https://projectcoffeebean.org/ontology#`; node IRIs look like
  `https://projectcoffeebean.org/id/bean/the-barn/inku`. These IRIs are identifiers. Nothing is
  served at those addresses yet, and the namespace should be confirmed once the project has a domain.
- Classes are the node types above (`pcb:Bean`); relationships become camel-case predicates
  (`pcb:hasNote`); names use `schema:name`.
- RDF triples cannot carry relationship properties, so `percent` and `position` are only in the
  Cypher and CSV exports.
