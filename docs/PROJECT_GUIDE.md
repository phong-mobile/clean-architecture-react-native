# Bản đồ Thư viện & Cấu trúc Module (`rn-starter-template`)

Tài liệu tra cứu nhanh: **mỗi thư viện cài vào để làm gì** và **mỗi file/module trong `src/` đảm nhận vai trò gì**.

---

## 1. Luồng dữ liệu tổng thể (Pragmatic Clean Architecture)

```text
Screen / Component
   │
   ├─ Server State (dữ liệu API) ──► TanStack Query Hook (useXQuery / useMutation)
   │                                       │  (cache RAM + MMKV, SWR, smart retry, signal)
   │                                       ▼
   │                                 Domain UseCase (pure TS — quy tắc nghiệp vụ)
   │                                       │
   │                                       ▼
   │                                 Data Repository (httpClient / nitroClient)
   │                                       │  ──► Zod DTO Schema (validate JSON server)
   │                                       │  ──► Mapper (snake_case DTO → camelCase Entity)
   │                                       ▼
   │                                 Domain Entity
   │
   └─ Client State toàn cục ───────► Redux Toolkit (session, settings, state cục bộ dùng chung)
```

---

## 2. Chức năng từng thư viện trong `package.json`

### A. Nền tảng & Điều hướng
| Thư viện | Chức năng |
| :--- | :--- |
| `expo` + `react` + `react-native` | Nền tảng chạy app iOS / Android (Expo CNG — sinh `ios/` & `android/` tự động từ `app.config.ts`) |
| `react-dom` | Hỗ trợ chạy Expo Web (`yarn web`) và peer dependency của Tamagui |
| `@react-navigation/native`, `native-stack`, `bottom-tabs` | Hệ thống điều hướng Stack & Bottom Tab typed theo enum (`AuthRoute`, `MainRoute`) |
| `react-native-screens` | Tối ưu màn hình điều hướng bằng native view container |
| `react-native-gesture-handler` | Xử lý cử chỉ chạm/vuốt mượt ở tầng native (bắt buộc cho React Navigation) |
| `react-native-safe-area-context` | Tính toán vùng an toàn (tai thỏ, Dynamic Island, thanh home indicator) |

### B. Networking, Server State & Cache (SWR)
| Thư viện | Chức năng |
| :--- | :--- |
| `@tanstack/react-query` | Quản lý **Server State**: cache RAM, Stale-While-Revalidate, deduplicate request, tự retry (backoff + jitter), refetch khi có mạng/mở lại app, optimistic update |
| `@tanstack/react-query-persist-client` + `@tanstack/query-sync-storage-persister` | Lưu đồng bộ cache TanStack Query xuống MMKV (`query-cache`) để mở app hiện data ngay tức thì (offline-ready) |
| `axios` | HTTP client chính (`httpClient.ts`) cho REST API thường ngày, có interceptor gắn token + hàng đợi refresh `401` |
| `react-native-nitro-fetch` + `react-native-nitro-modules` | HTTP client native siêu nhanh (`nitroClient.ts` — Cronet/URLSession) hỗ trợ HTTP/3, prefetch trước khi mở màn hình / cold-start và streaming (`ReadableStream`) |
| `@react-native-community/netinfo` | Lắng nghe trạng thái mạng (bật `OfflineBanner` + nối vào `onlineManager` của TanStack Query) |
| `zod` | Validate runtime cho biến môi trường (`env.ts`) và mọi DTO JSON từ API (`*Dto.ts`), chặn crash khi backend đổi/thiếu field |

### C. Client State & Lưu trữ
| Thư viện | Chức năng |
| :--- | :--- |
| `@reduxjs/toolkit` + `react-redux` | Quản lý **Client State toàn cục** (`sessionSlice`, `settingsSlice` và các state UI dùng chung) |
| `redux-persist` | Tự lưu `settings` (theme, ngôn ngữ, cờ biometric) xuống MMKV — **tuyệt đối không** lưu token |
| `react-native-mmkv` | Key-value storage C++/Nitro đọc ghi đồng bộ cực nhanh (chia 2 instance tách biệt: `app-storage` cho settings và `query-cache` cho API cache) |
| `expo-secure-store` | Lưu mã hóa **chỉ dành cho auth tokens** (iOS Keychain / Android Keystore) qua `tokenStorage.ts` |

