/** Shared color ramps and the one radius the error boundary reads directly. */

export const radii = { sm: 8, md: 10, lg: 12, xl: 16 } as const;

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
