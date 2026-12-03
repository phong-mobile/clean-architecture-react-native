# Shared (`src/shared/`)

Chứa các thành phần **tái sử dụng từ ≥ 2 features trở lên**. Nguyên tắc chung: chỉ đưa vào `src/shared/` khi đã thực sự có nơi dùng thứ 2 và đã tách sạch phụ thuộc vào một feature cụ thể.

## Cấu trúc thư mục

```text
src/shared/
├── ui/           # Component UI vô tính (AppText, AppButton, AppCard...) — bọc Tamagui ở đây
├── theme/        # Figma tokens tự sinh, AppColors, useFigma(), useAppStyle() (.copyWith)
├── hooks/        # Custom React hooks thuần UI/UX (useDebounce, useKeyboard, useCountdown...)
├── animations/   # Animation hooks / wrapper dùng chung (FadeInView, ScalePressable, Shimmer...)
├── assets/       # Ảnh, icon, Lottie, font dùng chung toàn app (export qua index.ts)
├── utils/        # Hàm tiện ích kỹ thuật thuần (formatCurrency, formatDate, maskPhone...)
└── domain/       # Logic nghiệp vụ thuần dùng chung nhiều feature (shared entities, policies, rules)
```

## Phân biệt nhanh `utils/` vs `domain/` vs `core/`

| Thư mục | Bản chất | Ví dụ |
| :--- | :--- | :--- |
| **`src/shared/utils/`** | Tiện ích kỹ thuật thuần, không gắn nghiệp vụ sản phẩm | `formatCurrency`, `truncateText`, `sleep`, `debounce` |
| **`src/shared/domain/`** | **Quy tắc nghiệp vụ thuần** lặp lại ở ≥ 2 features (ESLint ép pure TypeScript, không React/Axios/Redux) | `calculateOrderTotal` (VAT/discount), `canAccessPermission(role)`, `validatePasswordPolicy`, `Money` / `Pagination` entity |
| **`src/core/`** | Hạ tầng kỹ thuật cấp hệ thống (I/O, SDK, native) | `httpClient`, `tokenStorage`, `biometric`, `i18n`, `logger`, `analytics` |
