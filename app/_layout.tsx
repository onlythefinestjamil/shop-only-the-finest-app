/**
 * Root layout — providers + stack navigator.
 * Loads the site fonts (Cormorant Garamond + Space Grotesk), holds the
 * splash until ready.
 * ThemeProvider → AuthProvider → CartProvider → CatalogProvider → Stack
 */

import { useEffect } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { ThemeProvider, appFonts, useTheme } from '../lib/theme';
import { AuthProvider } from '../lib/authContext';
import { CartProvider } from '../lib/cartContext';
import { CatalogProvider } from '../lib/catalogContext';
import { FavoritesProvider } from '../lib/favoritesContext';
import { startupElapsedMs } from '../lib/startup';
import { installCrashHandler } from '../lib/crashReporting';
import { setReducedMotion } from '../lib/motion';
import { useReducedMotion } from '../lib/useReducedMotion';
import { AppErrorBoundary } from '../components/AppErrorBoundary';
import { WebNav } from '../components/WebNav';

SplashScreen.preventAutoHideAsync().catch(() => { /* already hidden — fine */ });

function ThemedNavigation() {
  const theme = useTheme();
  const reduced = useReducedMotion();
  return (
    <>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: reduced ? 'none' : 'fade',
          presentation: 'card',
          contentStyle: { backgroundColor: theme.abyss },
        }}
      />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(appFonts);

  useEffect(() => {
    installCrashHandler();
    AccessibilityInfo.isReduceMotionEnabled().then(setReducedMotion).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReducedMotion);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => { /* no-op */ });
      if (__DEV__) console.log(`startup ${startupElapsedMs()}ms`);
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null; // keep native splash visible while fonts load
  }

  return (
    <ThemeProvider>
      <AppErrorBoundary>
      <AuthProvider>
        <CartProvider>
          <CatalogProvider>
          <FavoritesProvider>
            {Platform.OS === 'web' ? (
              <View style={{ flex: 1 }}>
                <WebNav />
                <ThemedNavigation />
              </View>
            ) : (
              <ThemedNavigation />
            )}
          </FavoritesProvider>
          </CatalogProvider>
        </CartProvider>
      </AuthProvider>
      </AppErrorBoundary>
    </ThemeProvider>
  );
}
