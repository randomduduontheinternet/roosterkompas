import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { ScrollScreen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { LoadingState } from '@/components/ui/Skeleton';
import { useSchoolData, useSubjectMap } from '@/data/queries';
import { formatDateShort, formatTime, relativeDayLabel } from '@/domain/dates';
import type { EloAssignment, Homework, Subject, Test } from '@/domain/types';
import { useHomeworkActions } from '@/hooks/useHomeworkActions';
import { useNow } from '@/hooks/useNow';
import { spacing, useAppTheme } from '@/theme/theme';
import { useAppStore } from '@/store/useAppStore';
import { dataSourceLabel } from '@/utils/dataSourceLabel';

type EloTab = 'opdrachten' | 'studiewijzers';

export default function EloScreen() {
  const { colors } = useAppTheme();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<EloTab>(
    params.tab === 'studiewijzers' ? 'studiewijzers' : 'opdrachten',
  );
  const [selected, setSelected] = useState<EloAssignment | null>(null);
  const now = useNow(60_000);
  const { data, isLoading, isRefetching, refetch } = useSchoolData();
  const subjects = useSubjectMap(data?.subjects);
  const homeworkDone = useAppStore((state) => state.homeworkDone);
  const checklistDone = useAppStore((state) => state.checklistDone);
  const { planned, busyId, toggleDone, handleAgenda } = useHomeworkActions();

  useEffect(() => {
    if (params.tab === 'studiewijzers' || params.tab === 'opdrachten') {
      setTab(params.tab);
    }
  }, [params.tab]);

  const assignments = data?.assignments ?? [];
  const studyGuides = data?.studyGuides ?? [];
  const openAssignments = assignments.filter((item) => !item.completed);
  const doneAssignments = assignments.filter((item) => item.completed);

  const homeworkRows = useMemo(() => {
    const rows = (data?.homework ?? [])
      .map((homework) => ({ homework, subject: subjects.get(homework.subjectId) }))
      .filter(
        (row): row is { homework: Homework; subject: Subject } =>
          row.subject != null,
      );
    return rows.sort((a, b) => {
      const doneA = homeworkDone[a.homework.id] ? 1 : 0;
      const doneB = homeworkDone[b.homework.id] ? 1 : 0;
      if (doneA !== doneB) return doneA - doneB;
      return (
        new Date(a.homework.due).getTime() - new Date(b.homework.due).getTime()
      );
    });
  }, [data?.homework, homeworkDone, subjects]);

  const upcomingTests = useMemo(
    () =>
      (data?.tests ?? [])
        .filter((test) => new Date(test.date).getTime() > now.getTime())
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [data?.tests, now],
  );

  if (isLoading && !data) {
    return (
      <ScrollScreen refreshing={false}>
        <ScreenHeader title="ELO" subtitle="Opdrachten, huiswerk en studiewijzers" showBack />
        <LoadingState />
      </ScrollScreen>
    );
  }

  if (!data) {
    return (
      <ScrollScreen refreshing={isRefetching} onRefresh={() => refetch()}>
        <ScreenHeader title="ELO" subtitle="Opdrachten, huiswerk en studiewijzers" showBack />
        <EmptyState
          icon="cloud-offline-outline"
          title="Kon je ELO niet laden"
          message="Probeer het opnieuw."
          actionLabel="Opnieuw proberen"
          onAction={() => refetch()}
        />
      </ScrollScreen>
    );
  }

  return (
    <ScrollScreen refreshing={isRefetching} onRefresh={() => refetch()}>
      <ScreenHeader
        title="ELO"
        eyebrow="Roosterkompas"
        subtitle="Opdrachten, huiswerk en studiewijzers op één plek."
        showBack
      />

      <SegmentedControl
        options={[
          { label: 'Opdrachten / Huiswerk', value: 'opdrachten' },
          { label: 'Studiewijzers / Toetsen', value: 'studiewijzers' },
        ]}
        value={tab}
        onChange={(value) => setTab(value as EloTab)}
      />

      {tab === 'opdrachten' ? (
        <>
          <Card
            style={[
              styles.summaryCard,
              { backgroundColor: colors.accentSoft, borderColor: 'transparent' },
            ]}
          >
            <View style={styles.summaryRow}>
              <View style={styles.summaryText}>
                <AppText variant="bodyStrong">
                  {openAssignments.length + homeworkRows.filter((row) => !homeworkDone[row.homework.id]).length}{' '}
                  open taken
                </AppText>
                <AppText variant="caption" tone="muted">
                  {openAssignments.length} ELO-opdrachten ·{' '}
                  {homeworkRows.filter((row) => !homeworkDone[row.homework.id]).length}{' '}
                  huiswerktaken
                </AppText>
              </View>
              {homeworkRows.some((row) => !homeworkDone[row.homework.id]) ? (
                <Button
                  label="Plan week"
                  size="sm"
                  variant="secondary"
                  icon="sparkles-outline"
                  onPress={() => router.push('/plan')}
                />
              ) : null}
            </View>
          </Card>

          <SectionHeader
            title="ELO-opdrachten"
            subtitle={
              doneAssignments.length > 0
                ? `${openAssignments.length} open · ${doneAssignments.length} afgerond`
                : `${openAssignments.length} open`
            }
          />
          {assignments.length === 0 ? (
            <Card>
              <EmptyState
                icon="document-text-outline"
                title="Geen ELO-opdrachten"
                message={
                  data.isDemo
                    ? 'In demo-data staan hier voorbeeldopdrachten.'
                    : 'Er zijn geen opdrachten gevonden voor deze periode.'
                }
              />
            </Card>
          ) : (
            <Card padded={false}>
              {[...openAssignments, ...doneAssignments].map((assignment, index) => (
                <AssignmentRow
                  key={assignment.id}
                  assignment={assignment}
                  subject={subjects.get(assignment.subjectId ?? '')}
                  divider={index > 0}
                  onPress={() => setSelected(assignment)}
                />
              ))}
            </Card>
          )}

          <SectionHeader
            title="Huiswerk uit je agenda"
            subtitle={`${homeworkRows.length} ${homeworkRows.length === 1 ? 'taak' : 'taken'}`}
          />
          {homeworkRows.length === 0 ? (
            <Card>
              <EmptyState
                icon="checkmark-done-outline"
                title="Geen huiswerk"
                message="Er staan geen huiswerktaken in je agenda."
              />
            </Card>
          ) : (
            <Card padded={false}>
              {homeworkRows.map((row, index) => {
                const done = Boolean(homeworkDone[row.homework.id]);
                return (
                  <View
                    key={row.homework.id}
                    style={[
                      styles.homeworkRow,
                      index > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: colors.border,
                      },
                      done && styles.doneRow,
                    ]}
                  >
                    <Pressable
                      onPress={() => toggleDone(row.homework.id)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: done }}
                      accessibilityLabel={`${row.homework.title} afvinken`}
                      hitSlop={8}
                    >
                      <Ionicons
                        name={done ? 'checkmark-circle' : 'ellipse-outline'}
                        size={23}
                        color={done ? colors.success : colors.muted}
                      />
                    </Pressable>
                    <View style={styles.homeworkText}>
                      <AppText
                        variant="bodyStrong"
                        numberOfLines={2}
                        style={done ? styles.doneText : undefined}
                      >
                        {row.homework.title}
                      </AppText>
                      <AppText variant="caption" tone="muted">
                        {row.subject.name} · {relativeDayLabel(row.homework.due, now)}
                      </AppText>
                    </View>
                    {busyId === row.homework.id ? (
                      <ActivityIndicator color={colors.accent} />
                    ) : (
                      <IconButton
                        name={planned[row.homework.id] ? 'calendar' : 'calendar-outline'}
                        accessibilityLabel="In agenda zetten"
                        color={
                          planned[row.homework.id] ? colors.success : colors.textSecondary
                        }
                        onPress={() => handleAgenda(row.homework, row.subject)}
                      />
                    )}
                  </View>
                );
              })}
            </Card>
          )}
        </>
      ) : (
        <>
          <SectionHeader
            title="Studiewijzers"
            subtitle={`${studyGuides.filter((guide) => !guide.archived).length} actief`}
          />
          {studyGuides.length === 0 ? (
            <Card>
              <EmptyState
                icon="reader-outline"
                title="Geen studiewijzers"
                message={
                  data.isDemo
                    ? 'In demo-data staan hier voorbeeldstudiewijzers.'
                    : 'Er zijn geen studiewijzers gevonden. Probeer het later opnieuw.'
                }
              />
            </Card>
          ) : (
            <View style={styles.guideList}>
              {studyGuides.map((guide) => (
                <Card key={guide.id}>
                  <View style={styles.guideHeader}>
                    <View style={styles.guideTitleRow}>
                      <Ionicons name="reader-outline" size={17} color={colors.accent} />
                      <AppText variant="bodyStrong" style={styles.guideTitle}>
                        {guide.title}
                      </AppText>
                    </View>
                    {guide.archived ? <Badge label="Archief" tone="neutral" /> : null}
                  </View>
                  {guide.start && guide.end ? (
                    <AppText variant="caption" tone="muted" style={styles.guidePeriod}>
                      {formatDateShort(guide.start)} t/m {formatDateShort(guide.end)}
                    </AppText>
                  ) : null}
                  {guide.description ? (
                    <AppText variant="caption" tone="secondary" style={styles.guideBody}>
                      {guide.description}
                    </AppText>
                  ) : null}
                </Card>
              ))}
            </View>
          )}

          <SectionHeader
            title="Toetsen"
            subtitle={`${upcomingTests.length} aankomend`}
          />
          {upcomingTests.length === 0 ? (
            <Card>
              <EmptyState
                icon="calendar-outline"
                title="Geen toetsen gepland"
                message="Zodra er een toets in je rooster staat, zie je hem hier."
              />
            </Card>
          ) : (
            <Card padded={false}>
              {upcomingTests.map((test, index) => (
                <TestRow
                  key={test.id}
                  test={test}
                  subject={subjects.get(test.subjectId)}
                  topicsDone={(checklistDone[test.id] ?? []).length}
                  divider={index > 0}
                />
              ))}
            </Card>
          )}
        </>
      )}

      <AppText variant="caption" tone="muted" style={styles.footer}>
        ELO · {dataSourceLabel(data)}
      </AppText>

      <Modal
        visible={selected != null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setSelected(null)}
      >
        <View style={[styles.modalRoot, { backgroundColor: colors.overlay }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setSelected(null)}
            accessibilityRole="button"
            accessibilityLabel="Sluit opdracht"
          />
          <View
            accessibilityViewIsModal
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={[styles.modalIcon, { backgroundColor: colors.accentSoft }]}>
                <Ionicons name="document-text-outline" size={20} color={colors.accent} />
              </View>
              <View style={styles.modalHeaderText}>
                <AppText variant="headline" numberOfLines={3}>
                  {selected?.title ?? ''}
                </AppText>
                <AppText variant="caption" tone="muted">
                  {[
                    subjects.get(selected?.subjectId ?? '')?.name,
                    selected?.due
                      ? `inleveren ${formatDateShort(selected.due)}`
                      : 'geen deadline',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </AppText>
              </View>
              <Badge
                label={selected?.completed ? 'Afgerond' : 'Open'}
                tone={selected?.completed ? 'success' : 'accent'}
              />
            </View>

            <ScrollView
              style={styles.modalBody}
              contentContainerStyle={styles.modalBodyContent}
            >
              <AppText variant="body" tone="secondary" selectable>
                {selected?.description ??
                  'Er is geen omschrijving meegegeven voor deze opdracht.'}
              </AppText>
            </ScrollView>

            <Button label="Sluit" onPress={() => setSelected(null)} />
          </View>
        </View>
      </Modal>
    </ScrollScreen>
  );
}

function AssignmentRow({
  assignment,
  subject,
  divider,
  onPress,
}: {
  assignment: EloAssignment;
  subject?: Subject;
  divider: boolean;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open opdracht ${assignment.title}`}
      accessibilityHint="Toont de volledige omschrijving"
      style={[
        styles.assignmentRow,
        divider && {
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.border,
        },
        assignment.completed && styles.doneRow,
      ]}
    >
      <View
        style={[
          styles.assignmentIcon,
          {
            backgroundColor: assignment.completed
              ? colors.successSoft
              : colors.accentSoft,
          },
        ]}
      >
        <Ionicons
          name={assignment.completed ? 'checkmark' : 'document-text-outline'}
          size={18}
          color={assignment.completed ? colors.success : colors.accent}
        />
      </View>
      <View style={styles.assignmentText}>
        <AppText variant="bodyStrong" numberOfLines={2}>
          {assignment.title}
        </AppText>
        <AppText variant="caption" tone="muted">
          {subject?.name ?? 'School'} ·{' '}
          {assignment.due
            ? `inleveren ${formatDateShort(assignment.due)}`
            : 'geen deadline'}
        </AppText>
        {assignment.description ? (
          <AppText variant="caption" tone="secondary" numberOfLines={2}>
            {assignment.description}
          </AppText>
        ) : null}
      </View>
      <Badge
        label={assignment.completed ? 'Afgerond' : 'Open'}
        tone={assignment.completed ? 'success' : 'accent'}
      />
    </Pressable>
  );
}

function TestRow({
  test,
  subject,
  topicsDone,
  divider,
}: {
  test: Test;
  subject?: Subject;
  topicsDone: number;
  divider: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={() => router.push(`/toets/${test.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${test.title}, ${formatDateShort(test.date)}`}
      style={({ pressed }) => [
        styles.testRow,
        divider && {
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.border,
        },
        pressed && { backgroundColor: colors.surfaceMuted },
      ]}
    >
      <View style={[styles.testDate, { backgroundColor: colors.warningSoft }]}>
        <AppText variant="caption" tone="warning" style={styles.testDateDay}>
          {formatDateShort(test.date).split(' ')[0]}
        </AppText>
        <AppText variant="bodyStrong" tone="warning">
          {new Date(test.date).getDate()}
        </AppText>
      </View>
      <View style={styles.testText}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {test.title}
        </AppText>
        <AppText variant="caption" tone="muted">
          {subject?.name ?? 'School'} · {formatTime(test.date)} · weging{' '}
          {test.weight}
        </AppText>
        {test.topics.length > 0 ? (
          <AppText variant="caption" tone="muted">
            Checklist {topicsDone}/{test.topics.length}
          </AppText>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={17} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  summaryCard: { marginTop: spacing.md },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  summaryText: { flex: 1, gap: 2 },
  assignmentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    paddingHorizontal: spacing.lg,
    paddingVertical: 13,
  },
  assignmentIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  assignmentText: { flex: 1, gap: 2 },
  doneRow: { opacity: 0.58 },
  doneText: { textDecorationLine: 'line-through' },
  homeworkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: spacing.lg,
    paddingVertical: 11,
  },
  homeworkText: { flex: 1, gap: 2 },
  guideList: { gap: spacing.md },
  guideHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  guideTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 },
  guideTitle: { flex: 1 },
  guidePeriod: { marginTop: 5 },
  guideBody: { marginTop: 6, lineHeight: 18 },
  testRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
  },
  testDate: {
    width: 42,
    height: 46,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  testDateDay: {
    textTransform: 'uppercase',
    fontSize: 9.5,
    fontWeight: '800',
  },
  testText: { flex: 1, gap: 2 },
  footer: { textAlign: 'center', marginTop: spacing.xxxl, marginBottom: 4 },
  modalRoot: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  modalCard: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    gap: spacing.md,
    maxHeight: '80%',
  },
  modalHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 11 },
  modalIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalHeaderText: { flex: 1, gap: 2 },
  modalBody: { flexGrow: 0 },
  modalBodyContent: { paddingVertical: 2 },
});
