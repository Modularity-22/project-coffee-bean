import { SQLiteProvider, useSQLiteContext, type SQLiteBindValue } from 'expo-sqlite';
import type { ReactNode } from 'react';

import { DATABASE_VERSION } from './db-version';

/**
 * The bundled, read-only catalogue (Android and iOS; the web uses
 * catalogue.web.tsx). Its on-device copy is named after a fingerprint of its
 * content and copied only when that file does not exist yet.
 */
const DATABASE_NAME = `coffee-${DATABASE_VERSION}.db`;
const DATABASE_SOURCE = { assetId: require('../assets/data/coffee.db'), forceOverwrite: false };

/** The one thing the screens need from the database. */
export interface Catalogue {
  getAllAsync<T>(sql: string, params: SQLiteBindValue[]): Promise<T[]>;
}

/** Opens the catalogue; suspends until it is ready. */
export function CatalogueProvider({ children }: { children: ReactNode }) {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} assetSource={DATABASE_SOURCE} useSuspense>
      {children}
    </SQLiteProvider>
  );
}

export const useCatalogue: () => Catalogue = useSQLiteContext;
