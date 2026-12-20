// Test-only: a real SQLite engine running in memory on the computer (sql.js),
// shaped like the phone database. Never imported by the app.
import initSqlJs, { type Database } from 'sql.js';

import type { SqlDb, SqlParam } from '../types';

export type TestDb = SqlDb & { raw: Database };

export async function createTestDb(): Promise<TestDb> {
  const SQL = await initSqlJs();
  const raw = new SQL.Database();

  function all<T>(sql: string, params: SqlParam[] = []): T[] {
    const stmt = raw.prepare(sql);
    try {
      stmt.bind(params);
      const rows: T[] = [];
      while (stmt.step()) rows.push(stmt.getAsObject() as T);
      return rows;
    } finally {
      stmt.free();
    }
  }

  return {
    raw,
    exec: async (sql) => {
      raw.exec(sql);
    },
    run: async (sql, params = []) => {
      raw.run(sql, params);
    },
    getFirst: async <T>(sql: string, params?: SqlParam[]) => all<T>(sql, params)[0] ?? null,
    getAll: async <T>(sql: string, params?: SqlParam[]) => all<T>(sql, params),
    transaction: async (task) => {
      raw.exec('BEGIN');
      try {
        await task();
        raw.exec('COMMIT');
      } catch (error) {
        raw.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

export const fixedClock = (stamp = '2026-12-20T10:00:00.000Z') => () => stamp;
