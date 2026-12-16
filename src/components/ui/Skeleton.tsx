import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { radius, useAppTheme } from '@/theme/theme';

export function Skeleton({ height = 16, width = '100%' }: { height?: number; width?: number | `${number}%` }) {
  const { colors, scheme } = useAppTheme();
  const opacity = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: scheme === 'dark' ? 1 : 0.95,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.55,
          duration: 750,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [opacity, scheme]);

  return (
    <Animated.View
      style={{
        height,
        width,
        opacity,
        borderRadius: radius.sm,
        backgroundColor: colors.skeleton,
      }}
    />
  );
}

export function LoadingState() {
  const { colors } = useAppTheme();
  return (
    <View style={styles.wrapper}>
      {[0, 1, 2].map((index) => (
        <View
          key={index}
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Skeleton height={12} width="35%" />
          <View style={{ height: 10 }} />
          <Skeleton height={22} width="70%" />
          <View style={{ height: 8 }} />
          <Skeleton height={14} width="50%" />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 12, paddingTop: 4 },
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
  },
});
