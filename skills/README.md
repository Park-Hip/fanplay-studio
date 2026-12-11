# Skills

Mỗi skill là một quy trình từng bước viết một lần để mọi bot thực hiện nhất quán ([ADR-006](../factory/archive/decisions/adr-006-engine-agnostic-gates-and-single-source-instructions.md)).
Luật chung của repo xem [`AGENTS.md`](../AGENTS.md); vai trò từng bot xem [`bots/`](../bots/README.md).

| Skill                           | Ai dùng  | Đầu ra                                                                                    |
| ------------------------------- | -------- | ----------------------------------------------------------------------------------------- |
| [new-game](new-game.md)         | Chief    | Luồng `[<slug>] <Tên game>`, nhánh `game/<slug>` có `BRIEF.md` 5 cột kèm checklist duyệt  |
| [plan-issues](plan-issues.md)   | Chief    | 3–6 issue nhãn `game:<slug>` theo thứ tự phụ thuộc (có mẫu riêng cho test chập chờn)      |
| [build-issue](build-issue.md)   | Builder  | PR vào `game/<slug>` qua `pr-policy`, đã full `verify` trên HEAD và bật auto-merge        |
| [wait-ci](wait-ci.md)           | Hệ thống | `pnpm factory tick` (timer 60s) đối soát GitHub, đóng issue đã gộp và giao việc           |
| [review-pr](review-pr.md)       | Reviewer | Review gốc `gh pr review --approve` / `--request-changes` trên `<sha>`, hoặc `DIAGNOSIS:` |
| [ship-game](ship-game.md)       | Chief    | Link chơi thử và PR `game/<slug>` vào `main` chờ người duyệt                              |
| [package-game](package-game.md) | Người    | Gói ZIP khớp `distHash` đã PASS để nộp lên Developer Portal                               |

Khi một bước hay bị làm sai, sửa skill hoặc khóa thêm kiểm tra trong `pnpm factory` / CI thay vì lặp lời nhắc ở nhiều file.
