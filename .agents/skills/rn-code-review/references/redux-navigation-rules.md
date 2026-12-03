# State Management (Redux Toolkit) & Navigation (React Navigation)

Tham chiếu: `src/store/store.ts`, `src/store/sessionSlice.ts`, `src/store/settingsSlice.ts`, `src/navigation/RootNavigator.tsx`, `src/navigation/config/routes.ts`, `src/navigation/config/types.ts`, `src/navigation/config/linking.ts`.

## Redux Toolkit (Slice, Thunk, Selector)

- **State đặt đúng chỗ:**
  - State cục bộ 1 màn hình/component (modal mở/đóng, input đang gõ, tab đang chọn, expand/collapse) → `useState` / `useReducer`, **không** đẩy lên Redux store.
  - State chia sẻ giữa nhiều màn hình hoặc gắn với async flow của feature → `<feature>Slice.ts` + `<feature>Thunks.ts` (nhớ đăng ký reducer trong `src/store/store.ts`).
- **Thunk chỉ gọi Domain UseCase**, không gọi trực tiếp `httpClient` / Repository (trừ core store như `sessionSlice`).
- **Trạng thái dùng `enum` thay vì nhiều cờ boolean mâu thuẫn** (`isLoading`, `isError`, `isSuccess`, `isEmpty` tách rời dễ lệch nhau → ưu tiên `enum LoadStatus { Idle, Loading, Success, Failure }`).
- **Không lưu state dẫn xuất (derived state) trong Redux:** tính trực tiếp bằng selector hoặc `useMemo` thay vì tự đồng bộ bằng tay.
- **Selector chặt chẽ:**
  - Dùng `useAppSelector` & `useAppDispatch` từ `@/store/hooks`, không import `useSelector`/`useDispatch` trần.
  - `🟠` Selector trả về object/array mới mỗi lần chạy (`useAppSelector((s) => ({ a: s.a, b: s.b }))` hoặc `.filter()/.map()` trong selector không memo) gây re-render vô tận / thừa — dùng `createSelector` hoặc chọn từng primitive riêng.
- **Persistence (`redux-persist`):**
  - `🔴` `whitelist` trong `src/store/store.ts` chỉ lưu `settings` (theme, language, biometric flag). **Cấm** thêm `session` hay bất kỳ slice nào chứa token/PII vào `whitelist`.
- **Không tạo circular dependency giữa `httpClient` và `store`:** dùng pattern callback registry (`registerUnauthorizedHandler`, `registerRefreshTokenHandler`, `registerSessionVerifier` trong `useAppBootstrap.ts`).

## Navigation (React Navigation)

- Mọi route khai báo bằng `enum` trong `src/navigation/config/routes.ts` và params typed trong `src/navigation/config/types.ts`. Không hardcode string route hay dùng `as any`/`never` để né type `navigation.navigate(...)`.
- Luồng rẽ nhánh xác thực (`Checking` → `Locked` → `NetworkError` → `Unauthenticated` → `Authenticated`) do `RootNavigator` điều phối theo `SessionStatus` — không tự `navigation.reset` thủ công rải rác khắp màn hình.
- SplashScreen chỉ ẩn sau khi `i18nReady && sessionStatus !== SessionStatus.Checking` (tránh nháy màn Login lúc cold start).
- Deep link mới trong `src/navigation/config/linking.ts`: kiểm tra fallback khi user chưa đăng nhập hoặc params không hợp lệ.
- Điều hướng ngoài component (ví dụ từ handler global): dùng `navigationRef` / `goBackSafely` từ `@/navigation` (`src/navigation/config/navigationRef.ts`) và luôn kiểm tra `navigationRef.isReady()`.
