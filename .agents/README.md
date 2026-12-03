# `.agents` – AI Agent Skills cho React Native Starter Template

Thư mục này chứa bộ skill dùng chung cho AI Agent (Antigravity, Claude Code, Cursor, Codex, Kiro...) được port và chuẩn hóa riêng cho kiến trúc của dự án React Native / Expo: **Pragmatic Clean Architecture + TypeScript strict + Redux Toolkit + React Navigation + Axios/Zod + MMKV/SecureStore + Figma Tokens (`useFigma` / `useAppStyle().copyWith`) + Tamagui (`src/shared/ui/`) + i18n (`tx` / `useL10n`)**.

## Nguyên tắc chung

- AI Agent chỉ là công cụ hỗ trợ. Con người quyết định chất lượng sản phẩm.
- Mọi output của AI (code, review, gợi ý tối ưu asset) phải được người dùng đọc lại, hiểu và tự chịu trách nhiệm trước khi merge.
- AI **không** tự approve PR/MR, **không** tự merge, **không** tự rebase/force-push, và **không** tự ghi đè asset khi chưa được đồng ý.
- Skill phản ánh codebase thực tế — khi convention hoặc kiến trúc thay đổi, cập nhật skill song hành.

## Danh sách skill

| Skill | Mục đích |
| --- | --- |
| [`rn-code-review`](skills/rn-code-review/SKILL.md) | Review code/PR/MR theo checklist & convention React Native thực tế. Xuất báo cáo ra `REVIEW.md` (bảng findings kèm "vì sao", bảng phương án + đánh đổi, checklist, câu hỏi phản biện) |
| `rn-code-review` → `scripts/tele_notify.py` | Đưa tranh luận chưa ngã ngũ lên group Telegram hội đồng review (luôn `--dry-run` xem trước, người dùng đồng ý mới gửi; cấu hình qua `AGENT_TELE_BOT_TOKEN` & `AGENT_TELE_CHAT_ID`) |
| [`rn-asset-optimization`](skills/rn-asset-optimization/SKILL.md) | Audit và tối ưu ảnh WebP/SVG, audio M4A/MP3, Lottie `.lottie` trên `assets/`, `src/shared/assets/`, `src/features/*/presentation/assets/` (check trước, ghi sau) |

## Cách dùng nhanh

```text
Đọc .agents/skills/rn-code-review/SKILL.md rồi review thay đổi của nhánh hiện tại.
```

```text
Đọc .agents/skills/rn-asset-optimization/SKILL.md rồi audit toàn bộ asset trong dự án.
```

## Đóng góp

- Viết ngắn gọn, rõ lý do (**vì sao** — bug đã gặp, hiệu năng, bảo mật hoặc convention team).
- Mỗi thay đổi skill đi qua PR/MR như code bình thường.
