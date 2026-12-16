import { Ionicons } from '@expo/vector-icons';
import { useNetworkState } from 'expo-network';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/theme/theme';
import { AppText } from './AppText';

export function OfflineBanner() {
  const { colors } = useAppTheme();
  const network = useNetworkState();
  const offline = network.isConnected === false;

  if (!offline) return null;

  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: colors.warningSoft, borderBottomColor: colors.border },
      ]}
    >
      <Ionicons name="cloud-offline-outline" size={16} color={colors.warning} />
      <AppText variant="caption" tone="warning" style={styles.text}>
        Je bent offline. De laatst opgeslagen gegevens blijven beschikbaar.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  text: {
    flex: 1,
  },
});
