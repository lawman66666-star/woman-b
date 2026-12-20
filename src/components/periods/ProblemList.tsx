import { View } from 'react-native';

import { Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import type { PeriodProblem } from '@/lib/rules/periods';
import { spacing } from '@/lib/theme';

// Clear messages for dates the rules refused.
export function ProblemList({ problems }: { problems: PeriodProblem[] }) {
  const { t } = useTranslation();
  if (problems.length === 0) return null;
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="assertive" style={{ gap: spacing.xs }}>
      {problems.map((p) => (
        <Text key={p} variant="heading">
          {t(`periods.problem.${p}`)}
        </Text>
      ))}
    </View>
  );
}
