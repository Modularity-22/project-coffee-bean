import { Asset } from 'expo-asset';
import type { SQLiteBindValue } from 'expo-sqlite';
import { createContext, use, useContext, type ReactNode } from 'react';
import initSqlJs, { type BindParams, type Database } from 'sql.js';

import type { Catalogue } from './catalogue';

/**
 * The web catalogue, loaded into memory with sql.js.
 *
 * expo-sqlite on the web keeps its databases in the browser's private file
 * system (OPFS), and only one page at a time may hold those files open. A
 * second tab, or the installed app while the site was open in the browser,
 * then failed with "already open in another browser tab". The catalogue is
 * read-only, so each page simply loads its own copy into memory: nothing is
 * locked, any number of tabs and windows work, and no cross-origin isolation is
 * needed. The file and the SQLite WebAssembly build are cached by the service
 * worker, so this also works offline.
 *
 * Anything a user creates later (tasting logs) must be stored elsewhere; see
 * docs/adr/0003-tasting-logs.md.
 */
const DATABASE_ASSET = require('../assets/data/coffee.db');
// eslint-disable-next-line @typescript-eslint/no-require-imports -- a bundled asset, as with the .db file
const SQLITE_WASM = require('sql.js/dist/sql-wasm-browser.wasm');

function query<T>(db: Database, sql: string, params: SQLiteBindValue[]): T[] {
  const statement = db.prepare(sql);
  try {
    statement.bind(params as BindParams);
    const rows: T[] = [];
    while (statement.step()) rows.push(statement.getAsObject() as T);
    return rows;
  } finally {
    statement.free();
  }
}

/**
 * Earlier versions kept a copy of the catalogue in the private file system,
 * under expo-sqlite's folder. Remove it to free the space. This fails while a
 * tab still runs an old version (its files are locked); it is tried again on
 * the next visit.
 */
function removeOldCopies(): void {
  navigator.storage
    ?.getDirectory?.()
    .then((root) => root.removeEntry('expo-sqlite', { recursive: true }))
    .catch(() => {});
}

let opening: Promise<Catalogue> | null = null;

function openCatalogue(): Promise<Catalogue> {
  opening ??= (async () => {
    const [SQL, bytes] = await Promise.all([
      initSqlJs({ locateFile: () => Asset.fromModule(SQLITE_WASM).uri }),
      fetch(Asset.fromModule(DATABASE_ASSET).uri).then((response) => {
        if (!response.ok)
          throw new Error(`The catalogue did not download (HTTP ${response.status})`);
        return response.arrayBuffer();
      }),
    ]);
    const db = new SQL.Database(new Uint8Array(bytes));
    removeOldCopies();
    return {
      getAllAsync: async <T,>(sql: string, params: SQLiteBindValue[]) => query<T>(db, sql, params),
    };
  })();
  // A failed download can be tried again from the error screen.
  opening.catch(() => {
    opening = null;
  });
  return opening;
}

const Context = createContext<Catalogue | null>(null);

/** Opens the catalogue; suspends until it is ready. */
export function CatalogueProvider({ children }: { children: ReactNode }) {
  const catalogue = use(openCatalogue());
  return <Context.Provider value={catalogue}>{children}</Context.Provider>;
}

export function useCatalogue(): Catalogue {
  const catalogue = useContext(Context);
  if (!catalogue) throw new Error('useCatalogue must be used inside <CatalogueProvider>');
  return catalogue;
}
