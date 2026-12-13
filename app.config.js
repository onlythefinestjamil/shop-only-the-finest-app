/**
 * Dynamic app config — swaps the bundle id by EAS build profile.
 *   production / unset → store build (com.onlythefinest.shop)
 *   preview, standalone → internal testing (.standalone suffix)
 *   development         → dev client build (expo-dev-client linked by the EAS hook)
 *
 * Splash is configured only by the expo-splash-screen plugin in app.json.
 * Do not set the legacy top-level `splash` key; Expo SDK 57 rejects it.
 *
 * iOS scene lifecycle (required by the iOS 27 SDK / Xcode 27) is opt-in on
 * SDK 57 via expo-build-properties `ios.enableSceneSupport` in app.json.
 * Prebuild then points UIApplicationSceneManifest at EXExpoAppSceneDelegate
 * and makes AppDelegate conform to ExpoReactNativeFactoryProvider.
 * Remove that flag after an SDK 58 upgrade; the template includes it there.
 *
 * Android 16 makes edge-to-edge mandatory. Do not set android.edgeToEdgeEnabled.
 * Screens pad with safe-area insets instead. Play target SDK is 36, set in
 * expo-build-properties. Sensitive permissions are blocked in app.json.
 */
export default ({ config }) => {
  const profile = process.env.EAS_BUILD_PROFILE;
  const isInternal = profile === 'preview' || profile === 'standalone';

  return {
    ...config,
    icon: './assets/icon.png',
    ios: {
      ...config.ios,
      bundleIdentifier: isInternal
        ? 'com.onlythefinest.shop.standalone'
        : 'com.onlythefinest.shop',
    },
    android: {
      ...config.android,
      package: isInternal
        ? 'com.onlythefinest.shop.standalone'
        : 'com.onlythefinest.shop',
    },
    extra: {
      ...config.extra,
      eas: {
        ...config.extra?.eas,
        projectId: process.env.EAS_PROJECT_ID || config.extra?.eas?.projectId || '',
      },
    },
  };
};
