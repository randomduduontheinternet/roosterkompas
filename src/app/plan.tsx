import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { ScrollScreen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SubjectDot } from '@/components/ui/SubjectDot';
import { useSchoolData, useSubjectMap } from '@/data/queries';
import { formatDateShort, formatTime } from '@/domain/dates';
import { buildStudyPlan } from '@/domain/planner';
import type { Homework, Subject } from '@/domain/types';
import {
  CalendarPermissionError,
  CalendarUnavailableError,
  createHomeworkEvent,
} from '@/services/calendar';
import { useAppStore } from '@/store/useAppStore';
import { dataSourceLabel } from '@/utils/dataSourceLabel';
import { spacing, useAppTheme } from '@/theme/theme';

const TIME_PRESETS = [
  { label: '15:30–18:00', start: '15:30', end: '18:00' },
  { label: '16:00–20:00', start: '16:00', end: '20:00' },
  { label: '19:00–21:30', start: '19:00', end: '21:30' },
];

export default function PlanScreen() {
  const { colors } = useAppTheme();
  const { data, isLoading } = useSchoolData();
  const subjects = useSubjectMap(data?.subjects);
  const homeworkDone = useAppStore((state) => state.homeworkDone);
  const planned = useAppStore((state) => state.plannedHomework);
  const studyStart = useAppStore((state) => state.studyStart);
  const studyEnd = useAppStore((state) => state.studyEnd);
  const includeWeekend = useAppStore((state) => state.includeWeekend);
  const setStudyWindow = useAppStore((state) => state.setStudyWindow);
  const setIncludeWeekend = useAppStore((state) => state.setIncludeWeekend);
  const setPlanned = useAppStore((state) => state.setPlannedHomework);
  const [busy, setBusy] = useState(false);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [nowRef] = useState(() => new Date());

  const openHomework = useMemo(
    () =>
      (data?.homework ?? []).filter(
        (homework) => !homeworkDone[homework.id] && !planned[homework.id],
      ),
    [data?.homework, homeworkDone, planned],
  );

  const plan = useMemo(
    () =>
      buildStudyPlan({
        lessons: (data?.lessons ?? []).filter((lesson) => lesson.status !== 'cancelled'),
        homework: openHomework,
        includeWeekend,
        studyStart,
        studyEnd,
        now: nowRef,
      }),
    [data?.lessons, openHomework, includeWeekend, studyStart, studyEnd, nowRef],
  );

  const suggestionRows = plan.suggestions
    .map((suggestion) => ({
      suggestion,
      homework: openHomework.find((item) => item.id === suggestion.homeworkId) ?? null,
      subject: subjects.get(
        openHomework.find((item) => item.id === suggestion.homeworkId)?.subjectId ?? '',
      ),
    }))
    .filter(
      (
        row,
      ): row is {
        suggestion: (typeof plan.suggestions)[number];
        homework: Homework;
        subject: Subject;
      } => row.homework != null && row.subject != null,
    );

  const unscheduledRows = plan.unscheduledHomeworkIds
    .map((homeworkId) => {
      const homework = openHomework.find((item) => item.id === homeworkId);
      return homework
        ? { homework, subject: subjects.get(homework.subjectId) }
        : null;
    })
    .filter(
      (row): row is { homework: Homework; subject: Subject } =>
        row != null && row.subject != null,
    );

  const selectedRows = suggestionRows.filter(
    (row) => !excluded.includes(row.homework.id),
  );
  const selectedMinutes = selectedRows.reduce(
    (sum, row) => sum + row.suggestion.minutes,
    0,
  );

  const toggleRow = (homeworkId: string) => {
    Haptics.selectionAsync().catch(() => undefined);
    setExcluded((current) =>
      current.includes(homeworkId)
        ? current.filter((id) => id !== homeworkId)
        : [...current, homeworkId],
    );
  };

  const applyPlan = async () => {
    if (busy || selectedRows.length === 0) return;
    setBusy(true);
    let created = 0;

    try {
      for (const row of selectedRows) {
        const start = new Date(row.suggestion.start);
        const end = new Date(row.suggestion.end);
        const event = await createHomeworkEvent({
          homework: row.homework,
          subject: row.subject,
          start,
          end,
        });
        setPlanned(row.homework.id, {
          ...event,
          start: start.toISOString(),
          end: end.toISOString(),
        });
        created += 1;
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );
      Alert.alert(
        'Je week staat in je agenda',
        `${created} ${created === 1 ? 'studeerblok is' : 'studeerblokken zijn'} toegevoegd. Je krijgt een herinnering een dag en een uur van tevoren.`,
      );
    } catch (error) {
      if (created > 0) {
        Alert.alert(
          'Deels gelukt',
          `${created} van ${selectedRows.length} blokken zijn toegevoegd. ${errorText(error)}`,
        );
      } else if (error instanceof CalendarPermissionError) {
        Alert.alert(
          'Agenda-toegang nodig',
          'Geef Roosterkompas toegang tot je agenda om je studieplan in te plannen.',
        );
      } else if (error instanceof CalendarUnavailableError) {
        Alert.alert('Geen schrijfbare agenda', error.message);
      } else {
        Alert.alert('Agenda', errorText(error));
      }
    } finally {
      setBusy(false);
    }
  };

  if (isLoading && !data) {
    return (
      <ScrollScreen refreshing={false}>
        <ScreenHeader title="Plan je week" subtitle="Slimme studieblokken" showBack />
      </ScrollScreen>
    );
  }

  return (
    <ScrollScreen refreshing={false}>
      <ScreenHeader
        title="Plan je week"
        eyebrow="Slim plannen"
        subtitle="We zoeken vrije blokken vóór elke deadline."
        showBack
      />

      <Card
        style={[
          styles.heroCard,
          {
            backgroundColor: colors.accentSoft,
            borderColor: 'transparent',
          },
        ]}
      >
        <View style={styles.heroRow}>
          <View style={[styles.heroIcon, { backgroundColor: colors.surface }]}>
            <Ionicons name="sparkles" size={22} color={colors.accent} />
          </View>
          <View style={styles.heroText}>
            <AppText variant="bodyStrong">
              {suggestionRows.length === 0
                ? 'Geen blokken nodig'
                : selectedRows.length === 0
                  ? 'Geen blokken gekozen'
                  : `${selectedRows.length} ${selectedRows.length === 1 ? 'blok' : 'blokken'} gekozen`}
            </AppText>
            <AppText variant="caption" tone="muted">
              {suggestionRows.length === 0
                ? 'Je open taken passen al binnen je planning, of er is niets open.'
                : selectedRows.length === 0
                  ? 'Vink een of meer blokken aan om ze in je agenda te zetten.'
                  : `${Math.round((selectedMinutes / 60) * 10) / 10} uur studie, verdeeld over je week.`}
            </AppText>
          </View>
        </View>
      </Card>

      <SectionHeader title="Studievenster" subtitle="Wanneer wil je studeren?" />
      <Card>
        <View style={styles.presets}>
          {TIME_PRESETS.map((preset) => {
            const active =
              studyStart === preset.start && studyEnd === preset.end;
            return (
              <Pressable
                key={preset.label}
                onPress={() => setStudyWindow(preset.start, preset.end)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[
                  styles.preset,
                  {
                    backgroundColor: active ? colors.accentStrong : colors.surfaceMuted,
                    borderColor: active ? colors.accentStrong : colors.border,
                  },
                ]}
              >
                <AppText
                  variant="label"
                  style={{ color: active ? colors.onAccent : colors.textSecondary }}
                >
                  {preset.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
        <View style={[styles.switchRow, { borderTopColor: colors.border }]}>
          <View style={styles.switchText}>
            <AppText variant="bodyStrong">Weekend meenemen</AppText>
            <AppText variant="caption" tone="muted">
              Ook zaterdag en zondag gebruiken als studiemoment.
            </AppText>
          </View>
          <Switch
            value={includeWeekend}
            onValueChange={setIncludeWeekend}
            trackColor={{ false: colors.surfaceMuted, true: colors.accent }}
            thumbColor="#FFFFFF"
          />
        </View>
      </Card>

      {suggestionRows.length === 0 && unscheduledRows.length === 0 ? (
        <Card style={styles.emptyCard}>
          <EmptyState
            icon="checkmark-done-outline"
            title="Niets te plannen"
            message="Je hebt geen open huiswerk meer. Nieuwe taken verschijnen hier vanzelf."
            actionLabel="Terug"
            onAction={() => router.back()}
          />
        </Card>
      ) : null}

      {suggestionRows.length > 0 ? (
        <>
          <SectionHeader
            title="Voorstel"
            subtitle="Urgente taken eerst, in vrije blokken"
          />
          <Card padded={false}>
            {suggestionRows.map((row, index) => {
              const selected = !excluded.includes(row.homework.id);
              return (
                <Pressable
                  key={row.homework.id}
                  onPress={() => toggleRow(row.homework.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={`${row.homework.title}, ${formatDateShort(row.suggestion.start)} ${formatTime(row.suggestion.start)}`}
                  style={({ pressed }) => [
                    styles.suggestionRow,
                    index > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: colors.border,
                    },
                    !selected && styles.rowExcluded,
                    pressed && { backgroundColor: colors.surfaceMuted },
                  ]}
                >
                  <View
                    style={[
                      styles.dateBox,
                      { backgroundColor: colors.surfaceMuted },
                    ]}
                  >
                    <AppText variant="caption" tone="muted" style={styles.dateBoxDay}>
                      {formatDateShort(row.suggestion.start).split(' ')[0]}
                    </AppText>
                    <AppText style={styles.dateBoxNumber}>
                      {new Date(row.suggestion.start).getDate()}
                    </AppText>
                  </View>
                  <View style={styles.suggestionInfo}>
                    <View style={styles.suggestionTitleRow}>
                      <SubjectDot color={row.subject.color} size={7} />
                      <AppText
                        variant="bodyStrong"
                        numberOfLines={1}
                        style={styles.suggestionTitle}
                      >
                        {row.homework.title}
                      </AppText>
                    </View>
                    <AppText variant="caption" tone="muted">
                      {row.subject.name} · {formatTime(row.suggestion.start)}–
                      {formatTime(row.suggestion.end)} · {row.suggestion.minutes} min
                    </AppText>
                  </View>
                  <View
                    style={[
                      styles.rowCheck,
                      {
                        borderColor: selected ? colors.accent : colors.border,
                        backgroundColor: selected ? colors.accent : 'transparent',
                      },
                    ]}
                  >
                    {selected ? (
                      <Ionicons name="checkmark" size={14} color={colors.onAccent} />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </Card>

          <Button
            label={
              busy
                ? 'Bezig met toevoegen…'
                : selectedRows.length === 0
                  ? 'Selecteer minstens één blok'
                  : `Zet ${selectedRows.length} ${selectedRows.length === 1 ? 'blok' : 'blokken'} in agenda`
            }
            icon="calendar-outline"
            loading={busy}
            disabled={selectedRows.length === 0}
            onPress={applyPlan}
            fullWidth
            style={styles.applyButton}
          />
          <AppText variant="caption" tone="muted" style={styles.applyHint}>
            Je krijgt een herinnering een dag en een uur van tevoren. Je kunt
            afspraken later verwijderen via de agenda-app.
          </AppText>
        </>
      ) : null}

      {unscheduledRows.length > 0 ? (
        <>
          <SectionHeader
            title="Niet ingepland"
            subtitle="Hiervoor is nog geen passend moment"
          />
          <Card padded={false}>
            {unscheduledRows.map((row, index) => (
              <View
                key={row.homework.id}
                style={[
                  styles.unscheduledRow,
                  index > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: colors.border,
                  },
                ]}
              >
                <View style={[styles.warningIcon, { backgroundColor: colors.warningSoft }]}>
                  <Ionicons name="alert-circle-outline" size={17} color={colors.warning} />
                </View>
                <View style={styles.suggestionInfo}>
                  <AppText variant="bodyStrong" numberOfLines={1}>
                    {row.homework.title}
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    {row.subject.name} · deadline {formatDateShort(row.homework.due)}
                  </AppText>
                </View>
                <Badge label="Geen plek" tone="warning" />
              </View>
            ))}
          </Card>
          <AppText variant="caption" tone="muted" style={styles.unscheduledHint}>
            Tip: kies een ruimer studievenster of neem het weekend mee.
          </AppText>
        </>
      ) : null}

      {Object.keys(planned).length > 0 ? (
        <Card style={styles.plannedCard}>
          <View style={styles.plannedRow}>
            <Ionicons name="checkmark-circle" size={18} color={colors.success} />
            <AppText variant="caption" tone="muted" style={styles.plannedText}>
              {Object.keys(planned).length}{' '}
              {Object.keys(planned).length === 1 ? 'taak staat' : 'taken staan'} al in
              je agenda. Die slaan we over.
            </AppText>
          </View>
        </Card>
      ) : null}

      <AppText variant="caption" tone="muted" style={styles.footer}>
        Agenda-koppeling · {dataSourceLabel(data)}
      </AppText>
    </ScrollScreen>
  );
}

function errorText(error: unknown): string {
  if (error instanceof CalendarUnavailableError) {
    return 'Er is geen schrijfbare agenda gevonden.';
  }
  if (error instanceof CalendarPermissionError) {
    return 'Agenda-toegang is niet gegeven.';
  }
  if (error instanceof Error && error.message.includes('permission')) {
    return 'Agenda-toegang is niet gegeven.';
  }
  return 'Probeer het opnieuw.';
}

const styles = StyleSheet.create({
  heroCard: { marginBottom: spacing.md },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroText: { flex: 1, gap: 2 },
  presets: { flexDirection: 'row', gap: 7 },
  preset: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  switchText: { flex: 1, gap: 2 },
  emptyCard: { marginTop: spacing.lg },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
  },
  rowExcluded: { opacity: 0.48 },
  rowCheck: {
    width: 23,
    height: 23,
    borderRadius: 7,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateBox: {
    width: 44,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  dateBoxDay: {
    textTransform: 'uppercase',
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  dateBoxNumber: { fontSize: 17, fontWeight: '800', lineHeight: 20 },
  suggestionInfo: { flex: 1, gap: 2 },
  suggestionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  suggestionTitle: { flex: 1 },
  applyButton: { marginTop: spacing.lg },
  applyHint: { textAlign: 'center', marginTop: spacing.sm, fontSize: 11 },
  unscheduledRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
  },
  warningIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unscheduledHint: { marginTop: spacing.sm, fontSize: 11 },
  plannedCard: { marginTop: spacing.lg },
  plannedRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  plannedText: { flex: 1 },
  footer: { textAlign: 'center', marginTop: spacing.xxxl, marginBottom: 4 },
});
