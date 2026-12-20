import * as Network from 'expo-network';

import { AiError, type AiReply, type AiService } from './aiTypes';

export { AiError, type AiReply, type AiRequest, type AiService } from './aiTypes';

// The helper's server on Vercel. It holds the OpenRouter key; the phone never does.
const helperUrl = 'https://woman-b.vercel.app/api/ask';

async function online(): Promise<boolean> {
  try {
    const state = await Network.getNetworkStateAsync();
    return state.isConnected === true && state.isInternetReachable !== false;
  } catch {
    return true; // if the phone cannot tell, try anyway
  }
}

const isReply = (v: unknown): v is AiReply => {
  const r = v as AiReply;
  return (
    !!r &&
    typeof r.answer === 'string' &&
    r.answer.length > 0 &&
    Array.isArray(r.sources) &&
    r.sources.every((s) => typeof s?.title === 'string' && typeof s?.url === 'string' && s.url.startsWith('https://'))
  );
};

// Sends only {question, language}. Nothing from her record.
export const aiHelperService: AiService = {
  async ask(request) {
    if (!(await online())) throw new AiError('offline');
    let res: Response;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 80_000); // AbortSignal.timeout is not on every phone
    try {
      res = await fetch(helperUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: request.question, language: request.language }),
        signal: controller.signal,
      });
    } catch {
      throw new AiError((await online()) ? 'failed' : 'offline');
    } finally {
      clearTimeout(timer);
    }
    if (res.status === 429) throw new AiError('busy');
    if (!res.ok) throw new AiError('failed');
    const data: unknown = await res.json().catch(() => null);
    if (!isReply(data)) throw new AiError('failed');
    return data;
  },
};
