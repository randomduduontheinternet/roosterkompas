import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';

import { dayDiff, formatTime, relativeDayLabel } from '@/domain/dates';
import type { Lesson, Subject, Test } from '@/domain/types';
import { radius, shadows, spacing, useAppTheme } from '@/theme/theme';
import { AppText } from './ui/AppText';

type FocusCardProps = {
  nextLesson: Lesson | null;
  nextSubject: Subject | null;
  nextTest: Test | null;
  dueTodayCount: number;
  changesToday: number;
  now: Date;
  onPress: () => void;
};

export function FocusCard({
  nextLesson,
  nextSubject,
  nextTest,
  dueTodayCount,
  changesToday,
  now,
  onPress,
}: FocusCardProps) {
  const { colors } = useAppTheme();
  const start = nextLesson ? new Date(nextLesson.start) : null;
  const end = nextLesson ? new Date(nextLesson.end) : null;
  const inProgress =
    start != null && end != null && start.getTime() <= now.getTime() && end.getTime() > now.getTime();
  const cancelled = nextLesson?.status === 'cancelled';
  const testDiff = nextTest ? dayDiff(new Date(nextTest.date), now) : null;

  const testValue =
    testDiff == null
      ? '–'
      : testDiff < 0
        ? 'geweest'
        : testDiff === 0
          ? 'vandaag'
          : testDiff === 1
            ? 'morgen'
            : `${testDiff} dgn`;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={
        nextLesson && nextSubject
          ? `Volgende les: ${nextSubject.name} om ${formatTime(nextLesson.start)}`
          : 'Rooster openen'
      }
      style={({ pressed }) => [pressed && { opacity: 0.94 }]}
    >
      <LinearGradient
        colors={[colors.heroFrom, colors.heroTo]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, shadows.floating]}
      >
        <View style={styles.glowOne} />
        <View style={styles.glowTwo} />

        <View style={styles.topRow}>
          <AppText style={styles.eyebrow}>
            {inProgress ? 'NU' : 'VOLGENDE LES'}
          </AppText>
          {start ? (
            <View style={styles.timePill}>
              <AppText style={styles.timePillText}>
                {relativeDayLabel(start, now)} · {formatTime(start)}
              </AppText>
            </View>
          ) : null}
        </View>

        <View style={styles.body}>
          <AppText style={styles.subject} numberOfLines={1}>
            {nextSubject?.name ?? 'Geen les gepland'}
          </AppText>
          {nextLesson && nextSubject ? (
            <AppText style={styles.meta} numberOfLines={1}>
              {formatTime(nextLesson.start)}–{formatTime(nextLesson.end)} · {nextLesson.room} ·{' '}
              {nextLesson.teacher}
            </AppText>
          ) : (
            <AppText style={styles.meta}>Je rooster is klaar. Tijd voor iets anders.</AppText>
          )}

          {cancelled ? (
            <View style={styles.alertPill}>
              <Ionicons name="alert-circle" size={14} color="#FFFFFF" />
              <AppText style={styles.alertText}>Deze les valt uit</AppText>
            </View>
          ) : nextLesson?.status === 'changed' ? (
            <View style={styles.alertPill}>
              <Ionicons name="swap-horizontal" size={14} color="#FFFFFF" />
              <AppText style={styles.alertText}>
                Lokaal {nextLesson.room}
                {nextLesson.originalRoom ? ` (was ${nextLesson.originalRoom})` : ''}
              </AppText>
            </View>
          ) : null}
        </View>

        <View style={styles.divider} />

        <View style={styles.stats}>
          <View style={styles.stat}>
            <AppText style={styles.statValue}>{dueTodayCount}</AppText>
            <AppText style={styles.statLabel}>taken vandaag</AppText>
          </View>
          <View style={[styles.stat, styles.statBorder]}>
            <AppText style={styles.statValue}>{testValue}</AppText>
            <AppText style={styles.statLabel}>
              {nextTest ? 'volgende toets' : 'geen toets'}
            </AppText>
          </View>
          <View style={[styles.stat, styles.statBorder]}>
            <AppText style={styles.statValue}>{changesToday}</AppText>
            <AppText style={styles.statLabel}>wijzigingen</AppText>
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xxl,
    padding: spacing.xl,
    overflow: 'hidden',
    minHeight: 196,
  },
  glowOne: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(255,255,255,0.10)',
    top: -90,
    right: -50,
  },
  glowTwo: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.07)',
    bottom: -55,
    left: -30,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  eyebrow: {
    color: 'rgba(255,255,255,0.76)',
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  timePill: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  timePillText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '600' },
  body: { marginTop: 18, gap: 4 },
  subject: { color: '#FFFFFF', fontSize: 27, lineHeight: 32, fontWeight: '800', letterSpacing: -0.5 },
  meta: { color: 'rgba(255,255,255,0.78)', fontSize: 13.5, lineHeight: 19 },
  alertPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 5,
    alignSelf: 'flex-start',
    marginTop: 7,
  },
  alertText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.22)',
    marginTop: spacing.lg,
    marginBottom: 11,
  },
  stats: { flexDirection: 'row' },
  stat: { flex: 1 },
  statBorder: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: 'rgba(255,255,255,0.22)',
    paddingLeft: 12,
  },
  statValue: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  statLabel: { color: 'rgba(255,255,255,0.68)', fontSize: 10.5, marginTop: 1 },
});
