import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { LessonRow } from '@/components/LessonRow';
import { WeekStrip } from '@/components/WeekStrip';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { ScrollScreen } from '@/components/ui/Screen';
import { LoadingState } from '@/components/ui/Skeleton';
import { useSchoolData, useSubjectMap } from '@/data/queries';
import {
  addDays,
  formatDateLong,
  formatTime,
  parseDateKey,
  sameDay,
  startOfWeek,
} from '@/domain/dates';
import { lessonsForDate, pickLessonToSimulate } from '@/domain/schedule';
import type { Lesson, Subject } from '@/domain/types';
import { useNotificationPermission } from '@/hooks/useNotificationPermission';
import { useNow } from '@/hooks/useNow';
import { spacing, radius, useAppTheme } from '@/theme/theme';
import { withAlpha } from '@/utils/color';
import { dataSourceLabel } from '@/utils/dataSourceLabel';
import { useAppStore } from '@/store/useAppStore';

function safeDate(value: string | undefined): Date {
  if (value) {
    const parsed = parseDateKey(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

export default function ScheduleScreen() {
  const { colors } = useAppTheme();
  const params = useLocalSearchParams<{ date?: string }>();
  const now = useNow(30_000);
  const { data, isLoading, isRefetching, refetch } = useSchoolData();
  const subjects = useSubjectMap(data?.subjects);
  const cancelLesson = useAppStore((state) => state.cancelLesson);
  const changeRoom = useAppStore((state) => state.changeRoom);
  const { request } = useNotificationPermission();
  const [selected, setSelected] = useState(() => safeDate(params.date));
  const [roomEdit, setRoomEdit] = useState<{ lesson: Lesson; subject: Subject } | null>(
    null,
  );
  const [roomDraft, setRoomDraft] = useState('');

  useEffect(() => {
    if (params.date) setSelected(safeDate(params.date));
  }, [params.date]);

  const monday = useMemo(() => startOfWeek(selected), [selected]);
  const days = useMemo(
    () => [0, 1, 2, 3, 4].map((offset) => addDays(monday, offset)),
    [monday],
  );

  if (isLoading && !data) {
    return (
      <ScrollScreen refreshing={false}>
        <ScreenHeader title="Rooster" subtitle="Je week in één oogopslag" />
        <LoadingState />
      </ScrollScreen>
    );
  }

  if (!data) {
    return (
      <ScrollScreen refreshing={isRefetching} onRefresh={() => refetch()}>
        <ScreenHeader title="Rooster" subtitle="Je week in één oogopslag" />
        <EmptyState
          icon="cloud-offline-outline"
          title="Kon je rooster niet laden"
          message="Probeer het opnieuw."
          actionLabel="Opnieuw proberen"
          onAction={() => refetch()}
        />
      </ScrollScreen>
    );
  }

  const selectedLessons = lessonsForDate(data.lessons, selected);
  const isLive = !data.isDemo;
  const rows = selectedLessons
    .map((lesson) => ({ lesson, subject: subjects.get(lesson.subjectId) }))
    .filter(
      (row): row is { lesson: Lesson; subject: Subject } => row.subject != null,
    );
  const changes = selectedLessons.filter((lesson) => lesson.status !== 'normal');
  const isToday = sameDay(selected, now);
  const dayLabel = isToday
    ? 'Vandaag'
    : sameDay(selected, addDays(now, 1))
      ? 'Morgen'
      : formatDateLong(selected);

  const askPermission = async (): Promise<boolean> => {
    try {
      return await request();
    } catch {
      return false;
    }
  };

  const simulateCancellation = () => {
    const dayTarget = [...selectedLessons]
      .reverse()
      .find(
        (lesson) =>
          lesson.status === 'normal' && new Date(lesson.start).getTime() > now.getTime(),
      );
    const target = dayTarget ?? pickLessonToSimulate(data.lessons, now);
    if (!target) {
      Alert.alert(
        'Geen les gevonden',
        'Er is geen toekomstige les meer om uitval op te simuleren.',
      );
      return;
    }
    const subject = subjects.get(target.subjectId);
    Alert.alert(
      'Lesuitval simuleren',
      `${subject?.name ?? 'Les'} · ${formatTime(target.start)}–${formatTime(target.end)} · ${target.room}`,
      [
        { text: 'Annuleer', style: 'cancel' },
        {
          text: 'Simuleer',
          onPress: async () => {
            const granted = await askPermission();
            cancelLesson(target.id);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
              () => undefined,
            );
            if (granted) {
              Alert.alert(
                'Uitval gesimuleerd',
                'De les is uitgevallen. Je krijgt zo een melding, net als in het echt.',
              );
            } else {
              Alert.alert(
                'Uitval gesimuleerd',
                'De les is uitgevallen. Zet meldingen aan in Instellingen om hier een seintje over te krijgen.',
              );
            }
          },
        },
      ],
    );
  };

  const openLessonActions = (lesson: Lesson, subject: Subject) => {
    if (isLive) {      Alert.alert(
        subject.name,
        `${formatTime(lesson.start)}–${formatTime(lesson.end)} · ${lesson.room} · ${lesson.teacher}${
          lesson.changeNote ? `\n\n${lesson.changeNote}` : ''
        }`,
        [{ text: 'Sluit' }],
      );
      return;
    }

    const buttons: Parameters<typeof Alert.alert>[2] = [];

    if (lesson.status !== 'cancelled') {
      buttons.push({
        text: 'Uitval melden',
        style: 'destructive',
        onPress: () => {
          Alert.alert(
            'Uitval melden',
            `${subject.name} · ${formatTime(lesson.start)}–${formatTime(lesson.end)}`,
            [
              { text: 'Annuleer', style: 'cancel' },
              {
                text: 'Markeer als uitval',
                style: 'destructive',
                onPress: () => {
                  cancelLesson(lesson.id);
                  Haptics.notificationAsync(
                    Haptics.NotificationFeedbackType.Warning,
                  ).catch(() => undefined);
                },
              },
            ],
          );
        },
      });
    }

    if (lesson.status !== 'cancelled') {
      buttons.push({
        text: 'Lokaal wijzigen',
        onPress: () => {
          if (Platform.OS === 'ios') {
            Alert.prompt(
              'Lokaal wijzigen',
              `${subject.name} · ${formatTime(lesson.start)}`,
              (value) => {
                const room = value.trim();
                if (!room || room === lesson.room) return;
                changeRoom(lesson.id, room);
                Haptics.selectionAsync().catch(() => undefined);
              },
              'plain-text',
              lesson.room,
            );
            return;
          }

          // Android kent geen Alert.prompt; gebruik daarom een klein modal.
          setRoomDraft(lesson.room);
          setRoomEdit({ lesson, subject });
        },
      });
    }

    buttons.push({ text: 'Annuleer', style: 'cancel' });
    Alert.alert(
      subject.name,
      `${formatTime(lesson.start)}–${formatTime(lesson.end)} · ${lesson.room} · ${lesson.teacher}`,
      buttons,
    );
  };

  const saveRoom = () => {
    if (roomEdit) {
      const room = roomDraft.trim();
      if (room && room !== roomEdit.lesson.room) {
        changeRoom(roomEdit.lesson.id, room);
        Haptics.selectionAsync().catch(() => undefined);
      }
    }
    setRoomEdit(null);
  };

  return (
    <ScrollScreen refreshing={isRefetching} onRefresh={() => refetch()}>
      <ScreenHeader title="Rooster" subtitle="Je week in één oogopslag" />

      <WeekStrip
        days={days}
        selected={selected}
        now={now}
        lessons={data.lessons}
        onSelect={setSelected}
        onPrevious={() => setSelected(addDays(selected, -7))}
        onNext={() => setSelected(addDays(selected, 7))}
        onToday={() => setSelected(new Date())}
      />

      {!isLive ? (
        <Card
          style={[
            styles.demoCard,
            { backgroundColor: colors.accentSoft, borderColor: 'transparent' },
          ]}
        >
          <View style={styles.demoRow}>
            <View style={[styles.demoIcon, { backgroundColor: colors.surface }]}>
              <Ionicons name="flask-outline" size={19} color={colors.accent} />
            </View>
            <View style={styles.demoText}>
              <AppText variant="bodyStrong">Test een roosterwijziging</AppText>
              <AppText variant="caption" tone="muted">
                Simuleer uitval en zie direct hoe de melding werkt.
              </AppText>
            </View>
            <Button
              label="Simuleer"
              size="sm"
              variant="secondary"
              onPress={simulateCancellation}
            />
          </View>
        </Card>
      ) : null}

      <View style={styles.dayHeader}>
        <View style={styles.dayTitle}>
          <AppText variant="headline">{dayLabel}</AppText>
          <AppText variant="caption" tone="muted">
            {formatDateLong(selected)}
            {rows.length > 0
              ? ` · ${rows.length} ${rows.length === 1 ? 'les' : 'lessen'}`
              : ''}
          </AppText>
        </View>
        {changes.length > 0 ? (
          <Badge
            label={`${changes.length} ${changes.length === 1 ? 'wijziging' : 'wijzigingen'}`}
            tone="warning"
            icon="swap-horizontal"
          />
        ) : (
          <Badge label="Geen wijzigingen" tone="success" icon="checkmark" />
        )}
      </View>

      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon="cafe-outline"
            title="Geen lessen"
            message={
              isToday
                ? 'Je hebt vandaag vrij. Geniet ervan.'
                : 'Op deze dag staan geen lessen in je rooster.'
            }
          />
        </Card>
      ) : (
        <Card padded={false}>
          {rows.map((row, index) => (
            <LessonRow
              key={row.lesson.id}
              lesson={row.lesson}
              subject={row.subject}
              now={now}
              last={index === rows.length - 1}
              divider={index > 0}
              dimmed={new Date(row.lesson.end).getTime() < now.getTime()}
              onPress={() => openLessonActions(row.lesson, row.subject)}
            />
          ))}
        </Card>
      )}

      <Card
        style={[
          styles.tipCard,
          {
            backgroundColor: colors.surface,
            borderColor: withAlpha(colors.accent, 0.16),
          },
        ]}
      >
        <Ionicons name="information-circle-outline" size={18} color={colors.accent} />
        <AppText variant="caption" tone="muted" style={styles.tipText}>
          {isLive
            ? 'Je rooster komt rechtstreeks uit Magister. Tik op een les voor de details. Wijzigingen en uitval verschijnen automatisch; de app controleert elke twee minuten.'
            : 'Tik op een les om uitval te melden of een lokaal te wijzigen. Wijzigingen worden lokaal opgeslagen en blijven staan na het herstarten van de app.'}
        </AppText>
      </Card>

      {!isToday ? (
        <Button
          label="Terug naar vandaag"
          icon="today-outline"
          variant="ghost"
          onPress={() => setSelected(new Date())}
          style={styles.todayButton}
        />
      ) : null}

      <AppText variant="caption" tone="muted" style={styles.footer}>
        {dataSourceLabel(data)} · Roosterkompas
      </AppText>

      <Modal
        visible={roomEdit != null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setRoomEdit(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[styles.roomModalRoot, { backgroundColor: colors.overlay }]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setRoomEdit(null)}
            accessibilityRole="button"
            accessibilityLabel="Sluit lokaal wijzigen"
          />
          <View
            accessibilityViewIsModal
            style={[
              styles.roomCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.roomHeader}>
              <View style={[styles.roomIcon, { backgroundColor: colors.accentSoft }]}>
                <Ionicons name="location-outline" size={20} color={colors.accent} />
              </View>
              <View style={styles.roomHeaderText}>
                <AppText variant="headline">Lokaal wijzigen</AppText>
                <AppText variant="caption" tone="muted">
                  {roomEdit
                    ? `${roomEdit.subject.name} · ${formatTime(roomEdit.lesson.start)}–${formatTime(roomEdit.lesson.end)}`
                    : ''}
                </AppText>
              </View>
            </View>
            <AppText variant="label" tone="muted">
              Nieuw lokaal
            </AppText>
            <TextInput
              value={roomDraft}
              onChangeText={setRoomDraft}
              autoFocus
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={saveRoom}
              placeholder="Bijv. B204"
              placeholderTextColor={colors.muted}
              selectionColor={colors.accent}
              style={[
                styles.roomInput,
                {
                  color: colors.text,
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                },
              ]}
              accessibilityLabel="Nieuw lokaal"
            />
            <View style={styles.roomButtons}>
              <Button
                label="Annuleer"
                variant="ghost"
                onPress={() => setRoomEdit(null)}
                style={styles.roomButton}
              />
              <Button
                label="Opslaan"
                icon="checkmark"
                onPress={saveRoom}
                style={styles.roomButton}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  demoCard: { marginTop: spacing.lg, marginBottom: spacing.xl },
  demoRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  demoIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoText: { flex: 1, gap: 2 },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: spacing.md,
  },
  dayTitle: { flex: 1, gap: 2 },
  tipCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: spacing.lg },
  tipText: { flex: 1 },
  todayButton: { marginTop: spacing.lg },
  footer: { textAlign: 'center', marginTop: spacing.xxxl, marginBottom: 4 },
  roomModalRoot: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  roomCard: {
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    gap: spacing.md,
  },
  roomHeader: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  roomIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roomHeaderText: { flex: 1, gap: 2 },
  roomInput: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  roomButtons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  roomButton: { flex: 1 },
});
