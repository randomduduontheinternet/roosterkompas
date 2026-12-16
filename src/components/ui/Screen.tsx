import type { ReactNode } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useAppTheme } from '@/theme/theme';
import { useAppStore } from '@/store/useAppStore';
import { OfflineBanner } from './OfflineBanner';

type ScreenProps = {
  children: ReactNode;
  edges?: Edge[];
};

export function Screen({ children, edges = ['top', 'left', 'right'] }: ScreenProps) {
  const { colors } = useAppTheme();
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.bg }]} edges={edges}>
      <OfflineBanner />
      {children}
    </SafeAreaView>
  );
}

type ScrollScreenProps = {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentContainerStyle?: StyleProp<ViewStyle>;
  edges?: Edge[];
  bottomInset?: number;
};

export function ScrollScreen({
  children,
  refreshing = false,
  onRefresh,
  contentContainerStyle,
  edges,
  bottomInset = 120,
}: ScrollScreenProps) {
  const { colors } = useAppTheme();
  const interfaceStyle = useAppStore((state) => state.interfaceStyle);
  const resolvedBottomInset =
    interfaceStyle === 'classic' ? Math.min(bottomInset, 48) : bottomInset;
  return (
    <Screen edges={edges}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: resolvedBottomInset },
          contentContainerStyle,
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
              colors={[colors.accent]}
              progressBackgroundColor={colors.surface}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
    </Screen>
  );
}

type FixedScreenProps = {
  children: ReactNode;
  edges?: Edge[];
};

export function FixedScreen({ children, edges }: FixedScreenProps) {
  return (
    <Screen edges={edges}>
      <View style={styles.fixed}>{children}</View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 8 },
  fixed: { flex: 1, paddingHorizontal: 20, paddingTop: 8 },
});