### D. Design System, Giao diện & Đa ngôn ngữ
| Thư viện | Chức năng |
| :--- | :--- |
| `tamagui` + `@tamagui/config` | Hệ thống primitive UI tuỳ biến theo brand & Theme Light/Dark — **cô lập bên trong `src/shared/ui/`** để không lock-in tầng `features/` |
| `@expo/ui` | Native UI controls thật bằng SwiftUI (iOS) & Jetpack Compose (Android) — **cô lập trong `src/shared/ui/`** và đồng bộ màu/theme từ cùng nguồn Figma qua `useExpoUITheme()` & `AppNativeHost` |
| `i18next` + `react-i18next` | Đa ngôn ngữ `vi`/`en` kết hợp Zero-codegen TypeScript + Branded `LocaleKey` (`AppText tx={LocaleKeys.*}`, `useL10n()`, chặn truyền string cứng và tự báo lỗi compile nếu lệch key giữa `vi.json` & `en.json`) |
| `expo-splash-screen` + `expo-status-bar` | Giữ màn hình chờ cho đến khi load xong i18n + xác thực session (chống nháy màn Login) và đổi màu StatusBar theo Light/Dark |

### E. Thiết bị & Sinh trắc học (Native Wrappers)
| Thư viện | Chức năng |
| :--- | :--- |
| `expo-local-authentication` | Xác thực FaceID / TouchID / Vân tay Android (`src/core/native/biometric.ts`) |
| `expo-application` + `expo-device` | Lấy thông tin phiên bản app, tên máy, OS (`src/core/native/device.ts`) |

### F. Chất lượng code (`devDependencies`)
| Thư viện | Chức năng |
| :--- | :--- |
| `typescript` (`strict: true`) | Kiểm tra kiểu tĩnh toàn bộ app + kiểm tra khớp key i18n |
| `eslint` + `eslint-config-expo` | Lint code + ép ranh giới Clean Architecture (`eslint.config.js`) |
| `prettier` | Format code thống nhất (`make format` / `yarn format:check`) |
| `jest` + `jest-expo` + `@react-native/jest-preset` | Chạy unit test cho network, store, theme, i18n, domain/mapper |
| `babel-plugin-module-resolver` | Hỗ trợ đường dẫn alias `@/*` trỏ về `./src/*` |

---

## 3. Chức năng từng thư mục & file trong `src/`

### `src/types/` — Tập trung toàn bộ Enum, Interface & Type dùng chung (`@/types`)
| File | Chức năng |
| :--- | :--- |
| `index.ts` | Cổng export chung (`import { SessionStatus, ThemeMode, AppErrorCode, ... } from '@/types'`) |
| `env.types.ts` | `AppEnv` |
| `i18n.types.ts` | `AppLanguage`, `TranslateParams`, `LocaleKey`, `LocaleTranslator`, `AppL10n` |
| `store.types.ts` | `SessionStatus`, `SessionState`, `RestoreSessionPayload`, `SessionVerifier`, `ThemeMode`, `SettingsState` |
| `network.types.ts` | `AppErrorCode`, `AppErrorParams`, `AuthTokens`, `RefreshTokenHandler`, `UnauthorizedHandler`, `QueryParams`, `NitroRequestOptions` |
| `native.types.ts` | `BiometricFailureReason`, `BiometricResult`, `PermissionStatus`, `PermissionAdapter` |
| `navigation.types.ts` | `AuthRoute`, `MainRoute`, `AuthStackParamList`, `MainTabParamList`, `RootParamList` |
| `theme.types.ts` | `ResponsiveMode`, `ResolvedThemeMode`, `ExpoUIThemeTokens`, `ChainableTextStyle` |
| `ui.types.ts` | `AvatarSize`, `BadgeTone`, `AppButtonVariant`, `AppInputPreset`, `AppInputRef`, `AppTextVariant`, `ToastType`, `AppDateTimePickerMode/Display/Presentation`, `AppPickerAppearance/Option`, `AppContextMenuAction/Ref` |

*(Riêng `*Props` đặc thù của từng UI component giữ ngay cạnh file component tương ứng để tiện sửa props mà không nhảy nhiều file.)*

