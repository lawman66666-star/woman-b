// Time stamps for created_at / updated_at. Dates of days (periods, logs) are
// plain YYYY-MM-DD text and do not use this.
export type Clock = () => string;

export const systemClock: Clock = () => new Date().toISOString();
