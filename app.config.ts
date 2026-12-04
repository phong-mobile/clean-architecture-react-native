import { ExpoConfig, ConfigContext } from 'expo/config';

const APP_ENV = process.env.EXPO_PUBLIC_APP_ENV ?? 'development';
const APP_SCHEME = process.env.EXPO_PUBLIC_APP_SCHEME ?? 'myapp';

const ENV_SUFFIX: Record<string, string> = {
  development: '.dev',
  staging: '.staging',
  production: '',
};

const suffix = ENV_SUFFIX[APP_ENV] ?? '.dev';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: APP_ENV === 'production' ? 'RN Starter' : `RN Starter (${APP_ENV})`,
  slug: 'rn-starter-template',
  scheme: APP_SCHEME,
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    supportsTablet: true,
    bundleIdentifier: `com.example.rnstarter${suffix}`,
  },
  android: {
    package: `com.example.rnstarter${suffix}`,
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: [
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: '#FFFFFF',
        dark: {
          backgroundColor: '#0F172A',
        },
      },
    ],
    'expo-secure-store',
    'expo-local-authentication',
    'react-native-nitro-fetch',
    // Add custom config plugins from ./plugins here when needed
  ],
});
