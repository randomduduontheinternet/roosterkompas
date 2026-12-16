import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { ScrollScreen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { LoadingState } from '@/components/ui/Skeleton';
import { SubjectAvatar } from '@/components/ui/SubjectDot';
import { useSchoolData, useSubjectMap } from '@/data/queries';
import {
  countdownLabel,
  dayDiff,
  formatDateLong,
  formatTime,
} from '@/domain/dates';
import {
  formatGrade,
  gradesForSubject,
  requiredGrade,
} from '@/domain/grades';
import type { TestTopic } from '@/domain/types';
import {
  ReminderTooLateError,
  cancelNotification,
  requestNotificationPermission,
  scheduleTestReminder,
} from '@/services/notifications';
import { spacing, useAppTheme } from '@/theme/theme';
import { withAlpha } from '@/utils/color';
import { useAppStore } from '@/store/useAppStore';
import { dataSourceLabel } from '@/utils/dataSourceLabel';
import { settingsLabel } from '@/utils/platformText';

export default function TestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useAppTheme();
  const { data, isLoading, isRefetching, refetch } = useSchoolData();
  const subjects = useSubjectMap(data?.subjects);
  const checklistDone = useAppStore((state) => state.checklistDone);
  const toggleTopic = useAppStore((state) => state.toggleTopic);
  const targets = useAppStore((state) => state.targets);
  const testReminders = useAppStore((state) => state.testReminders);
  const setTestReminder = useAppStore((state) => state.setTestReminder);
  const removeTestReminder = useAppStore((state) => state.removeTestReminder);
  const [scheduling, setScheduling] = useState(false);

  if (isLoading && !data) {
    return (
      <ScrollScreen refreshing={false}>
        <ScreenHeader title="Toets" showBack />
        <LoadingState />
      </ScrollScreen>
    );
  }

  const test = data?.tests.find((item) => item.id === id) ?? null;
  const subject = test ? subjects.get(test.subjectId) ?? null : null;

  if (!data || !test || !subject) {
    return (
      <ScrollScreen refreshing={isRefetching} onRefresh={() => refetch()}>
        <ScreenHeader title="Toets" showBack />
        <EmptyState
          icon="document-text-outline"
          title="Toets niet gevonden"
          message="Deze toets staat niet in je gegevens."
          actionLabel="Terug"
          onAction={() => router.back()}
        />
      </ScrollScreen>
    );
  }

  const done = checklistDone[test.id] ?? [];
  const total = test.topics.length;
  const progress = total > 0 ? done.length / total : 0;
  const diff = dayDiff(new Date(test.date), new Date());
  const target = targets[subject.id] ?? subject.target;
  const grades = gradesForSubject(data.grades, subject.id);
  const required = requiredGrade(grades, target, test.weight);
  const reminderId = testReminders[test.id];

  const handleToggleTopic = (topic: TestTopic) => {
    Haptics.selectionAsync().catch(() => undefined);
    toggleTopic(test.id, topic.id);
  };

  const handleReminder = async () => {
    if (scheduling) return;
    setScheduling(true);
    try {
      const granted = await requestNotificationPermission();
      if (!granted) {
        Alert.alert(
          'Meldingen staan uit',
          `Zet meldingen aan voor Roosterkompas in de ${settingsLabel} om een herinnering te ontvangen.`,
          [
            { text: 'Later', style: 'cancel' },
            { text: 'Open instellingen', onPress: () => Linking.openSettings() },
          ],
        );
        return;
      }
      const notificationId = await scheduleTestReminder(test, subject);
      setTestReminder(test.id, notificationId);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );
      Alert.alert(
        'Herinnering gepland',
        `Je krijgt een dag van tevoren een seintje voor ${test.title}.`,
      );
    } catch (error) {
      if (error instanceof ReminderTooLateError) {
        Alert.alert('Te laat voor een herinnering', error.message);
      } else {
        Alert.alert(
          'Herinnering mislukt',
          'De herinnering kon niet worden gepland. Probeer het later opnieuw.',
        );
      }
    } finally {
      setScheduling(false);
    }
  };

  const handleRemoveReminder = async () => {
    if (!reminderId) return;
    await cancelNotification(reminderId);
    removeTestReminder(test.id);
    Haptics.selectionAsync().catch(() => undefined);
  };

  return (
    <ScrollScreen refreshing={isRefetching} onRefresh={() => refetch()}>
      <ScreenHeader
        title={test.title}
        showBack
        eyebrow={subject.name}
        subtitle={`${formatDateLong(test.date)} · ${formatTime(test.date)}`}
        right={<SubjectAvatar subject={subject} size={40} />}
      />

      <Card
        style={[
          styles.heroCard,
          {
            backgroundColor: withAlpha(subject.color, 0.1),
            borderColor: withAlpha(subject.color, 0.2),
          },
        ]}
      >
        <View style={styles.heroRow}>
          <ProgressRing
            progress={progress}
            size={92}
            strokeWidth={9}
            color={subject.color}
            label={`${Math.round(progress * 100)}%`}
            sublabel="stof"
          />
          <View style={styles.heroText}>
            <Badge
              label={countdownLabel(test.date)}
              tone={diff <= 2 ? 'warning' : 'accent'}
              icon="alarm-outline"
            />
            <AppText variant="headline" style={styles.heroTitle}>
              {test.title}
            </AppText>
            <AppText variant="caption" tone="secondary">
              Weging {formatGrade(test.weight, 1)}
              {test.weightEstimated ? ' (geschat)' : ''} · {done.length}/{total} onderdelen
              afgevinkt
            </AppText>
          </View>
        </View>
        <View style={[styles.heroDivider, { backgroundColor: withAlpha(subject.color, 0.2) }]} />
        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <AppText style={styles.statValue}>{formatGrade(required.grade)}</AppText>
            <AppText variant="caption" tone="muted">
              cijfer nodig
            </AppText>
          </View>
          <View
            style={[
              styles.heroStat,
              { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: withAlpha(subject.color, 0.25), paddingLeft: 14 },
            ]}
          >
            <AppText style={styles.statValue}>{formatGrade(target)}</AppText>
            <AppText variant="caption" tone="muted">
              jouw doel
            </AppText>
          </View>
          <View
            style={[
              styles.heroStat,
              { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: withAlpha(subject.color, 0.25), paddingLeft: 14 },
            ]}
          >
            <AppText style={styles.statValue}>{formatGrade(test.weight, 1)}</AppText>
            <AppText variant="caption" tone="muted">
              weging{test.weightEstimated ? ' (geschat)' : ''}
            </AppText>
          </View>
        </View>
      </Card>

      <SectionHeader
        title="Studiewijzer"
        subtitle="Vink af wat je al beheerst"
        actionLabel={done.length === total && total > 0 ? 'Reset' : 'Alles'}
        onAction={() => {
          if (total === 0) return;
          const allDone = done.length === total;
          test.topics.forEach((topic) => {
            const isDone = done.includes(topic.id);
            if (allDone ? isDone : !isDone) toggleTopic(test.id, topic.id);
          });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
        }}
      />

      <Card padded={false}>
        {total === 0 ? (
          <View style={styles.emptyTopics}>
            <AppText variant="body" tone="muted">
              Voor deze toets is nog geen studiewijzer toegevoegd.
            </AppText>
          </View>
        ) : (
          test.topics.map((topic, index) => {
            const isDone = done.includes(topic.id);
            return (
              <Pressable
                key={topic.id}
                onPress={() => handleToggleTopic(topic)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isDone }}
                accessibilityLabel={`${topic.label} afvinken`}
                style={({ pressed }) => [
                  styles.topicRow,
                  index > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: colors.border,
                  },
                  pressed && { backgroundColor: colors.surfaceMuted },
                ]}
              >
                <View
                  style={[
                    styles.topicCheck,
                    {
                      borderColor: isDone ? subject.color : colors.border,
                      backgroundColor: isDone ? subject.color : 'transparent',
                    },
                  ]}
                >
                  {isDone ? (
                    <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                  ) : null}
                </View>
                <AppText
                  variant="body"
                  style={[
                    styles.topicLabel,
                    isDone && {
                      textDecorationLine: 'line-through',
                      color: colors.muted,
                    },
                  ]}
                >
                  {topic.label}
                </AppText>
                {isDone ? (
                  <Ionicons name="checkmark-circle" size={17} color={subject.color} />
                ) : null}
              </Pressable>
            );
          })
        )}
      </Card>

      <SectionHeader
        title="Herinnering"
        subtitle="Een dag van tevoren om 17:00"
      />
      <Card
        style={[
          styles.reminderCard,
          reminderId
            ? { backgroundColor: colors.successSoft, borderColor: 'transparent' }
            : undefined,
        ]}
      >
        <View style={styles.reminderRow}>
          <View
            style={[
              styles.reminderIcon,
              {
                backgroundColor: reminderId
                  ? withAlpha(colors.success, 0.14)
                  : colors.accentSoft,
              },
            ]}
          >
            <Ionicons
              name={reminderId ? 'notifications' : 'notifications-outline'}
              size={20}
              color={reminderId ? colors.success : colors.accent}
            />
          </View>
          <View style={styles.reminderText}>
            <AppText variant="bodyStrong">
              {reminderId ? 'Herinnering staat aan' : 'Mis deze toets niet'}
            </AppText>
            <AppText variant="caption" tone="muted">
              {reminderId
                ? `Je krijgt een melding voor ${subject.name}.`
                : 'Je krijgt een dag van tevoren een seintje om je checklist te bekijken.'}
            </AppText>
          </View>
        </View>
        {reminderId ? (
          <Button
            label="Herinnering verwijderen"
            variant="secondary"
            size="sm"
            fullWidth
            onPress={handleRemoveReminder}
            style={styles.reminderButton}
          />
        ) : (
          <Button
            label="Herinner me"
            icon="notifications-outline"
            size="sm"
            fullWidth
            loading={scheduling}
            onPress={handleReminder}
            style={styles.reminderButton}
          />
        )}
      </Card>

      <SectionHeader title="Cijferberekening" subtitle="Wat heb je nodig?" />
      <Card>
        <View style={styles.calcRow}>
          <View style={styles.calcText}>
            <AppText variant="bodyStrong">
              {required.feasible
                ? required.alreadyMet
                  ? 'Je doel is al binnen bereik'
                  : `Haal minimaal een ${formatGrade(required.grade)}`
                : 'Niet haalbaar met deze weging'}
            </AppText>
            <AppText variant="caption" tone="muted" style={styles.calcMessage}>
              {required.message}
            </AppText>
          </View>
          <View
            style={[
              styles.calcBadge,
              {
                backgroundColor: required.feasible
                  ? withAlpha(subject.color, 0.12)
                  : colors.dangerSoft,
              },
            ]}
          >
            <AppText
              style={[
                styles.calcBadgeText,
                { color: required.feasible ? subject.color : colors.danger },
              ]}
            >
              {required.grade != null ? formatGrade(required.grade) : '–'}
            </AppText>
          </View>
        </View>
        <View style={[styles.calcFooter, { borderTopColor: colors.border }]}>
          <AppText variant="caption" tone="muted">
            Huidig gemiddelde {formatGrade(required.currentAverage)} · doel{' '}
            {formatGrade(target)}
          </AppText>
          <Pressable
            onPress={() => router.push(`/vak/${subject.id}`)}
            accessibilityRole="button"
            accessibilityLabel={`Open ${subject.name}`}
            hitSlop={8}
          >
            <AppText variant="caption" tone="accent" style={styles.calcLink}>
              Wat als? →
            </AppText>
          </Pressable>
        </View>
      </Card>

      <Card
        onPress={() => router.push(`/vak/${subject.id}`)}
        style={styles.subjectLink}
      >
        <View style={styles.subjectLinkRow}>
          <SubjectAvatar subject={subject} size={38} />
          <View style={styles.subjectLinkText}>
            <AppText variant="bodyStrong">{subject.name}</AppText>
            <AppText variant="caption" tone="muted">
              Alle cijfers, trend en benodigd cijfer
            </AppText>
          </View>
          <Ionicons name="chevron-forward" size={17} color={colors.muted} />
        </View>
      </Card>

      <AppText variant="caption" tone="muted" style={styles.footer}>
        {dataSourceLabel(data)} · Roosterkompas
      </AppText>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  heroCard: { gap: spacing.md },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  heroText: { flex: 1, gap: 4 },
  heroTitle: { lineHeight: 24 },
  heroDivider: { height: StyleSheet.hairlineWidth },
  heroStats: { flexDirection: 'row' },
  heroStat: { flex: 1, gap: 1 },
  statValue: { fontSize: 18, fontWeight: '800' },
  topicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
  },
  topicCheck: {
    width: 23,
    height: 23,
    borderRadius: 7,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topicLabel: { flex: 1, lineHeight: 20 },
  emptyTopics: { padding: spacing.lg },
  reminderCard: { gap: spacing.md },
  reminderRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  reminderIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderText: { flex: 1, gap: 2 },
  reminderButton: { marginTop: 2 },
  calcRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  calcText: { flex: 1, gap: 3 },
  calcMessage: { lineHeight: 18 },
  calcBadge: {
    width: 62,
    height: 62,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calcBadgeText: { fontSize: 25, fontWeight: '800' },
  calcFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  calcLink: { fontWeight: '700' },
  subjectLink: { marginTop: spacing.xl },
  subjectLinkRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  subjectLinkText: { flex: 1, gap: 2 },
  footer: { textAlign: 'center', marginTop: spacing.xxxl, marginBottom: 4 },
});
