import type { AiSource } from '@/lib/rules/ai';

// What the phone sends: only the question she typed, and the language for the answer.
export type AiRequest = { question: string; language: 'ar' | 'en' };
export type AiReply = { answer: string; sources: AiSource[] };
export type AiService = { ask: (request: AiRequest) => Promise<AiReply> };

export class AiError extends Error {
  constructor(readonly reason: 'offline' | 'busy' | 'failed') {
    super(`AI helper: ${reason}`);
    this.name = 'AiError';
  }
}
