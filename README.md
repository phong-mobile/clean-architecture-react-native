# React Native Universal Starter Template

Bộ khung chuẩn **Production** (pure skeleton — **không chứa code nghiệp vụ**) cho ứng dụng React Native theo **Pragmatic Clean Architecture**, sẵn sàng bật làm **GitHub Template Repository** và nhân bản cho mọi dự án mới.

---

## 1. Chạy nhanh trong 1 lệnh (Quick Start)

```bash
# 1 lệnh duy nhất: yarn install -> tạo .env -> gen Figma tokens & LocaleKeys -> build & mở iOS Simulator
make run-ios

# Tương tự cho Android Emulator / thiết bị
make run-android
```

> **Yêu cầu máy dev:** Node.js `>= 20`, Yarn `1.x`, Xcode (cho iOS) hoặc Android Studio (cho Android). Vì dự án dùng `react-native-mmkv` (Nitro native module), hãy chạy bằng Development Build (`make run-ios` / `make run-android`), không chạy qua Expo Go.

---

## 2. Tech Stack

| Thành phần | Công nghệ / Thư viện |
| :--- | :--- |
| **Nền tảng** | Expo (CNG / Prebuild) + TypeScript (`strict: true`) + Path alias `@/*` |
| **Kiến trúc** | Pragmatic Clean Architecture (Feature-first: `data/` – `domain/` – `presentation/`) + ESLint chặn import ngược |
| **State & Cache** | **TanStack Query** (Server State: SWR, MMKV offline cache, smart retry backoff+jitter, auto-refetch theo NetInfo/AppState) + **Redux Toolkit** (Client State: `session`, `settings` — chỉ persist `settings`, **không** lưu token) |
| **Auto-Auth & Navigation** | React Navigation (`RootNavigator` rẽ nhánh theo `SessionStatus`), giữ SplashScreen chống nháy Login, Biometric Auto-Lock, Deep Linking |
| **Networking** | **Song song** Axios (`httpClient` — REST API thường ngày, 401 refresh queue) + **`react-native-nitro-fetch`** (`nitroClient` — Cronet/URLSession HTTP/3, prefetch, streaming) dùng chung token & 401 refresh lock |
| **Storage** | `react-native-mmkv` (settings/cache) + `expo-secure-store` (Keychain/Keystore cho token) |
| **Design System** | Figma Variables JSON (`design-tokens/`) → `make gen-tokens` → `figmaTokens.gen.ts` → `tokens.ts` + **Tamagui** (custom brand UI) + **`@expo/ui`** (SwiftUI / Jetpack Compose native controls) cùng đọc 1 nguồn tokens qua `useFigma()`, `useExpoUITheme()`, `useAppStyle()` + 27 shared components |
| **Localization (i18n)** | `i18next` + `react-i18next` (`vi`/`en`) + **Zero-codegen TypeScript** (`LocaleKeys`, `tx`, `useL10n()` tự suy ra từ `vi.json` & tự bắt lệch key với `en.json` khi `tsc`) |
| **Native Modules** | `modules/` (Expo Modules Swift/Kotlin), `plugins/` (Config Plugins), lớp bọc TS tại `src/core/native/` |
| **CI/CD & Testing** | GitHub Actions (`.github/workflows/ci.yml`), `eas.json`, Jest + mock sẵn native modules |

---

## 3. Bảng lệnh `Makefile`

