# Đưa vấn đề lên hội đồng review (Telegram)

Dùng khi tranh luận giữa dev và AI (hoặc giữa các dev) không nên kết thúc cục bộ: cả hai bên đều có lập luận hợp lý, rule trong skill chưa đúng/chưa đủ, hoặc quyết định ảnh hưởng toàn team.

Công cụ: `scripts/tele_notify.py` (HTTP POST tới Telegram Bot API, chỉ dùng thư viện chuẩn Python).
Cấu hình biến môi trường trước khi gửi:
- `AGENT_TELE_BOT_TOKEN`
- `AGENT_TELE_CHAT_ID`

## Khi nào agent đề xuất gửi

1. **Tranh luận kéo dài:** qua ~2 lượt phản biện mà hai bên vẫn giữ quan điểm và đều có lý.
2. **Dev phản biện rule của skill hợp lý:** rule quá cứng hoặc có ngoại lệ chính đáng → tín hiệu cần cập nhật skill.
3. **Skill chưa có câu trả lời hoặc mâu thuẫn rule.**
4. **Quyết định vượt phạm vi 1 PR/MR:** đổi convention, thêm dependency lớn, thay đổi kiến trúc, migrate storage/token.
5. **Pattern lặp lại ở nhiều PR/MR:** cùng 1 tranh luận xuất hiện lần 2–3.
6. **Rủi ro cao (`🔴` Blocker) mà dev muốn giữ nguyên.**

**Không gửi khi:** sửa đơn giản/lint, AI hiểu sai đã được giải thích rõ, chỉ báo tiến độ, hoặc chưa đọc kỹ lập luận của dev.

## Quy trình

1. **Agent đề xuất**, nêu rõ dấu hiệu nào ở trên.
2. Soạn JSON payload rồi chạy `--dry-run` để người dùng xem trước.
3. **Chỉ gửi thật khi người dùng đồng ý** (bỏ `--dry-run`).
4. Ghi lại vào `REVIEW.md` mục *Câu hỏi & phản biện*.
5. Khi hội đồng chốt, cập nhật skill bằng một commit riêng.

## An toàn nội dung

- **Tuyệt đối không** gửi token, key, mật khẩu, PII, SĐT/email người dùng thật.
- Chỉ đính kèm đoạn code ngắn (≤ 40 dòng), viết trung lập, bàn về code chứ không bàn về người.

## Lệnh

```bash
S=.agents/skills/rn-code-review/scripts/tele_notify.py
python3 $S --check
python3 $S --dry-run --json payload.json
python3 $S --json payload.json
```
