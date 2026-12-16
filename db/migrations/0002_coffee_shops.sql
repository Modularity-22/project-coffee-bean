-- Coffee shop directory: places to drink coffee, whether or not the business
-- sells its own beans. See docs/adr/0006-coffee-shop-directory.md.
--
-- The cafe table stays as it is: it holds venues of companies in the dataset,
-- and menus hang off it. coffee_shop.cafe_id points there when a shop is the
-- same place as a cafe already recorded for its company.

CREATE TABLE district (
  id           TEXT PRIMARY KEY,               -- '<country>/<district>', e.g. 'in/gurugram'
  name         TEXT NOT NULL,
  state        TEXT NOT NULL,                  -- state, province or similar
  country_code TEXT NOT NULL REFERENCES country (code)
);

-- A name that trades at more than one shop, or that belongs to a company here.
CREATE TABLE shop_brand (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  company_id  TEXT REFERENCES company (id),    -- set when the brand's beans are in this database
  outlets_url TEXT                             -- the brand's own list of outlets, when it was read
);

CREATE TABLE coffee_shop (
  id           TEXT PRIMARY KEY,               -- '<district>/<shop>'
  district_id  TEXT NOT NULL REFERENCES district (id),
  brand_id     TEXT REFERENCES shop_brand (id),
  cafe_id      TEXT REFERENCES cafe (id),
  name         TEXT NOT NULL,
  area         TEXT,                           -- market, mall, sector or neighbourhood
  city         TEXT NOT NULL,
  address      TEXT,
  postcode     TEXT,
  latitude     NUMERIC,
  longitude    NUMERIC,
  url          TEXT,
  status       TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'temporarily-closed', 'closed')),
  -- official = the business's own site or outlet list; guide = named in a
  -- published guide; map = only found on open maps, so nobody has confirmed it.
  evidence     TEXT NOT NULL CHECK (evidence IN ('official', 'guide', 'map')),
  retrieved_on DATE NOT NULL,
  CHECK ((latitude IS NULL) = (longitude IS NULL))
);

CREATE TABLE coffee_shop_source (
  coffee_shop_id TEXT NOT NULL REFERENCES coffee_shop (id),
  position       INTEGER NOT NULL,
  kind           TEXT NOT NULL CHECK (kind IN ('web', 'osm', 'overture')),
  ref            TEXT NOT NULL,                -- URL, 'node/123' (OpenStreetMap) or an Overture Maps id
  PRIMARY KEY (coffee_shop_id, position)
);

CREATE INDEX idx_shop_brand_company ON shop_brand (company_id);
CREATE INDEX idx_coffee_shop_district ON coffee_shop (district_id);
CREATE INDEX idx_coffee_shop_brand ON coffee_shop (brand_id);
CREATE INDEX idx_coffee_shop_city ON coffee_shop (city);
