/**
 * Root layout — providers + stack navigator.
 * Loads the site fonts (Cormorant Garamond + Space Grotesk), holds the
 * splash until ready.
 * ThemeProvider → AuthProvider → CartProvider → CatalogProvider → Stack
 */

import { useEffect } from 'react';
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
import { AppErrorBoundary } from '../components/AppErrorBoundary';

SplashScreen.preventAutoHideAsync().catch(() => { /* already hidden — fine */ });

function ThemedNavigation() {
  const theme = useTheme();
  return (
    <>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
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
            <ThemedNavigation />
          </FavoritesProvider>
          </CatalogProvider>
        </CartProvider>
      </AuthProvider>
      </AppErrorBoundary>
    </ThemeProvider>
  );
}
