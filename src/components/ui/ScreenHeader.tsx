import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { spacing, useAppTheme } from '@/theme/theme';
import { useAppStore } from '@/store/useAppStore';
import { AppText } from './AppText';
import { IconButton } from './IconButton';

type ScreenHeaderProps = {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  showBack?: boolean;
  showSettings?: boolean;
  right?: ReactNode;
};

export function ScreenHeader({
  title,
  eyebrow,
  subtitle,
  showBack = false,
  showSettings,
  right,
}: ScreenHeaderProps) {
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const interfaceStyle = useAppStore((state) => state.interfaceStyle);
  const setDrawerOpen = useAppStore((state) => state.setDrawerOpen);
  const shouldShowSettings = showSettings ?? !showBack;
  const shouldShowMenu =
    interfaceStyle === 'classic' && !showBack && width < 768;

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        {showBack ? (
          <IconButton
            name="chevron-back"
            accessibilityLabel="Terug"
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/');
            }}
            background={colors.surfaceMuted}
            style={styles.back}
          />
        ) : shouldShowMenu ? (
          <IconButton
            name="menu"
            accessibilityLabel="Open Magister-menu"
            onPress={() => setDrawerOpen(true)}
            background={colors.accentSoft}
            color={colors.accent}
            style={styles.back}
          />
        ) : null}
        <View style={styles.textBlock}>
          {eyebrow ? (
            <AppText
              variant="caption"
              tone="muted"
              style={styles.eyebrow}
              numberOfLines={1}
            >
              {eyebrow}
            </AppText>
          ) : null}
          <AppText variant={showBack ? 'title' : 'display'} numberOfLines={2}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="body" tone="secondary" style={styles.subtitle}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        <View style={styles.actions}>
          {right}
          {shouldShowSettings ? (
            <IconButton
              name="settings-outline"
              accessibilityLabel="Instellingen"
              onPress={() => router.push('/instellingen')}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginTop: 8,
    marginBottom: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  back: { marginTop: 4 },
  textBlock: { flex: 1 },
  eyebrow: {
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    fontSize: 11.5,
    marginBottom: 3,
  },
  subtitle: { marginTop: 5 },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 3,
  },
});
