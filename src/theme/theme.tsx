import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import type { ThemePreference } from '@/domain/types';
import { useAppStore } from '@/store/useAppStore';

export type ThemeColors = {
  bg: string;
  surface: string;
  surfaceMuted: string;
  elevated: string;
  text: string;
  textSecondary: string;
  muted: string;
  border: string;
  accent: string;
  accentStrong: string;
  accentSoft: string;
  onAccent: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  tabBar: string;
  overlay: string;
  skeleton: string;
  heroFrom: string;
  heroTo: string;
};

export const lightColors: ThemeColors = {
  bg: '#F5F6FA',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF0F7',
  elevated: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#475569',
  muted: '#7C8597',
  border: '#E5E8F0',
  accent: '#4F46E5',
  accentStrong: '#4338CA',
  accentSoft: '#EEF0FF',
  onAccent: '#FFFFFF',
  success: '#15803D',
  successSoft: '#DCFCE7',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
  info: '#0369A1',
  infoSoft: '#E0F2FE',
  tabBar: '#FFFFFF',
  overlay: 'rgba(15,23,42,0.45)',
  skeleton: '#E7EAF2',
  heroFrom: '#4F46E5',
  heroTo: '#7C3AED',
};

export const darkColors: ThemeColors = {
  bg: '#0A0C12',
  surface: '#141824',
  surfaceMuted: '#1C2130',
  elevated: '#1A1F2E',
  text: '#F5F7FC',
  textSecondary: '#C2C9D6',
  muted: '#8B94A7',
  border: '#262C3B',
  accent: '#818CF8',
  accentStrong: '#6366F1',
  accentSoft: '#23264A',
  onAccent: '#FFFFFF',
  success: '#4ADE80',
  successSoft: '#12351F',
  warning: '#FBBF24',
  warningSoft: '#3A2A0A',
  danger: '#F87171',
  dangerSoft: '#3B1218',
  info: '#38BDF8',
  infoSoft: '#0B2B3B',
  tabBar: '#0F121B',
  overlay: 'rgba(0,0,0,0.6)',
  skeleton: '#222838',
  heroFrom: '#4338CA',
  heroTo: '#6D28D9',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  pill: 999,
} as const;

export const shadows = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 2,
  },
  floating: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 8,
  },
} as const;

type AppThemeValue = {
  scheme: 'light' | 'dark';
  colors: ThemeColors;
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
};

const ThemeContext = createContext<AppThemeValue | null>(null);

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const preference = useAppStore((state) => state.themePreference);
  const setPreference = useAppStore((state) => state.setThemePreference);

  const scheme: 'light' | 'dark' =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  const value = useMemo<AppThemeValue>(
    () => ({
      scheme,
      colors: scheme === 'dark' ? darkColors : lightColors,
      preference,
      setPreference,
    }),
    [scheme, preference, setPreference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): AppThemeValue {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useAppTheme moet binnen AppThemeProvider gebruikt worden');
  }
  return value;
}
