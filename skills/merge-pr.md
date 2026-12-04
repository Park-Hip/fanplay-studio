# Skill: merge-pr

**Ai dùng:** Chief.
**Đầu vào:** số PR mà Reviewer vừa trả verdict.
**Đầu ra:** PR đã squash merge vào `game/<slug>`, issue đã đóng, hoặc lý do bị chặn.

Chạy trong worktree `chief`.

```sh
pnpm factory merge-pr <pr> --apply
```

Bỏ `--apply` để chạy thử, chỉ đọc dữ liệu từ GitHub.
Lệnh kiểm nhánh game, nhánh issue, mẫu PR, phạm vi diff, CI và verdict mới nhất của Reviewer trên SHA của PR.
Khi merge, GitHub đối chiếu lại SHA bằng `--match-head-commit`.
Lệnh đóng issue sau khi GitHub xác nhận PR đã merge.
Nếu bước đóng issue bị lỗi, chạy lại cùng lệnh để hoàn tất.

- Verdict FAIL hoặc PR sai mẫu thì trả Builder kèm link và lỗi.
- Verdict thiếu hoặc cũ thì gọi Reviewer chấm SHA hiện tại sau khi CI xanh.
- CI đỏ hoặc đang chạy thì làm `skills/wait-ci.md`.
- Thiếu danh tính GitHub riêng hoặc bảo vệ nhánh thì báo người theo `docs/factory/mausbot-setup.md`.
- Cùng một issue FAIL hai lần liên tiếp mà không tiến bộ thì báo người và đề xuất chia issue hoặc đổi model.

Sau khi đã merge và đóng issue, giao Builder issue tiếp theo.
Nếu `gh issue list --label "game:<slug>" --state open` rỗng thì chạy `skills/ship-game.md`.
