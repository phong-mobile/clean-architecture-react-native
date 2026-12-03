This is an Expo / React Native mobile application using **Pragmatic Clean Architecture** and **TypeScript (`strict: true`)**. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

This project uses **Yarn** (`yarn.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of yarn add — resolves SDK-compatible versions
make check                  # yarn typecheck + yarn lint + yarn test
make gen                    # regenerate Figma tokens from design-tokens/
make feature name=<name>    # scaffold a Clean Architecture feature under src/features/<name>
make run-ios                # build & launch iOS Development Build
make run-android            # build & launch Android Development Build
npx expo-doctor             # diagnose dependency and config issues
```

Always run `make check` (`yarn typecheck && yarn lint && yarn test`) before declaring any task done.

## Architecture & Navigation

- **Navigation:** Uses **React Navigation** (`@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`) in `src/navigation/` (`index.ts`, `RootNavigator.tsx`, `config/{routes,types,linking,navigationRef}.ts`, `navigators/{AuthNavigator,MainNavigator}.tsx`, `screens/`). Do **not** introduce Expo Router unless explicitly migrating navigation.
- **App Entry:** `src/app/` holds app-shell wiring (`App.tsx`, `AppProviders.tsx`, `useAppBootstrap.ts`, `useAutoLockOnResume.ts`).
- **Clean Architecture Boundaries (enforced by `eslint.config.js`):**
  - `src/features/<name>/domain/` & `src/shared/domain/` are pure TypeScript (no React, React Native, Redux, Tamagui, Axios).
  - `src/features/<name>/presentation/` calls Domain UseCases — never `httpClient`, `../data/*`, or `tokenStorage` directly.
  - Cross-feature imports must go through `src/features/<name>/index.ts` (never deep internal paths).
- **State & Storage:** Redux Toolkit + `redux-persist` (MMKV persists `settings` only). Auth tokens live exclusively in `tokenStorage` (`expo-secure-store`). Never clear tokens on network errors.
- **Design System & i18n:**
  - Tamagui primitives live inside `src/shared/ui/`; feature screens compose `@/shared/ui` + `StyleSheet` + `useFigma()` / `useAppStyle().copyWith(...)` + `AppColors`.
  - i18n is Zero-codegen TypeScript derived from `src/core/i18n/locales/vi.json` & `en.json` (compile-time parity enforced). Use `<AppText tx="..." />`, `<AppButton tx="..." />`, `useL10n()`, or `appL10n`.
- **Agent Skills:** See `.agents/README.md` (`rn-code-review`, `rn-asset-optimization`).

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`npx eas-cli@latest build|submit|update`) — see `eas.json`.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- `ios/` and `android/` are generated (Continuous Native Generation) and gitignored. Never create or edit them by hand — configure native behavior in `app.config.ts`, `plugins/`, and `modules/`.
- Because native modules like `react-native-mmkv` are installed, run via a Development Build (`make run-ios` / `make run-android` or `eas build --profile development`), not Expo Go.
- Prefer recommended Expo modules over third-party libraries.
