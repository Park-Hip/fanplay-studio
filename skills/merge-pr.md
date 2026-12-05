# Skill: merge-pr

**Ai dùng:** Chief, ngay khi `pnpm factory next <slug>` trả trạng thái `MERGE_PR`.
**Đầu vào:** số PR có CI xanh và `VERDICT: PASS` trên SHA mới nhất.
**Đầu ra:** PR đã squash merge vào `game/<slug>`, issue đã đóng, và bước tiếp theo được lấy ngay từ `pnpm factory next <slug>`.

Chạy trong worktree `chief`.

```sh
pnpm factory merge-pr <pr> --apply
```

Bỏ `--apply` để chạy thử, chỉ đọc dữ liệu từ GitHub.
Lệnh tự kiểm toàn bộ cổng trước khi gộp:

- Nhánh đích `game/<slug>`, nhánh nguồn `issue/<n>-<slug>`, issue đang mở và mang nhãn `game:<slug>`.
- Mẫu PR body hợp lệ ở đúng `SHA` hiện tại; phạm vi diff chỉ chạm `games/<slug>/` và `pnpm-lock.yaml`.
- **Cổng bảo vệ test (`checkGameTests`):** mọi test trong `e2e/gameplay.spec.ts` ở `game/<slug>` còn mặt ở HEAD hoặc có khai báo `Test thay thế: <cũ> -> <mới>` hợp lệ; không có dòng thêm mới chứa `test.skip`, `test.fixme`, `test.only`, `describe.skip`, `describe.fixme`, `describe.only` hay `eslint-disable`.
- Job `check` của workflow `CI` thành công trên đúng `SHA` mới nhất.
- Comment `VERDICT:` mới nhất từ `FACTORY_REVIEWER_LOGIN` có dòng 1 là `VERDICT: PASS` và dòng 2 là `SHA: <sha 40 ký tự>`.
- Danh tính `gh api user` khớp `FACTORY_CHIEF_LOGIN` (không có quyền admin, khác `FACTORY_REVIEWER_LOGIN`) và ruleset bảo vệ `game/<slug>` cùng `main` đang bật.

Khi merge, GitHub đối chiếu lại SHA bằng `--match-head-commit`, xác nhận PR đã merge rồi mới đóng issue.

## Bước ngay sau khi merge hoặc khi bị chặn

- **Merge và đóng issue thành công:** chạy ngay `pnpm factory next <slug>` trong cùng lượt:
  - Còn issue mở đủ phụ thuộc (`BUILD_ISSUE`) → gọi `coordinate_bots` với đúng tham số JSON ở dòng `Giao việc` của `next` để giao Builder issue tiếp theo, rồi kết thúc lượt (`skills/wait-ci.md`).
  - Hết issue mở (`SHIP_GAME`) → thực hiện ngay `skills/ship-game.md`.
- **PR đã merge nhưng bước đóng issue bị lỗi tạm thời:** chạy lại cùng lệnh `pnpm factory merge-pr <pr> --apply` để hoàn tất đóng issue, rồi chạy `pnpm factory next <slug>`.
- **PR vừa có commit mới, CI chưa xong, thiếu verdict hoặc verdict `FAIL`:** chạy `pnpm factory next <slug>` để chờ CI và định tuyến đúng trạng thái (`REVIEW_PR`, `FIX_CI`, `FIX_REVIEW`, `DIAGNOSE` khi 2 lần `FAIL` liên tiếp, hoặc `ESCALATE_HUMAN` khi đã có `DIAGNOSIS:` mà vẫn `FAIL`).
- **Thiếu biến `FACTORY_CHIEF_LOGIN` / `FACTORY_REVIEWER_LOGIN` hoặc thiếu ruleset bảo vệ nhánh:** dừng và báo người theo `docs/factory/mausbot-setup.md`.
