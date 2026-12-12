/** Shared spacing, type, and color ramps. Screens should read these through the theme. */

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  display: 48,
  hero: 64,
} as const;

export const radii = { sm: 8, md: 10, lg: 12, xl: 16 } as const;

export const typeScale = {
  display: { fontSize: 40, lineHeight: 46, letterSpacing: 0.2 },
  title: { fontSize: 28, lineHeight: 34, letterSpacing: -0.4 },
  section: { fontSize: 20, lineHeight: 26 },
  body: { fontSize: 15, lineHeight: 22 },
  caption: { fontSize: 12, lineHeight: 18 },
  eyebrow: { fontSize: 11, lineHeight: 14, letterSpacing: 2.4 },
} as const;

export const palette = {
  ink: '#0a0a0a',
  paper: '#f6f3ee',
  gold: '#F3D068',
  goldInk: '#6e5410',
  white: '#f5f5f5',
  mutedOnDark: '#b5b5b5',
  mutedOnLight: '#5c574e',
  successOnDark: '#4ade80',
  warningOnDark: '#fbbf24',
  errorOnDark: '#ef4444',
  /** Dark enough to read on the paper background. */
  successOnLight: '#0f6b32',
  warningOnLight: '#7a4e00',
  errorOnLight: '#9f1239',
} as const;
