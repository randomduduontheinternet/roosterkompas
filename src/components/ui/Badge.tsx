import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { radius, useAppTheme } from '@/theme/theme';
import { AppText } from './AppText';

type IconName = ComponentProps<typeof Ionicons>['name'];
export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

type BadgeProps = {
  label: string;
  tone?: BadgeTone;
  icon?: IconName;
  color?: string;
  backgroundColor?: string;
};

export function Badge({ label, tone = 'neutral', icon, color, backgroundColor }: BadgeProps) {
  const { colors } = useAppTheme();

  const palette: Record<BadgeTone, { fg: string; bg: string }> = {
    neutral: { fg: colors.textSecondary, bg: colors.surfaceMuted },
    accent: { fg: colors.accent, bg: colors.accentSoft },
    success: { fg: colors.success, bg: colors.successSoft },
    warning: { fg: colors.warning, bg: colors.warningSoft },
    danger: { fg: colors.danger, bg: colors.dangerSoft },
    info: { fg: colors.info, bg: colors.infoSoft },
  };
  const fg = color ?? palette[tone].fg;
  const bg = backgroundColor ?? palette[tone].bg;

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      {icon ? <Ionicons name={icon} size={12} color={fg} /> : null}
      <AppText variant="caption" style={{ color: fg, fontSize: 11.5, fontWeight: '700' }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
});
