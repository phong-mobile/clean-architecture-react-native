# Commit message

Commit message là tài liệu duy nhất đi cùng code mãi mãi. Khi điều tra bug bằng `git blame` / `git log`, người đọc cần trả lời được ba câu:
- **Xuất phát từ đâu?** Ticket Jira nào, yêu cầu gì.
- **Đã làm gì?**
- **Vì sao lại làm vậy?**

## Định dạng

```text
[MÃ-JIRA] Nội dung việc đã làm
```

- **Khuyến nghị luôn có mã ticket Jira** ở đầu: `[TS-6214]`, `[RN-123]`, `[DEVOPS-575]`. Tag phạm vi đặt sau ticket: `[RN-123] [IOS] Chặn bấm đúp nút mở khóa sinh trắc học`.
- **Việc không có ticket** (bump version, cấu hình nhỏ): tối thiểu `[TênNgười] Nội dung`.
- Tag đặt **ở đầu** (không đặt kiểu `fix: [RN-123] ...` làm đẩy ticket vào giữa).
- **Nội dung** mô tả đủ để hiểu không cần mở diff. Tiêu đề gọn (< 100–120 ký tự), lý do/nguyên nhân viết ở body sau 1 dòng trống:

  ```text
  [RN-214] Giữ phiên đăng nhập khi mất mạng lúc khởi động app

  Nguyên nhân: lỗi timeout ở verifySession trước đây xóa token trong SecureStore.
  Giải pháp: chỉ xóa token khi nhận AppErrorCode.Unauthorized; lỗi mạng chuyển SessionStatus.NetworkError.
  ```

## Commit rác

| Loại | Ví dụ | Vì sao là rác |
| --- | --- | --- |
| Chung chung | `Fix`, `Update`, `WIP`, `Sửa lỗi`, `Ok` | Không biết sửa gì, vì sao |
| Theo quy trình review | `Fix comment`, `Resolve review`, `fix lint` | Nên gộp vào commit tính năng gốc |
| Lặp lại | `[RN-100] Fix UI` ×4 | Không phân biệt được commit này với commit kia |
| Thêm rồi gỡ | `test: add mock` → `remove mock` | Tổng bằng 0, làm rối history |
| Tự sinh | `Apply 1 suggestion(s) to 1 file(s)`, `fixup! ...` | Nên gộp vào commit gốc |

## Khi nào khuyến cáo squash

Khi nhánh có ≥ 30% commit rác (`check_commit_messages.py` cảnh báo). Mục tiêu sau khi gộp:
- Mỗi commit là một nhóm nghiệp vụ trọn vẹn, tự build/check được và tách rời được (revert/cherry-pick không hỏng commit khác).
- Không bắt ép gộp tất cả thành 1 commit khổng lồ nếu các phần việc tách bạch (ví dụ: data/domain, UI, config).

**An toàn khi rewrite history:**
- Chỉ làm trên nhánh cá nhân, chưa ai tách nhánh tiếp từ đó.
- `git rebase -i <commit-gốc>` → `git push --force-with-lease` (không dùng `--force`, không force-push lên `main`/`master`/`develop`/`release/*`).
- **AI không tự rebase hay force-push**, chỉ đề xuất bảng nhóm squash.

## Kiểm tra bằng script

```bash
python3 .agents/skills/rn-code-review/scripts/check_commit_messages.py
```

Mức độ:
- `🟡` Thiếu mã Jira (chỉ có tên người) khi việc có ticket; ticket nằm giữa message.
- `🟠` Commit không tag hoặc nội dung chung chung; nhiều commit rác cần squash.
- `💬` Message không khớp với diff hoặc trộn nhiều việc không liên quan.
