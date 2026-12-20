import { useTranslation } from 'react-i18next';

import { parseIsoDate, type IsoDate } from '@/lib/rules/dates';

// "5 December 2026" / "5 ديسمبر 2026", from our own month names (no phone locale surprises).
export function useFormatDate() {
  const { t } = useTranslation();
  const months = t('calendar.months', { returnObjects: true }) as string[];
  return (date: IsoDate) => {
    const p = parseIsoDate(date);
    return p ? `${p.day} ${months[p.month - 1]} ${p.year}` : date;
  };
}
