import {
  Text,
  type StyleProp,
  type TextProps,
  type TextStyle,
} from 'react-native';

import { useAppTheme } from '@/theme/theme';

export type TextVariant =
  | 'display'
  | 'title'
  | 'headline'
  | 'body'
  | 'bodyStrong'
  | 'caption'
  | 'label'
  | 'mono';

export type TextTone =
  | 'default'
  | 'secondary'
  | 'muted'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'onAccent'
  | 'inherit';

type AppTextProps = TextProps & {
  variant?: TextVariant;
  tone?: TextTone;
  style?: StyleProp<TextStyle>;
};

const variants: Record<TextVariant, TextStyle> = {
  display: { fontSize: 30, lineHeight: 34, fontWeight: '800', letterSpacing: -0.6 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.3 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '700' },
  body: { fontSize: 15, lineHeight: 21, fontWeight: '400' },
  bodyStrong: { fontSize: 15, lineHeight: 21, fontWeight: '600' },
  caption: { fontSize: 12.5, lineHeight: 17, fontWeight: '500' },
  label: { fontSize: 13, lineHeight: 17, fontWeight: '600' },
  mono: { fontSize: 13, lineHeight: 18, fontWeight: '500', fontVariant: ['tabular-nums'] },
};

export function AppText({
  variant = 'body',
  tone = 'default',
  style,
  ...rest
}: AppTextProps) {
  const { colors } = useAppTheme();

  const toneColor: Record<Exclude<TextTone, 'inherit'>, string> = {
    default: colors.text,
    secondary: colors.textSecondary,
    muted: colors.muted,
    accent: colors.accent,
    success: colors.success,
    warning: colors.warning,
    danger: colors.danger,
    onAccent: colors.onAccent,
  };

  return (
    <Text
      {...rest}
      style={[
        variants[variant],
        { color: tone === 'inherit' ? undefined : toneColor[tone] },
        style,
      ]}
    />
  );
}
