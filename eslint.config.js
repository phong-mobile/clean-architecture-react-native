const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'android/*', 'ios/*', '.expo/*', '.agents/*'],
  },
  {
    // Clean Architecture import boundary enforcement
    files: ['src/features/*/domain/**/*.{ts,tsx}', 'src/shared/domain/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'react',
                'react-native',
                'react-redux',
                '@reduxjs/*',
                '@tanstack/*',
                'tamagui',
                '@expo/ui',
                '@expo/ui/*',
                'axios',
                'react-native-nitro-fetch',
                '../presentation/*',
                '@/navigation',
                '@/navigation/*',
                '@/shared/ui/*',
                '@/features/*/*',
              ],
              message:
                'Domain layer must remain pure TypeScript and must not depend on Presentation, UI, Redux, Axios, or other features internals.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/features/*/presentation/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'axios',
                'react-native-nitro-fetch',
                '../data/*',
                '@/core/network/httpClient',
                '@/core/network/nitroClient',
                '@/core/storage/tokenStorage',
              ],
              message:
                'Presentation layer must call Domain UseCases instead of Data/HTTP/TokenStorage directly.',
            },
            {
              group: ['tamagui', '@expo/ui', '@expo/ui/*'],
              message:
                'Use Design-System-synced wrappers from `@/shared/ui` instead of importing Tamagui or `@expo/ui` directly in feature screens.',
            },
            {
              group: ['@/features/*/*'],
              message:
                'Import another feature only via its Public API barrel (`@/features/<name>`), never its internal files.',
            },
          ],
        },
      ],
    },
  },
]);
