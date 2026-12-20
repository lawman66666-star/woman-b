import { handleAsk } from '../ask';

const reply = (content: string, status = 200) =>
  jest.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status }));

describe('AI helper server', () => {
  it('sends only the question, asks for no-keep providers, and returns only trusted sources', async () => {
    const fetch = reply('{"answer": "إجابة", "sources": ["nhs-pain", "made-up"]}');
    const r = await handleAsk({ question: ' متى أراجع الطبيبة بسبب ألم الدورة؟ ', language: 'ar' }, { apiKey: 'k', models: ['m:free'], fetch });
    expect(r).toEqual({
      status: 200,
      body: { answer: 'إجابة', sources: [{ title: 'هيئة الصحة البريطانية: ألم الدورة', url: 'https://www.nhs.uk/conditions/period-pain/' }] },
    });
    const sent = JSON.parse((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(sent.messages[1]).toEqual({ role: 'user', content: 'متى أراجع الطبيبة بسبب ألم الدورة؟' });
    expect(sent.provider).toEqual({ data_collection: 'deny', zdr: true });
    expect(sent.model).toBe('m:free');
  });

  it('refuses bad input, and tells apart a busy service and a failure', async () => {
    const deps = { apiKey: 'k', models: ['m'], fetch: reply('x') };
    expect((await handleAsk({ question: 'hi', language: 'ar' }, deps)).status).toBe(400);
    expect((await handleAsk({ question: 'a real question', language: 'fr' }, deps)).status).toBe(400);
    expect((await handleAsk({ question: 'a real question', language: 'en' }, { ...deps, apiKey: undefined })).status).toBe(503);
    expect((await handleAsk({ question: 'a real question', language: 'en' }, { ...deps, fetch: reply('', 429) })).body).toEqual({ error: 'busy' });
    expect((await handleAsk({ question: 'a real question', language: 'en' }, { ...deps, fetch: reply('', 500) })).body).toEqual({ error: 'failed' });
  });

  it('passes a busy model on to the next one', async () => {
    const fetch = jest
      .fn()
      .mockResolvedValueOnce(new Response('{}', { status: 429 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content: '{"answer": "ok", "sources": []}' } }] })));
    const r = await handleAsk({ question: 'a real question', language: 'en' }, { apiKey: 'k', models: ['a:free', 'b:free'], fetch });
    expect(r).toEqual({ status: 200, body: { answer: 'ok', sources: [] } });
    expect(JSON.parse((fetch.mock.calls[1] as [string, RequestInit])[1].body as string).model).toBe('b:free');
  });

  it('keeps a plain text answer when the model does not reply in JSON', async () => {
    const r = await handleAsk({ question: 'a real question', language: 'en' }, { apiKey: 'k', models: ['m'], fetch: reply('Plain answer.') });
    expect(r.body).toEqual({ answer: 'Plain answer.', sources: [] });
  });
});
