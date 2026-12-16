import { useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  StyleSheet,
  View,
  type AccessibilityActionEvent,
} from 'react-native';

import { formatGrade } from '@/domain/grades';
import { useAppTheme } from '@/theme/theme';
import { AppText } from './ui/AppText';

type GradeSliderProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  color?: string;
};

export function GradeSlider({
  value,
  onChange,
  min = 1,
  max = 10,
  color,
}: GradeSliderProps) {
  const { colors } = useAppTheme();
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const valueRef = useRef(value);
  valueRef.current = value;

  const progress = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const foreground = color ?? colors.accent;

  const panResponder = useMemo(() => {
    const update = (x: number) => {
      const trackWidth = widthRef.current;
      if (trackWidth <= 0) return;
      const ratio = Math.max(0, Math.min(1, x / trackWidth));
      const raw = min + ratio * (max - min);
      onChangeRef.current(Math.round(raw * 10) / 10);
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (event) => update(event.nativeEvent.locationX),
      onPanResponderMove: (event) => update(event.nativeEvent.locationX),
    });
  }, [max, min]);

  const adjust = (delta: number) => {
    const next = Math.round((valueRef.current + delta) * 10) / 10;
    onChangeRef.current(Math.max(min, Math.min(max, next)));
  };

  const onAccessibilityAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName === 'increment') adjust(0.5);
    if (event.nativeEvent.actionName === 'decrement') adjust(-0.5);
  };

  return (
    <View>
      <View style={styles.paddedTrack}>
        <View
          {...panResponder.panHandlers}
          onLayout={(event) => {
            const nextWidth = event.nativeEvent.layout.width;
            widthRef.current = nextWidth;
            setWidth(nextWidth);
          }}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Wat-als cijfer"
          accessibilityValue={{ min, max, now: value, text: formatGrade(value) }}
          accessibilityActions={[
            { name: 'increment', label: 'Hoger' },
            { name: 'decrement', label: 'Lager' },
          ]}
          onAccessibilityAction={onAccessibilityAction}
          style={[styles.track, { backgroundColor: colors.surfaceMuted }]}
        >
          <View
            style={[
              styles.fill,
              { width: `${progress * 100}%`, backgroundColor: foreground },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.thumb,
              {
                left: progress * width - 12,
                backgroundColor: colors.surface,
                borderColor: foreground,
              },
            ]}
          />
        </View>
      </View>
      <View style={styles.labels}>
        <AppText variant="caption" tone="muted" style={styles.label}>
          {formatGrade(min, 0)}
        </AppText>
        <AppText variant="caption" tone="muted" style={styles.label}>
          {formatGrade(max, 0)}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  paddedTrack: { paddingHorizontal: 12, paddingVertical: 12 },
  track: {
    height: 8,
    borderRadius: 4,
    justifyContent: 'center',
  },
  fill: { height: 8, borderRadius: 4 },
  thumb: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 3,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 5,
    elevation: 3,
  },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    marginTop: -6,
  },
  label: { fontSize: 10.5 },
});
