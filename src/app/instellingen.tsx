import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  StyleSheet,
  Switch,
  TextInput,
  View,
} from 'react-native';

import { useAuthStore } from '@/auth/useAuthStore';
import { logout } from '@/auth/session';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { ScrollScreen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useSchoolData } from '@/data/queries';
import { queryClient } from '@/data/queryClient';
import { formatTime, parseTimeToMinutes } from '@/domain/dates';
import { pickLessonToSimulate } from '@/domain/schedule';
import type { InterfaceStyle, ThemePreference } from '@/domain/types';
import { useNotificationPermission } from '@/hooks/useNotificationPermission';
import {
  cancelNotification,
  requestNotificationPermission,
  sendTestNotification,
} from '@/services/notifications';
import { spacing, useAppTheme } from '@/theme/theme';
import { settingsLabel, secureStorageLabel } from '@/utils/platformText';
import { useAppStore } from '@/store/useAppStore';

function TimeField({
  value,
  onCommit,
  label,
}: {
  value: string;
  onCommit: (value: string) => boolean;
  label: string;
}) {
  const { colors } = useAppTheme();
  const [text, setText] = useState(value);

  useEffect(() => setText(value), [value]);

  const commit = () => {
    const match = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
    if (match) {
      const hours = Number(match[1]);
      const minutes = Number(match[2]);
      if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
        const normalized = `${String(hours).padStart(2, '0')}:${match[2]}`;
        if (onCommit(normalized)) return;
      }
    }
    setText(value);
  };

  return (
    <View style={styles.timeField}>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      <TextInput
        value={text}
        onChangeText={setText}
        onBlur={commit}
        onSubmitEditing={commit}
        keyboardType="numbers-and-punctuation"
        returnKeyType="done"
        maxLength={5}
        selectTextOnFocus
        accessibilityLabel={label}
        style={[
          styles.timeInput,
          {
            backgroundColor: colors.surfaceMuted,
            color: colors.text,
            borderColor: colors.border,
          },
        ]}
      />
    </View>
  );
}

