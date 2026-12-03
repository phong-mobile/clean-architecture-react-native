# Thực hành React Native & TypeScript: Component, Hook, Effect, Async, Tránh Over-engineering

**Nguyên tắc áp dụng:** rule dưới đây áp dụng cho **code mới hoặc code bị sửa trong PR/MR**, không bắt refactor code cũ ngoài phạm vi diff (trừ khi PR làm file cũ tệ hơn).

---

## 1. Component & Hook

### Khi nào tách component / custom hook
Chỉ tách khi cải thiện ít nhất một điểm: dễ đọc, tái sử dụng, test được, API rõ ràng, hoặc cô lập re-render.
- **Nên tách:** phần UI có vai trò rõ (`OrderSummaryCard`, `PaymentMethodRow`), nhánh điều kiện phức tạp, vùng có state cục bộ riêng, item của `FlatList` cần `React.memo`, hoặc logic màn hình phình to (tách sang `presentation/hooks/use<Feature>Screen.ts`).
- **Không tách:** wrapper bọc 1 child vô nghĩa, tên mơ hồ (`ContentBox`, `CustomView`), hoặc tách chỉ để giảm dòng nhưng gây prop drilling 8–10 props.

### Ngưỡng kích thước (tín hiệu xem lại, không phải luật cứng)

| Đối tượng | Ngưỡng xem lại |
| --- | --- |
| File UI (`*Screen.tsx` / component) | ~300 dòng |
| Phần `return (...)` JSX | ~80–100 dòng hoặc lồng quá 5–6 cấp |
| Hàm logic (`useCase`, `mapper`, `thunk`, helper, handler) | **> 80 dòng → bắt buộc chất vấn tách hàm nhỏ hơn** |
| File style nội tuyến trong `.tsx` | > 30–40 dòng → tách ra `*.styles.ts` |

### API của component
- Props theo ý nghĩa: `title`, `subtitle`, `leading`, `trailing`, `onPress`, `isSelected`, `variant`, `size`.
- `🟡` Tránh "boolean soup" (`isPrimary`, `isDanger`, `isOutline`) → dùng `enum` variant.
- Component hiển thị nhận **dữ liệu thuần**, không tự gọi API/dispatch bên trong trừ khi đó là container component có chủ đích.

---

## 2. Hàm, TypeScript & Control Flow

### Guard clause & loại bỏ logic thừa
- Return sớm để giữ luồng chính phẳng:
  ```ts
  if (isLoading) return <LoadingOverlay visible />;
  if (items.length === 0) return <EmptyState title={l10n.common.loading} />;
  return <ItemList items={items} />;
  ```
- `🟡` Bỏ `else` thừa ngay sau `return`/`throw`/`continue`/`break`.
- `🟡` Control flow lồng ≥ 4 cấp → đảo điều kiện return sớm hoặc tách helper.
- Loại bỏ kiểm tra null/undefined lặp lại sau khi TypeScript đã narrow kiểu.
- Không so sánh boolean thừa (`if (isReady === true)` → `if (isReady)`).

### TypeScript nghiêm ngặt
- `🟠` Cấm `any` (`: any`, `as any`, `<any>`). Dùng `unknown` + type guard hoặc `Zod` schema ở ranh giới dữ liệu không tin cậy (API, deep link, storage cũ, route params).
- `🟠` Tránh non-null assertion `!` (`user!.id`) trên dữ liệu từ bên ngoài.
- Khai báo rõ kiểu trả về cho hàm public (`UseCase`, `Repository`, `Mapper`, `utils`, `shared/domain`).
- Không export member/helper chỉ dùng nội bộ trong 1 file (giữ private để TypeScript/ESLint phát hiện dead code).

### Callback & Handler
- Handler dài > 8–10 dòng không viết inline trong `onPress={() => { ... }}` — tách thành named function (`handleSubmit`, `handleSelectItem`) để stack trace rõ và JSX sạch.

---

## 3. `useEffect`, Vòng đời tài nguyên & Memory Leak

### Nguyên tắc: ai đăng ký người đó dọn (`return () => ...`)
Mọi tài nguyên tạo trong `useEffect` **bắt buộc** có cleanup function:

| Tài nguyên | Dọn trong `return () => ...` |
| --- | --- |
| `setInterval` / `setTimeout` | `clearInterval(id)` / `clearTimeout(id)` |
| `AppState.addEventListener`, `Keyboard.addListener`, `Dimensions.addEventListener` | `subscription.remove()` |
| `NetInfo.addEventListener`, `BackHandler.addEventListener`, navigation listener | gọi hàm `unsubscribe()` / `.remove()` |
| Async fetch / promise trong `useEffect` | `AbortController.abort()` hoặc cờ `let active = true; return () => { active = false; };` |
| WebSocket / Audio / Video / Animation loop | `close()` / `stop()` / `unloadAsync()` |

### Bắt buộc chất vấn `useEffect`
Khi thấy `useEffect` trong diff, luôn hỏi:
1. **Có thật sự cần `useEffect` không?** Nếu chỉ tính giá trị dẫn xuất từ props/state (`filteredItems`, `fullName`, `totalPrice`) → tính thẳng trong render hoặc `useMemo`, **không** dùng `useEffect` + `setState` (gây double render và lệch state).
2. **Có đủ dependency array chưa?** Tắt `react-hooks/exhaustive-deps` phải có lý do rõ (như bootstrap chạy 1 lần trong `useAppBootstrap.ts`).
3. **Có cleanup và chống stale/unmounted update chưa?** (dùng `active` flag hoặc `AbortController`).

---

## 4. Async & Lỗi

- **`Promise.all` cho các tác vụ async độc lập:**
  ```ts
  // Tránh
  const profile = await fetchProfile();
  const banners = await fetchBanners();

  // Nên
  const [profile, banners] = await Promise.all([fetchProfile(), fetchBanners()]);
  ```
  (Nếu mỗi phần cần hiển thị độc lập dù phần kia lỗi, dùng `Promise.allSettled` hoặc `try/catch` riêng bên trong từng hàm.)
- **Dùng `async/await` + `try/catch`**, không dùng `.then()/.catch()`.
- Không nuốt lỗi: `catch (error)` phải log qua `logger.error(...)` hoặc cập nhật error state / rethrow có chủ đích.

---

## 5. Tránh Over-engineering & Duplicate

### Chất vấn độ phức tạp
Khi gặp đoạn code dài hoặc rắc rối bất thường, luôn hỏi:
- *"Nếu viết lại đoạn này trong một nửa số dòng thì bỏ được gì?"*
- *"Đã có component trong `src/shared/ui/` hoặc hook trong `src/shared/hooks/` làm việc này chưa?"*
- *"Chuẩn hóa dữ liệu ngay ở `*Mapper.ts` / Zod schema thì có bỏ được các nhánh check rải rác này không?"*
- *"Trường hợp phòng thủ này có thực sự xảy ra không?"*

### Duplicate code & Duplicate logic
- `🟠` Khối code ≥ 8 dòng copy-paste ở nhiều nơi (kiểm tra bằng `find_code_smells.py --only duplicate`).
- **Duplicate business logic:** cùng 1 công thức/quy tắc nghiệp vụ viết lại ở nhiều feature → rút xuống `src/shared/domain/` (nếu pure) hoặc gọi qua Public API `@/features/<name>` (nếu gắn API/state của feature sở hữu).
- Không gộp những đoạn chỉ giống hình thức nhưng đại diện cho 2 nghiệp vụ độc lập sẽ thay đổi theo hướng khác nhau.
