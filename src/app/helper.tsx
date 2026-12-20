import { useState } from 'react';

import { goBack } from '@/components/goBack';
import { AiAgreementView } from '@/components/helper/AiAgreementView';
import { AiMessageCard, DangerNotice } from '@/components/helper/AiMessageCard';
import { DeleteAiHistory } from '@/components/helper/DeleteAiHistory';
import { Button, Card, Screen, StateView, Text, TextField } from '@/components/ui';
import { useLanguage, useTranslation } from '@/lib/i18n';
import { hasAgreed, hasDangerSign, questionsLeft } from '@/lib/rules/ai';
import { localToday } from '@/lib/rules/dates';
import { aiQuestionLength, aiQuestionsPerDay } from '@/lib/rules/limits';
import { useAppStore, type AskResult } from '@/lib/store';

// AI helper: general health and religious questions, answered with sources.
export default function HelperScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const status = useAppStore((s) => s.status);
  const agreed = useAppStore((s) => hasAgreed(s.aiAgreement));
  const usage = useAppStore((s) => s.aiUsage);
  const messages = useAppStore((s) => s.aiMessages);
  const askAi = useAppStore((s) => s.askAi);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AskResult | null>(null);

  const today = localToday();
  const left = questionsLeft(usage, today);

  async function send() {
    setBusy(true);
    setResult(null);
    const r = await askAi(question, language, today);
    setBusy(false);
    setResult(r);
    if (r.status === 'answered') setQuestion('');
  }

  const resultText =
    !result || result.status === 'answered'
      ? null
      : result.status === 'problem'
        ? t(`helper.problem.${result.problem}`, aiQuestionLength)
        : t(`helper.result.${result.status}`, { count: aiQuestionsPerDay });

  return (
    <Screen>
      <Button label={t('periods.back')} variant="secondary" onPress={() => goBack()} />
      <Text variant="title">{t('helper.title')}</Text>
      <StateView status={status}>
        {!agreed ? (
          <AiAgreementView />
        ) : (
          <>
            <Card tone="surfaceSoft">
              <TextField
                label={t('helper.question')}
                value={question}
                onChange={setQuestion}
                maxLength={aiQuestionLength.max}
                placeholder={t('helper.placeholder')}
                multiline
              />
              <Text muted>{t('helper.onlyQuestion')}</Text>
              <Text>{left > 0 ? t('helper.left', { count: left }) : t('helper.result.limit', { count: aiQuestionsPerDay })}</Text>
              <Button label={t('helper.send')} loading={busy} onPress={send} />
              {resultText ? <Text accessibilityLiveRegion="polite">{resultText}</Text> : null}
            </Card>
            {hasDangerSign(question) ? <DangerNotice /> : null}
            {messages.length === 0 ? <Text muted>{t('helper.empty')}</Text> : null}
            {messages.map((m) => (
              <AiMessageCard key={m.id} message={m} />
            ))}
            <DeleteAiHistory />
          </>
        )}
      </StateView>
    </Screen>
  );
}