export default function SettingsScreen() {
  const { colors, preference, setPreference } = useAppTheme();
  const { data } = useSchoolData();
  const { granted, request } = useNotificationPermission();
  const includeWeekend = useAppStore((state) => state.includeWeekend);
  const studyStart = useAppStore((state) => state.studyStart);
  const studyEnd = useAppStore((state) => state.studyEnd);
  const setIncludeWeekend = useAppStore((state) => state.setIncludeWeekend);
  const setStudyWindow = useAppStore((state) => state.setStudyWindow);
  const cancelLesson = useAppStore((state) => state.cancelLesson);
  const resetDemo = useAppStore((state) => state.resetDemo);
  const testReminders = useAppStore((state) => state.testReminders);
  const dataSource = useAppStore((state) => state.dataSource);
  const liveError = useAppStore((state) => state.liveError);
  const interfaceStyle = useAppStore((state) => state.interfaceStyle);
  const setInterfaceStyle = useAppStore((state) => state.setInterfaceStyle);
  const setDataSource = useAppStore((state) => state.setDataSource);
  const setLiveError = useAppStore((state) => state.setLiveError);
  const session = useAuthStore((state) => state.session);
  const [sendingTest, setSendingTest] = useState(false);
  const [refreshingLive, setRefreshingLive] = useState(false);
  const liveActive = dataSource === 'live' && session != null;

  const version = Constants.expoConfig?.version ?? '1.0.0';
  const liveWarnings =
    dataSource === 'live' && !data?.isDemo ? (data?.dataWarnings ?? []) : [];

  const commitWindow = (start: string, end: string): boolean => {
    if (parseTimeToMinutes(start) >= parseTimeToMinutes(end)) {
      Alert.alert(
        'Tijdvenster klopt niet',
        'De begintijd moet voor de eindtijd liggen. Kies bijvoorbeeld 15:30 tot 20:00.',
      );
      return false;
    }
    setStudyWindow(start, end);
    return true;
  };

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

  const handleTestNotification = async () => {
    if (sendingTest) return;
    setSendingTest(true);
    try {
      const ok = await request();
      if (!ok) {
        Alert.alert(
          'Meldingen staan uit',
          `Zet meldingen aan voor Roosterkompas via de ${settingsLabel}.`,
          [
            { text: 'Later', style: 'cancel' },
            { text: 'Open instellingen', onPress: () => Linking.openSettings() },
          ],
        );
        return;
      }
      await sendTestNotification();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );
      Alert.alert(
        'Testmelding verstuurd',
        'Je ziet de melding nu verschijnen. Alles werkt.',
      );
    } catch {
      Alert.alert(
        'Testmelding mislukt',
        'Probeer het opnieuw. Controleer of meldingen aan staan.',
      );
    } finally {
      setSendingTest(false);
    }
  };

  const handleSimulate = () => {
    const target = pickLessonToSimulate(data?.lessons ?? [], new Date());
    if (!target) {
      Alert.alert(
        'Geen les gevonden',
        'Er is geen toekomstige les meer om uitval op te simuleren.',
      );
      return;
    }
    const subject = data?.subjects.find((item) => item.id === target.subjectId);
    Alert.alert(
      'Lesuitval simuleren',
      `${subject?.name ?? 'Les'} · ${formatTime(target.start)}–${formatTime(target.end)}`,
      [
        { text: 'Annuleer', style: 'cancel' },
        {
          text: 'Simuleer',
          onPress: async () => {
            await requestNotificationPermission().catch(() => false);
            cancelLesson(target.id);
            Haptics.notificationAsync(
              Haptics.NotificationFeedbackType.Warning,
            ).catch(() => undefined);
            Alert.alert(
              'Uitval gesimuleerd',
              'De les valt nu uit. Met meldingen aan krijg je direct een seintje.',
            );
          },
        },
      ],
    );
  };

  const handleSourceChange = (value: string) => {
    if (value === 'demo') {
      setDataSource('demo');
      setLiveError(null);
      Haptics.selectionAsync().catch(() => undefined);
      return;
    }
    if (value === 'live') {
      if (!session) {
        router.push('/inloggen');
        return;
      }
      setDataSource('live');
      setLiveError(null);
      queryClient.invalidateQueries({ queryKey: ['school'] }).catch(() => undefined);
      Haptics.selectionAsync().catch(() => undefined);
    }
  };

  const handleRefreshLive = async () => {
    if (refreshingLive) return;
    if (!session) {
      router.push('/inloggen');
      return;
    }
    setRefreshingLive(true);
    try {
      await queryClient.invalidateQueries({ queryKey: ['school', 'live'] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );
    } finally {
      setRefreshingLive(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Uitloggen bij Magister?',
      'Je gaat terug naar demo-data. De opgeslagen Magister-tokens worden van dit toestel verwijderd.',
      [
        { text: 'Annuleer', style: 'cancel' },
        {
          text: 'Uitloggen',
          style: 'destructive',
          onPress: async () => {
            await logout();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
              () => undefined,
            );
          },
        },
      ],
    );
  };

  const handleReset = () => {
    Alert.alert(
      'Demo resetten?',
      'Je cijfers, planning, doelen en roosterwijzigingen worden teruggezet. Agenda-afspraken die je hebt toegevoegd blijven in je agenda staan.',
      [
        { text: 'Annuleer', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            const reminderIds = Object.values(testReminders);
            await Promise.all(
              reminderIds.map((notificationId) => cancelNotification(notificationId)),
            );
            resetDemo();
            queryClient.invalidateQueries({ queryKey: ['school'] }).catch(() => undefined);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
              () => undefined,
            );
          },
        },
      ],
    );
  };

  return (
    <ScrollScreen refreshing={false}>
      <ScreenHeader
        title="Instellingen"
        eyebrow="Roosterkompas"
        subtitle="Alles wat jij wilt aanpassen."
        showBack
      />

      <SectionHeader
        title="Magister-koppeling"
        subtitle="Demo-data of je eigen schoolaccount"
      />
      <Card>
        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusIcon,
              {
                backgroundColor: session ? colors.successSoft : colors.accentSoft,
              },
            ]}
          >
            <Ionicons
              name={session ? 'shield-checkmark' : 'link-outline'}
              size={20}
              color={session ? colors.success : colors.accent}
            />
          </View>
          <View style={styles.statusText}>
            <AppText variant="bodyStrong">
              {session ? session.account.name : 'Nog geen Magister gekoppeld'}
            </AppText>
            <AppText variant="caption" tone="muted">
              {session
                ? [session.account.schoolName, session.account.className]
                    .filter(Boolean)
                    .join(' · ')
                : 'Log in met je schoolaccount om je echte rooster, huiswerk en cijfers te zien.'}
            </AppText>
          </View>
          <Badge
            label={liveActive ? 'Live' : 'Demo'}
            tone={liveActive ? 'success' : 'accent'}
          />
        </View>

        <View style={styles.sourceControl}>
          <SegmentedControl
            options={[
              { label: 'Demo-data', value: 'demo' },
              { label: 'Live', value: 'live' },
            ]}
            value={dataSource}
            onChange={handleSourceChange}
          />
        </View>
        <AppText variant="caption" tone="muted" style={styles.sourceHint}>
          {liveActive
            ? 'Je ziet je eigen Magister-gegevens. De app ververst automatisch en vraagt zo nodig een nieuwe sessie aan.'
            : session
              ? 'Je bekijkt demo-data. Je Magister-account blijft gekoppeld voor als je terugschakelt.'
              : 'Demo-data gebruikt realistische voorbeeldgegevens. Koppel je account voor je eigen rooster en cijfers.'}
        </AppText>

        <View style={styles.buttonStack}>
          {session ? (
            <>
              {liveActive ? (
                <Button
                  label="Ververs live-data"
                  icon="refresh-outline"
                  variant="soft"
                  size="sm"
                  fullWidth
                  loading={refreshingLive}
                  onPress={handleRefreshLive}
                />
              ) : null}
              <Button
                label="Uitloggen"
                icon="log-out-outline"
                variant="danger"
                size="sm"
                fullWidth
                onPress={handleLogout}
              />
            </>
          ) : (
            <Button
              label="Inloggen bij Magister"
              icon="log-in-outline"
              size="sm"
              fullWidth
              onPress={() => router.push('/inloggen')}
            />
          )}
        </View>

        {liveError ? (
          <View style={[styles.liveErrorRow, { borderTopColor: colors.border }]}>
            <Ionicons
              name="alert-circle-outline"
              size={15}
              color={colors.warning}
            />
            <AppText variant="caption" tone="warning" style={styles.liveErrorText}>
              {liveError}
            </AppText>
          </View>
        ) : null}

        {liveWarnings.length > 0 ? (
          <View style={[styles.diagnostics, { borderTopColor: colors.border }]}>
            <AppText variant="label" tone="muted">
              Live-diagnose
            </AppText>
            {liveWarnings.map((warning, index) => (
              <View key={`${index}-${warning}`} style={styles.diagnosticRow}>
                <Ionicons
                  name="information-circle-outline"
                  size={14}
                  color={colors.info}
                />
                <AppText variant="caption" tone="muted" style={styles.liveErrorText}>
                  {warning}
                </AppText>
              </View>
            ))}
          </View>
        ) : null}
      </Card>

      <SectionHeader title="Meldingen" subtitle="Zo mis je geen uitval of toets" />
      <Card>
        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusIcon,
              { backgroundColor: granted ? colors.successSoft : colors.warningSoft },
            ]}
          >
            <Ionicons
              name={granted ? 'notifications' : 'notifications-off-outline'}
              size={20}
              color={granted ? colors.success : colors.warning}
            />
          </View>
          <View style={styles.statusText}>
            <AppText variant="bodyStrong">
              {granted ? 'Meldingen staan aan' : 'Meldingen staan uit'}
            </AppText>
            <AppText variant="caption" tone="muted">
              {granted
                ? 'Je krijgt een seintje bij uitval, wijzigingen en toetsherinneringen.'
                : 'Zet meldingen aan om direct op de hoogte te zijn.'}
            </AppText>
          </View>
          <Badge
            label={granted ? 'Aan' : 'Uit'}
            tone={granted ? 'success' : 'warning'}
          />
        </View>

        <View style={styles.buttonStack}>
          {granted ? (
            <Button
              label="Stuur een testmelding"
              icon="paper-plane-outline"
              size="sm"
              variant="soft"
              loading={sendingTest}
              onPress={handleTestNotification}
              fullWidth
            />
          ) : (
            <Button
              label="Meldingen aanzetten"
              icon="notifications-outline"
              size="sm"
              onPress={enableNotifications}
              fullWidth
            />
          )}
          <Button
            label={`Open ${settingsLabel}`}
            icon="settings-outline"
            size="sm"
            variant="ghost"
            onPress={() => Linking.openSettings()}
            fullWidth
          />
        </View>
      </Card>

      <SectionHeader title="Weergave" subtitle="Kies hoe de app eruitziet" />
      <Card>
        <AppText variant="bodyStrong" style={styles.displayLabel}>
          Interface-stijl
        </AppText>
        <SegmentedControl
          options={[
            { label: 'Modern (tabs)', value: 'modern' },
            { label: 'Klassiek (zijbalk)', value: 'classic' },
          ]}
          value={interfaceStyle}
          onChange={(value) => setInterfaceStyle(value as InterfaceStyle)}
        />
        <AppText variant="caption" tone="muted" style={styles.interfaceHint}>
          {interfaceStyle === 'modern'
            ? 'De moderne stijl met een tab-balk onderaan.'
            : 'Klassieke blauwe zijbalk met ELO, geïnspireerd op de Magister-indeling. Open het menu linksboven of swipe vanaf de linkerrand.'}
        </AppText>
        <View style={[styles.displayDivider, { borderTopColor: colors.border }]}>
          <AppText variant="bodyStrong">Licht/donker</AppText>
        </View>
        <SegmentedControl
          options={[
            { label: 'Systeem', value: 'system' },
            { label: 'Licht', value: 'light' },
            { label: 'Donker', value: 'dark' },
          ]}
          value={preference}
          onChange={(value) => setPreference(value as ThemePreference)}
        />
        <AppText variant="caption" tone="muted" style={styles.themeHint}>
          {preference === 'system'
            ? 'De app volgt automatisch de systeemweergave.'
            : 'Deze keuze blijft bewaard, ook na het herstarten van de app.'}
        </AppText>
      </Card>

      <SectionHeader
        title="Extra onderdelen"
        subtitle="Ook bereikbaar in de moderne stijl"
      />
      <Card onPress={() => router.push('/elo')} style={styles.shortcutCard}>
        <View style={styles.statusRow}>
          <View style={[styles.statusIcon, { backgroundColor: colors.accentSoft }]}>
            <Ionicons name="school-outline" size={20} color={colors.accent} />
          </View>
          <View style={styles.statusText}>
            <AppText variant="bodyStrong">ELO</AppText>
            <AppText variant="caption" tone="muted">
              Opdrachten, huiswerk, studiewijzers en toetsen.
            </AppText>
          </View>
          <Ionicons name="chevron-forward" size={17} color={colors.muted} />
        </View>
      </Card>
      <Card onPress={() => router.push('/overig')} style={styles.shortcutCard}>
        <View style={styles.statusRow}>
          <View style={[styles.statusIcon, { backgroundColor: colors.infoSoft }]}>
            <Ionicons name="library-outline" size={20} color={colors.info} />
          </View>
          <View style={styles.statusText}>
            <AppText variant="bodyStrong">Leermiddelen &amp; overig</AppText>
            <AppText variant="caption" tone="muted">
              Vakken, afwezigheid, examens en achtergrond.
            </AppText>
          </View>
          <Ionicons name="chevron-forward" size={17} color={colors.muted} />
        </View>
      </Card>

      <SectionHeader title="Studieplanning" subtitle="Wanneer en hoe je plant" />
      <Card>
        <View style={styles.timeRow}>
          <TimeField
            label="Begintijd"
            value={studyStart}
            onCommit={(value) => commitWindow(value, studyEnd)}
          />
          <AppText variant="body" tone="muted" style={styles.timeDash}>
            –
          </AppText>
          <TimeField
            label="Eindtijd"
            value={studyEnd}
            onCommit={(value) => commitWindow(studyStart, value)}
          />
        </View>
        <View style={[styles.switchRow, { borderTopColor: colors.border }]}>
          <View style={styles.switchText}>
            <AppText variant="bodyStrong">Weekend meenemen</AppText>
            <AppText variant="caption" tone="muted">
              Gebruik zaterdag en zondag als mogelijke studieblokken.
            </AppText>
          </View>
          <Switch
            value={includeWeekend}
            onValueChange={setIncludeWeekend}
            trackColor={{ false: colors.surfaceMuted, true: colors.accent }}
            thumbColor="#FFFFFF"
          />
        </View>
        <View style={[styles.noteRow, { borderTopColor: colors.border }]}>
          <Ionicons name="information-circle-outline" size={14} color={colors.muted} />
          <AppText variant="caption" tone="muted" style={styles.noteText}>
            De planner houdt rekening met je lessen, pauzes en deadlines. Je kunt
            het voorstel altijd aanpassen in de Agenda-app.
          </AppText>
        </View>
      </Card>

      {dataSource === 'demo' ? (
        <>
          <SectionHeader title="Demo" subtitle="Test de app met realistische data" />
          <Card>
            <View style={styles.demoRow}>
              <View style={[styles.statusIcon, { backgroundColor: colors.accentSoft }]}>
                <Ionicons name="flask-outline" size={20} color={colors.accent} />
              </View>
              <View style={styles.statusText}>
                <AppText variant="bodyStrong">Lesuitval simuleren</AppText>
                <AppText variant="caption" tone="muted">
                  Kies de eerstvolgende les en markeer die als uitgevallen.
                </AppText>
              </View>
            </View>
            <Button
              label="Simuleer uitval"
              icon="flash-outline"
              variant="secondary"
              size="sm"
              fullWidth
              onPress={handleSimulate}
              style={styles.simulateButton}
            />
          </Card>
        </>
      ) : null}

      <SectionHeader title="Over de app" />
      <Card>
        <View style={styles.aboutRow}>
          <AppText variant="body" tone="secondary">
            Versie
          </AppText>
          <AppText variant="bodyStrong">{version}</AppText>
        </View>
        <View style={[styles.aboutRow, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
          <AppText variant="body" tone="secondary">
            Databron
          </AppText>
          <Badge
            label={liveActive ? 'Live via Magister' : 'Demo-data'}
            tone={liveActive ? 'success' : 'accent'}
          />
        </View>
        <AppText variant="caption" tone="muted" style={styles.aboutText}>
          {liveActive
            ? 'Roosterkompas haalt je eigen rooster, huiswerk en cijfers op via de onofficiële Magister-mobielkoppeling. Werkt je school met een afwijkende login of is Magister tijdelijk niet bereikbaar, dan kun je altijd terug naar demo-data.'
            : 'Roosterkompas draait nu op realistische demo-data. Alle cijfers, wijzigingen en voorkeuren worden lokaal op je toestel opgeslagen. Je kunt op elk moment je eigen Magister-account koppelen.'}
        </AppText>
        <View style={styles.privacyRow}>
          <Ionicons
            name={liveActive ? 'lock-closed-outline' : 'phone-portrait-outline'}
            size={14}
            color={colors.success}
          />
          <AppText variant="caption" tone="muted" style={styles.noteText}>
            {liveActive
              ? `Tokens versleuteld in de ${secureStorageLabel} · geen wachtwoord in de app`
              : 'Geen account nodig · alles lokaal op je toestel'}
          </AppText>
        </View>
      </Card>

      <SectionHeader title="Gevarenzone" />
      <Card>
        <View style={styles.demoRow}>
          <View style={[styles.statusIcon, { backgroundColor: colors.dangerSoft }]}>
            <Ionicons name="refresh-outline" size={20} color={colors.danger} />
          </View>
          <View style={styles.statusText}>
            <AppText variant="bodyStrong">Demo resetten</AppText>
            <AppText variant="caption" tone="muted">
              Zet alle wijzigingen, doelen en planningen terug naar de startstand.
            </AppText>
          </View>
        </View>
        <Button
          label="Reset demo"
          variant="danger"
          size="sm"
          fullWidth
          onPress={handleReset}
          style={styles.simulateButton}
        />
      </Card>

      <AppText variant="caption" tone="muted" style={styles.footer}>
        Roosterkompas · gemaakt voor overzicht
      </AppText>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  statusIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: { flex: 1, gap: 2 },
  sourceControl: { marginTop: spacing.md },
  sourceHint: { marginTop: spacing.sm, lineHeight: 17, fontSize: 11.5 },
  liveErrorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  liveErrorText: { flex: 1, fontSize: 11.5 },
  diagnostics: {
    gap: 7,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  diagnosticRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  buttonStack: { gap: spacing.sm, marginTop: spacing.md },
  displayLabel: { marginBottom: 7, paddingHorizontal: 2 },
  interfaceHint: { marginTop: spacing.sm, lineHeight: 17, fontSize: 11.5 },
  displayDivider: {
    marginTop: spacing.lg,
    marginBottom: spacing.md,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  themeHint: { marginTop: spacing.md, textAlign: 'center', fontSize: 11 },
  shortcutCard: { marginTop: spacing.sm },
  timeRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  timeField: { flex: 1, gap: 5 },
  timeInput: {
    minHeight: 44,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    fontSize: 17,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  timeDash: { paddingBottom: 12 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  switchText: { flex: 1, gap: 2 },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  noteText: { flex: 1, fontSize: 11.5 },
  demoRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  simulateButton: { marginTop: spacing.md },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    gap: 12,
  },
  aboutText: { marginTop: spacing.sm, lineHeight: 18 },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(120,130,150,0.2)',
  },
  footer: { textAlign: 'center', marginTop: spacing.xxxl, marginBottom: 4 },
});
