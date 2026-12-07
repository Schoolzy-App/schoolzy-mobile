import { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Mirrors the `darkMode` feature flag in `constants/featureFlags.ts`.
 *
 * `userInterfaceStyle` controls the NATIVE surfaces the JS theme can't reach —
 * keyboard appearance, action sheets, system alerts and the native splash. It
 * has to be pinned to 'light' too, otherwise the app renders light while those
 * surfaces render dark on a device set to dark mode.
 */
const DARK_MODE_ENABLED = ['1', 'true', 'yes', 'on'].includes(
  (process.env.EXPO_PUBLIC_ENABLE_DARK_MODE ?? '').trim().toLowerCase(),
);

const userInterfaceStyle: ExpoConfig['userInterfaceStyle'] = DARK_MODE_ENABLED
  ? 'automatic'
  : 'light';

/**
 * APNs environment. TestFlight and App Store builds are signed for production
 * APNs; using 'development' there makes push silently fail. EAS sets
 * EAS_BUILD_PROFILE during the build, so this follows the profile automatically.
 */
const apsEnvironment: 'development' | 'production' =
  process.env.EAS_BUILD_PROFILE === 'production' ? 'production' : 'development';

const configs: Record<string, ExpoConfig> = {
  brighton: {
    /**
     * The home-screen name, not the store listing — the store name lives in
     * App Store Connect and the Play Console and is set there.
     *
     * iOS truncates around 12 characters on the home screen, so this shows as
     * "BBS | Schoo…" under the icon. Kept as asked; shorten it here if that
     * matters more than the full wording.
     */
    name: 'BBS | Schoolzy',
    // Identifies the EAS project — changing it would orphan the builds.
    slug: 'brighton',
    "owner": "schoolzy-app",
    /**
     * ⚠️ Marketing version — bump this for every App Store submission.
     * Apple closes a train once a build under it is approved: resubmitting
     * under a used version is rejected with 90062 / 90186.
     *
     * It also drives `runtimeVersion` (policy: appVersion) below, so changing
     * it starts a NEW OTA runtime — updates published at the old version do
     * not reach builds made from this one, and vice versa.
     *
     * 3.2.0 carries the student app, bus tracking, parents' evening,
     * counsellor appointments, behaviour points and consent forms. These add
     * native modules (MapLibre, expo-location, expo-task-manager,
     * expo-keep-awake, expo-document-picker), so the release CANNOT reach
     * 3.1.0 builds over the air — it needs new binaries.
     */
    version: '3.2.0',
    orientation: 'portrait',
    // The app icon is its own opaque, full-bleed tile. `logo.png` stays the
    // transparent in-app mark (login, splash, brand slots) — the two have
    // different jobs, and the store rejects an icon with alpha.
    icon: './assets/brighton/app-icon.png',
    scheme: 'brighton',
    userInterfaceStyle,
    platforms: ['ios', 'android'],
    "extra": {
      "eas": {
        "projectId": "eefc6378-d744-4638-ac81-7043a72d308a"
      }
    },
    "updates": {
      "url": "https://u.expo.dev/eefc6378-d744-4638-ac81-7043a72d308a"
    },
    "runtimeVersion": {
      "policy": "appVersion"
    },

    ios: {
      // The live App Store record ("Brighton British School") uses this id, which
      // differs from the Android package — matching the package name instead is
      // what made EAS register a second, unwanted app.
      bundleIdentifier: 'com.edugistics.bbs',
      supportsTablet: true,
      googleServicesFile: './firebase/brighton/GoogleService-Info.plist',
      entitlements: {
        'aps-environment': apsEnvironment,
      },
      infoPlist: {
        UIBackgroundModes: ['remote-notification'],
        // The app only uses standard HTTPS, which is exempt. Declaring it here
        // avoids the manual export-compliance question on every TestFlight build.
        ITSAppUsesNonExemptEncryption: false,
      },
    },
    android: {
      package: 'com.edugistics.brighton',
      // Required from Android 13 (API 33). Without it the runtime permission
      // prompt never appears and every notification is silently dropped.
      permissions: [
        'android.permission.POST_NOTIFICATIONS',
        // Home location: "use my current location" (foreground only).
        'android.permission.ACCESS_COARSE_LOCATION',
        'android.permission.ACCESS_FINE_LOCATION',
      ],
      googleServicesFile: './firebase/brighton/google-services.json',
      adaptiveIcon: {
        backgroundColor: '#821037',
        foregroundImage: './assets/brighton/android-icon-foreground.png',
        backgroundImage: './assets/brighton/android-icon-background.png',
        monochromeImage: './assets/brighton/android-icon-monochrome.png',
      },
    },
    plugins: [
      [
        'expo-splash-screen',
        {
          image: './assets/brighton/splash-icon.png',
          imageWidth: 220,
          resizeMode: 'contain',
          backgroundColor: '#821037',
          dark: { backgroundColor: '#821037' },
        },
      ],
      'expo-font',
      'expo-secure-store',
      [
        // Generates NSFaceIDUsageDescription on iOS and the USE_BIOMETRIC
        // permission on Android. Without it `authenticateAsync` cannot
        // succeed, however correct the JS is.
        'expo-local-authentication',
        {
          faceIDPermission:
            'Allow $(PRODUCT_NAME) to use Face ID to sign you in without re-entering your password.',
        },
      ],
      [
        '@react-native-firebase/app',
        {
          // Firebase's SPM products are automatic (static) libraries, so with
          // SPM enabled every RNFirebase pod embeds its own copy and they
          // collide under CocoaPods' default static linkage. Resolving Firebase
          // through CocoaPods instead keeps the rest of the project on the
          // default linkage — the alternative is dynamic frameworks for every
          // pod in the app.
          ios: { disableSPM: true },
        },
      ],
      '@react-native-firebase/messaging',
      [
        'expo-build-properties',
        {
          // With SPM disabled above, Firebase resolves through CocoaPods, whose
          // Swift pods need framework linkage to expose module maps. Static
          // frameworks keep a single copy per symbol and avoid the dynamic
          // -framework launch cost.
          ios: { useFrameworks: 'static' },
        },
      ],
      [
        'expo-image-picker',
        {
          photosPermission:
            'Allow $(PRODUCT_NAME) to access your photos so you can attach a deposit screenshot, wellness documents or homework answers.',
          cameraPermission:
            'Allow $(PRODUCT_NAME) to use the camera to capture a deposit screenshot or a photo of your homework.',
        },
      ],
      // Free OSM-tiled map for Home location (no API key).
      '@maplibre/maplibre-react-native',
      [
        // Foreground only: "use my current location" on the Home location
        // picker. No background location.
        'expo-location',
        {
          locationWhenInUsePermission:
            'Allow $(PRODUCT_NAME) to use your location so you can place your home on the map for the school bus.',
          isIosBackgroundLocationEnabled: false,
          isAndroidBackgroundLocationEnabled: false,
        },
      ],
    ],
    experiments: {
      reactCompiler: true,
    },
  },
  schoolzy: {
    name: 'Schoolzy',
    slug: 'schoolzy',
    "owner": "schoolzy-app",
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/schoolzy/logo.png',
    scheme: 'schoolzy',
    userInterfaceStyle,
    platforms: ['ios', 'android'],
    "extra": {
      "eas": {
        "projectId": "8d927747-196a-4b19-aeef-b1d49fce9ec5"
      }
    },
    ios: {
      bundleIdentifier: 'com.schoolzy.schoolzy',
      supportsTablet: true,
      googleServicesFile: './firebase/schoolzy/GoogleService-Info.plist',
      entitlements: {
        'aps-environment': apsEnvironment,
      },
      infoPlist: {
        UIBackgroundModes: ['remote-notification'],
        // The app only uses standard HTTPS, which is exempt. Declaring it here
        // avoids the manual export-compliance question on every TestFlight build.
        ITSAppUsesNonExemptEncryption: false,
      },
    },
    android: {
      package: 'com.schoolzy.schoolzy',
      // Required from Android 13 (API 33). Without it the runtime permission
      // prompt never appears and every notification is silently dropped.
      permissions: [
        'android.permission.POST_NOTIFICATIONS',
        // Home location: "use my current location" (foreground only).
        'android.permission.ACCESS_COARSE_LOCATION',
        'android.permission.ACCESS_FINE_LOCATION',
      ],
      googleServicesFile: './firebase/schoolzy/google-services.json',
      adaptiveIcon: {
        backgroundColor: '#FFFFFF',
        foregroundImage: './assets/schoolzy/android-icon-foreground.png',
        monochromeImage: './assets/schoolzy/android-icon-foreground.png',
      },
    },
    plugins: [
      [
        'expo-splash-screen',
        {
          image: './assets/schoolzy/logo1.png',
          imageWidth: 180,
          resizeMode: 'contain',
          // Schoolzy splash uses the secondary color (orange)
          backgroundColor: '#1A1466',
          dark: { backgroundColor: '#1A1466' },
        },
      ],
      'expo-font',
      'expo-secure-store',
      [
        // Generates NSFaceIDUsageDescription on iOS and the USE_BIOMETRIC
        // permission on Android. Without it `authenticateAsync` cannot
        // succeed, however correct the JS is.
        'expo-local-authentication',
        {
          faceIDPermission:
            'Allow $(PRODUCT_NAME) to use Face ID to sign you in without re-entering your password.',
        },
      ],
      [
        '@react-native-firebase/app',
        {
          // Firebase's SPM products are automatic (static) libraries, so with
          // SPM enabled every RNFirebase pod embeds its own copy and they
          // collide under CocoaPods' default static linkage. Resolving Firebase
          // through CocoaPods instead keeps the rest of the project on the
          // default linkage — the alternative is dynamic frameworks for every
          // pod in the app.
          ios: { disableSPM: true },
        },
      ],
      '@react-native-firebase/messaging',
      [
        'expo-build-properties',
        {
          // With SPM disabled above, Firebase resolves through CocoaPods, whose
          // Swift pods need framework linkage to expose module maps. Static
          // frameworks keep a single copy per symbol and avoid the dynamic
          // -framework launch cost.
          ios: { useFrameworks: 'static' },
        },
      ],
      [
        'expo-image-picker',
        {
          photosPermission:
            'Allow $(PRODUCT_NAME) to access your photos so you can attach a deposit screenshot, wellness documents or homework answers.',
          cameraPermission:
            'Allow $(PRODUCT_NAME) to use the camera to capture a deposit screenshot or a photo of your homework.',
        },
      ],
      // Free OSM-tiled map for Home location (no API key).
      '@maplibre/maplibre-react-native',
      [
        // Foreground only: "use my current location" on the Home location
        // picker. No background location.
        'expo-location',
        {
          locationWhenInUsePermission:
            'Allow $(PRODUCT_NAME) to use your location so you can place your home on the map for the school bus.',
          isIosBackgroundLocationEnabled: false,
          isAndroidBackgroundLocationEnabled: false,
        },
      ],
    ],
    experiments: {
      reactCompiler: true,
    },
    "updates": {
      "url": "https://u.expo.dev/8d927747-196a-4b19-aeef-b1d49fce9ec5"
    },
    "runtimeVersion": {
      "policy": "appVersion"
    }
  },
  ajial: {
    name: 'Ajial',
    slug: 'ajial',
    "owner": "schoolzy-app",
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/ajial/logo.png',
    scheme: 'ajial',
    userInterfaceStyle,
    platforms: ['ios', 'android'],
    "extra": {
      "eas": {
        "projectId": "03f369b9-c259-4747-af6f-24fa8396f5e8"
      }
    },
    "updates": {
      "url": "https://u.expo.dev/03f369b9-c259-4747-af6f-24fa8396f5e8"
    },
    "runtimeVersion": {
      "policy": "appVersion"
    },

    ios: {
      bundleIdentifier: 'com.schoolzy.ajial',
      supportsTablet: true,
      googleServicesFile: './firebase/ajial/GoogleService-Info.plist',
      entitlements: {
        'aps-environment': apsEnvironment,
      },
      infoPlist: {
        UIBackgroundModes: ['remote-notification'],
        // The app only uses standard HTTPS, which is exempt. Declaring it here
        // avoids the manual export-compliance question on every TestFlight build.
        ITSAppUsesNonExemptEncryption: false,
      },
    },
    android: {
      package: 'com.schoolzy.ajial',
      // Required from Android 13 (API 33). Without it the runtime permission
      // prompt never appears and every notification is silently dropped.
      permissions: [
        'android.permission.POST_NOTIFICATIONS',
        // Home location: "use my current location" (foreground only).
        'android.permission.ACCESS_COARSE_LOCATION',
        'android.permission.ACCESS_FINE_LOCATION',
      ],
      googleServicesFile: './firebase/ajial/google-services.json',
      adaptiveIcon: {
        backgroundColor: '#FFFFFF',
        foregroundImage: './assets/ajial/android-icon-foreground.png',
        monochromeImage: './assets/ajial/android-icon-foreground.png',
      },
    },
    plugins: [
      [
        'expo-splash-screen',
        {
          image: './assets/ajial/splash-icon.png',
          imageWidth: 220,
          resizeMode: 'contain',
          // Splash uses Ajial's primary navy
          backgroundColor: '#0c2f5d',
          dark: { backgroundColor: '#0c2f5d' },
        },
      ],
      'expo-font',
      'expo-secure-store',
      [
        // Generates NSFaceIDUsageDescription on iOS and the USE_BIOMETRIC
        // permission on Android. Without it `authenticateAsync` cannot
        // succeed, however correct the JS is.
        'expo-local-authentication',
        {
          faceIDPermission:
            'Allow $(PRODUCT_NAME) to use Face ID to sign you in without re-entering your password.',
        },
      ],
      [
        '@react-native-firebase/app',
        {
          // Firebase's SPM products are automatic (static) libraries, so with
          // SPM enabled every RNFirebase pod embeds its own copy and they
          // collide under CocoaPods' default static linkage. Resolving Firebase
          // through CocoaPods instead keeps the rest of the project on the
          // default linkage — the alternative is dynamic frameworks for every
          // pod in the app.
          ios: { disableSPM: true },
        },
      ],
      '@react-native-firebase/messaging',
      [
        'expo-build-properties',
        {
          // With SPM disabled above, Firebase resolves through CocoaPods, whose
          // Swift pods need framework linkage to expose module maps. Static
          // frameworks keep a single copy per symbol and avoid the dynamic
          // -framework launch cost.
          ios: { useFrameworks: 'static' },
        },
      ],
      [
        'expo-image-picker',
        {
          photosPermission:
            'Allow $(PRODUCT_NAME) to access your photos so you can attach a deposit screenshot, wellness documents or homework answers.',
          cameraPermission:
            'Allow $(PRODUCT_NAME) to use the camera to capture a deposit screenshot or a photo of your homework.',
        },
      ],
      // Free OSM-tiled map for Home location (no API key).
      '@maplibre/maplibre-react-native',
      [
        // Foreground only: "use my current location" on the Home location
        // picker. No background location.
        'expo-location',
        {
          locationWhenInUsePermission:
            'Allow $(PRODUCT_NAME) to use your location so you can place your home on the map for the school bus.',
          isIosBackgroundLocationEnabled: false,
          isAndroidBackgroundLocationEnabled: false,
        },
      ],
    ],
    experiments: {
      reactCompiler: true,
    },
  },
};

/**
 * Live bus tracking needs background location on the bus phone. Stores ask
 * apps that declare it to justify it (Google Play's background-location
 * declaration, App Store review), so it is only added to builds that ship
 * the feature: the variants listed here, or any build made with
 * EXPO_PUBLIC_ENABLE_BUS_TRACKING=1. Keep this in step with `busTracking` in
 * apps/<variant>.ts.
 */
const BUS_TRACKING_VARIANTS: string[] = [];

function withBusTracking(config: ExpoConfig): ExpoConfig {
  const plugins = (config.plugins ?? []).map((plugin) =>
    Array.isArray(plugin) && plugin[0] === 'expo-location'
      ? [
          'expo-location',
          {
            ...(plugin[1] as object),
            locationAlwaysAndWhenInUsePermission:
              'Allow $(PRODUCT_NAME) to use your location in the background so parents can follow the school bus during a trip.',
            isIosBackgroundLocationEnabled: true,
            isAndroidBackgroundLocationEnabled: true,
            isAndroidForegroundServiceEnabled: true,
          },
        ]
      : plugin,
  ) as ExpoConfig['plugins'];
  if (!plugins?.some((p) => (Array.isArray(p) ? p[0] : p) === 'expo-task-manager')) {
    plugins?.push('expo-task-manager');
  }
  const modes = (config.ios?.infoPlist?.UIBackgroundModes as string[] | undefined) ?? [];
  return {
    ...config,
    plugins,
    ios: {
      ...config.ios,
      infoPlist: {
        ...config.ios?.infoPlist,
        UIBackgroundModes: Array.from(new Set([...modes, 'location'])),
      },
    },
    android: {
      ...config.android,
      permissions: Array.from(
        new Set([
          ...(config.android?.permissions ?? []),
          'android.permission.ACCESS_BACKGROUND_LOCATION',
          'android.permission.FOREGROUND_SERVICE',
          'android.permission.FOREGROUND_SERVICE_LOCATION',
          // expo-task-manager hands background fixes to JS through a
          // persisted JobScheduler job; without this Android throws on the
          // first fix and the app crashes.
          'android.permission.RECEIVE_BOOT_COMPLETED',
        ]),
      ),
    },
  };
}

const BUS_TRACKING_ENV = ['1', 'true', 'yes', 'on'].includes(
  (process.env.EXPO_PUBLIC_ENABLE_BUS_TRACKING ?? '').trim().toLowerCase(),
);

export default ({ config }: ConfigContext): ExpoConfig => {
  const variant = process.env.APP_VARIANT ?? 'brighton';
  const appConfig = configs[variant] ?? configs.brighton;
  const merged = { ...config, ...appConfig };
  // Local browser preview only (`EXPO_WEB_PREVIEW=1 npx expo start --web`).
  // Store builds never set it, so they stay iOS + Android. MapLibre is
  // native-only, so the web preview skips the bus-tracking plugin.
  if (process.env.EXPO_WEB_PREVIEW === '1') {
    return {
      ...merged,
      platforms: [...(appConfig.platforms ?? []), 'web'],
    };
  }
  return BUS_TRACKING_ENV || BUS_TRACKING_VARIANTS.includes(variant)
    ? withBusTracking(merged)
    : merged;
};

