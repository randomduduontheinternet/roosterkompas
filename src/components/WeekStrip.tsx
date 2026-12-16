import { Pressable, StyleSheet, View } from 'react-native';

import {
  formatWeekRange,
  formatWeekdayShort,
  sameDay,
  weekNumber,
} from '@/domain/dates';
import type { Lesson } from '@/domain/types';
import { radius, spacing, useAppTheme } from '@/theme/theme';
import { AppText } from './ui/AppText';
import { IconButton } from './ui/IconButton';

type WeekStripProps = {
  days: Date[];
  selected: Date;
  now: Date;
  lessons: Lesson[];
  onSelect: (day: Date) => void;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
};

export function WeekStrip({
  days,
  selected,
  now,
  lessons,
  onSelect,
  onPrevious,
  onNext,
  onToday,
}: WeekStripProps) {
  const { colors } = useAppTheme();
  const monday = days[0];
  const isCurrentWeek = days.some((day) => sameDay(day, now));

  const lessonCountFor = (day: Date) =>
    lessons.filter((lesson) => sameDay(new Date(lesson.start), day)).length;
  const changeFor = (day: Date) =>
    lessons.some(
      (lesson) =>
        sameDay(new Date(lesson.start), day) && lesson.status !== 'normal',
    );

  return (
    <View>
      <View style={styles.navRow}>
        <IconButton
          name="chevron-back"
          accessibilityLabel="Vorige week"
          onPress={onPrevious}
          background={colors.surfaceMuted}
          size={18}
        />
        <View style={styles.navCenter}>
          <AppText variant="bodyStrong">
            Week {weekNumber(monday)}
          </AppText>
          <AppText variant="caption" tone="muted">
            {formatWeekRange(monday)}
          </AppText>
        </View>
        {isCurrentWeek ? (
          <IconButton
            name="today-outline"
            accessibilityLabel="Naar vandaag"
            onPress={onToday}
            background={colors.surfaceMuted}
            size={18}
          />
        ) : (
          <View style={styles.navSpacer} />
        )}
        <IconButton
          name="chevron-forward"
          accessibilityLabel="Volgende week"
          onPress={onNext}
          background={colors.surfaceMuted}
          size={18}
        />
      </View>

      <View style={styles.days}>
        {days.map((day) => {
          const active = sameDay(day, selected);
          const today = sameDay(day, now);
          const count = lessonCountFor(day);
          const changed = changeFor(day);

          return (
            <Pressable
              key={day.toISOString()}
              onPress={() => onSelect(day)}
              accessibilityRole="button"
              accessibilityLabel={`${formatWeekdayShort(day)} ${day.getDate()}`}
              accessibilityState={{ selected: active }}
              style={[
                styles.day,
                {
                  backgroundColor: active ? colors.accentStrong : colors.surface,
                  borderColor: active
                    ? colors.accentStrong
                    : today
                      ? colors.accent
                      : colors.border,
                },
              ]}
            >
              <AppText
                variant="caption"
                style={[
                  styles.weekday,
                  {
                    color: active
                      ? 'rgba(255,255,255,0.74)'
                      : today
                        ? colors.accent
                        : colors.muted,
                  },
                ]}
              >
                {formatWeekdayShort(day)}
              </AppText>
              <AppText
                style={[
                  styles.dayNumber,
                  {
                    color: active ? colors.onAccent : colors.text,
                  },
                ]}
              >
                {day.getDate()}
              </AppText>
              <View style={styles.dotRow}>
                {changed ? (
                  <View
                    style={[
                      styles.dot,
                      {
                        backgroundColor: active
                          ? colors.onAccent
                          : colors.warning,
                      },
                    ]}
                  />
                ) : count > 0 ? (
                  <View
                    style={[
                      styles.dot,
                      {
                        backgroundColor: active
                          ? 'rgba(255,255,255,0.6)'
                          : colors.border,
                      },
                    ]}
                  />
                ) : (
                  <View style={styles.dotPlaceholder} />
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  navCenter: { flex: 1 },
  navSpacer: { width: 40 },
  days: { flexDirection: 'row', gap: 7 },
  day: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 1,
  },
  weekday: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  dayNumber: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  dotRow: { height: 6, justifyContent: 'center' },
  dot: { width: 5, height: 5, borderRadius: 3 },
  dotPlaceholder: { width: 5, height: 5 },
});
