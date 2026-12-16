import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { ScrollScreen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useSchoolData } from '@/data/queries';
import { formatDateShort } from '@/domain/dates';
import { useNow } from '@/hooks/useNow';
import { spacing, useAppTheme } from '@/theme/theme';
import { dataSourceLabel } from '@/utils/dataSourceLabel';

export default function MoreScreen() {
  const { colors } = useAppTheme();
  const now = useNow(60_000);
  const { data, isRefetching, refetch } = useSchoolData();

  const subjects = data?.subjects ?? [];
  const nextTest =
    data?.tests
      .filter((test) => new Date(test.date).getTime() > now.getTime())
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0] ??
    null;

  return (
    <ScrollScreen refreshing={isRefetching} onRefresh={() => refetch()}>
      <ScreenHeader
        title="Leermiddelen & overig"
        eyebrow="Roosterkompas"
        subtitle="Alles naast je rooster, huiswerk en cijfers."
        showBack
      />

      <SectionHeader
        title="Leermiddelen"
        subtitle={`${subjects.length} ${subjects.length === 1 ? 'vak' : 'vakken'} in je overzicht`}
      />
      <Card style={styles.card}>
        <View style={styles.row}>
          <View style={[styles.icon, { backgroundColor: colors.infoSoft }]}>
            <Ionicons name="library-outline" size={20} color={colors.info} />
          </View>
          <View style={styles.rowText}>
            <AppText variant="bodyStrong">Boeken en materialen</AppText>
            <AppText variant="caption" tone="muted">
              De app toont je vakken. Losse leermiddelen open je via je school.
            </AppText>
          </View>
          <Badge label={data?.isDemo ? 'Demo' : 'Live'} tone="neutral" />
        </View>
        <View style={styles.subjectTags}>
          {subjects.slice(0, 8).map((subject) => (
            <View
              key={subject.id}
              style={[styles.subjectTag, { backgroundColor: colors.surfaceMuted }]}
            >
              <View style={[styles.dot, { backgroundColor: subject.color }]} />
              <AppText variant="caption" tone="secondary">
                {subject.short}
              </AppText>
            </View>
          ))}
          {subjects.length > 8 ? (
            <View style={[styles.subjectTag, { backgroundColor: colors.surfaceMuted }]}>
              <AppText variant="caption" tone="muted">
                +{subjects.length - 8}
              </AppText>
            </View>
          ) : null}
        </View>
      </Card>

      <SectionHeader title="Afwezigheid" subtitle="Houd je absenties in de gaten" />
      <Card style={styles.card}>
        <View style={styles.row}>
          <View style={[styles.icon, { backgroundColor: colors.warningSoft }]}>
            <Ionicons name="time-outline" size={20} color={colors.warning} />
          </View>
          <View style={styles.rowText}>
            <AppText variant="bodyStrong">
              {data?.isDemo ? 'Geen afwezigheid deze week' : 'Afwezigheid nog niet gekoppeld'}
            </AppText>
            <AppText variant="caption" tone="muted">
              {data?.isDemo
                ? 'In demo-data is je aanwezigheid compleet. In live-modus is dit onderdeel nog niet beschikbaar.'
                : 'Via deze koppeling is nog geen apart afwezigheidsoverzicht beschikbaar. Je ziet je rooster en wijzigingen wel gewoon.'}
            </AppText>
          </View>
          <Badge
            label={data?.isDemo ? 'Compleet' : 'Later'}
            tone={data?.isDemo ? 'success' : 'neutral'}
          />
        </View>
      </Card>

      <SectionHeader title="Examens" subtitle="Je examenrooster en -resultaten" />
      <Card style={styles.card}>
        <View style={styles.row}>
          <View style={[styles.icon, { backgroundColor: colors.accentSoft }]}>
            <Ionicons name="ribbon-outline" size={20} color={colors.accent} />
          </View>
          <View style={styles.rowText}>
            <AppText variant="bodyStrong">
              {nextTest && data?.isDemo
                ? 'Examens nog niet in zicht'
                : nextTest
                  ? `Volgende toets: ${nextTest.title}`
                  : 'Geen examens gepland'}
            </AppText>
            <AppText variant="caption" tone="muted">
              {nextTest && data?.isDemo
                ? 'Je ziet je eerstvolgende toets en checklist bij Cijfers. Het definitieve examenrooster volgt via school.'
                : nextTest
                  ? `${formatDateShort(nextTest.date)} · bekijk de voorbereiding bij Cijfers.`
                  : 'Zodra je school een examen of toets plant, verschijnt die in je overzicht.'}
            </AppText>
          </View>
          <Badge label={data?.isDemo ? 'Demo' : 'Live'} tone="neutral" />
        </View>
        {nextTest ? (
          <Button
            label="Naar toetsen"
            size="sm"
            variant="soft"
            icon="calendar-outline"
            fullWidth
            style={styles.cardButton}
            onPress={() => router.push('/cijfers?view=toetsen')}
          />
        ) : null}
      </Card>

      <SectionHeader title="Instellingen" subtitle="Meldingen, weergave en koppeling" />
      <Card onPress={() => router.push('/instellingen')} style={styles.card}>
        <View style={styles.row}>
          <View style={[styles.icon, { backgroundColor: colors.surfaceMuted }]}>
            <Ionicons name="settings-outline" size={20} color={colors.textSecondary} />
          </View>
          <View style={styles.rowText}>
            <AppText variant="bodyStrong">Open instellingen</AppText>
            <AppText variant="caption" tone="muted">
              Kies je interface-stijl, thema, meldingen en Magister-koppeling.
            </AppText>
          </View>
          <Ionicons name="chevron-forward" size={17} color={colors.muted} />
        </View>
      </Card>

      <AppText variant="caption" tone="muted" style={styles.footer}>
        Leermiddelen & overig · {dataSourceLabel(data)}
      </AppText>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1, gap: 2 },
  subjectTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  subjectTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  cardButton: { marginTop: 2 },
  footer: { textAlign: 'center', marginTop: spacing.xxxl, marginBottom: 4 },
});
