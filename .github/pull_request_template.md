## Mô tả thay đổi
<!-- Ticket Jira / PR liên quan. Với bug: ghi rõ lỗi cụ thể, nguyên nhân gốc và giải pháp. -->

- Ticket: `[MÃ-JIRA]`
- Tóm tắt:

## Screenshots / Screen Recording (nếu thay đổi UI)
<!-- Đính kèm Before / After trên cả Phone & Tablet (Light / Dark nếu liên quan). -->

| Before | After |
| --- | --- |
| | |

## Checklist trước khi gửi review

- [ ] Đã tự đọc lại toàn bộ diff và nắm rõ từng dòng code (kể cả code có AI hỗ trợ).
- [ ] Đã chạy `make check` (`yarn typecheck`, `yarn lint`, `yarn test`) — tất cả pass.
- [ ] Đúng ranh giới Clean Architecture (`domain/` pure TS, `presentation/` gọi UseCase, không import sâu feature khác).
- [ ] Không hardcode màu / font / spacing / text: dùng `useAppStyle().copyWith()`, `useFigma()`, `AppColors`, `AppText tx` / `useL10n()`.
- [ ] Dữ liệu API đi qua `httpClient` + Zod DTO + Mapper → Entity; không lưu token vào MMKV/Redux Persist; không xóa token khi lỗi mạng.
- [ ] `useEffect` có cleanup (timer / listener / subscription / abort); không tạo `any` hay `console.log`.
- [ ] Nếu thêm/sửa asset: đã kiểm tra bằng `.agents/skills/rn-asset-optimization/scripts/audit_assets.py` (không trùng SHA-256/dHash, SVG thuần vector, WebP, `.lottie`).
- [ ] Nếu thêm dependency / permission / đổi `app.config.ts`: đã ghi rõ lý do và kiểm tra Development Build trên iOS & Android.
- [ ] Đã tự test trên thiết bị/máy ảo thật (cả iOS & Android nếu liên quan).