| Lệnh | Tác dụng |
| :--- | :--- |
| **`make run-ios`** | Chạy tất cả (`yarn install` → `.env` → `make gen`) rồi build & mở iOS Simulator |
| **`make run-android`** | Chạy tất cả (`yarn install` → `.env` → `make gen`) rồi build & mở Android |
| **`make setup`** | Cài package, tạo `.env`, gen Figma tokens, chạy toàn bộ `check` |
| **`make gen`** | Chạy `make gen-tokens` (đọc `design-tokens/` → sinh `figmaTokens.gen.ts`) |
| **`make gen-tokens`** | Đọc `design-tokens/` (hỗ trợ Figma Variables Export theo thư mục/mode) → sinh `src/shared/theme/generated/figmaTokens.gen.ts` |
| **`make feature name=profile`** | Tự sinh trọn bộ khung Clean Architecture (`data/`, `domain/`, `presentation/`) cho tính năng mới |
| **`make check`** | Chạy `yarn typecheck` + `yarn lint` + `yarn test` |
| **`make prebuild`** | Sinh lại thư mục native `ios/` và `android/` từ `app.config.ts` |
| **`make ios` / `make android`** | Mở nhanh Metro (khi bản native dev build đã cài sẵn trên máy ảo) |
| **`make release-tag v=1.0.0`** | Tạo & push tag SemVer (`v*.*.*`) kích hoạt Production Release CI/CD |
| **`make clean`** | Xóa `.expo`, `ios/`, `android/` để build sạch lại |

---

## 4. Cấu trúc thư mục

```text
├── .agents/                      # AI Agent skills cho RN (rn-code-review, rn-asset-optimization)
├── .github/
│   ├── CODEOWNERS                # Code Owners cho nhánh bảo vệ main
│   └── workflows/ci.yml          # Gọi Centralized CI/CD từ phong-mobile/mobile-cicd-admin
├── eas.json                      # Profile Expo EAS Build (development / staging / production)
├── Makefile                      # Toàn bộ lệnh thao tác 1 dòng
├── app.config.ts                 # Cấu hình Expo động theo môi trường
├── design-tokens/                # Thả file JSON export từ Figma Variables vào đây
├── docs/PROJECT_GUIDE.md         # Bản đồ chi tiết toàn bộ thư viện, file & model trong dự án
├── scripts/                      # gen-figma-tokens.mjs, gen-feature.mjs
├── modules/                      # Code Swift (iOS) / Kotlin (Android) tự viết (Expo Modules)
├── plugins/                      # Expo Config Plugins
└── src/
    ├── app/                      # App.tsx, AppProviders, useAppBootstrap, useAutoLockOnResume
    ├── types/                    # Toàn bộ enum, interface & type tập trung (env, i18n, store, network, native, navigation, theme, ui)
    ├── core/
    │   ├── config/env.ts         # Validate .env bằng Zod + enum AppEnv
    │   ├── i18n/                 # i18n.ts, localeKeys.ts (Zero-codegen TS), locales/vi.json & en.json
    │   ├── monitoring/           # Vỏ chờ sẵn logger.ts & analytics.ts
    │   ├── native/               # biometric.ts, permissions.ts, device.ts
    │   ├── network/              # httpClient.ts (Axios), nitroClient.ts (Nitro Fetch), queryClient.ts (TanStack Query), apiError.ts, useNetworkStatus.ts
    │   └── storage/              # appStorage.ts (MMKV), tokenStorage.ts (SecureStore)
    ├── store/                    # store.ts, settingsSlice.ts (ThemeMode), sessionSlice.ts (SessionStatus), hooks.ts
    ├── navigation/               # RootNavigator, config/{routes,types,linking,navigationRef}, navigators/, screens/
    ├── shared/                   # Dùng chung ≥ 2 features (xem src/shared/README.md)
    │   ├── theme/                # generated/figmaTokens.gen.ts -> tokens.ts -> tamagui.config.ts, useFigma, useExpoUITheme, useAppStyle
    │   ├── ui/                   # 27 component dùng chung (Tamagui brand UI + @expo/ui native controls đồng bộ Figma)
    │   ├── hooks/                # useDebounce, useKeyboard
    │   ├── animations/           # Animation hooks / wrapper dùng chung
    │   ├── assets/               # Ảnh, icon, Lottie, font dùng chung toàn app
    │   ├── domain/               # Pure business rules, policies & entities dùng chung nhiều feature
    │   └── utils/                # Hàm tiện ích kỹ thuật thuần
    └── features/                 # Sinh mới bằng `make feature name=<name>` (xem src/features/README.md)
```

---

## 5. Quy tắc code bắt buộc (Architecture Rules)

