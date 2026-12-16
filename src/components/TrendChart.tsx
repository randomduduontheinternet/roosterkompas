import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Polygon, Polyline } from 'react-native-svg';

import { useAppTheme } from '@/theme/theme';
import { withAlpha } from '@/utils/color';
import { AppText } from './ui/AppText';

type TrendChartProps = {
  values: number[];
  target?: number;
  color?: string;
  height?: number;
};

export function TrendChart({ values, target, color, height = 116 }: TrendChartProps) {
  const { colors } = useAppTheme();
  const [width, setWidth] = useState(0);
  const stroke = color ?? colors.accent;

  if (values.length < 2) {
    return (
      <View style={[styles.empty, { height }]}>
        <AppText variant="caption" tone="muted">
          Nog te weinig cijfers voor een trend.
        </AppText>
      </View>
    );
  }

  const paddingLeft = 24;
  const paddingRight = 8;
  const paddingTop = 10;
  const paddingBottom = 8;
  const chartWidth = Math.max(0, width - paddingLeft - paddingRight);
  const chartHeight = height - paddingTop - paddingBottom;
  const pointX = (index: number) =>
    paddingLeft + (index / (values.length - 1)) * chartWidth;
  const pointY = (value: number) =>
    paddingTop + (1 - (Math.max(1, Math.min(10, value)) - 1) / 9) * chartHeight;

  const points = values.map((value, index) => `${pointX(index)},${pointY(value)}`).join(' ');
  const areaPoints = `${paddingLeft},${paddingTop + chartHeight} ${points} ${
    paddingLeft + chartWidth
  },${paddingTop + chartHeight}`;
  const targetY = target != null ? pointY(target) : null;

  return (
    <View style={{ height }} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <AppText variant="caption" tone="muted" style={styles.maxLabel}>
        10
      </AppText>
      <AppText variant="caption" tone="muted" style={styles.minLabel}>
        1
      </AppText>
      {width > 0 ? (
        <Svg width={width} height={height}>
          {[1, 4, 7, 10].map((grade) => (
            <Line
              key={grade}
              x1={paddingLeft}
              x2={paddingLeft + chartWidth}
              y1={pointY(grade)}
              y2={pointY(grade)}
              stroke={colors.border}
              strokeWidth={StyleSheet.hairlineWidth}
            />
          ))}
          <Polygon points={areaPoints} fill={withAlpha(stroke, 0.1)} />
          {targetY != null ? (
            <Line
              x1={paddingLeft}
              x2={paddingLeft + chartWidth}
              y1={targetY}
              y2={targetY}
              stroke={withAlpha(colors.warning, 0.65)}
              strokeWidth={1.2}
              strokeDasharray="4 4"
            />
          ) : null}
          <Polyline
            points={points}
            fill="none"
            stroke={stroke}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {values.map((value, index) => (
            <Circle
              key={`${value}-${index}`}
              cx={pointX(index)}
              cy={pointY(value)}
              r={index === values.length - 1 ? 4.5 : 3}
              fill={index === values.length - 1 ? stroke : colors.surface}
              stroke={stroke}
              strokeWidth={2}
            />
          ))}
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', justifyContent: 'center' },
  maxLabel: { position: 'absolute', left: 0, top: 2, fontSize: 9.5 },
  minLabel: { position: 'absolute', left: 4, bottom: 2, fontSize: 9.5 },
});
