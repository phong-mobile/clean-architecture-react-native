---
name: rn-code-review
description: Review code và PR/MR cho ứng dụng React Native / Expo (Pragmatic Clean Architecture, TypeScript strict, Redux Toolkit, React Navigation, Axios + Zod, MMKV + SecureStore, Figma tokens, useFigma/useAppStyle().copyWith, AppColors, AppText tx/useL10n, Tamagui trong src/shared/ui). Xuất báo cáo ra REVIEW.md gồm bảng findings có giải thích vì sao, bảng phương án kèm đánh đổi, checklist và câu hỏi phản biện. Dùng khi được yêu cầu review diff, review PR/MR, self-review trước khi tạo PR/MR, hoặc kiểm tra một file/feature cụ thể.
---

# React Native Code Review

## Vai trò của skill này

AI đóng vai **người review thứ hai**, giúp phát hiện sớm vấn đề và đặt câu hỏi. AI **không** thay người review, **không** approve, **không** tự sửa code khi chưa được yêu cầu.

Quyết định cuối cùng thuộc về tác giả PR/MR và reviewer. Mỗi kết luận của AI chỉ là gợi ý cần con người xác minh. Khi không chắc, nói rõ là không chắc thay vì đoán.

Mục tiêu quan trọng không kém: giúp tác giả **tư duy và hiểu tại sao** chứ không chỉ nhận danh sách lỗi. Mỗi review phải giải thích lý do, đưa phương án kèm đánh đổi khi có, và có phần câu hỏi & phản biện buộc tác giả tự giải thích lựa chọn của mình.

## Quy trình

### 1. Xác định phạm vi

Mục tiêu là tìm **những gì dev đã code thêm trên nhánh này**, không cần biết nhánh gốc là gì:

```bash
python3 .agents/skills/rn-code-review/scripts/find_branch_changes.py
python3 .agents/skills/rn-code-review/scripts/find_branch_changes.py --head feat/login
```

Xử lý kết quả:
- Có cảnh báo commit dùng chung với nhánh ngắn hạn khác: **hỏi người dùng** các commit đó có thuộc PR/MR này không trước khi review (nếu nhánh xếp chồng, chạy lại với `--exclude-shared`).
- Script báo "đã merge" hoặc "không có commit mới": báo lại người dùng, không review.
- Người dùng chỉ định nhánh đích: dùng nhánh đó thay cho `auto`.
- Không tự `git fetch` khi chưa được đồng ý.

Chạy phạm vi, typecheck/ESLint và code smell heuristic:

```bash
bash .agents/skills/rn-code-review/scripts/review_scope.sh
python3 .agents/skills/rn-code-review/scripts/find_code_smells.py
```

- Không review file tự sinh (`*.gen.ts`, `ios/`, `android/`). Nếu `ios/` hoặc `android/` bị commit nhầm (dự án dùng Expo CNG) thì đó chính là một finding `🔴`.
- `find_code_smells.py` chỉ là gợi ý heuristic trên các dòng mới. AI phải tự đọc từng chỗ, bỏ false positive rồi mới đưa vào review.

### 1b. Review commit message

```bash
python3 .agents/skills/rn-code-review/scripts/check_commit_messages.py
```

Rule, cách nhóm squash và lưu ý an toàn khi rewrite history: [references/commit-message-rules.md](references/commit-message-rules.md). AI chỉ đề xuất, **không tự rebase hay force-push**.

### 2. Hiểu ý định trước khi soi lỗi

- Đọc mô tả PR/MR / commit message / ticket. Với bug: đã rõ **lỗi cụ thể, nguyên nhân gốc, giải pháp** chưa?
- Đọc toàn bộ file bị sửa, không chỉ hunk diff. Đọc thêm luồng liên quan (`Screen ↔ Hook ↔ Slice/Thunk ↔ UseCase ↔ Repository`).
- Thiếu bối cảnh nghiệp vụ thì ghi vào phần câu hỏi, không tự bịa.

### 3. Soát theo checklist

Chỉ cần đọc reference tương ứng với loại file bị thay đổi:

| File thay đổi | Reference |
| --- | --- |
| `src/store/**`, `src/navigation/**`, `presentation/state/**`, `src/app/**` | [references/redux-navigation-rules.md](references/redux-navigation-rules.md) |
| `data/**`, `domain/**`, `src/core/network/**`, `src/core/storage/**`, `src/shared/domain/**` | [references/data-layer-rules.md](references/data-layer-rules.md) |
| `presentation/screens/**`, `presentation/components/**`, `src/shared/ui/**`, `src/shared/theme/**`, `assets/**` | [references/ui-rules.md](references/ui-rules.md) |
| Mọi file `.ts`/`.tsx`: tách component/hook, kích thước hàm, `useEffect` cleanup, `Promise.all`, guard clause, tránh over-engineering | [references/rn-typescript-practices.md](references/rn-typescript-practices.md) |
| Mọi thay đổi (`package.json`, `app.config.ts`, `plugins/`, `modules/`, bảo mật, test) | [references/general-rules.md](references/general-rules.md) |
| Commit message, squash | [references/commit-message-rules.md](references/commit-message-rules.md) |

### 4. Viết kết quả review ra `REVIEW.md`

- Ghi kết quả vào **`REVIEW.md` ở thư mục gốc repo** theo đúng mẫu [references/review-report-template.md](references/review-report-template.md) (ghi đè bản cũ). `REVIEW.md` nằm trong `.gitignore`, **không commit**.
- Trong chat chỉ tóm tắt: đánh giá chung, số finding theo mức độ, 1–3 điểm quan trọng nhất, và link tới `REVIEW.md`.

