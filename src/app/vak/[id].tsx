import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { GradeSlider } from '@/components/GradeSlider';
import { TrendChart } from '@/components/TrendChart';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { ScrollScreen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { LoadingState } from '@/components/ui/Skeleton';
import { SubjectAvatar } from '@/components/ui/SubjectDot';
import { useSchoolData, useSubjectMap } from '@/data/queries';
import {
  formatGrade,
  formatSignedGrade,
  gradesForSubject,
  requiredGrade,
  trendValues,
  weightedAverage,
  whatIfAverage,
} from '@/domain/grades';
import { formatDateShort, formatTime } from '@/domain/dates';
import type { Grade } from '@/domain/types';
import { spacing, useAppTheme } from '@/theme/theme';
import { useAppStore } from '@/store/useAppStore';
import { dataSourceLabel } from '@/utils/dataSourceLabel';

const KIND_LABELS: Record<Grade['kind'], string> = {
  toets: 'Toets',
  opdracht: 'Opdracht',
  mondeling: 'Mondeling',
  praktijk: 'Praktijk',
};

export default function SubjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useAppTheme();
  const { data, isLoading, isRefetching, refetch } = useSchoolData();
  const subjects = useSubjectMap(data?.subjects);
  const targetOverrides = useAppStore((state) => state.targets);
  const setTarget = useAppStore((state) => state.setTarget);
  const [whatIf, setWhatIf] = useState(6.5);

  if (isLoading && !data) {
    return (
      <ScrollScreen refreshing={false}>
        <ScreenHeader title="Vak" showBack />
        <LoadingState />
      </ScrollScreen>
    );
  }

  const subject = subjects.get(id ?? '');
  if (!data || !subject) {
    return (
      <ScrollScreen refreshing={isRefetching} onRefresh={() => refetch()}>
        <ScreenHeader title="Vak" showBack />
        <EmptyState
          icon="school-outline"
          title="Vak niet gevonden"
          message="Dit vak staat niet in je gegevens."
          actionLabel="Terug"
          onAction={() => router.back()}
        />
      </ScrollScreen>
    );
  }

  const grades = gradesForSubject(data.grades, subject.id);
  const average = weightedAverage(grades);
  const target = targetOverrides[subject.id] ?? subject.target;
  const delta = average != null ? average - target : null;

  const nextTest =
    data.tests
      .filter(
        (test) =>
          test.subjectId === subject.id && new Date(test.date).getTime() > Date.now(),
      )
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0] ??
    null;

  const required = nextTest
    ? requiredGrade(grades, target, nextTest.weight)
    : null;
  const simulatedAverage = whatIfAverage(grades, whatIf, nextTest?.weight ?? 2);
  const simulatedDelta =
    simulatedAverage != null && average != null ? simulatedAverage - average : null;

  const trend = trendValues(grades);
  const closedTestCount = grades.filter((grade) => grade.kind === 'toets').length;

  return (
    <ScrollScreen refreshing={isRefetching} onRefresh={() => refetch()}>
      <ScreenHeader
        title={subject.name}
        showBack
        eyebrow="Vakoverzicht"
        subtitle={`${grades.length} ${grades.length === 1 ? 'cijfer' : 'cijfers'} · doel ${formatGrade(target)}`}
        right={<SubjectAvatar subject={subject} size={40} />}
      />

      <Card style={styles.heroCard}>
        <View style={styles.heroRow}>
          <View style={styles.heroMain}>
            <AppText variant="caption" tone="muted" style={styles.eyebrow}>
              GEWOGEN GEMIDDELDE
            </AppText>
            <View style={styles.averageRow}>
              <AppText style={[styles.average, { color: subject.color }]}>
                {formatGrade(average)}
              </AppText>
              {delta != null ? (
                <Badge
                  label={`${formatSignedGrade(delta)} vs doel`}
                  tone={delta >= 0 ? 'success' : delta >= -0.5 ? 'warning' : 'danger'}
                />
              ) : null}
            </View>
            <AppText variant="caption" tone="muted">
              {grades.length > 0
                ? `Gebaseerd op ${grades.length} ${grades.length === 1 ? 'beoordeling' : 'beoordelingen'}`
                : 'Nog geen cijfers binnen'}
            </AppText>
          </View>
        </View>
        {trend.length >= 2 ? (
          <View style={styles.chart}>
            <TrendChart values={trend} target={target} color={subject.color} />
          </View>
        ) : null}
      </Card>

      <SectionHeader
        title="Jouw doel"
        subtitle="Sleep om je streefcijfer per vak aan te passen"
      />
      <Card>
        <View style={styles.goalRow}>
          <AppText variant="bodyStrong">Streefcijfer</AppText>
          <AppText style={[styles.goalValue, { color: subject.color }]}>
            {formatGrade(target)}
          </AppText>
        </View>
        <GradeSlider
          value={target}
          onChange={(value) => setTarget(subject.id, value)}
          color={subject.color}
        />
        <View style={[styles.goalHint, { borderTopColor: colors.border }]}>
          <Ionicons name="flag-outline" size={14} color={colors.muted} />
          <AppText variant="caption" tone="muted" style={styles.goalHintText}>
            {average == null
              ? 'Je doel wordt gebruikt voor de benodigd-cijferberekening.'
              : delta != null && delta >= 0
                ? 'Je zit op of boven je doel. Mooi werk.'
                : 'Je doel is gebruikt om het benodigde cijfer te berekenen.'}
          </AppText>
        </View>
      </Card>

      <SectionHeader
        title="Benodigd cijfer"
        subtitle={
          nextTest
            ? `Voor ${nextTest.title} · weging ${formatGrade(nextTest.weight, 1)}`
            : 'Zodra er een toets gepland staat'
        }
      />
      {nextTest && required ? (
        <Card
          style={[
            styles.requiredCard,
            {
              backgroundColor: required.feasible ? colors.surface : colors.dangerSoft,
              borderColor: required.feasible
                ? colors.border
                : 'rgba(185,28,28,0.2)',
            },
          ]}
        >
          <View style={styles.requiredRow}>
            <View
              style={[
                styles.requiredGradeBox,
                {
                  backgroundColor: required.feasible
                    ? subject.color
                    : colors.danger,
                },
              ]}
            >
              <AppText style={styles.requiredGrade}>
                {required.grade != null ? formatGrade(required.grade) : '–'}
              </AppText>
              <AppText style={styles.requiredGradeLabel}>NODIG</AppText>
            </View>
            <View style={styles.requiredText}>
              <AppText variant="bodyStrong">
                {nextTest.title}
              </AppText>
              <AppText variant="caption" tone="muted">
                {formatDateShort(nextTest.date)} · {formatTime(nextTest.date)}
              </AppText>
              <AppText variant="caption" tone="secondary" style={styles.requiredMessage}>
                {required.message}
              </AppText>
            </View>
          </View>
          <View style={[styles.requiredFooter, { borderTopColor: colors.border }]}>
            <AppText variant="caption" tone="muted">
              {closedTestCount} toets
              {closedTestCount === 1 ? '' : 'en'} afgerond · doel{' '}
              {formatGrade(target)}
            </AppText>
            <Badge
              label={required.alreadyMet ? 'Op koers' : 'Nog niet gehaald'}
              tone={required.alreadyMet ? 'success' : 'warning'}
            />
          </View>
        </Card>
      ) : (
        <Card>
          <View style={styles.noTestRow}>
            <View
              style={[styles.noTestIcon, { backgroundColor: colors.accentSoft }]}
            >
              <Ionicons name="calendar-outline" size={20} color={colors.accent} />
            </View>
            <View style={styles.noTestText}>
              <AppText variant="bodyStrong">Geen toets gepland</AppText>
              <AppText variant="caption" tone="muted">
                Je ziet hier welk cijfer je nodig hebt zodra er een toets in je
                rooster staat.
              </AppText>
            </View>
          </View>
        </Card>
      )}

      <SectionHeader
        title="Wat als?"
        subtitle="Verschuif het cijfer en zie je nieuwe gemiddelde"
      />
      <Card>
        <View style={styles.whatIfHeader}>
          <View>
            <AppText variant="caption" tone="muted">
              Stel, je haalt een
            </AppText>
            <AppText style={[styles.whatIfValue, { color: subject.color }]}>
              {formatGrade(whatIf)}
            </AppText>
          </View>
          <View style={styles.whatIfResult}>
            <AppText variant="caption" tone="muted">
              Nieuw gemiddelde
            </AppText>
            <View style={styles.whatIfResultRow}>
              <AppText style={styles.whatIfAverage}>
                {formatGrade(simulatedAverage)}
              </AppText>
              {simulatedDelta != null ? (
                <Badge
                  tone={simulatedDelta >= 0 ? 'success' : 'danger'}
                  label={formatSignedGrade(simulatedDelta)}
                  icon={simulatedDelta >= 0 ? 'trending-up' : 'trending-down'}
                />
              ) : null}
            </View>
          </View>
        </View>
        <GradeSlider
          value={whatIf}
          onChange={setWhatIf}
          color={subject.color}
        />
        <AppText variant="caption" tone="muted" style={styles.whatIfHint}>
          {nextTest
            ? `Gerekend met weging ${formatGrade(nextTest.weight, 1)} van ${nextTest.title}.`
            : 'Er is nog geen toets; we rekenen met een weging van 2,0.'}
        </AppText>
      </Card>

      <SectionHeader
        title="Cijfers"
        subtitle={
          grades.length > 0 ? 'Nieuwste cijfers bovenaan' : 'Nog geen cijfers'
        }
      />

      {grades.length === 0 ? (
        <Card>
          <EmptyState
            icon="document-text-outline"
            title="Nog geen cijfers"
            message="Zodra je eerste cijfer binnen is, zie je hier je voortgang."
          />
        </Card>
      ) : (
        <Card padded={false}>
          {[...grades].reverse().map((grade, index) => {
            const good = grade.value >= 6;
            return (
              <View
                key={grade.id}
                style={[
                  styles.gradeRow,
                  index > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.gradeValue,
                    {
                      backgroundColor: good ? colors.successSoft : colors.dangerSoft,
                    },
                  ]}
                >
                  <AppText
                    style={[
                      styles.gradeNumber,
                      { color: good ? colors.success : colors.danger },
                    ]}
                  >
                    {formatGrade(grade.value)}
                  </AppText>
                </View>
                <View style={styles.gradeInfo}>
                  <AppText variant="bodyStrong" numberOfLines={1}>
                    {grade.description}
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    {KIND_LABELS[grade.kind]} · weging{' '}
                    {formatGrade(grade.weight, 1)} ·{' '}
                    {formatDateShort(grade.date)}
                  </AppText>
                </View>
              </View>
            );
          })}
        </Card>
      )}

      {nextTest ? (
        <Card
          onPress={() => router.push(`/toets/${nextTest.id}`)}
          style={styles.testLink}
        >
          <View style={styles.testLinkRow}>
            <View
              style={[styles.testLinkIcon, { backgroundColor: colors.warningSoft }]}
            >
              <Ionicons name="alarm-outline" size={20} color={colors.warning} />
            </View>
            <View style={styles.testLinkText}>
              <AppText variant="bodyStrong">{nextTest.title}</AppText>
              <AppText variant="caption" tone="muted">
                Bekijk de studiewijzer-checklist en zet een herinnering
              </AppText>
            </View>
            <Ionicons name="chevron-forward" size={17} color={colors.muted} />
          </View>
        </Card>
      ) : null}

      <AppText variant="caption" tone="muted" style={styles.footer}>
        {dataSourceLabel(data)} · Roosterkompas
      </AppText>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  heroCard: { gap: 4 },
  heroRow: { flexDirection: 'row', alignItems: 'flex-start' },
  heroMain: { flex: 1, gap: 3 },
  eyebrow: { letterSpacing: 0.8, fontSize: 10.5, fontWeight: '700' },
  averageRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  average: { fontSize: 46, lineHeight: 52, fontWeight: '800', letterSpacing: -1.6 },
  chart: { marginTop: spacing.lg },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  goalValue: { fontSize: 24, fontWeight: '800' },
  goalHint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: spacing.sm,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  goalHintText: { flex: 1 },
  requiredCard: { gap: spacing.md },
  requiredRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  requiredGradeBox: {
    width: 86,
    height: 86,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  requiredGrade: { color: '#FFFFFF', fontSize: 32, fontWeight: '800', lineHeight: 36 },
  requiredGradeLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  requiredText: { flex: 1, gap: 2 },
  requiredMessage: { marginTop: 4, lineHeight: 18 },
  requiredFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  noTestRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  noTestIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noTestText: { flex: 1, gap: 2 },
  whatIfHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    gap: 12,
  },
  whatIfValue: { fontSize: 34, fontWeight: '800', lineHeight: 40 },
  whatIfResult: { alignItems: 'flex-end', gap: 2 },
  whatIfResultRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  whatIfAverage: { fontSize: 24, fontWeight: '800' },
  whatIfHint: { marginTop: 2, textAlign: 'center', fontSize: 11 },
  gradeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
  },
  gradeValue: {
    width: 48,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradeNumber: { fontSize: 17, fontWeight: '800' },
  gradeInfo: { flex: 1, gap: 2 },
  testLink: { marginTop: spacing.xl },
  testLinkRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  testLinkIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  testLinkText: { flex: 1, gap: 2 },
  footer: { textAlign: 'center', marginTop: spacing.xxxl, marginBottom: 4 },
});
