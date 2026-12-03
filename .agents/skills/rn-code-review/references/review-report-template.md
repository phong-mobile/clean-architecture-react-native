# Mẫu báo cáo review (`REVIEW.md`)

Kết quả review ghi ra file **`REVIEW.md` ở thư mục gốc repo** (ghi đè bản cũ mỗi lần review). Trong chat chỉ tóm tắt ngắn: đánh giá chung, số finding theo mức độ, 1–3 điểm quan trọng nhất và đường dẫn tới `REVIEW.md`.

`REVIEW.md` đã nằm trong `.gitignore` — **không commit**.

## Tinh thần

- Mỗi finding phải có **vì sao** (hậu quả thật trong app hoặc nguyên lý đứng sau), không chỉ gọi tên rule.
- Khi có ≥ 2 cách sửa hợp lý, đưa **bảng phương án kèm đánh đổi** và nêu phương án khuyến nghị để tác giả tự chọn.
- Luôn đặt **câu hỏi & phản biện** mở (3–6 câu) và ghi **kiến thức rút ra** (2–4 ý).

## Mẫu

````markdown
# AI Review: <nhánh> → <nhánh đích> (<ticket nếu có>)

> Gợi ý từ AI, có thể sai hoặc thiếu bối cảnh nghiệp vụ.
> Tác giả và reviewer cần tự đọc lại diff, tự test trên iOS/Android và tự quyết định. Không phải approve.

## 1. Tóm tắt

| Mục | Nội dung |
| --- | --- |
| Nhánh | `<nhánh>` · <n> commit (`<hash đầu>`..`<hash cuối>`), diff từ `<commit gốc>` |
| Phạm vi | <n> file TS/TSX (bỏ qua `*.gen.ts`), feature: <...> |
| AI hiểu PR làm gì | <1–2 câu. Tác giả sửa lại nếu AI hiểu sai> |
| `make check` | `tsc`: <pass/fail> · `eslint`: <x error / y warning> · `jest`: <pass/fail> |
| `find_code_smells.py` | <số gợi ý đã xác minh / tổng số báo> |
| Findings | 🔴 <n> · 🟠 <n> · 🟡 <n> · 💬 <n> |
| Đánh giá | Cần sửa trước khi merge / Có thể merge sau khi làm rõ câu hỏi / Không thấy vấn đề lớn trong phạm vi đã review |

## 1b. Commit message

Dán bảng từ `check_commit_messages.py` + nhận xét ngữ nghĩa (có khớp diff không, có cặp thêm-rồi-gỡ không). Nếu cần squash, đưa bảng đề xuất nhóm (AI không tự rebase/force-push).

## 2. Bảng findings

| # | Mức | Vị trí | Vấn đề | Vì sao (hậu quả / nguyên lý) | Đề xuất |
| --- | --- | --- | --- | --- | --- |
| 1 | 🔴 | `src/.../x.tsx:42` | <ngắn gọn> | <hậu quả thực tế nếu giữ nguyên> | <hướng sửa ngắn> |

## 3. Chi tiết và phương án

Chỉ viết cho finding 🔴/🟠 hoặc finding có nhiều phương án hợp lý.

### #1 <tiêu đề>

**Hiện tại**
```tsx
// đoạn code ngắn đang có vấn đề
```

**Vì sao nên đổi:** <giải thích hậu quả thật / nguyên lý>

**Phương án**

| Phương án | Cách làm | Ưu | Nhược / đánh đổi |
| --- | --- | --- | --- |
| A (khuyến nghị) | <...> | <...> | <...> |
| B | <...> | <...> | <...> |

```tsx
// minh họa ngắn phương án khuyến nghị
```

**Tham chiếu:** `<reference>.md`

## 4. Checklist

✅ đạt · ⚠️ cần xem · ❌ chưa đạt · ➖ không áp dụng

| # | Hạng mục | Kết quả | Ghi chú / finding |
| --- | --- | --- | --- |
| 1 | Hiểu rõ thay đổi, tự test được; với bug rõ lỗi – nguyên nhân – giải pháp | | |
| 2 | Commit message đúng format, không commit rác/lặp | | |
| 3 | `make check` (`typecheck`, `lint`, `test`) pass, không `console.log`, không `any` | | |
| 4 | Đúng ranh giới Clean Architecture (`domain/` pure TS, `presentation/` gọi UseCase, không import sâu feature khác) | | |
| 5 | API qua `httpClient` + Zod DTO + Mapper → Entity; không DTO trùng; `async/await` + `try/catch` | | |
| 6 | Bảo mật: token chỉ lưu `tokenStorage` (SecureStore), không lộ secret/PII, bảo toàn phiên khi mất mạng | | |
| 7 | Không hardcode màu/text/spacing: dùng `useAppStyle().copyWith()`, `useFigma()`, `AppColors`, `AppText tx`/`useL10n()` | | |
| 8 | Đúng ranh giới UI: Tamagui trong `src/shared/ui/`, `StyleSheet` ở feature; không `ScrollView` bọc list dài | | |
| 9 | Không duplicate code/logic; tái sử dụng `src/shared/*` và Public API `features/<name>` | | |
| 10 | `useEffect` có cleanup (timer/listener/subscription/abort), không lạm dụng cho derived state | | |
| 11 | Selector Redux không tạo object/array mới gây re-render thừa; state cục bộ dùng `useState` | | |
| 12 | Guard clause, không `else`/null-check thừa, hàm logic ≤ 80 dòng, file ≤ 300 dòng | | |
| 13 | Asset mới đúng quy chuẩn (không trùng SHA-256/dHash, SVG thuần vector, WebP, `.lottie`) | | |
| 14 | Expo CNG: không commit `ios/`/`android/`, thay đổi `package.json`/`app.config.ts`/permission đã giải thích | | |
| 15 | Unit test cho hàm thuần / domain / mapper / slice | | |

## 5. Câu hỏi & phản biện

**Hiểu lựa chọn**
1. <...>

**Phản biện độ phức tạp**
2. <...>

**Kiểm chứng edge case**
3. <...>

## 6. Kiến thức rút ra

- <2–4 nguyên lý ngắn mang sang PR sau, kèm tham chiếu reference>

## 7. Ngoài phạm vi (không bắt buộc)
- <vấn đề ở code cũ đáng lưu ý>

## 8. Chưa kiểm tra được
- <chưa chạy trên thiết bị thật iOS/Android, chưa test API thật, chưa đo FPS...>

---
*Tác giả và reviewer tự đọc lại diff, tự test trên thiết bị thật (phone & tablet) và quyết định.*
````