Quy tắc khi viết finding:
- Mỗi finding có: vị trí `path:line`, mức độ, vấn đề, **vì sao** (hậu quả thực tế / nguyên lý), đề xuất (và bảng phương án kèm đánh đổi nếu có nhiều cách sửa).
- Mức độ:
  - `🔴 Blocker`: crash, mất dữ liệu/mất phiên sai cách, lộ token/PII, lưu token vào MMKV/AsyncStorage, sai nghiệp vụ rõ ràng, vi phạm ranh giới Clean Architecture, commit nhầm `ios/`/`android/`, thêm permission chưa duyệt.
  - `🟠 Major`: memory leak (`useEffect` thiếu cleanup), business logic/API gọi trực tiếp trong UI, hardcode vi phạm design system/i18n, nuốt lỗi, `any` lan tràn, model/DTO clone trùng.
  - `🟡 Minor`: naming, tách component/style, lint nhẹ, comment, `Promise.all`.
  - `💬 Question`: chỗ AI không chắc, cần tác giả giải thích.
- **Các điểm CHẤT VẤN BẮT BUỘC khi gặp trong diff**:
  1. **Mọi hàm LOGIC dài quá 80 dòng** (không tính React component UI): **Bắt buộc chất vấn** tại sao không tách thành các hàm nhỏ rõ trách nhiệm?
  2. **`useEffect` gọi API / sync state dẫn xuất / thiếu dependency hoặc thiếu cleanup**: **Bắt buộc chất vấn** có thật sự cần `useEffect` không hay nên tính trực tiếp / đưa vào thunk / sự kiện người dùng?
  3. **`ScrollView` bọc `.map()` cho danh sách dài hoặc `onLayout` đo lại nhiều lần trong list**: **Bắt buộc chất vấn** tại sao không dùng `FlatList` / layout flex chuẩn?
  4. **Thay đổi `app.config.ts`, `eas.json`, `plugins/`, `modules/`, `package.json`**: **Bắt buộc chất vấn** tác giả có hiểu rõ ảnh hưởng native build (cần `make prebuild` / Development Build, permission iOS/Android) chưa?
  5. **Padding/Margin lặp 2 chiều bằng nhau** (`paddingHorizontal: 16, paddingVertical: 16`): **Chất vấn** sao không viết gọn `padding: spacing.paddingLg`?
  6. **Màu sắc**: thống nhất dùng token từ `AppColors` hoặc `useFigma().colors` (không trộn lẫn hex trần `#...` với `rgb()/rgba()`).
  7. **API DTO vs Domain Entity**: DTO từ backend giữ đúng `snake_case` và map sang Entity `camelCase` tại `*Mapper.ts` — không để `snake_case` hay raw `any` chảy vào UI.
- Không bắt lỗi code cũ ngoài diff (trừ khi PR làm nó tệ hơn). Gợi ý code ngắn minh họa hướng đi, không viết lại cả file.

### 4b. Đưa lên hội đồng khi tranh luận chưa ngã ngũ

Khi thảo luận với dev kéo dài qua ~2 lượt phản biện mà cả hai bên đều có lý, khi dev phản biện rule của skill hợp lý, hoặc khi quyết định vượt phạm vi PR: **agent đề xuất** đưa lên group Telegram hội đồng review.
- Luôn chạy `--dry-run` cho người dùng xem trước. **Chỉ gửi thật khi người dùng đồng ý.**
- Không gửi secret hay dữ liệu người dùng thật. Chi tiết: [references/escalation-rules.md](references/escalation-rules.md).

```bash
python3 .agents/skills/rn-code-review/scripts/tele_notify.py --dry-run --json payload.json
```

### 5. Kết thúc

- Luôn nhắc tác giả và reviewer tự đọc lại diff, tự test trên thiết bị thật (iOS & Android, phone & tablet) và tự quyết định.
- Không kết luận "LGTM/Approve". Chỉ đưa ra: `Cần sửa trước khi merge` / `Có thể merge sau khi làm rõ câu hỏi` / `Không thấy vấn đề lớn trong phạm vi đã review`.
- Nói rõ những gì **chưa** kiểm tra được (chưa chạy app, chưa test API thật, chưa đo FPS trên máy yếu...).

## Bối cảnh dự án (tóm tắt)

- Expo (CNG — không commit `ios/`/`android/`) + React Native + TypeScript (`strict: true`) + path alias `@/*`.
- Kiến trúc: **Pragmatic Clean Architecture** (Feature-first: `data/` – `domain/` – `presentation/` + Public API `index.ts`), ESLint ép ranh giới tại `eslint.config.js`.
- State: Redux Toolkit + `redux-persist` (MMKV chỉ lưu `settings`, **tuyệt đối không** lưu token; token lưu `expo-secure-store`).
- Networking: Axios (`httpClient` có 401 refresh queue) + `Zod` DTO validation + `AppError`.
- Design System: Figma Variables (`design-tokens/` → `make gen-tokens` → `figmaTokens.gen.ts`) + Tamagui bọc trong `src/shared/ui/` + `useFigma()` + `useAppStyle().copyWith()` + `AppColors`.
- i18n: `i18next` + `react-i18next` (`vi`/`en`) + `LocaleKeys` + `AppText tx="..."` + `useL10n()` / `appL10n`.
- Kiểm tra local & CI: `make check` (`yarn typecheck` + `yarn lint` + `yarn test`).
