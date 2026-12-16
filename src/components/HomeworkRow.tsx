import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { formatDuration, relativeDayLabel } from '@/domain/dates';
import type { Homework, Subject } from '@/domain/types';
import { radius, spacing, useAppTheme } from '@/theme/theme';
import { AppText } from './ui/AppText';
import { Badge } from './ui/Badge';
import { SubjectDot } from './ui/SubjectDot';

type HomeworkRowProps = {
  homework: Homework;
  subject: Subject;
  done: boolean;
  planned: boolean;
  now: Date;
  divider?: boolean;
  busy?: boolean;
  onToggle: () => void;
  onAgendaPress: () => void;
};

export function HomeworkRow({
  homework,
  subject,
  done,
  planned,
  now,
  divider = false,
  busy = false,
  onToggle,
  onAgendaPress,
}: HomeworkRowProps) {
  const { colors } = useAppTheme();
  const overdue = !done && new Date(homework.due).getTime() < now.getTime();

  return (
    <View
      style={[
        styles.row,
        divider && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
      ]}
    >
      <Pressable
        onPress={onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={`${homework.title} afvinken`}
        hitSlop={8}
        style={[
          styles.checkbox,
          {
            borderColor: done ? colors.accent : colors.border,
            backgroundColor: done ? colors.accent : 'transparent',
          },
        ]}
      >
        {done ? <Ionicons name="checkmark" size={15} color={colors.onAccent} /> : null}
      </Pressable>

      <View style={styles.content}>
        <View style={styles.titleRow}>
          <SubjectDot color={subject.color} size={7} />
          <AppText
            variant="bodyStrong"
            numberOfLines={2}
            style={[
              styles.title,
              done && { textDecorationLine: 'line-through', color: colors.muted },
            ]}
          >
            {homework.title}
          </AppText>
        </View>
        <View style={styles.metaRow}>
          <AppText variant="caption" tone="muted" numberOfLines={1} style={styles.meta}>
            {subject.name} · {relativeDayLabel(homework.due, now)} ·{' '}
            {formatDuration(homework.estimatedMinutes)}
          </AppText>
          {overdue ? <Badge label="Te laat" tone="danger" /> : null}
          {planned ? <Badge label="Agenda" tone="success" icon="checkmark" /> : null}
        </View>
      </View>

      <Pressable
        onPress={onAgendaPress}
        accessibilityRole="button"
        accessibilityLabel={
          planned ? 'Afspraak uit agenda verwijderen' : 'In agenda plannen'
        }
        hitSlop={6}
        style={({ pressed }) => [
          styles.agendaButton,
          {
            backgroundColor: planned ? colors.successSoft : colors.surfaceMuted,
            opacity: done ? 0.5 : 1,
          },
          pressed && { opacity: 0.65 },
        ]}
      >
        {busy ? (
          <ActivityIndicator size="small" color={colors.muted} />
        ) : (
          <Ionicons
            name={planned ? 'calendar' : 'calendar-outline'}
            size={18}
            color={planned ? colors.success : colors.textSecondary}
          />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: 13,
    paddingHorizontal: spacing.lg,
  },
  checkbox: {
    width: 23,
    height: 23,
    borderRadius: 7,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  content: { flex: 1, gap: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  title: { flex: 1, lineHeight: 20 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  meta: { flexShrink: 1 },
  agendaButton: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
