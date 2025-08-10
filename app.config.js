export default ({ config }) => {
  const APP_ENV = process.env.APP_ENV || 'dev';
  const nameSuffix = APP_ENV === 'prod' ? '' : ` ${APP_ENV}`;

  return {
    expo: {
      ...config,
      name: `Unilove${nameSuffix}`,
      slug: 'unilove',
      version: '1.0.1',
      orientation: 'portrait',
      icon: './assets/images/icon.png',
      scheme: 'unilove',
      userInterfaceStyle: 'automatic',
      newArchEnabled: true,

      ios: {
        buildNumber: config.ios?.buildNumber || '1',
        supportsTablet: false,
        bundleIdentifier: 'cz.boapps.unilove.app',
        infoPlist: {
          ITSAppUsesNonExemptEncryption: false,
          NSUserNotificationUsageDescription:
              'Aplikace používá notifikace k informování o nových událostech.',
          NSPhotoLibraryUsageDescription:
              'Tato aplikace potřebuje přístup k vašim fotografiím, aby je mohla nahrávat a zobrazovat v aplikaci.',
          NSLocationWhenInUseUsageDescription:
              'Tato aplikace potřebuje přístup k vaší poloze pro ověření účasti na festivalu.'
        }
      },

      android: {
        package: 'cz.boapps.unilove.app',
        versionCode: config.android?.versionCode || 1,
        adaptiveIcon: {
          foregroundImage: './assets/images/icon.png',
          backgroundColor: '#ffffff'
        },
        googleServicesFile: './certs/google-services.json',
        edgeToEdgeEnabled: false,
        softwareKeyboardLayoutMode: 'pan',
        configChanges: [
          'keyboard',
          'keyboardHidden',
          'orientation',
          'screenSize'
        ],
        permissions: [
          'READ_EXTERNAL_STORAGE',
          'ACCESS_COARSE_LOCATION',
          'ACCESS_FINE_LOCATION',
          'POST_NOTIFICATIONS'
        ],
        config: {
          supportsScreens: {
            smallScreens: true,
            normalScreens: true,
            largeScreens: false,
            xlargeScreens: false
          }
        },
        // Tohle přidá <uses-feature> přímo do AndroidManifest.xml
        manifest: {
          usesFeatures: [
            {
              name: 'android.hardware.touchscreen',
              required: true
            },
            {
              name: 'android.software.vr.mode',
              required: false
            },
            {
              name: 'android.software.xr.api.openxr',
              required: false
            },
            {
              name: 'android.software.xr.api.spatial',
              required: false
            }
          ]
        }
      },

      web: {
        bundler: 'metro',
        output: 'static',
        favicon: './assets/images/favicon.png'
      },
      splash: {
        image: './assets/images/splash.png',
        resizeMode: 'cover',
        backgroundColor: '#000000'
      },
      plugins: [
        'expo-router',
        'expo-notifications',
        'expo-asset',
        'expo-location'
      ],

      experiments: {
        typedRoutes: true
      },

      extra: {
        env: APP_ENV,
        router: {},
        eas: {
          projectId: '51afbad4-8f15-48c4-8f92-1797af28a864'
        }
      }
    }
  };
};
