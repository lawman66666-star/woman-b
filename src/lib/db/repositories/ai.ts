import type { AiAgreement, AiMessage, AiSource, AiUsage } from '@/lib/rules/ai';

import type { Clock } from '../clock';
import type { SqlDb } from '../types';

type MessageRow = { id: number; asked_at: string; question: string; answer: string; sources: string };

function parseSources(text: string): AiSource[] {
  try {
    const list = JSON.parse(text) as unknown;
    if (!Array.isArray(list)) return [];
    return list.filter(
      (s): s is AiSource =>
        !!s && typeof s.title === 'string' && typeof s.url === 'string' && /^https:\/\//.test(s.url),
    );
  } catch {
    return [];
  }
}

// The AI helper's tables: her questions and answers, her agreement, and today's count.
export const aiRepository = {
  async listMessages(db: SqlDb): Promise<AiMessage[]> {
    const rows = await db.getAll<MessageRow>('SELECT id, asked_at, question, answer, sources FROM ai_message ORDER BY id DESC');
    return rows.map((r) => ({ id: r.id, askedAt: r.asked_at, question: r.question, answer: r.answer, sources: parseSources(r.sources) }));
  },

  async agreement(db: SqlDb): Promise<AiAgreement | null> {
    const row = await db.getFirst<{ agreed_at: string; version: number }>('SELECT agreed_at, version FROM ai_agreement WHERE id = 1');
    return row ? { agreedAt: row.agreed_at, version: row.version } : null;
  },

  async agree(db: SqlDb, version: number, now: Clock): Promise<void> {
    await db.run('INSERT OR REPLACE INTO ai_agreement (id, agreed_at, version) VALUES (1, ?, ?)', [now(), version]);
  },

  async usage(db: SqlDb): Promise<AiUsage> {
    const row = await db.getFirst<{ ai_day: string | null; ai_count: number }>('SELECT ai_day, ai_count FROM app_setting WHERE id = 1');
    return { day: row?.ai_day ?? null, count: row?.ai_count ?? 0 };
  },

  // Saves the answer and the new count together.
  async saveAnswer(db: SqlDb, m: Omit<AiMessage, 'id'>, usage: AiUsage): Promise<void> {
    await db.transaction(async () => {
      await db.run('INSERT INTO ai_message (asked_at, question, answer, sources) VALUES (?, ?, ?, ?)', [
        m.askedAt,
        m.question,
        m.answer,
        JSON.stringify(m.sources),
      ]);
      await db.run('UPDATE app_setting SET ai_day = ?, ai_count = ? WHERE id = 1', [usage.day, usage.count]);
    });
  },

  async deleteHistory(db: SqlDb): Promise<void> {
    await db.run('DELETE FROM ai_message');
  },
};
