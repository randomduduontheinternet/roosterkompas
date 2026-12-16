import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { exchangeCode, searchSchools } from '@/auth/api';
import { describeAuthError } from '@/auth/errors';
import {
  buildAuthorizeUrl,
  isMagisterCallback,
  normalizeSchoolDomain,
  parseCallbackUrl,
  validateCallback,
} from '@/auth/oauth';
import { createAuthFlow } from '@/auth/pkce';
import { completeLogin } from '@/auth/session';
import type { AuthFlow, LoginSchool, SchoolSearchResult } from '@/auth/types';
import { useAuthStore } from '@/auth/useAuthStore';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { ScrollScreen } from '@/components/ui/Screen';
import { queryClient } from '@/data/queryClient';
import { radius, spacing, useAppTheme } from '@/theme/theme';
import { secureStorageLabel } from '@/utils/platformText';
import { useAppStore } from '@/store/useAppStore';

type Phase = 'pick' | 'web' | 'finishing' | 'error';
type SearchState = 'idle' | 'loading' | 'done' | 'error';

export default function LoginScreen() {
  const { colors } = useAppTheme();
  const params = useLocalSearchParams<{ forced?: string }>();
  const forced = params.forced === '1';
  const session = useAuthStore((state) => state.session);

  const [phase, setPhase] = useState<Phase>('pick');
  const [searchText, setSearchText] = useState('');
  const [searchState, setSearchState] = useState<SearchState>('idle');
  const [results, setResults] = useState<SchoolSearchResult[]>([]);
  const [school, setSchool] = useState<LoginSchool | null>(null);
  const [authorizeUrl, setAuthorizeUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const flowRef = useRef<AuthFlow | null>(null);
  const handledRef = useRef(false);

  const cancel = () => {
    if (forced) {
      useAppStore.getState().setDataSource('demo');
      useAppStore.getState().setLiveError(null);
    }
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  useEffect(() => {
    if (phase !== 'pick') return;
    const query = searchText.trim();
    if (query.length < 2) {
      setResults([]);
      setSearchState('idle');
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearchState('loading');
      try {
        const found = await searchSchools(query);
        if (cancelled) return;
        setResults(found);
        setSearchState('done');
      } catch {
        if (cancelled) return;
        setResults([]);
        setSearchState('error');
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchText, phase]);

  const startLogin = async (nextSchool: LoginSchool) => {
    Keyboard.dismiss();
    setError(null);
    setResults([]);
    try {
      const flow = await createAuthFlow();
      flowRef.current = flow;
      handledRef.current = false;
      setSchool(nextSchool);
      setAuthorizeUrl(
        buildAuthorizeUrl({
          codeChallenge: flow.codeChallenge,
          state: flow.state,
          nonce: flow.nonce,
          tenant: nextSchool.domain
            ? `${nextSchool.domain}.magister.net`
            : nextSchool.tenant,
        }),
      );
      setPhase('web');
    } catch (loginError) {
      setError(describeAuthError(loginError));
      setPhase('error');
    }
  };

  const handleCallbackUrl = async (url: string) => {
    if (handledRef.current) return;
    const flow = flowRef.current;
    const activeSchool = school;
    if (!flow || !activeSchool) return;

    handledRef.current = true;
    setPhase('finishing');
    setError(null);

    try {
      const callback = parseCallbackUrl(url);
      validateCallback(callback, { state: flow.state, nonce: flow.nonce });
      const code = callback.code;
      if (!code) {
        throw new Error('Geen autorisatiecode ontvangen.');
      }

      const tokens = await exchangeCode(code, flow.codeVerifier);
      await completeLogin({
        tokens,
        fallbackIdToken: callback.idToken,
        expectedNonce: flow.nonce,
        school: activeSchool,
      });

      useAppStore.getState().setDataSource('live');
      useAppStore.getState().setLiveError(null);
      queryClient.invalidateQueries({ queryKey: ['school'] }).catch(() => undefined);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (loginError) {
      setError(describeAuthError(loginError));
      setPhase('error');
    }
  };

  const handleRequest = (request: { url: string }): boolean => {
    if (isMagisterCallback(request.url)) {
      handleCallbackUrl(request.url).catch(() => undefined);
      return false;
    }
    return true;
  };

  const retry = () => {
    if (school) {
      startLogin(school).catch(() => undefined);
      return;
    }
    setPhase('pick');
    setError(null);
  };

  if (phase !== 'pick') {
    return (
      <SafeAreaView
        style={[styles.webWrapper, { backgroundColor: colors.bg }]}
        edges={['top', 'bottom']}
      >
        <View style={[styles.webHeader, { borderBottomColor: colors.border }]}>
          <View style={styles.webHeaderText}>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {school?.name ?? 'Magister'}
            </AppText>
            <AppText variant="caption" tone="muted">
              Beveiligde Magister-login
            </AppText>
          </View>
          <IconButton
            name="close"
            accessibilityLabel="Inloggen sluiten"
            onPress={() => {
              if (phase === 'finishing') return;
              setPhase('pick');
              setAuthorizeUrl(null);
              handledRef.current = false;
            }}
          />
        </View>

        {authorizeUrl ? (
          <WebView
            source={{ uri: authorizeUrl }}
            style={{ backgroundColor: colors.bg }}
            startInLoadingState
            sharedCookiesEnabled
            thirdPartyCookiesEnabled
            setSupportMultipleWindows={false}
            originWhitelist={['https://*', 'm6loapp://*']}
            onShouldStartLoadWithRequest={handleRequest}
            onNavigationStateChange={(state) => {
              if (isMagisterCallback(state.url)) {
                handleCallbackUrl(state.url).catch(() => undefined);
              }
            }}
            onError={() => {
              if (phase === 'finishing') return;
              setError(
                'De Magister-login kon niet worden geladen. Controleer je internetverbinding.',
              );
              setPhase('error');
            }}
            renderLoading={() => (
              <View
                style={[styles.loadingLayer, { backgroundColor: colors.bg }]}
              >
                <ActivityIndicator size="large" color={colors.accent} />
                <AppText variant="caption" tone="muted">
                  Magister-login laden…
                </AppText>
              </View>
            )}
          />
        ) : null}

        {phase === 'finishing' ? (
          <View style={[styles.loadingLayer, { backgroundColor: colors.overlay }]}>
            <Card style={styles.finishingCard}>
              <ActivityIndicator size="large" color={colors.accent} />
              <AppText variant="headline" style={styles.finishingTitle}>
                Bezig met inloggen
              </AppText>
              <AppText variant="caption" tone="muted" style={styles.centerText}>
                We controleren je sessie en halen je rooster, huiswerk en cijfers op.
              </AppText>
            </Card>
          </View>
        ) : null}

        {phase === 'error' && error ? (
          <View style={[styles.loadingLayer, { backgroundColor: colors.overlay }]}>
            <Card style={styles.finishingCard}>
              <View
                style={[
                  styles.errorIcon,
                  { backgroundColor: colors.dangerSoft },
                ]}
              >
                <Ionicons
                  name="alert-circle-outline"
                  size={26}
                  color={colors.danger}
                />
              </View>
              <AppText variant="headline" style={styles.finishingTitle}>
                Inloggen lukte niet
              </AppText>
              <AppText variant="caption" tone="muted" style={styles.centerText}>
                {error}
              </AppText>
              <View style={styles.errorButtons}>
                <Button label="Opnieuw proberen" onPress={retry} fullWidth />
                <Button
                  label="Andere school kiezen"
                  variant="ghost"
                  onPress={() => {
                    setPhase('pick');
                    setAuthorizeUrl(null);
                    setError(null);
                    handledRef.current = false;
                  }}
                  fullWidth
                />
              </View>
            </Card>
          </View>
        ) : null}
      </SafeAreaView>
    );
  }

  const directDomain = normalizeSchoolDomain(searchText);
  const showDirect =
    Boolean(directDomain) &&
    searchText.trim().length >= 3 &&
    !searchText.includes(' ') &&
    (searchText.includes('.') || results.length === 0);

  return (
    <ScrollScreen refreshing={false}>
      <View style={styles.topRow}>
        <View style={[styles.heroIcon, { backgroundColor: colors.accentSoft }]}>
          <Ionicons name="school-outline" size={28} color={colors.accent} />
        </View>
        <IconButton
          name="close"
          accessibilityLabel="Inloggen sluiten"
          onPress={cancel}
        />
      </View>

      <AppText variant="title" style={styles.title}>
        Koppel je Magister-account
      </AppText>
      <AppText variant="body" tone="muted" style={styles.subtitle}>
        Log in via de beveiligde omgeving van je school. Roosterkompas slaat
        alleen tokens op je toestel op en ziet nooit je wachtwoord.
      </AppText>

      <View style={styles.badges}>
        <Badge label="SSO" tone="accent" icon="shield-checkmark-outline" />
        <Badge label="2FA" tone="accent" icon="key-outline" />
        <Badge label="Alleen op dit toestel" tone="success" icon="lock-closed-outline" />
      </View>

      {!forced && session ? (
        <Card style={styles.currentCard}>
          <View style={styles.currentRow}>
            <View style={[styles.currentIcon, { backgroundColor: colors.successSoft }]}>
              <Ionicons name="checkmark" size={18} color={colors.success} />
            </View>
            <View style={styles.currentText}>
              <AppText variant="bodyStrong">Al ingelogd als {session.account.name}</AppText>
              <AppText variant="caption" tone="muted">
                {session.account.schoolName}
              </AppText>
            </View>
          </View>
          <Button
            label="Doorgaan met deze sessie"
            variant="soft"
            size="sm"
            fullWidth
            style={styles.currentButton}
            onPress={() => {
              useAppStore.getState().setDataSource('live');
              if (router.canGoBack()) router.back();
              else router.replace('/');
            }}
          />
        </Card>
      ) : null}

      <Card style={styles.searchCard}>
        <View
          style={[
            styles.searchField,
            { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Zoek je school of typ je domein"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            style={[styles.searchInput, { color: colors.text }]}
            accessibilityLabel="School zoeken"
          />
          {searchState === 'loading' ? (
            <ActivityIndicator size="small" color={colors.accent} />
          ) : searchText.length > 0 ? (
            <Pressable
              onPress={() => setSearchText('')}
              accessibilityRole="button"
              accessibilityLabel="Zoekopdracht wissen"
              hitSlop={8}
            >
              <Ionicons name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>

        {results.length > 0 ? (
          <View style={styles.results}>
            {results.map((result, index) => (
              <Pressable
                key={result.id}
                onPress={() =>
                  startLogin({ tenant: result.id, name: result.name }).catch(
                    () => undefined,
                  )
                }
                accessibilityRole="button"
                accessibilityLabel={`Inloggen bij ${result.name}`}
                style={({ pressed }) => [
                  styles.resultRow,
                  index > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: colors.border,
                  },
                  pressed && { opacity: 0.7 },
                ]}
              >
                <View style={[styles.resultIcon, { backgroundColor: colors.accentSoft }]}>
                  <Ionicons name="business-outline" size={17} color={colors.accent} />
                </View>
                <AppText variant="bodyStrong" style={styles.resultName} numberOfLines={2}>
                  {result.name}
                </AppText>
                <Ionicons name="chevron-forward" size={17} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        ) : null}

        {showDirect && directDomain ? (
          <Pressable
            onPress={() =>
              startLogin({
                tenant: directDomain,
                name: `${directDomain}.magister.net`,
                domain: directDomain,
              }).catch(() => undefined)
            }
            accessibilityRole="button"
            accessibilityLabel={`Inloggen via ${directDomain}.magister.net`}
            style={({ pressed }) => [
              styles.directRow,
              { borderColor: colors.border },
              pressed && { opacity: 0.7 },
            ]}
          >
            <Ionicons name="globe-outline" size={18} color={colors.accent} />
            <View style={styles.directText}>
              <AppText variant="caption" tone="muted">
                Direct naar je school
              </AppText>
              <AppText variant="bodyStrong">
                {directDomain}.magister.net
              </AppText>
            </View>
            <Ionicons name="arrow-forward" size={17} color={colors.accent} />
          </Pressable>
        ) : null}

        {searchState === 'error' ? (
          <AppText variant="caption" tone="warning" style={styles.searchHint}>
            Zoeken lukte niet. Probeer het opnieuw of typ je schooldomein, bijvoorbeeld
            jouwschool.magister.net.
          </AppText>
        ) : searchState === 'done' && results.length === 0 && !showDirect ? (
          <AppText variant="caption" tone="muted" style={styles.searchHint}>
            Geen school gevonden. Probeer een andere naam of typ je schooldomein.
          </AppText>
        ) : null}

        {searchText.trim().length < 2 ? (
          <AppText variant="caption" tone="muted" style={styles.searchHint}>
            Typ minimaal twee letters. Je kunt ook je volledige schooldomein invoeren.
          </AppText>
        ) : null}
      </Card>

      <Card
        style={[
          styles.infoCard,
          { backgroundColor: colors.infoSoft, borderColor: 'transparent' },
        ]}
      >
        <View style={styles.infoRow}>
          <Ionicons name="shield-checkmark-outline" size={18} color={colors.info} />
          <AppText variant="caption" tone="muted" style={styles.infoText}>
            Je logt in bij Magister via je eigen school. Wij bewaren je tokens
            versleuteld in de {secureStorageLabel}. Uitloggen wist alles direct.
          </AppText>
        </View>
      </Card>

      {error ? (
        <Card style={styles.inlineError}>
          <AppText variant="caption" tone="danger">
            {error}
          </AppText>
        </Card>
      ) : null}

      <AppText variant="caption" tone="muted" style={styles.footer}>
        Live-data gebruikt de onofficiële Magister-mobielkoppeling. Werkt je
        school met een aangepaste login, dan kun je altijd terug naar demo-data.
      </AppText>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  webWrapper: { flex: 1 },
  webHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  webHeaderText: { flex: 1, gap: 1 },
  loadingLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  finishingCard: { width: '100%', maxWidth: 360, alignItems: 'center', gap: spacing.md },
  finishingTitle: { textAlign: 'center' },
  centerText: { textAlign: 'center', lineHeight: 18 },
  errorIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorButtons: { alignSelf: 'stretch', gap: spacing.sm },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
  },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { marginTop: spacing.xl },
  subtitle: { marginTop: spacing.sm, lineHeight: 21 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.lg },
  currentCard: { marginTop: spacing.xl, gap: spacing.md },
  currentRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  currentIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currentText: { flex: 1, gap: 1 },
  currentButton: { marginTop: 2 },
  searchCard: { marginTop: spacing.xl, padding: 0, overflow: 'hidden' },
  searchField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    margin: spacing.md,
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, fontSize: 16, paddingVertical: 10 },
  results: { paddingHorizontal: spacing.md },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 13,
  },
  resultIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultName: { flex: 1 },
  directRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    marginTop: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderStyle: 'dashed',
  },
  directText: { flex: 1, gap: 1 },
  searchHint: { paddingHorizontal: spacing.md, paddingBottom: spacing.md, lineHeight: 17 },
  infoCard: { marginTop: spacing.lg },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  infoText: { flex: 1, lineHeight: 18 },
  inlineError: { marginTop: spacing.lg },
  footer: {
    textAlign: 'center',
    marginTop: spacing.xxl,
    marginBottom: 4,
    lineHeight: 17,
  },
});
