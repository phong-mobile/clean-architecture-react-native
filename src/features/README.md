# Features (`src/features/`)

Chạy lệnh sau để tự tạo khung Clean Architecture hoàn chỉnh cho tính năng mới:

```bash
make feature name=<feature-name>
```

---

## 1. Cấu trúc tối thiểu được sinh tự động

```text
src/features/<feature-name>/
├── index.ts                     # Public API duy nhất cho các feature khác import
├── data/
│   ├── <feature>Dto.ts          # Zod schema + raw Backend DTO
│   ├── <feature>Mapper.ts       # DTO -> Domain Entity
│   └── <feature>Repository.ts   # Calls @/core/network/httpClient + mapper
├── domain/
│   ├── <Entity>.ts              # Pure TypeScript domain entity
│   └── <action>UseCase.ts       # Business rules & orchestration (NO React/Axios/Redux)
└── presentation/
    ├── hooks/
    │   └── use<Feature>Query.ts # TanStack Query hook gọi UseCase (server state)
    └── screens/
        └── <Feature>Screen.tsx  # Uses @/shared/ui, @/shared/theme, @/core/i18n
```

> Chỉ thêm thư mục `presentation/state/` (Redux slice) khi feature có **client state** phức tạp cần chia sẻ nhiều màn hình; mọi dữ liệu từ API ưu tiên dùng TanStack Query (`useQuery` / `useMutation`).

---

## 2. Mở rộng `presentation/` khi feature phức tạp hơn

Khi tính năng có thêm component riêng, style dài, animation hoặc assets riêng, tổ chức theo nguyên tắc **co-location** (chỉ tạo thư mục khi thực sự cần):

```text
src/features/<feature-name>/presentation/
├── screens/
│   ├── <Feature>Screen.tsx         # JSX gọn, chỉ ghép layout + gọi hook
│   └── <Feature>Screen.styles.ts   # Tách riêng khi style dài (>30-40 dòng)
├── components/                     # Component CHỈ feature này dùng
│   └── <SubComponent>.tsx          # Style ngắn (<30 dòng) đặt luôn cuối file
├── hooks/                          # ViewModel / UI logic tách khỏi Screen
│   └── use<Feature>Screen.ts       # Dispatch thunk, validate form, navigate
├── animations/                     # Reanimated / Animated hooks riêng feature
│   └── use<Effect>Animation.ts     # Trả về { animatedStyle, gesture, trigger }
├── assets/                         # Ảnh / SVG / Lottie CHỈ feature này dùng
│   ├── index.ts                    # Export typed, tránh require('../../../...')
│   └── illustration.png
└── state/
    ├── <feature>Slice.ts
    └── <feature>Thunks.ts
```

---

## 3. Quy tắc đặt ở `feature/` hay nâng lên `src/shared/`

| Loại | Đặt ở `feature/presentation/` khi... | Nâng lên `src/shared/` khi... |
| :--- | :--- | :--- |
| **Style** | Style ngắn đặt cuối file `.tsx`; dài hoặc phụ thuộc `useFigma()` thì tách sang `*.styles.ts` dạng `createStyles(figma)` | Tokens, `AppColors`, `useFigma()`, `useAppStyle()` nằm tại `src/shared/theme/` |
| **Component** | Gắn nghiệp vụ đặc thù của 1 feature (`OrderSummaryCard`, `BookingSlotPicker`) → `presentation/components/` | Tái sử dụng từ **≥ 2 features** (`AppButton`, `AppCard`, `EmptyState`) → `src/shared/ui/` |
| **Animation** | Hiệu ứng riêng 1 màn (`useSlideToPayAnimation`) → `presentation/animations/` | Hiệu ứng dùng chung (`FadeInView`, `ScalePressable`, `Shimmer`) → `src/shared/ui/` hoặc `src/shared/animations/` |
| **Assets** | Illustration / Lottie riêng feature (xóa feature là sạch rác) → `presentation/assets/` | Logo, icon hệ thống, empty-state chung, font → `src/shared/assets/` (`assets/` gốc giữ riêng cho icon/splash của Expo) |

---

## 4. Pattern khuyên dùng cho Style, Typography, i18n & Assets

