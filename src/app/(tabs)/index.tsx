import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, Linking, StyleSheet, View } from 'react-native';

import { FocusCard } from '@/components/FocusCard';
import { HomeworkRow } from '@/components/HomeworkRow';
import { LessonRow } from '@/components/LessonRow';
import { TestCard } from '@/components/TestCard';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/Skeleton';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { ScrollScreen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useSchoolData, useSubjectMap } from '@/data/queries';
import { dayDiff, formatDateLong } from '@/domain/dates';
import { lessonsForDate, nextLesson } from '@/domain/schedule';
import type { Lesson, Subject } from '@/domain/types';
import { useHomeworkActions } from '@/hooks/useHomeworkActions';
import { useNotificationPermission } from '@/hooks/useNotificationPermission';
import { useNow } from '@/hooks/useNow';
import { spacing, useAppTheme } from '@/theme/theme';
import { withAlpha } from '@/utils/color';
import { dataSourceLabel } from '@/utils/dataSourceLabel';
import { settingsLabel } from '@/utils/platformText';
import { useAppStore } from '@/store/useAppStore';

export default function TodayScreen() {
  const { colors } = useAppTheme();
  const now = useNow(30_000);
  const { data, isLoading, refetch, isRefetching } = useSchoolData();
  const subjects = useSubjectMap(data?.subjects);
  const homeworkDone = useAppStore((state) => state.homeworkDone);
  const checklistDone = useAppStore((state) => state.checklistDone);
  const { planned, busyId, toggleDone, handleAgenda } = useHomeworkActions();
  const { granted, request } = useNotificationPermission();

  const greeting =
    now.getHours() < 12
      ? 'Goedemorgen'
      : now.getHours() < 18
        ? 'Goedemiddag'
        : 'Goedenavond';

  if (isLoading && !data) {
    return (
      <ScrollScreen refreshing={false}>
        <ScreenHeader eyebrow={formatDateLong(now)} title={greeting} />
        <LoadingState />
      </ScrollScreen>
    );
  }

  if (!data) {
    return (
      <ScrollScreen refreshing={isRefetching} onRefresh={() => refetch()}>
        <ScreenHeader eyebrow={formatDateLong(now)} title={greeting} />
        <EmptyState
          icon="cloud-offline-outline"
          title="Kon je dag niet laden"
          message="Probeer het opnieuw. De laatst opgeslagen gegevens blijven beschikbaar."
          actionLabel="Opnieuw proberen"
          onAction={() => refetch()}
        />
      </ScrollScreen>
    );
  }

  const todayLessons = lessonsForDate(data.lessons, now);
  const upcoming = nextLesson(data.lessons, now);
  const upcomingSubject = upcoming ? subjects.get(upcoming.subjectId) ?? null : null;
  const todayRows = todayLessons
    .map((lesson) => ({ lesson, subject: subjects.get(lesson.subjectId) }))
    .filter(
      (row): row is { lesson: Lesson; subject: Subject } => row.subject != null,
    );

  const openHomework = data.homework.filter((item) => !homeworkDone[item.id]);
  const dueTodayHomework = openHomework
    .filter((item) => dayDiff(new Date(item.due), now) <= 0)
    .sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime());
  const homeworkRows = dueTodayHomework
    .map((homework) => ({ homework, subject: subjects.get(homework.subjectId) }))
    .filter(
      (row): row is { homework: (typeof data.homework)[number]; subject: Subject } =>
        row.subject != null,
    );

  const nextTest =
    data.tests
      .filter((test) => new Date(test.date).getTime() > now.getTime())
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0] ??
    null;
  const nextTestSubject = nextTest ? subjects.get(nextTest.subjectId) ?? null : null;
  const nextTestTopicsDone = nextTest
    ? (checklistDone[nextTest.id] ?? []).length
    : 0;

  const changesToday = todayLessons.filter((lesson) => lesson.status !== 'normal').length;
  const cancelledToday = todayLessons.some((lesson) => lesson.status === 'cancelled');

  const enableNotifications = async () => {
    const ok = await request();
    if (!ok) {
      Alert.alert(
        'Meldingen staan uit',
        `Je kunt meldingen later aanzetten via de ${settingsLabel}.`,
        [
          { text: 'Later', style: 'cancel' },
          { text: 'Open instellingen', onPress: () => Linking.openSettings() },
        ],
      );
    }
  };

  return (
    <ScrollScreen refreshing={isRefetching} onRefresh={() => refetch()}>
      <ScreenHeader
        eyebrow={formatDateLong(now)}
        title={greeting}
        subtitle="Je dag in één oogopslag."
      />

      {data.fallbackReason ? (
        <Card
          style={[
            styles.alertCard,
            {
              backgroundColor: colors.warningSoft,
              borderColor: withAlpha(colors.warning, 0.24),
            },
          ]}
        >
          <View style={styles.alertRow}>
            <Ionicons name="cloud-offline-outline" size={20} color={colors.warning} />
            <View style={styles.alertTextBlock}>
              <AppText variant="bodyStrong" tone="warning">
                Live-data lukt even niet
              </AppText>
              <AppText variant="caption" tone="warning">
                {data.fallbackReason}
              </AppText>
            </View>
          </View>
        </Card>
      ) : null}

      <FocusCard
        nextLesson={upcoming}
        nextSubject={upcomingSubject}
        nextTest={nextTest}
        dueTodayCount={homeworkRows.length}
        changesToday={changesToday}
        now={now}
        onPress={() => router.push('/rooster')}
      />

      {granted === false ? (
        <Card
          style={[
            styles.permissionCard,
            {
              backgroundColor: colors.infoSoft,
              borderColor: withAlpha(colors.info, 0.22),
            },
          ]}
        >
          <View style={styles.permissionRow}>
            <View
              style={[
                styles.iconBubble,
                { backgroundColor: withAlpha(colors.info, 0.14) },
              ]}
            >
              <Ionicons name="notifications-outline" size={20} color={colors.info} />
            </View>
            <View style={styles.permissionText}>
              <AppText variant="bodyStrong">Mis nooit een lesuitval</AppText>
              <AppText variant="caption" tone="muted">
                Zet meldingen aan; je krijgt direct een seintje bij wijzigingen.
              </AppText>
            </View>
          </View>
          <Button
            label="Meldingen aanzetten"
            onPress={enableNotifications}
            variant="secondary"
            size="sm"
            fullWidth
            style={styles.permissionButton}
          />
        </Card>
      ) : null}

      {changesToday > 0 ? (
        <Card
          onPress={() => router.push('/rooster')}
          style={[
            styles.alertCard,
            {
              backgroundColor: colors.warningSoft,
              borderColor: withAlpha(colors.warning, 0.24),
            },
          ]}
        >
          <View style={styles.alertRow}>
            <Ionicons
              name={cancelledToday ? 'alert-circle' : 'swap-horizontal'}
              size={21}
              color={colors.warning}
            />
            <View style={styles.alertTextBlock}>
              <AppText variant="bodyStrong" tone="warning">
                {cancelledToday ? 'Lesuitval vandaag' : 'Roosterwijziging vandaag'}
              </AppText>
              <AppText variant="caption" tone="warning">
                {changesToday} {changesToday === 1 ? 'wijziging' : 'wijzigingen'} · bekijk je
                rooster
              </AppText>
            </View>
            <Ionicons name="chevron-forward" size={17} color={colors.warning} />
          </View>
        </Card>
      ) : null}

      <SectionHeader
        title="Vandaag"
        subtitle="Je lessen van vandaag"
        actionLabel="Week"
        onAction={() => router.push('/rooster')}
      />

      {todayRows.length === 0 ? (
        <Card>
          <View style={styles.emptyRow}>
            <View
              style={[styles.iconBubble, { backgroundColor: colors.successSoft }]}
            >
              <Ionicons name="cafe-outline" size={20} color={colors.success} />
            </View>
            <View style={styles.emptyText}>
              <AppText variant="bodyStrong">Geen les vandaag</AppText>
              <AppText variant="caption" tone="muted">
                Een vrije dag. Je volgende les staat bovenaan.
              </AppText>
            </View>
          </View>
        </Card>
      ) : (
        <Card padded={false}>
          {todayRows.map((row, index) => (
            <LessonRow
              key={row.lesson.id}
              lesson={row.lesson}
              subject={row.subject}
              now={now}
              last={index === todayRows.length - 1}
              divider={index > 0}
              dimmed={new Date(row.lesson.end).getTime() < now.getTime()}
            />
          ))}
        </Card>
      )}

      <SectionHeader
        title="Huiswerk"
        subtitle={`${homeworkRows.length} open ${homeworkRows.length === 1 ? 'taak' : 'taken'}`}
        actionLabel="Alles"
        onAction={() => router.push('/huiswerk')}
      />

      {homeworkRows.length === 0 ? (
        <Card>
          <View style={styles.emptyRow}>
            <View
              style={[styles.iconBubble, { backgroundColor: colors.successSoft }]}
            >
              <Ionicons name="checkmark-circle-outline" size={20} color={colors.success} />
            </View>
            <View style={styles.emptyText}>
              <AppText variant="bodyStrong">Niets voor vandaag</AppText>
              <AppText variant="caption" tone="muted">
                Mooi. Kijk bij Huiswerk wat er deze week nog moet.
              </AppText>
            </View>
          </View>
        </Card>
      ) : (
        <Card padded={false}>
          {homeworkRows.map((row, index) => (
            <HomeworkRow
              key={row.homework.id}
              homework={row.homework}
              subject={row.subject}
              now={now}
              done={Boolean(homeworkDone[row.homework.id])}
              planned={Boolean(planned[row.homework.id])}
              busy={busyId === row.homework.id}
              divider={index > 0}
              onToggle={() => toggleDone(row.homework.id)}
              onAgendaPress={() => handleAgenda(row.homework, row.subject)}
            />
          ))}
        </Card>
      )}

      <SectionHeader title="Volgende toets" subtitle="Zo weet je waar je naartoe werkt" />

      {nextTest && nextTestSubject ? (
        <TestCard
          test={nextTest}
          subject={nextTestSubject}
          topicsDone={nextTestTopicsDone}
          now={now}
          onPress={() => router.push(`/toets/${nextTest.id}`)}
        />
      ) : (
        <Card>
          <View style={styles.emptyRow}>
            <View
              style={[styles.iconBubble, { backgroundColor: colors.surfaceMuted }]}
            >
              <Ionicons name="calendar-outline" size={20} color={colors.muted} />
            </View>
            <View style={styles.emptyText}>
              <AppText variant="bodyStrong">Geen toetsen gepland</AppText>
              <AppText variant="caption" tone="muted">
                Je hebt even geen aankomende toetsen.
              </AppText>
            </View>
          </View>
        </Card>
      )}

      <AppText variant="caption" tone="muted" style={styles.footer}>
        {dataSourceLabel(data)} · Roosterkompas
      </AppText>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  permissionCard: { marginTop: spacing.md, gap: 12 },
  permissionRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  iconBubble: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionText: { flex: 1, gap: 2 },
  permissionButton: { marginTop: 2 },
  alertCard: { marginTop: spacing.md },
  alertRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  alertTextBlock: { flex: 1, gap: 2 },
  emptyRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  emptyText: { flex: 1, gap: 2 },
  footer: { textAlign: 'center', marginTop: spacing.xxxl, marginBottom: 4 },
});
