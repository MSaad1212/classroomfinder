import * as SQLite from 'expo-sqlite';

import { schemaSql } from './schema';
import { seedDatabase } from './seed';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

export const getDb = async () => {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync('classroom-finder-local.db', {
      enableChangeListener: true
    }).then(async (db) => {
      await db.execAsync(schemaSql);
      await seedDatabase(db);
      return db;
    });
  }

  return databasePromise;
};

export const createId = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

export const nowIso = () => new Date().toISOString();
