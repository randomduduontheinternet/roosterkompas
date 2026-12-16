import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatTime } from '@/domain/dates';
import type { Lesson, Subject } from '@/domain/types';
import { spacing, useAppTheme } from '@/theme/theme';
import { AppText } from './ui/AppText';
import { Badge } from './ui/Badge';

type LessonRowProps = {
  lesson: Lesson;
  subject: Subject;
  now: Date;
  last?: boolean;
  divider?: boolean;
  dimmed?: boolean;
  onPress?: () => void;
};

export function LessonRow({
  lesson,
  subject,
  now,
  last = false,
  divider = false,
  dimmed = false,
  onPress,
}: LessonRowProps) {
  const { colors } = useAppTheme();
  const start = new Date(lesson.start);
  const end = new Date(lesson.end);
  const active =
    start.getTime() <= now.getTime() && end.getTime() > now.getTime() && lesson.status === 'normal';

  const row = (
    <View
      style={[
        styles.row,
        divider && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
        dimmed && styles.dimmed,
      ]}
    >
      <View style={styles.timeColumn}>
        <AppText variant="mono" style={styles.startTime}>
          {formatTime(start)}
        </AppText>
        <AppText variant="caption" tone="muted" style={styles.endTime}>
          {formatTime(end)}
        </AppText>
      </View>

      <View style={styles.timeline}>
        <View
          style={[
            styles.dot,
            { backgroundColor: lesson.status === 'cancelled' ? colors.danger : subject.color },
          ]}
        />
        {!last ? <View style={[styles.line, { backgroundColor: colors.border }]} /> : null}
      </View>

      <View style={styles.content}>
        <View style={styles.titleRow}>
          <AppText
            variant="bodyStrong"
            numberOfLines={1}
            style={[
              styles.subject,
              lesson.status === 'cancelled' && {
                textDecorationLine: 'line-through',
                color: colors.muted,
              },
            ]}
          >
            {subject.name}
          </AppText>
          {lesson.status === 'cancelled' ? (
            <Badge label="Uitval" tone="danger" />
          ) : lesson.status === 'changed' ? (
            <Badge label="Gewijzigd" tone="warning" />
          ) : active ? (
            <Badge label="Nu" tone="accent" />
          ) : null}
        </View>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {lesson.room} · {lesson.teacher}
        </AppText>
        {lesson.status === 'changed' ? (
          <View style={styles.changeRow}>
            <Ionicons name="swap-horizontal" size={12} color={colors.warning} />
            <AppText variant="caption" tone="warning" numberOfLines={2} style={styles.changeText}>
              {lesson.changeNote ?? 'Gewijzigd'}
              {lesson.originalRoom ? ` · was ${lesson.originalRoom}` : ''}
            </AppText>
          </View>
        ) : lesson.status === 'cancelled' && lesson.changeNote ? (
          <AppText variant="caption" tone="danger" numberOfLines={1}>
            {lesson.changeNote}
          </AppText>
        ) : null}
      </View>
    </View>
  );

  if (!onPress) return row;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${subject.name}, ${formatTime(start)} tot ${formatTime(end)}, ${lesson.room}`}
      style={({ pressed }) => [pressed && { backgroundColor: colors.surfaceMuted }]}
    >
      {row}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: 10,
  },
  dimmed: { opacity: 0.52 },
  timeColumn: {
    width: 43,
    paddingTop: 1,
    alignItems: 'flex-end',
  },
  startTime: { fontSize: 13.5, fontWeight: '700' },
  endTime: { fontSize: 11, marginTop: 1 },
  timeline: { width: 14, alignItems: 'center' },
  dot: { width: 9, height: 9, borderRadius: 5, marginTop: 5 },
  line: { flex: 1, width: 2, marginTop: 4, borderRadius: 1 },
  content: { flex: 1, gap: 2, paddingBottom: 2 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  subject: { flex: 1 },
  changeRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 4, marginTop: 2 },
  changeText: { flex: 1 },
});
