import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { TestCard } from '@/components/TestCard';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { ScrollScreen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { LoadingState } from '@/components/ui/Skeleton';
import { SubjectAvatar } from '@/components/ui/SubjectDot';
import { useSchoolData, useSubjectMap } from '@/data/queries';
import {
  formatGrade,
  formatSignedGrade,
  gradesForSubject,
  weightedAverage,
} from '@/domain/grades';
import type { Grade, Subject } from '@/domain/types';
import { useNow } from '@/hooks/useNow';
import { spacing, useAppTheme } from '@/theme/theme';
import { useAppStore } from '@/store/useAppStore';
import { dataSourceLabel } from '@/utils/dataSourceLabel';

type SubjectSummary = {
  subject: Subject;
  grades: Grade[];
  average: number | null;
  target: number;
};

export default function GradesScreen() {
  const { colors } = useAppTheme();
  const params = useLocalSearchParams<{ view?: string }>();
  const [view, setView] = useState(params.view === 'toetsen' ? 'toetsen' : 'cijfers');
  const now = useNow(60_000);
  const { data, isLoading, isRefetching, refetch } = useSchoolData();
  const subjects = useSubjectMap(data?.subjects);
  const targets = useAppStore((state) => state.targets);
  const checklistDone = useAppStore((state) => state.checklistDone);

  useEffect(() => {
    if (params.view === 'toetsen' || params.view === 'cijfers') {
      setView(params.view);
    }
  }, [params.view]);

  if (isLoading && !data) {
    return (
      <ScrollScreen refreshing={false}>
        <ScreenHeader title="Cijfers" subtitle="Inzicht in je voortgang" />
        <LoadingState />
      </ScrollScreen>
    );
  }

  if (!data) {
    return (
      <ScrollScreen refreshing={isRefetching} onRefresh={() => refetch()}>
        <ScreenHeader title="Cijfers" subtitle="Inzicht in je voortgang" />
        <EmptyState
          icon="cloud-offline-outline"
          title="Kon je cijfers niet laden"
          message="Probeer het opnieuw."
          actionLabel="Opnieuw proberen"
          onAction={() => refetch()}
        />
      </ScrollScreen>
    );
  }

  const summaries: SubjectSummary[] = data.subjects
    .map((subject) => {
      const grades = gradesForSubject(data.grades, subject.id);
      return {
        subject,
        grades,
        average: weightedAverage(grades),
        target: targets[subject.id] ?? subject.target,
      };
    })
    .sort((a, b) => a.subject.name.localeCompare(b.subject.name, 'nl'));

  const withGrades = summaries.filter((summary) => summary.average != null);
  const overall = weightedAverage(data.grades);
  const belowTarget = withGrades.filter(
    (summary) => (summary.average ?? 0) < summary.target,
  ).length;

  const upcomingTests = data.tests
    .filter((test) => new Date(test.date).getTime() > now.getTime())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <ScrollScreen refreshing={isRefetching} onRefresh={() => refetch()}>
      <ScreenHeader title="Cijfers" subtitle="Inzicht in je voortgang" />

      <SegmentedControl
        options={[
          { label: 'Cijfers', value: 'cijfers' },
          { label: 'Toetsen', value: 'toetsen' },
        ]}
        value={view}
        onChange={setView}
      />

      {(data.dataWarnings?.length ?? 0) > 0 ? (
        <Card
          style={[
            styles.warningCard,
            { backgroundColor: colors.warningSoft, borderColor: 'transparent' },
          ]}
        >
          <View style={styles.warningHeader}>
            <Ionicons name="information-circle-outline" size={18} color={colors.warning} />
            <AppText variant="bodyStrong" tone="warning" style={styles.warningTitle}>
              Live-gegevens niet compleet
            </AppText>
          </View>
          {(data.dataWarnings ?? []).slice(0, 4).map((warning, index) => (
            <AppText
              key={`${index}-${warning}`}
              variant="caption"
              tone="muted"
              style={styles.warningText}
            >
              • {warning}
            </AppText>
          ))}
          {(data.dataWarnings?.length ?? 0) > 4 ? (
            <AppText variant="caption" tone="muted" style={styles.warningText}>
              En nog {(data.dataWarnings?.length ?? 0) - 4} andere melding(en) in Instellingen.
            </AppText>
          ) : null}
        </Card>
      ) : null}

      {view === 'cijfers' ? (
        <>
          <Card style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <View style={styles.summaryMain}>
                <AppText variant="caption" tone="muted" style={styles.summaryLabel}>
                  GEWOGEN GEMIDDELDE
                </AppText>
                <AppText style={styles.overall}>{formatGrade(overall)}</AppText>
              </View>
              <View style={styles.summaryStats}>
                <View style={styles.summaryStat}>
                  <AppText style={styles.statValue}>{withGrades.length}</AppText>
                  <AppText variant="caption" tone="muted">
                    vakken
                  </AppText>
                </View>
                <View
                  style={[
                    styles.summaryStat,
                    { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.border },
                  ]}
                >
                  <AppText
                    style={[
                      styles.statValue,
                      { color: belowTarget > 0 ? colors.warning : colors.success },
                    ]}
                  >
                    {belowTarget}
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    onder doel
                  </AppText>
                </View>
              </View>
            </View>
            <View style={styles.tipRow}>
              <Ionicons name="bulb-outline" size={14} color={colors.accent} />
              <AppText variant="caption" tone="muted" style={styles.tipText}>
                Tik op een vak voor je gemiddelde, trend en benodigde cijfer.
              </AppText>
            </View>
          </Card>

          <View style={styles.listHeader}>
            <AppText variant="headline">Per vak</AppText>
            <Badge label="doel per vak" tone="neutral" />
          </View>

          <Card padded={false}>
            {summaries.map((summary, index) => {
              const delta =
                summary.average != null ? summary.average - summary.target : null;
              const deltaColor =
                delta == null
                  ? colors.muted
                  : delta >= 0
                    ? colors.success
                    : delta >= -0.5
                      ? colors.warning
                      : colors.danger;

              return (
                <Pressable
                  key={summary.subject.id}
                  onPress={() => router.push(`/vak/${summary.subject.id}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`${summary.subject.name}, gemiddelde ${formatGrade(summary.average)}`}
                  style={({ pressed }) => [
                    styles.subjectRow,
                    index > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: colors.border,
                    },
                    pressed && { backgroundColor: colors.surfaceMuted },
                  ]}
                >
                  <SubjectAvatar subject={summary.subject} size={42} />
                  <View style={styles.subjectInfo}>
                    <AppText variant="bodyStrong" numberOfLines={1}>
                      {summary.subject.name}
                    </AppText>
                    <AppText variant="caption" tone="muted">
                      {summary.grades.length}{' '}
                      {summary.grades.length === 1 ? 'cijfer' : 'cijfers'} · doel{' '}
                      {formatGrade(summary.target)}
                    </AppText>
                  </View>
                  <View style={styles.subjectScore}>
                    <AppText style={styles.subjectAverage}>
                      {formatGrade(summary.average)}
                    </AppText>
                    {delta != null ? (
                      <AppText
                        variant="caption"
                        style={{ color: deltaColor, fontWeight: '700' }}
                      >
                        {formatSignedGrade(delta)}
                      </AppText>
                    ) : null}
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.muted} />
                </Pressable>
              );
            })}
          </Card>
        </>
      ) : (
        <>
          <View style={styles.listHeader}>
            <AppText variant="headline">Aankomende toetsen</AppText>
            <Badge label={`${upcomingTests.length}`} tone="accent" />
          </View>

          {upcomingTests.length === 0 ? (
            <EmptyState
              icon="calendar-outline"
              title="Geen toetsen gepland"
              message="Zodra er een toets in je rooster staat, zie je hem hier met afteller en checklist."
            />
          ) : (
            <View style={styles.testList}>
              {upcomingTests.map((test) => {
                const subject = subjects.get(test.subjectId);
                if (!subject) return null;
                return (
                  <TestCard
                    key={test.id}
                    test={test}
                    subject={subject}
                    topicsDone={(checklistDone[test.id] ?? []).length}
                    now={now}
                    onPress={() => router.push(`/toets/${test.id}`)}
                  />
                );
              })}
            </View>
          )}
        </>
      )}

      <AppText variant="caption" tone="muted" style={styles.footer}>
        {dataSourceLabel(data)} · Roosterkompas
      </AppText>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  warningCard: { marginTop: spacing.md, gap: 5 },
  warningHeader: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  warningTitle: { flex: 1 },
  warningText: { fontSize: 11.5, lineHeight: 17 },
  summaryCard: { marginTop: spacing.md, marginBottom: spacing.xl },
  summaryRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  summaryMain: { flex: 1 },
  summaryLabel: { letterSpacing: 0.8, fontSize: 10.5, fontWeight: '700' },
  overall: { fontSize: 42, lineHeight: 48, fontWeight: '800', letterSpacing: -1.4 },
  summaryStats: { flexDirection: 'row', paddingBottom: 5 },
  summaryStat: { minWidth: 62, paddingLeft: 14, gap: 1 },
  statValue: { fontSize: 18, fontWeight: '800' },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(120,130,150,0.18)',
  },
  tipText: { flex: 1, fontSize: 11 },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  subjectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: spacing.lg,
    paddingVertical: 13,
  },
  subjectInfo: { flex: 1, gap: 2 },
  subjectScore: { alignItems: 'flex-end', minWidth: 44 },
  subjectAverage: { fontSize: 19, fontWeight: '800', letterSpacing: -0.4 },
  testList: { gap: spacing.md },
  footer: { textAlign: 'center', marginTop: spacing.xxxl, marginBottom: 4 },
});
