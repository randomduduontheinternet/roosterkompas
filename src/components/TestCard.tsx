import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { dayDiff, formatDateLong, formatTime } from '@/domain/dates';
import type { Subject, Test } from '@/domain/types';
import { radius, spacing, useAppTheme } from '@/theme/theme';
import { AppText } from './ui/AppText';
import { Badge } from './ui/Badge';
import { Card } from './ui/Card';
import { ProgressRing } from './ui/ProgressRing';

type TestCardProps = {
  test: Test;
  subject: Subject;
  topicsDone: number;
  now: Date;
  onPress: () => void;
};

export function TestCard({ test, subject, topicsDone, now, onPress }: TestCardProps) {
  const { colors } = useAppTheme();
  const total = test.topics.length;
  const progress = total > 0 ? Math.min(1, topicsDone / total) : 0;
  const diff = dayDiff(new Date(test.date), now);
  const ringLabel = diff >= 0 ? String(diff) : '!';
  const ringSublabel =
    diff < 0 ? 'geweest' : diff === 0 ? 'vandaag' : diff === 1 ? 'dag' : 'dagen';

  return (
    <Card onPress={onPress} padded={false} style={styles.card}>
      <View style={styles.row}>
        <ProgressRing
          progress={progress}
          size={62}
          strokeWidth={6.5}
          color={subject.color}
          label={ringLabel}
          sublabel={ringSublabel}
        />
        <View style={styles.content}>
          <View style={styles.metaRow}>
            <AppText variant="caption" tone="muted">
              {subject.name}
            </AppText>
            <Badge label={`Weging ${test.weight}`} tone="neutral" />
          </View>
          <AppText variant="headline" numberOfLines={2} style={styles.title}>
            {test.title}
          </AppText>
          <AppText variant="caption" tone="muted">
            {formatDateLong(test.date)} · {formatTime(test.date)}
          </AppText>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </View>

      {total > 0 ? (
        <View style={styles.progressArea}>
          <View style={[styles.track, { backgroundColor: colors.surfaceMuted }]}>
            <View
              style={[
                styles.fill,
                { width: `${progress * 100}%`, backgroundColor: subject.color },
              ]}
            />
          </View>
          <AppText variant="caption" tone="muted" style={styles.progressLabel}>
            {topicsDone}/{total} stof afgevinkt
          </AppText>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  content: { flex: 1, gap: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  title: { marginTop: 1 },
  progressArea: { marginTop: 12, gap: 5 },
  track: { height: 5, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: 5, borderRadius: radius.pill },
  progressLabel: { fontSize: 11 },
});
