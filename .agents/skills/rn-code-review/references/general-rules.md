# Rule chung cho mọi thay đổi

## Tính đúng đắn

- Logic có khớp mô tả ticket/PR không? Với bug: fix đúng nguyên nhân gốc hay chỉ che triệu chứng?
- Null/undefined safety: tránh non-null assertion `!` (`user!.id`) trên dữ liệu từ API, route params hay storage. Tránh `arr[0].x` khi mảng có thể rỗng.
- Async:
  - `await` đúng chỗ; không để floating promise bị nuốt lỗi khi cần xử lý.
  - Race condition khi user bấm nhanh, đổi tab, hoặc unmount màn hình giữa chừng (hủy request / kiểm tra `active` flag trong `useEffect`).
- Edge case: danh sách rỗng, mất mạng (bảo toàn phiên đăng nhập, không xóa token khi lỗi mạng!), token hết hạn (401), cold start sau kill app, đổi ngôn ngữ `vi`/`en`, đổi Light/Dark.
- **Hạn chế magic number:**

  | Loại số | Dùng |
  | --- | --- |
  | Mã nghiệp vụ, trạng thái, mã lỗi, variant UI | `enum` (ví dụ `SessionStatus`, `AppErrorCode`, `AppButtonVariant`) |
  | Spacing, radius, size, fontSize trong UI | Figma token (`useFigma().spacing/radius/dimension`, `useAppStyle()`) |
  | Breakpoint, giới hạn (`MAX_RETRY`, `PAGE_SIZE`, `DEBOUNCE_MS`) | Hằng có tên đặt gần nơi dùng hoặc trong `constants.ts` |

  Được dùng số trần khi ý nghĩa hiển nhiên (`0`, `1`, `-1`, `length - 1`, `numberOfLines={2}`).
  - `🟡` Số trần mang nghĩa nghiệp vụ trong điều kiện/`switch`, hoặc số UI lặp lại không dùng Figma token.

## Lint, Typecheck & Style

- Bắt buộc qua `make check` (`yarn typecheck` + `yarn lint` + `yarn test`).
- Log dùng `logger` (`@/core/monitoring/logger`), **không** dùng `console.log`/`console.warn`/`console.error` trong `src/`.
- `// eslint-disable-next-line` hoặc `@ts-expect-error` mới thêm **phải kèm lý do**. Cấm `@ts-ignore` và `as any`.
- Comment giải thích **vì sao** cho logic phức tạp, không lặp lại điều code đã nói rõ. Xóa code comment-out thừa (đã có git).
- Chính tả: không typo ở tên biến, key i18n và text hiển thị.

## Bảo mật & dữ liệu

- `🔴` Không commit `.env`, secret, API key, keystore (`.jks`, `.p12`, `.p8`), hoặc thông tin nhạy cảm.
- `🔴` Token (`accessToken`, `refreshToken`) **chỉ lưu trong `tokenStorage` (`expo-secure-store`)**, tuyệt đối không lưu vào MMKV (`appStorage`), `redux-persist`, hay log ra console/analytics.
- `🔴` Không log token, mật khẩu, SĐT, email hoặc PII lên logger / analytics / Telegram.
- Deep link mới (`src/navigation/config/linking.ts`): validate tham số trước khi điều hướng hoặc gọi API.
- WebView (nếu có): kiểm tra domain tin cậy trước khi mở JS bridge.

## Dependency & Platform (Expo CNG)

- Thêm thư viện phải cài bằng `npx expo install <pkg>` (ưu tiên module chuẩn của Expo) và giải thích lý do trong mô tả PR.
- Thư viện có native code yêu cầu build lại Development Build (`make run-ios` / `make run-android` hoặc EAS build), không chạy được trên Expo Go — ghi rõ lưu ý trong PR.
- `🔴` Dự án dùng **Continuous Native Generation (CNG)**: `ios/` và `android/` nằm trong `.gitignore`, **không** commit hay sửa tay. Mọi cấu hình native đi qua `app.config.ts`, `plugins/` và `modules/`.
- `🔴` Thêm permission Android / iOS (`app.config.ts`) phải ghi rõ mục đích (nhất là chuỗi `NS*UsageDescription` cho Apple Review).
- Biến môi trường mới phải khai báo và validate bằng Zod trong `src/core/config/env.ts` và thêm mẫu vào `.env.example`.

## Test

- Khi thêm/sửa hàm thuần (`src/shared/domain/`, `src/shared/utils/`, `*Mapper.ts`, Redux slice/thunk): bổ sung unit test Jest tương ứng.
- Chạy `make check` trước khi mở PR/MR.