### `src/app/` — Vỏ khởi động ứng dụng (App Shell)
| File | Chức năng |
| :--- | :--- |
| `App.tsx` | Component gốc: giữ SplashScreen, render `StatusBar`, `OfflineBanner` và `RootNavigator` |
| `AppProviders.tsx` | Bọc đủ các Provider theo đúng thứ tự: `GestureHandler` → `SafeArea` → `ErrorBoundary` → `PersistQueryClientProvider` (TanStack Query) → Redux `Provider` + `PersistGate` → `TamaguiProvider` + `<Theme>` → `ToastProvider` |
| `useAppBootstrap.ts` | Khởi chạy lúc mở app: gắn `setupQueryLifecycle()` (NetInfo/AppState), khởi tạo i18n, đồng bộ đổi ngôn ngữ runtime, gắn callback 401, gọi `restoreSessionThunk` và ẩn SplashScreen khi xong |
| `useAutoLockOnResume.ts` | Tự khóa app (`SessionStatus.Locked`) nếu user ẩn app xuống nền quá 2 phút (khi bật sinh trắc học) |

### `src/core/` — Hạ tầng kỹ thuật dùng chung toàn app (không chứa nghiệp vụ)
| Module / File | Chức năng & Model chính |
| :--- | :--- |
| `config/env.ts` | Validate `.env` bằng Zod; export `env` và enum `AppEnv` (`Development`, `Staging`, `Production`) |
| `i18n/localeKeys.ts` | **Zero-codegen TS**: tự suy ra `LocaleKey`, `LocaleKeys`, `createL10n(t)` từ `locales/vi.json` và tự kiểm tra khớp key với `locales/en.json` lúc compile |
| `i18n/i18n.ts` | Khởi tạo `i18next`, enum `AppLanguage` (`Vi`, `En`), hook `useL10n()` / `useAppTranslation()`, helper `appL10n` / `translate()` cho file ngoài React |
| `network/apiError.ts` | Model lỗi chuẩn `AppError` + enum `AppErrorCode` (`NetworkUnavailable`, `Timeout`, `Unauthorized`, `ServerError`, `BadRequest`, `Unknown`) gắn sẵn `i18nKey` |
| `network/httpClient.ts` | Axios client cho REST API thường ngày + `refreshAccessToken()` (single-flight 401 refresh lock dùng chung, **giữ token khi lỗi mạng**, chỉ xóa khi 401/403) |
| `network/nitroClient.ts` | Nitro Fetch client (`fetchJson`, `prefetch`, `prefetchOnAppStart`, `stream`) — chống rò token ra domain thứ 3, hỗ trợ `params`, an toàn `204`, dùng chung refresh lock với Axios |
| `network/queryClient.ts` | Cấu hình TanStack Query: SWR (`staleTime: 30s`), MMKV persister (`24h`), smart retry (backoff + jitter, bỏ qua 401/4xx), nối `NetInfo` + `AppState`, `clearQueryCache()` khi logout |
| `network/useNetworkStatus.ts` | Hook `{ isOffline }` lắng nghe `NetInfo` |
| `storage/appStorage.ts` | 2 instance MMKV tách biệt: `appStorage` + `reduxPersistStorage` (settings) và `queryCacheStorage` (cache API — xóa sạch khi logout mà không mất settings) |
| `storage/tokenStorage.ts` | Lớp bọc `expo-secure-store` chỉ lưu `accessToken` và `refreshToken` |
| `native/biometric.ts` | Wrapper FaceID/TouchID trả về `BiometricResult` + enum `BiometricFailureReason` |
| `native/device.ts` | Thông tin thiết bị (`platform`, `isPhysicalDevice`, `osVersion`, `modelName`, `appVersion`) |
| `native/permissions.ts` | Interface `PermissionAdapter` + enum `PermissionStatus` + `openAppSettings()` |
| `monitoring/logger.ts` & `analytics.ts` | Vỏ chuẩn hóa log & tracking (cắm Sentry / Firebase / Datadog vào 1 chỗ duy nhất) |

