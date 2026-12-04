# Data & Domain Layer: DTO (Zod), Mapper, Repository, Networking, Storage

Tham chiếu: `src/core/network/httpClient.ts`, `src/core/network/nitroClient.ts`, `src/core/network/apiError.ts`, `src/core/storage/tokenStorage.ts`, `src/core/storage/appStorage.ts`, `eslint.config.js`.

## Ranh giới Clean Architecture (bắt buộc)

Luồng dữ liệu chuẩn:
`Screen / Hook → Redux Thunk → Domain UseCase → Data Repository (httpClient + Zod DTO + Mapper) → Domain Entity`

- `🔴` `domain/` (`src/features/*/domain/` và `src/shared/domain/`): **TypeScript thuần**, cấm import React, React Native, Redux, Tamagui, Axios.
- `🔴` `presentation/` không được gọi thẳng `httpClient`, `nitroClient`, `../data/*`, `tokenStorage`, `axios` hay `react-native-nitro-fetch`.
- `🔴` Không import sâu vào ruột feature khác (`@/features/<other>/data/*`, `@/features/<other>/presentation/*`). Chỉ import qua Public API `@/features/<other>` (`index.ts`).

## DTO (Zod), Mapper & Domain Entity

- Mọi response API đi qua **Zod schema** (`*Dto.ts`) rồi mới map sang Domain Entity (`*Mapper.ts`):
  - Backend trả `snake_case` → DTO giữ `snake_case`, Mapper chuyển sang `camelCase` cho Entity. Không để key `snake_case` hay raw object `any`/`Record<string, unknown>` chảy lên UI.
  - Field API có thể thiếu/null: dùng `.nullable().optional()` hoặc `.default(...)` phù hợp để không crash lúc `Schema.parse(...)`.
- **Tái sử dụng DTO/Entity, tránh clone trùng:**
  - Trước khi tạo DTO/Entity mới, tìm xem resource đó đã có trong `src/shared/domain/` hoặc feature sở hữu chưa (chạy `find_code_smells.py --only dto-trung`).
  - `🟠` Tạo DTO/Entity mới giống ≥ 70% cái đã có mà không giải thích vì sao phải tách.
- **Logic business lặp lại giữa ≥ 2 features:**
  - Quy tắc thuần (tính giá/VAT, phân quyền, validate nghiệp vụ, `Money`, `Pagination`) → đưa vào `src/shared/domain/`.
  - UseCase có gọi API thuộc 1 domain rõ ràng → giữ ở feature sở hữu và export qua `src/features/<name>/index.ts`.
- **Ngày giờ:**
  - Parse/chuẩn hóa ISO date tại `*Mapper.ts` (chú ý múi giờ UTC vs local khi hiển thị), không rải `new Date(...)` và format tay trong UI. Format hiển thị gom vào `src/shared/utils/`.

## Networking (`httpClient` + `nitroClient` + `AppError`)

- Dùng `httpClient` (Axios) cho REST API nghiệp vụ thường ngày và `nitroClient` (`react-native-nitro-fetch` — Cronet/URLSession) cho prefetch, streaming (`ReadableStream`), hoặc payload nặng/HTTP3. Cả 2 dùng chung `tokenStorage`, `Accept-Language`, `AppError` và single-flight 401 refresh lock (`refreshAccessToken`). Không gọi trần `axios.create()` hay `react-native-nitro-fetch` rải rác trong `features/`.
- **Không dùng `.then()` / `.catch()`** — luôn dùng `async/await` + `try/catch`:
  - `🟠` `catch {}` rỗng hoặc catch rồi nuốt lỗi không log (`logger.error`) và không cập nhật error state.
  - Chuẩn hóa lỗi qua `normalizeApiError(error)` để lấy `AppErrorCode` và `i18nKey: LocaleKey`.
- Không nối chuỗi query param thủ công khi có thể truyền `params: { ... }` vào Axios (tránh lỗi encode URL).
- **Bảo toàn phiên khi mất mạng:** lỗi mạng (`AppErrorCode.Network` / `Timeout`) **tuyệt đối không** xóa token hay ép đăng xuất; chỉ xóa token khi `401` refresh thất bại hoặc user chủ động logout.

## Storage

- `🔴` **Token / bí mật:** bắt buộc dùng `tokenStorage` (`expo-secure-store`). Cấm lưu vào `appStorage` (MMKV) hay `redux-persist`.
- **Settings / cache nhẹ:** dùng `appStorage` (`react-native-mmkv`), khai báo key bằng `enum` / `const`, không rải string key trần.
- Không lưu dữ liệu lớn chưa giới hạn kích thước vào MMKV (gây chậm khởi động app).