### `StyleSheet` vs Tamagui
- **Giữ Tamagui bên trong `src/shared/ui/`** cho các component nền (`AppButton`, `AppCard`, `AppInput`, `ScreenWrapper`, `ConfirmDialog`...) để tận dụng theme & widget sẵn có nhưng không lock-in toàn bộ feature vào Tamagui.
- **Trong `features/*/presentation/`**, ưu tiên ghép component từ `@/shared/ui` kết hợp **`StyleSheet` + `useFigma()` + `useAppStyle()`** — nhẹ nhất cho `FlatList` và animation 60/120fps.

### Tách `*.styles.ts` ăn theo Light/Dark & Responsive Figma

```ts
// presentation/screens/ProfileScreen.styles.ts
import { StyleSheet } from 'react-native';
import type { useFigma } from '@/shared/theme';

export const createProfileStyles = ({ colors, spacing, radius }: ReturnType<typeof useFigma>) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      padding: spacing.paddingLg,
      borderRadius: radius.lg,
      gap: spacing.spaceComponentSm,
    },
  });
```

```tsx
// presentation/screens/ProfileScreen.tsx
const figma = useFigma();
const styles = useMemo(() => createProfileStyles(figma), [figma.mode, figma.themeMode]);
const l10n = useL10n();

<View style={styles.card}>
  <AppText
    tx={LocaleKeys.session.lockedTitle}
    style={figma.style.bodyMedium.regular.copyWith({
      color: isSelected ? AppColors.primary : figma.colors.textPrimary,
    })}
  />
  <AppButton tx={LocaleKeys.common.confirm} onPress={() => handleSubmit(l10n.common.confirm)} />
</View>;
```

### Export Assets gọn qua `assets/index.ts`

```ts
// presentation/assets/index.ts
export const ProfileAssets = {
  emptyAvatar: require('./empty-avatar.png'),
  successLottie: require('./success.json'),
} as const;
```

---

## 5. Xử lý khi có UI hoặc Logic Business lặp lại

### A. Tái sử dụng UI / Hook / Util / Asset (Promote lên `src/shared/`)
- **Trong cùng 1 feature:** giữ nguyên trong `presentation/components/` hoặc `presentation/hooks/`.
- **Từ ≥ 2 features:** tách sạch dữ liệu/state của feature gốc (đổi thành props thuần) rồi chuyển sang đúng thư mục trong `src/shared/` (`ui/`, `hooks/`, `animations/`, `assets/`, `utils/`) và export qua `index.ts`. Chi tiết xem [src/shared/README.md](../shared/README.md).

### B. Tái sử dụng **Logic Business lặp lại** — chia rõ 2 loại

| Loại logic business lặp lại | Đặt ở đâu? | Ví dụ |
| :--- | :--- | :--- |
| **Pure Business Rules / Policies / Value Objects** (không gọi API riêng của 1 feature) | **`src/shared/domain/`** (ESLint ép pure TS, mọi feature đều import được 1 chiều) | Tính thuế/VAT/chiết khấu (`calculateOrderTotal`), quy tắc phân quyền (`canAccessPermission`), chính sách mật khẩu/SĐT, entity chung (`Money`, `Pagination`) |
| **Business UseCase có gọi API / sở hữu state rõ ràng** (thuộc 1 domain cụ thể, nhiều feature khác cần gọi) | Giữ ở feature sở hữu và **export qua `src/features/<name>/index.ts`** (Public API) | `addToCartUseCase` (`@/features/cart`), `followUserUseCase` (`@/features/user`), `uploadMediaUseCase` (`@/features/media`) |

> **Ranh giới bắt buộc (được ESLint kiểm tra tự động):** Feature B chỉ được import từ cổng công khai `@/features/A` (`index.ts`), **không** được chọc sâu vào `@/features/A/data/*` hay `@/features/A/presentation/*`. Nếu 2 feature bắt đầu import qua lại vòng tròn, hãy rút phần nghiệp vụ chung xuống `src/shared/domain/` hoặc gom thành 1 feature độc lập cấp thấp hơn.

### Quy trình 4 bước khi Promote
1. **Đợi đủ nơi dùng thứ 2** (tránh tách sớm gây over-engineering).
2. **Tách sạch phụ thuộc riêng** (bỏ import Redux slice / DTO của feature gốc).
3. **Di chuyển đúng tầng** (`src/shared/*` hoặc export qua `features/<name>/index.ts`).
4. **Cập nhật import & chạy `make check`** (`typecheck` + `lint` + `test`).
