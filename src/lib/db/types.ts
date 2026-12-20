// The small set of database calls the app uses. The phone uses expo-sqlite;
// the tests use sql.js. Both follow this shape, so repositories work with either.
export type SqlParam = string | number | null;

export interface SqlDb {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: SqlParam[]): Promise<void>;
  getFirst<T>(sql: string, params?: SqlParam[]): Promise<T | null>;
  getAll<T>(sql: string, params?: SqlParam[]): Promise<T[]>;
  // Runs every step together: all are saved, or none.
  transaction(task: () => Promise<void>): Promise<void>;
}
