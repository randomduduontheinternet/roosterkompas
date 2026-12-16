import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { HomeworkRow } from '@/components/HomeworkRow';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { ScrollScreen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { LoadingState } from '@/components/ui/Skeleton';
import { useSchoolData, useSubjectMap } from '@/data/queries';
import { dayDiff } from '@/domain/dates';
import type { Homework, Subject } from '@/domain/types';
import { useHomeworkActions } from '@/hooks/useHomeworkActions';
import { useNow } from '@/hooks/useNow';
import { spacing, useAppTheme } from '@/theme/theme';
import { useAppStore } from '@/store/useAppStore';
import { dataSourceLabel } from '@/utils/dataSourceLabel';

type DecoratedHomework = { homework: Homework; subject: Subject };

export default function HomeworkScreen() {
  const { colors } = useAppTheme();
  const now = useNow(30_000);
  const { data, isLoading, isRefetching, refetch } = useSchoolData();
  const subjects = useSubjectMap(data?.subjects);
  const homeworkDone = useAppStore((state) => state.homeworkDone);
  const { planned, busyId, toggleDone, handleAgenda } = useHomeworkActions();
  const [showDone, setShowDone] = useState(false);

  if (isLoading && !data) {
    return (
      <ScrollScreen refreshing={false}>
        <ScreenHeader title="Huiswerk" subtitle="Wat moet er nog gebeuren?" />
        <LoadingState />
      </ScrollScreen>
    );
  }

  if (!data) {
    return (
      <ScrollScreen refreshing={isRefetching} onRefresh={() => refetch()}>
        <ScreenHeader title="Huiswerk" subtitle="Wat moet er nog gebeuren?" />
        <EmptyState
          icon="cloud-offline-outline"
          title="Kon je huiswerk niet laden"
          message="Probeer het opnieuw."
          actionLabel="Opnieuw proberen"
          onAction={() => refetch()}
        />
      </ScrollScreen>
    );
  }

  const decorated: DecoratedHomework[] = data.homework
    .map((homework) => ({ homework, subject: subjects.get(homework.subjectId) }))
    .filter(
      (row): row is DecoratedHomework =>
        row.subject != null && !homeworkDone[row.homework.id],
    )
    .sort((a, b) => new Date(a.homework.due).getTime() - new Date(b.homework.due).getTime());

  const doneItems: DecoratedHomework[] = data.homework
    .map((homework) => ({ homework, subject: subjects.get(homework.subjectId) }))
    .filter(
      (row): row is DecoratedHomework =>
        row.subject != null && Boolean(homeworkDone[row.homework.id]),
    )
    .sort((a, b) => new Date(a.homework.due).getTime() - new Date(b.homework.due).getTime());

  const overdue = decorated.filter(
    (row) => dayDiff(new Date(row.homework.due), now) < 0,
  );
  const today = decorated.filter(
    (row) => dayDiff(new Date(row.homework.due), now) === 0,
  );
  const tomorrow = decorated.filter(
    (row) => dayDiff(new Date(row.homework.due), now) === 1,
  );
  const thisWeek = decorated.filter((row) => {
    const diff = dayDiff(new Date(row.homework.due), now);
    return diff >= 2 && diff <= 7;
  });
  const later = decorated.filter(
    (row) => dayDiff(new Date(row.homework.due), now) > 7,
  );

  const renderGroup = (title: string, items: DecoratedHomework[], subtitle?: string) => {
    if (items.length === 0) return null;
    return (
      <View key={title}>
        <SectionHeader
          title={`${title} · ${items.length}`}
          subtitle={subtitle}
        />
        <Card padded={false}>
          {items.map((row, index) => (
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
      </View>
    );
  };

  return (
    <ScrollScreen refreshing={isRefetching} onRefresh={() => refetch()}>
      <ScreenHeader title="Huiswerk" subtitle="Wat moet er nog gebeuren?" />

      <Card style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <View style={styles.summaryStat}>
            <AppText style={styles.summaryValue}>{decorated.length}</AppText>
            <AppText variant="caption" tone="muted">
              open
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
                styles.summaryValue,
                { color: overdue.length > 0 ? colors.danger : colors.text },
              ]}
            >
              {overdue.length + today.length}
            </AppText>
            <AppText variant="caption" tone="muted">
              vandaag
            </AppText>
          </View>
          <View
            style={[
              styles.summaryStat,
              { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.border },
            ]}
          >
            <AppText style={[styles.summaryValue, { color: colors.success }]}>
              {Object.keys(planned).length}
            </AppText>
            <AppText variant="caption" tone="muted">
              in agenda
            </AppText>
          </View>
        </View>
      </Card>

      {decorated.length > 0 ? (
        <Card
          style={[
            styles.planCard,
            { backgroundColor: colors.accentSoft, borderColor: 'transparent' },
          ]}
        >
          <View style={styles.planRow}>
            <View style={[styles.planIcon, { backgroundColor: colors.surface }]}>
              <Ionicons name="sparkles" size={20} color={colors.accent} />
            </View>
            <View style={styles.planText}>
              <AppText variant="bodyStrong">Plan je week in één tik</AppText>
              <AppText variant="caption" tone="muted">
                We zoeken vrije blokken vóór elke deadline.
              </AppText>
            </View>
          </View>
          <Button
            label="Plan mijn week"
            icon="calendar-outline"
            onPress={() => router.push('/plan')}
            size="sm"
            fullWidth
            style={styles.planButton}
          />
        </Card>
      ) : (
        <Card style={[styles.planCard, { backgroundColor: colors.successSoft, borderColor: 'transparent' }]}>
          <View style={styles.planRow}>
            <View style={[styles.planIcon, { backgroundColor: colors.surface }]}>
              <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            </View>
            <View style={styles.planText}>
              <AppText variant="bodyStrong">Alles is afgerond</AppText>
              <AppText variant="caption" tone="muted">
                Je hebt geen open huiswerk meer. Lekker bezig.
              </AppText>
            </View>
          </View>
        </Card>
      )}

      {decorated.length === 0 && doneItems.length === 0 ? (
        <EmptyState
          icon="checkmark-done-outline"
          title="Geen huiswerk"
          message="Er staat niets open. Nieuwe taken verschijnen hier vanzelf."
        />
      ) : null}

      {renderGroup('Te laat', overdue, 'Deze taken hadden al af moeten zijn')}
      {renderGroup('Vandaag', today)}
      {renderGroup('Morgen', tomorrow)}
      {renderGroup('Deze week', thisWeek)}
      {renderGroup('Later', later)}

      {doneItems.length > 0 ? (
        <View>
          <SectionHeader
            title="Afgerond"
            subtitle={`${doneItems.length} ${doneItems.length === 1 ? 'taak' : 'taken'}`}
            actionLabel={showDone ? 'Verberg' : 'Toon'}
            onAction={() => setShowDone((value) => !value)}
          />
          {showDone ? (
            <Card padded={false}>
              {doneItems.map((row, index) => (
                <HomeworkRow
                  key={row.homework.id}
                  homework={row.homework}
                  subject={row.subject}
                  now={now}
                  done
                  planned={Boolean(planned[row.homework.id])}
                  busy={busyId === row.homework.id}
                  divider={index > 0}
                  onToggle={() => toggleDone(row.homework.id)}
                  onAgendaPress={() => handleAgenda(row.homework, row.subject)}
                />
              ))}
            </Card>
          ) : (
            <Card>
              <View style={styles.doneTeaser}>
                <Badge label={`${doneItems.length} afgerond`} tone="success" icon="checkmark" />
                <AppText variant="caption" tone="muted">
                  Je afgeronde taken zijn verborgen.
                </AppText>
              </View>
            </Card>
          )}
        </View>
      ) : null}

      <AppText variant="caption" tone="muted" style={styles.footer}>
        {dataSourceLabel(data)} · Roosterkompas
      </AppText>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  summaryCard: { marginBottom: spacing.md },
  summaryRow: { flexDirection: 'row' },
  summaryStat: { flex: 1, alignItems: 'center', gap: 1 },
  summaryValue: { fontSize: 22, fontWeight: '800' },
  planCard: { gap: 12, marginBottom: 4 },
  planRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  planIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planText: { flex: 1, gap: 2 },
  planButton: { marginTop: 2 },
  doneTeaser: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  footer: { textAlign: 'center', marginTop: spacing.xxxl, marginBottom: 4 },
});
