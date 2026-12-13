/**
 * Store and internal builds must not ship the Expo Dev Launcher network permission.
 * Development builds (EAS_BUILD_PROFILE=development) keep it.
 * Runs after the autolinked expo-dev-client plugin, which always adds the keys.
 */
const { withInfoPlist, withAndroidManifest, AndroidConfig } = require('expo/config-plugins');

function isDevelopmentBuild() {
  return process.env.EAS_BUILD_PROFILE === 'development';
}

function withStoreDevClient(config) {
  if (isDevelopmentBuild()) return config;

  config = withInfoPlist(config, (config) => {
    const plist = config.modResults;
    if (Array.isArray(plist.NSBonjourServices)) {
      const next = plist.NSBonjourServices.filter(
        (service) => String(service).toLowerCase().replace(/\.$/, '') !== '_expo._tcp',
      );
      if (next.length === 0) delete plist.NSBonjourServices;
      else plist.NSBonjourServices = next;
    }
    if (typeof plist.NSLocalNetworkUsageDescription === 'string' && plist.NSLocalNetworkUsageDescription.includes('Expo Dev Launcher')) {
      delete plist.NSLocalNetworkUsageDescription;
    }
    for (const key of Object.keys(plist)) {
      if (key.startsWith('DEV_CLIENT_') || key.startsWith('EXDev')) delete plist[key];
    }
    return config;
  });

  config = withAndroidManifest(config, (config) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(config.modResults);
    if (Array.isArray(app['meta-data'])) {
      app['meta-data'] = app['meta-data'].filter((item) => {
        const name = item?.$?.['android:name'] ?? '';
        return !String(name).startsWith('DEV_CLIENT_') && !String(name).startsWith('EXDev');
      });
    }
    return config;
  });

  return config;
}

module.exports = withStoreDevClient;
