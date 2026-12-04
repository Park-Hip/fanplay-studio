# Skills

Mỗi skill là một quy trình lặp lại, viết một lần để mọi bot làm giống nhau.
Skill chỉ gọi lệnh `pnpm factory`, `git` hoặc `gh`, và mỗi bước đều in ra bằng chứng để kiểm.
Dạy bot một skill bằng cách dán đường dẫn file vào chat: "làm theo skills/new-game.md cho slug cho-dem-rush".

| Skill                           | Ai dùng  | Kết quả                                                                          |
| ------------------------------- | -------- | -------------------------------------------------------------------------------- |
| [new-game](new-game.md)         | Chief    | Nhánh `game/<slug>` có `BRIEF.md` (có cột `Kiểm được thế nào`) kèm checklist rà  |
| [plan-issues](plan-issues.md)   | Chief    | 3-6 issue nhãn `game:<slug>` theo thứ tự (có mẫu riêng cho issue test chập chờn) |
| [build-issue](build-issue.md)   | Builder  | Một PR vào `game/<slug>` có verify PASS và qua cổng bảo vệ test, báo Chief       |
| [wait-ci](wait-ci.md)           | Chief    | `pnpm factory next <slug>` tự chờ CI và sinh khối tin bàn giao bước tiếp theo    |
| [review-pr](review-pr.md)       | Reviewer | Comment `VERDICT:` trên đúng SHA của PR, hoặc `DIAGNOSIS:` trên issue khi ca kẹt |
| [merge-pr](merge-pr.md)         | Chief    | PR qua đủ cổng kiểm tra và `VERDICT: PASS` được squash merge vào `game/<slug>`   |
| [ship-game](ship-game.md)       | Chief    | Link chơi thử và PR `game/<slug>` vào `main` chờ người duyệt                     |
| [package-game](package-game.md) | Người    | File ZIP đúng bản đã PASS, để nộp lên Developer Portal                           |

Khi một skill hay bị làm sai, sửa skill (hoặc thêm kiểm tra vào `pnpm factory`), đừng chỉ nhắc bot.
