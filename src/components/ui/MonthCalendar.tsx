import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useLanguage, useTranslation } from '@/lib/i18n';
import { monthGrid, parseIsoDate, shiftMonth, type IsoDate } from '@/lib/rules/dates';
import { colors, minTouchSize, radius, spacing } from '@/lib/theme';

import { Text } from './Text';

type MonthCalendarProps = {
  selected: IsoDate | null;
  onSelect: (date: IsoDate) => void;
  minDate: IsoDate;
  maxDate: IsoDate;
  disabled?: boolean;
  isMarked?: (date: IsoDate) => boolean; // e.g. period days, shown filled
  markedLabel?: string; // spoken after a marked day, e.g. "period day"
  hasDot?: (date: IsoDate) => boolean; // e.g. a day with a log, shown with a dot
  dotLabel?: string;
};

// A month of days to pick one date. Days outside min/max cannot be picked.
// Weeks start on Sunday; the row order follows the reading direction.
export function MonthCalendar({
  selected,
  onSelect,
  minDate,
  maxDate,
  disabled,
  isMarked,
  markedLabel,
  hasDot,
  dotLabel,
}: MonthCalendarProps) {
  const { t } = useTranslation();
  const { isRTL } = useLanguage();
  const start = parseIsoDate(selected ?? maxDate)!;
  const [view, setView] = useState({ year: start.year, month: start.month });
  const weeks = monthGrid(view.year, view.month);
  const weekdays = t('calendar.weekdaysShort', { returnObjects: true }) as string[];
  const monthName = (t('calendar.months', { returnObjects: true }) as string[])[view.month - 1];

  const firstOfView = `${view.year}-${String(view.month).padStart(2, '0')}-01`;
  const lastMin = minDate.slice(0, 7);
  const canGoBack = firstOfView.slice(0, 7) > lastMin;
  const canGoNext = firstOfView.slice(0, 7) < maxDate.slice(0, 7);

  const arrow = (by: -1 | 1, can: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={by < 0 ? t('calendar.previousMonth') : t('calendar.nextMonth')}
      accessibilityState={{ disabled: !can || disabled }}
      disabled={!can || disabled}
      onPress={() => setView(shiftMonth(view.year, view.month, by))}
      style={({ pressed }) => [styles.arrow, pressed && styles.pressed, (!can || disabled) && styles.off]}
    >
      {/* Arrows (not mirrored by the text engine) point outward: in Arabic "previous" is on the right. */}
      <Text variant="heading" center>
        {(by < 0) === isRTL ? '→' : '←'}
      </Text>
    </Pressable>
  );

  return (
    <View style={[styles.box, disabled && styles.off]}>
      <View style={styles.header}>
        {arrow(-1, canGoBack)}
        <Text variant="heading" center style={styles.title}>
          {monthName} {view.year}
        </Text>
        {arrow(1, canGoNext)}
      </View>
      <View style={styles.week}>
        {weekdays.map((d, i) => (
          <Text key={i} variant="caption" center muted style={styles.cell}>
            {d}
          </Text>
        ))}
      </View>
      {weeks.map((week, i) => (
        <View key={i} style={styles.week}>
          {week.map((date, j) => {
            if (!date) return <View key={j} style={styles.cell} />;
            const off = disabled || date < minDate || date > maxDate;
            const isSelected = date === selected;
            const marked = isMarked?.(date) ?? false;
            const dot = hasDot?.(date) ?? false;
            const day = Number(date.slice(8));
            return (
              <Pressable
                key={date}
                accessibilityRole="button"
                accessibilityLabel={`${day} ${monthName} ${view.year}${marked && markedLabel ? `, ${markedLabel}` : ''}${dot && dotLabel ? `, ${dotLabel}` : ''}`}
                accessibilityState={{ selected: isSelected, disabled: off }}
                disabled={off}
                onPress={() => onSelect(date)}
                style={({ pressed }) => [
                  styles.cell,
                  styles.day,
                  marked && styles.dayMarked,
                  isSelected && styles.daySelected,
                  pressed && styles.pressed,
                  off && styles.dayOff,
                ]}
              >
                <Text center variant={isSelected ? 'heading' : 'body'} style={styles.dayText}>
                  {day}
                </Text>
                <View style={[styles.dot, dot && styles.dotOn]} />
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.xs, padding: spacing.sm, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border },
  header: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1 },
  arrow: { width: minTouchSize, height: minTouchSize, justifyContent: 'center', borderRadius: radius.pill },
  week: { flexDirection: 'row' },
  cell: { flex: 1, minHeight: 40, justifyContent: 'center' },
  day: { borderRadius: radius.pill, margin: 1 },
  dayMarked: { backgroundColor: colors.surface },
  daySelected: { borderWidth: 2, borderColor: colors.border },
  dayOff: { opacity: 0.3 },
  dayText: { fontSize: 15 },
  // Always takes the same room, so days with and without a dot line up.
  dot: { alignSelf: 'center', width: 6, height: 6, borderRadius: 3, marginTop: 1 },
  dotOn: { backgroundColor: colors.text },
  pressed: { opacity: 0.7 },
  off: { opacity: 0.4 },
});
