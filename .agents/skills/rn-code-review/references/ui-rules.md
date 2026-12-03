# UI, Design System, Asset & Localization

## Không hardcode

| Loại | Dùng | Không dùng |
| --- | --- | --- |
| Màu | `useFigma().colors.*` (tự đổi Light/Dark) hoặc `AppColors.*` (`@/shared/theme`) | Hex trần `'#2563EB'`, `'rgb(...)'` trong feature |
| Text style | `useAppStyle().<scale>.<weight>.<color>` + `.copyWith({...})` | Hardcode `{ fontSize: 16, fontWeight: '600', color: '#000' }` |
| Spacing / radius / size | `useFigma().spacing.*`, `radius.*`, `dimension.*` | Số magic lặp lại (`16`, `12`, `8`) |
| Asset | Export tập trung qua `assets/index.ts` (feature hoặc `src/shared/assets`) | `require('../../../../assets/...')` rải khắp nơi |
| Text hiển thị | `<AppText tx="session.lockedTitle" />`, `<AppButton tx="..." />`, `useL10n()` | Hardcode chuỗi tiếng Việt/Anh trong JSX |

Ghi chú:
- **Typography kiểu Flutter (`useAppStyle`):**
  ```tsx
  const style = useAppStyle(); // hoặc const { style, colors } = useFigma();
  <AppText
    tx="session.lockedTitle"
    style={style.bodyMedium.regular.copyWith({
      color: isSelected ? AppColors.primary : colors.textPrimary,
    })}
  />
  ```
  - Token typography tự co giãn theo breakpoint (`mobile < 768`, `tablet 768–1023`, `desktop >= 1024`) và tự đổi màu theo Light/Dark.
- **Màu sắc:** thống nhất dùng `AppColors` / `useFigma().colors`. Khi khai báo màu mới trong token, dùng chuẩn hex `#RRGGBB` / `#RRGGBBAA`, không trộn lẫn hex với `rgb()/rgba()`.
- **Spacing / Padding:**
  - `🟡` Viết `paddingHorizontal: 16, paddingVertical: 16` khi 2 chiều bằng nhau → chất vấn tại sao không viết gọn `padding: spacing.paddingLg`?
- **Tamagui vs `StyleSheet`:**
  - Giữ Tamagui (`YStack`, `XStack`, `Button`, `Input`...) bên trong `src/shared/ui/` để tránh lock-in toàn app.
  - Ở `src/features/*/presentation/`, ưu tiên ghép component từ `@/shared/ui` + **`StyleSheet.create`** (kèm `createStyles(figma)` + `useMemo` theo `[figma.mode, figma.themeMode]`). Nhẹ nhất cho `FlatList` và animation 60/120fps.
  - `🟡` Inline `style={{ ... }}` dài (≥ 3 thuộc tính) lặp lại trong render/list → tách ra `StyleSheet.create` hoặc `*.styles.ts`.

## Tái sử dụng component & bố cục `presentation/`

- Trước khi tạo component mới, kiểm tra [src/shared/ui/index.ts](../../../src/shared/ui/index.ts) (21 component sẵn có) và `presentation/components/` của feature liên quan.
- `🟠` Copy-paste component sang chỗ khác rồi sửa vài dòng → mở rộng bằng props hoặc promote lên `src/shared/ui/` (khi ≥ 2 features dùng).
- Không dùng "boolean soup" (`isPrimary`, `isDanger`, `isOutline`) → gom thành `enum` variant (`AppButtonVariant`).
- Tách file khi lớn:
  - `presentation/screens/<Feature>Screen.styles.ts` khi style > 30–40 dòng.
  - `presentation/hooks/use<Feature>Screen.ts` khi logic màn hình phức tạp.
  - `presentation/components/` cho component riêng của feature.
  - `presentation/animations/` và `presentation/assets/` (có `index.ts`) khi feature có animation/asset riêng.

## Hiệu năng UI

- **Bắt buộc chất vấn** khi thấy:
  - `ScrollView` bọc `items.map(...)` cho danh sách lớn hoặc không cố định số lượng → đổi sang `FlatList` (có `keyExtractor`, `renderItem` ổn định).
  - Đo `onLayout` liên tục trong item của list gây re-render dây chuyền.
- Không tạo object/array/callback mới không cần thiết truyền vào item của `FlatList` đã `React.memo`.
- Ảnh lớn hiển thị ở kích thước nhỏ (avatar, thumbnail): kiểm tra resize/cache, dùng `AppImage`.
- Animation / Lottie / Video: phải dừng/dọn khi màn hình blur hoặc unmount.

## Asset & i18n

- Asset mới phải kiểm tra theo [rn-asset-optimization](../../rn-asset-optimization/SKILL.md):
  - `🔴` Cấm commit asset trùng lặp byte (SHA-256) hoặc tương đồng thị giác ≥ 97% (dHash) — chạy `audit_assets.py --check-file <path>`.
  - `🟠` SVG bọc ảnh raster (`<image>` / `data:image/...`) → xuất lại vector thuần hoặc chuyển WebP.
  - `🟡` SVG vector > 250KB hoặc ảnh raster > 500KB; PNG ≥ 10KB nên kiểm tra chuyển WebP; Lottie JSON > 300KB nên chuyển `.lottie`.
  - Tên file `snake_case` hoặc `kebab-case` thống nhất, không dấu, không khoảng trắng, không commit `.DS_Store`.
- Key i18n mới: đặt theo ngữ cảnh (`session.lockedTitle`), không đặt theo nội dung (`text_khoa_app`); bổ sung đủ cả `vi.json` và `en.json` (Zero-codegen TS sẽ tự cập nhật autocomplete và báo lỗi compile nếu lệch key giữa 2 file).

## Accessibility & Trải nghiệm

- Vùng bấm tối thiểu `44×44dp` (dùng `hitSlop` cho icon button nhỏ).
- Icon button không có text phải có `accessibilityLabel` và `accessibilityRole="button"`.
- Text dài có `numberOfLines` + `ellipsizeMode="tail"` khi cần; kiểm tra cả phone và tablet.
- Đủ 4 trạng thái: Loading (`Skeleton`/`LoadingOverlay`), Empty (`EmptyState`), Error (có nút Retry), Offline (`OfflineBanner`).
- Nút gọi API phải chống bấm lặp (`loading` / `disabled` trên `AppButton`).
