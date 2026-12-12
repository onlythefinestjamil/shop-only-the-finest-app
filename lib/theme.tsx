/**
 * Only The Finest — premium streetwear theme system.
 *
 * Clean, minimal aesthetic matching shoponlythefinest.com:
 * black backgrounds, white text, subtle warm-gold accents.
 * No glassmorphism, no glow, no holographic effects.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { palette, radii as tokenRadii, spacing as tokenSpacing, typeScale } from './designTokens';
import { CormorantGaramond_300Light, CormorantGaramond_500Medium } from '@expo-google-fonts/cormorant-garamond';
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';

// ---------------------------------------------------------------------------
// Core tokens
// ---------------------------------------------------------------------------

export interface ThemeTokens {
  // surfaces
  void: string;
  abyss: string;
  surface: string;
  surfaceRaised: string;
  surfaceMuted: string;
  surfaceAccent: string;
  surfaceGlass: string;
  surfaceHolographic: string;
  // borders
  border: string;
  borderSubtle: string;
  borderGlow: string;
  // text
  text: string;
  textMuted: string;
  textSecondary: string;
  textTertiary: string;
  textGlow: string;
  // accents
  primary: string;
  primaryMuted: string;
  secondary: string;
  accent: string;
  success: string;
  warning: string;
  error: string;
  // layout
  cardRadius: number;
  buttonRadius: number;
  glowOpacity: number;
  hudColor: string;
  gridColor: string;
  bracketColor: string;
  // typography — exact site fonts
  /** Headings — Cormorant Garamond (site serif) */
  fontHeading: string;
  fontHeadingMedium: string;
  /** Body — Space Grotesk (site sans) */
  fontBody: string;
  fontBodyMedium: string;
  fontBodySemiBold: string;
  fontBodyBold: string;
}

const darkTheme: ThemeTokens = {
  void: '#000000',
  abyss: '#0a0a0a',
  surface: '#141414',
  surfaceRaised: '#181818',
  surfaceMuted: '#161616',
  surfaceAccent: '#1a1a1a',
  surfaceGlass: '#141414',
  surfaceHolographic: '#141414',
  border: '#222222',
  borderSubtle: '#181818',
  borderGlow: '#222222',
  text: '#f5f5f5',
  textMuted: '#b5b5b5',
  textSecondary: '#cccccc',
  textTertiary: '#9a9a9a',
  textGlow: '#f5f5f5',
  primary: '#ffffff',
  primaryMuted: '#333333',
  secondary: palette.gold,
  accent: palette.gold,
  success: palette.successOnDark,
  warning: palette.warningOnDark,
  error: palette.errorOnDark,
  cardRadius: 12,
  buttonRadius: 10,
  glowOpacity: 0,
  hudColor: '#888888',
  gridColor: '#111111',
  bracketColor: '#222222',
  // typography — exact site fonts (loaded in root layout)
  fontHeading: 'CormorantGaramond_300Light',
  fontHeadingMedium: 'CormorantGaramond_500Medium',
  fontBody: 'SpaceGrotesk_400Regular',
  fontBodyMedium: 'SpaceGrotesk_500Medium',
  fontBodySemiBold: 'SpaceGrotesk_600SemiBold',
  fontBodyBold: 'SpaceGrotesk_700Bold',
};

/** Font map for useFonts() in the root layout */
export const appFonts = {
  CormorantGaramond_300Light,
  CormorantGaramond_500Medium,
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
};

// ---------------------------------------------------------------------------
// Typography
// ---------------------------------------------------------------------------

export const type = typeScale;
export const spacing = tokenSpacing;
export const radii = tokenRadii;

const lightTheme: ThemeTokens = {
  ...darkTheme,
  void: '#ffffff',
  abyss: palette.paper,
  surface: '#ffffff',
  surfaceRaised: '#fffdf8',
  surfaceMuted: '#efeae2',
  surfaceAccent: '#efeae2',
  border: '#e4ddd2',
  borderSubtle: '#efeae2',
  text: palette.ink,
  textMuted: palette.mutedOnLight,
  textSecondary: '#3a342c',
  textTertiary: '#6b645b',
  success: palette.successOnLight,
  warning: palette.warningOnLight,
  error: palette.errorOnLight,
  primary: palette.ink,
  primaryMuted: '#d9d3c8',
  secondary: palette.goldInk,
  accent: palette.goldInk,
};

export type ThemeMode = 'dark' | 'light';
export type AppTheme = ThemeTokens & {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
};

const ThemeContext = createContext<AppTheme>({
  ...darkTheme,
  mode: 'dark',
  setMode: () => {},
});

const THEME_KEY = '@otf/theme';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('dark');

  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY)
      .then((value) => {
        if (value === 'light' || value === 'dark') setModeState(value);
      })
      .catch(() => {});
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    AsyncStorage.setItem(THEME_KEY, next).catch(() => {});
  }, []);

  const value = useMemo<AppTheme>(
    () => ({ ...(mode === 'light' ? lightTheme : darkTheme), mode, setMode }),
    [mode, setMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): AppTheme {
  return useContext(ThemeContext);
}
