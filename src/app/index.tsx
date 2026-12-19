import { useState } from 'react';

import { Button, Card, Screen, Text } from '@/components/ui';

// Temporary welcome screen for M1. Words move to lib/i18n in M2.
export default function Home() {
  const [taps, setTaps] = useState(0);

  return (
    <Screen>
      <Text variant="title" center>
        Woman B
      </Text>
      <Text variant="heading" center>
        ومن بي
      </Text>

      <Card>
        <Text variant="heading">رفيقتك الخاصة لمتابعة الدورة الشهرية</Text>
        <Text muted>كل بياناتك تبقى على هاتفك فقط.</Text>
      </Card>

      <Card tone="surfaceSoft">
        <Text>الأيام المتوقعة</Text>
      </Card>
      <Card tone="accent">
        <Text>الأعراض والمزاج</Text>
      </Card>
      <Card tone="success">
        <Text>تم القضاء</Text>
      </Card>

      <Button label={`جرّبي الزر (${taps})`} onPress={() => setTaps((n) => n + 1)} />
      <Button label="زر ثانوي" variant="secondary" onPress={() => setTaps(0)} />
      <Button label="زر معطّل" disabled onPress={() => {}} />
    </Screen>
  );
}