1. **Ranh giới Clean Architecture (được ESLint ép tự động):**
   - `domain/` là TypeScript thuần: **không** import React, React Native, Redux, Tamagui, Axios.
   - `presentation/` chỉ gọi `domain/` (UseCase) và `@/shared/ui`, `@/core/i18n`; **không** gọi thẳng `httpClient`, `data/`, `tokenStorage`.
2. **i18n gọn & type-safe + Typography nối chuỗi kiểu Flutter (`useAppStyle` + `.copyWith`):**
   ```tsx
   import { LocaleKeys, useL10n } from '@/core/i18n';
   import { AppColors, useAppStyle } from '@/shared/theme';
   import { AppText } from '@/shared/ui';

   const style = useAppStyle();
   const l10n = useL10n();

   // Cách 1: truyền trực tiếp `LocaleKeys.*` (Branded type — cấm truyền string cứng)
   <AppText tx={LocaleKeys.session.lockedTitle} style={style.headlineSmall.bold} />

   // Cách 2: nối chuỗi + copyWith y hệt Flutter
   <AppText
     style={style.bodyMedium.regular.copyWith({
       color: isSelected ? AppColors.primary : AppColors.black,
     })}
   >
     {l10n.session.lockedTitle}
   </AppText>
   ```
3. **Dùng `enum` cho mọi trạng thái / mã lỗi / variant UI** (`SessionStatus`, `ThemeMode`, `AppErrorCode`, `AppLanguage`, `ResponsiveMode`, `AppTextVariant`, `AppButtonVariant`, `BadgeTone`, `AvatarSize`, `ToastType`, ...).
4. **Design System 1 nguồn duy nhất:**
   - Designer gửi file Figma Variables JSON mới → thả vào `design-tokens/<Collection>/<Mode>.tokens.json` → chạy `make gen-tokens`.
   - Cả Tamagui (`AppButton`, `AppInput`, `AppText`...), `useFigma()` lẫn `useAppStyle()` tự đồng bộ.
   - Đổi thư viện UI (bỏ Tamagui) chỉ cần thay `DesignSystemProvider` trong `src/app/AppProviders.tsx` và các file bọc trong `src/shared/ui/`.
5. **Bảo toàn phiên khi mất mạng:** Không bao giờ xóa token khi gặp lỗi mạng; chỉ xóa token khi server trả `401` (refresh token thất bại) hoặc user chủ động đăng xuất.

---

## 6. Checklist 5 phút khi nhân bản cho Dự án mới

1. Tạo repo mới từ GitHub Template (**Use this template**) trong Organization `phong-mobile`.
2. Cập nhật `name`, `slug`, `ios.bundleIdentifier`, `android.package` trong `app.config.ts` **và** cập nhật `app_name`, `bundle_id` trong `.github/workflows/ci.yml`.
3. Chạy `./setup-github-rules.sh` (từ repo `mobile-cicd-admin`) và bật **Settings → Actions → General → Workflow permissions: Read and write permissions** cho repo mới.
4. Chạy `make setup` rồi điền `EXPO_PUBLIC_API_URL` trong `.env`.
5. Thả file Figma JSON của dự án vào `design-tokens/` và chạy `make gen`.
6. Đăng ký hàm refresh token (`registerRefreshTokenHandler`) và verify session (`registerSessionVerifier`) trong `src/app/useAppBootstrap.ts`.
7. Chạy `make feature name=<tên-tính-năng>` để bắt đầu code nghiệp vụ và `make run-ios` để chạy app! Khi phát hành Store, chạy `make release-tag v=1.0.0 m="Phát hành bản 1.0.0"`.

> **Gợi ý mở rộng khi lên Production:** Template giữ dependency tối giản; tùy nhu cầu sản phẩm có thể cài thêm `expo-image` (bọc trong `src/shared/ui/AppImage.tsx` để cache ảnh disk/blurhash tốt hơn), `react-native-reanimated` (cho animation 60/120fps & shimmer), hoặc `react-native-svg` (cho icon SVG thuần vector) bằng `npx expo install <pkg>`.
