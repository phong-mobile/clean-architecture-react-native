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
                'tamagui',
                'axios',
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
                '../data/*',
                '@/core/network/httpClient',
                '@/core/storage/tokenStorage',
              ],
              message:
                'Presentation layer must call Domain UseCases instead of Data/HTTP/TokenStorage directly.',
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
