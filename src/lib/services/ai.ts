import * as Network from 'expo-network';

import { AiError, type AiReply, type AiRequest, type AiService } from './aiTypes';

export { AiError, type AiReply, type AiRequest, type AiService } from './aiTypes';

async function online(): Promise<boolean> {
  try {
    const state = await Network.getNetworkStateAsync();
    return state.isConnected === true && state.isInternetReachable !== false;
  } catch {
    return true; // if the phone cannot tell, try anyway
  }
}

// A stand-in until the real helper is connected (M19). Nothing leaves the phone.
const fakeAnswers: Record<AiRequest['language'], AiReply> = {
  ar: {
    answer:
      'هذه إجابة تجريبية. المساعد الحقيقي لم يُربط بعد، وسيجيب عن سؤالك بلغتك مع مصادر يمكنك فتحها.',
    sources: [{ title: 'منظمة الصحة العالمية', url: 'https://www.who.int/ar' }],
  },
  en: {
    answer: 'This is a test answer. The real helper is not connected yet. It will answer your question in your language, with sources you can open.',
    sources: [{ title: 'World Health Organization', url: 'https://www.who.int' }],
  },
};

export const fakeAiService: AiService = {
  async ask(request) {
    if (!(await online())) throw new AiError('offline');
    await new Promise((resolve) => setTimeout(resolve, 600)); // feels like a real wait
    return fakeAnswers[request.language];
  },
};
