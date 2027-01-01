-- What coffee shops serve: the coffee drinks on a chain's menu, or on one
-- shop's own menu. Read only from the business's own website or published
-- menu. See docs/adr/0008-coffee-shop-menus.md.
--
-- menu_item is unchanged: it belongs to a company in data/companies and can
-- only point at that company's cafes. Most coffee shops have no company file,
-- so their menus live here and hang off a brand or a single shop.

CREATE TABLE shop_menu_item (
  id             TEXT PRIMARY KEY,             -- '<brand>/<drink>' or '<shop>/<drink>'
  brand_id       TEXT REFERENCES shop_brand (id),    -- served across the brand's shops
  coffee_shop_id TEXT REFERENCES coffee_shop (id),   -- served at this one shop
  drink_type_id  TEXT NOT NULL REFERENCES drink_type (id),
  name           TEXT NOT NULL,                -- as the menu writes it
  notes          TEXT,                         -- what is in it, as the menu states; never prices
  position       INTEGER NOT NULL,             -- order on the menu
  source_url     TEXT NOT NULL,                -- the business's own menu page or PDF
  source_note    TEXT,                         -- e.g. which outlet, or that it is only a selection
  retrieved_on   DATE NOT NULL,
  CHECK ((brand_id IS NULL) <> (coffee_shop_id IS NULL))
);

-- Flavours the menu names for a drink: a tasting note, or a flavouring such
-- as vanilla or hazelnut. Flavour-wheel terms only.
CREATE TABLE shop_menu_item_flavor_note (
  shop_menu_item_id TEXT NOT NULL REFERENCES shop_menu_item (id),
  flavor_note_id    TEXT NOT NULL REFERENCES flavor_note (id),
  position          INTEGER NOT NULL,
  PRIMARY KEY (shop_menu_item_id, flavor_note_id)
);

-- The bean a drink is made with, when the menu names it and the brand's
-- beans are in this database.
CREATE TABLE shop_menu_item_bean (
  shop_menu_item_id TEXT NOT NULL REFERENCES shop_menu_item (id),
  bean_id           TEXT NOT NULL REFERENCES bean (id),
  PRIMARY KEY (shop_menu_item_id, bean_id)
);

CREATE INDEX idx_shop_menu_item_brand ON shop_menu_item (brand_id);
CREATE INDEX idx_shop_menu_item_shop ON shop_menu_item (coffee_shop_id);
CREATE INDEX idx_shop_menu_item_bean_bean ON shop_menu_item_bean (bean_id);

-- The uniform flavour profile, as for beans and company menus.
CREATE VIEW shop_menu_item_flavor_family AS
SELECT mf.shop_menu_item_id, n.family_id, count(*) AS notes
  FROM shop_menu_item_flavor_note mf
  JOIN flavor_note n ON n.id = mf.flavor_note_id
 GROUP BY mf.shop_menu_item_id, n.family_id;