### `src/store/` — Redux Toolkit (Client State toàn cục)
| File | Chức năng & Model chính |
| :--- | :--- |
| `store.ts` | Khởi tạo Redux store + `redux-persist` (whitelist **chỉ lưu `settings`**) |
| `hooks.ts` | Typed hooks `useAppDispatch`, `useAppSelector` |
| `sessionSlice.ts` | Model `SessionState`, `restoreSessionThunk` (mặc định `allowOfflineAccess: true` kiểu Facebook — vào thẳng app xem cache MMKV và verify ngầm; đặt `false` cho chế độ Strict ngân hàng) và `clearSessionThunk` (xóa token + query cache + native prefetch) |
| `settingsSlice.ts` | Model `SettingsState { themeMode: ThemeMode (System/Light/Dark), language: AppLanguage, biometricLockEnabled: boolean }` |

### `src/navigation/` — Điều hướng (React Navigation)
| Thư mục / File | Chức năng |
| :--- | :--- |
| `index.ts` | Cổng export duy nhất (`RootNavigator`, `goBackSafely`, `navigationRef`, `AuthRoute`, `MainRoute`, types) |
| `RootNavigator.tsx` | Rẽ nhánh màn hình gốc theo `SessionStatus` (`Authenticated`, `Unauthenticated`, `Locked`, `NetworkError`) |
| `config/routes.ts` & `types.ts` | Enum tên route (`AuthRoute`, `MainRoute`) và `ParamList` type-safe |
| `config/linking.ts` & `navigationRef.ts` | Cấu hình Deep Linking và helper điều hướng ngoài component (`goBackSafely()`) |
| `navigators/` | `AuthNavigator.tsx` (Stack trước đăng nhập) và `MainNavigator.tsx` (Bottom Tabs sau đăng nhập) |
| `screens/` | `BiometricLockScreen.tsx`, `RetryConnectionScreen.tsx`, và `PlaceholderScreens.tsx` (xóa khi gắn feature thật) |

### `src/shared/` — Tái sử dụng từ ≥ 2 features (xem thêm `src/shared/README.md`)
| Thư mục | Chức năng |
| :--- | :--- |
| `theme/` | `generated/figmaTokens.gen.ts` (sinh từ `design-tokens/`), `tokens.ts` (`designTokens`, `AppColors`), `useResolvedThemeMode.ts` (`System` → `light`/`dark`), `useExpoUITheme.ts` (map Figma tokens → `@expo/ui`), `useAppStyle.ts` (`ChainableTextStyle` + `.copyWith(...)`), `useFigma.ts` |
| `ui/` | 27 component dùng chung: Tamagui brand UI (`ScreenWrapper`, `AppHeader`, `AppText`, `AppButton`, `AppInput`, `AppImage`, `AppCard`, `ConfirmDialog`, `AppBottomSheet`, `Toast`, `Skeleton`, `EmptyState`, ...) + `@expo/ui` native controls đồng bộ Figma (`AppNativeHost`, `AppDateTimePicker`, `AppSlider`, `AppSegmentedControl`, `AppContextMenu`, `AppPicker`) |
| `hooks/` | Hook UI thuần (`useDebounce`, `useKeyboard`) |
| `domain/` | Quy tắc nghiệp vụ thuần & entity chung nhiều feature (pure TS) |
| `animations/` & `assets/` & `utils/` | Animation, ảnh/icon/Lottie toàn app và hàm tiện ích thuần |

### `src/features/` — Tính năng nghiệp vụ (sinh bằng `make feature name=<name>`)
Mỗi feature tự đóng gói theo 3 tầng + cổng `index.ts`:
- `data/`: `*Dto.ts` (Zod schema JSON server), `*Mapper.ts` (DTO → Entity), `*Repository.ts` (gọi `httpClient` hoặc `nitroClient` kèm `signal`)
- `domain/`: `<Entity>.ts` (model nghiệp vụ thuần TS), `*UseCase.ts` (logic nghiệp vụ — cấm import React/Axios/Redux/TanStack)
- `presentation/`: `hooks/use<Feature>Query.ts` (TanStack Query hook gọi UseCase), `screens/`, `components/`, `animations/`, `assets/` *(chỉ thêm `state/` Redux nếu feature cần client state phức tạp)*
- `index.ts`: Public API duy nhất cho các feature khác import.
