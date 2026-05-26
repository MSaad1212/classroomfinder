import { getDb } from '../database/db';
import { HistoryEntry } from '../types';
import { HistoryRow, mapHistory } from './mappers';

export const historyService = {
  list: async (userId: string): Promise<HistoryEntry[]> => {
    const db = await getDb();
    const rows = await db.getAllAsync<HistoryRow>(
      'SELECT * FROM history WHERE userId = ? ORDER BY createdAt DESC',
      userId
    );
    return rows.map(mapHistory);
  },

  clear: async (userId: string) => {
    const db = await getDb();
    await db.runAsync('DELETE FROM history WHERE userId = ?', userId);
  }
};
