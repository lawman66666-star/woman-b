import { handleAsk } from '../server/ask';

// POST /api/ask {question, language}. Free models only (owner's choice, M19); the list can change in Vercel settings.
const models = (process.env.AI_MODELS ?? 'z-ai/glm-5.3:free,google/gemma-4-31b-it:free,nvidia/nemotron-3-ultra-550b-a55b:free')
  .split(',')
  .map((m) => m.trim())
  .filter(Boolean)
  .slice(0, 3);

export async function POST(request: Request): Promise<Response> {
  let body: unknown = null;
  try {
    const text = await request.text();
    if (text.length > 4000) return Response.json({ error: 'badRequest' }, { status: 413 });
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: 'badRequest' }, { status: 400 });
  }
  const result = await handleAsk(body, { apiKey: process.env.OPENROUTER_API_KEY, models, fetch });
  return Response.json(result.body, { status: result.status, headers: { 'Cache-Control': 'no-store' } });
}
