import { aiQuestionLength } from '../src/lib/rules/limits';

import { trustedSources } from './sources';

// The AI helper on the server. It holds the OpenRouter key, so the phone never does.
// It does not save or log questions or answers.
export type AskDeps = { apiKey: string | undefined; models: string[]; fetch: typeof fetch };
export type AskResponse = { status: number; body: { answer: string; sources: { title: string; url: string }[] } | { error: string } };

const OPENROUTER = 'https://openrouter.ai/api/v1/chat/completions';

function systemPrompt(language: 'ar' | 'en'): string {
  const list = trustedSources.map((s) => `- ${s.id}: ${s.topic}`).join('\n');
  return [
    'You are the helper inside Woman B, a period tracker for girls and women aged 13 and over.',
    `Answer only in ${language === 'ar' ? 'Arabic (simple Modern Standard Arabic)' : 'simple English'}, in at most 150 words, with short sentences a teenager understands.`,
    'Give general information only. Never diagnose, never name a medicine dose, and never give a personal religious ruling: say to ask a doctor or a scholar for her own case.',
    'If the question mentions very heavy bleeding, strong pain, fainting or fever, start by saying to call emergency services (112) or go to a hospital now.',
    'Only answer questions about periods, women\'s health and the related religious rulings. Politely refuse anything else.',
    'Choose 1 to 3 sources from this list, by id, that support your answer. Never invent a source:',
    list,
    'Reply with JSON only, exactly like this: {"answer": "...", "sources": ["id"]}',
  ].join('\n');
}

function parseReply(text: string, language: 'ar' | 'en') {
  let answer = text.trim();
  let ids: string[] = [];
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start !== -1 && end > start) {
    try {
      const json = JSON.parse(text.slice(start, end + 1)) as { answer?: unknown; sources?: unknown };
      if (typeof json.answer === 'string') answer = json.answer.trim();
      if (Array.isArray(json.sources)) ids = json.sources.filter((s): s is string => typeof s === 'string');
    } catch {
      // not JSON: keep the text as the answer, with no sources
    }
  }
  const sources = trustedSources
    .filter((s) => ids.includes(s.id))
    .slice(0, 3)
    .map((s) => ({ title: language === 'ar' ? s.ar : s.en, url: s.url }));
  return { answer, sources };
}

export async function handleAsk(body: unknown, deps: AskDeps): Promise<AskResponse> {
  const b = (body ?? {}) as { question?: unknown; language?: unknown };
  const question = typeof b.question === 'string' ? b.question.trim() : '';
  const language = b.language === 'en' ? 'en' : b.language === 'ar' ? 'ar' : null;
  if (!language || question.length < aiQuestionLength.min || question.length > aiQuestionLength.max) {
    return { status: 400, body: { error: 'badRequest' } };
  }
  if (!deps.apiKey) return { status: 503, body: { error: 'notConfigured' } };

  // Try each free model in turn: a busy or failing one passes the question to the next.
  let res: Response | null = null;
  let busy = false;
  for (const model of deps.models) {
    try {
      res = await deps.fetch(OPENROUTER, {
        method: 'POST',
        headers: { Authorization: `Bearer ${deps.apiKey}`, 'Content-Type': 'application/json', 'X-Title': 'Woman B' },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt(language) },
            { role: 'user', content: question },
          ],
          // Only providers that neither keep nor train on the question.
          provider: { data_collection: 'deny', zdr: true },
          temperature: 0.3,
          max_tokens: 900,
        }),
        signal: AbortSignal.timeout(25_000),
      });
    } catch {
      res = null;
      continue;
    }
    if (res.ok) break;
    // Only the service's own error text, never the question.
    const detail = await res.text().catch(() => '');
    console.warn('openrouter', model, res.status, detail.slice(0, 300));
    if (res.status === 429) busy = true;
    // 404: no provider for this model meets the no-keep rule, so try the next model.
    if (res.status !== 429 && res.status !== 404 && res.status < 500) break;
  }
  if (!res) return { status: 502, body: { error: 'failed' } };
  if (!res.ok && busy) return { status: 429, body: { error: 'busy' } };
  if (!res.ok) return { status: 502, body: { error: 'failed' } };

  try {
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = data.choices?.[0]?.message?.content ?? '';
    const reply = parseReply(text, language);
    if (!reply.answer) return { status: 502, body: { error: 'failed' } };
    return { status: 200, body: reply };
  } catch {
    return { status: 502, body: { error: 'failed' } };
  }
}
