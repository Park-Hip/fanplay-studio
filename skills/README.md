# Skills

Mỗi skill là một quy trình lặp lại, viết một lần để mọi bot làm giống nhau.
Skill chỉ gọi lệnh `pnpm factory`, `git` hoặc `gh`, và mỗi bước đều in ra bằng chứng để kiểm.
Dạy bot một skill bằng cách dán đường dẫn file vào chat: "làm theo skills/new-game.md cho slug cho-dem-rush".

| Skill                           | Ai dùng  | Kết quả                                                                                           |
| ------------------------------- | -------- | ------------------------------------------------------------------------------------------------- |
| [new-game](new-game.md)         | Chief    | Nhánh `game/<slug>` có `BRIEF.md` (có cột `Kiểm được thế nào`) kèm checklist rà                   |
| [plan-issues](plan-issues.md)   | Chief    | 3-6 issue nhãn `game:<slug>` theo thứ tự (có mẫu riêng cho issue test chập chờn)                  |
| [build-issue](build-issue.md)   | Builder  | Một PR vào `game/<slug>` qua `pr-policy`, bật `gh pr merge --auto --squash`, báo Chief            |
| [wait-ci](wait-ci.md)           | Chief    | `pnpm factory next <slug>` chờ CI / auto-merge, đóng issue đã gộp và sinh khối bàn giao bước tiếp |
| [review-pr](review-pr.md)       | Reviewer | Review gốc `gh pr review --approve` / `--request-changes` trên đúng SHA, hoặc `DIAGNOSIS:`        |
| [ship-game](ship-game.md)       | Chief    | Link chơi thử và PR `game/<slug>` vào `main` chờ người duyệt                                      |
| [package-game](package-game.md) | Người    | File ZIP đúng bản đã PASS, để nộp lên Developer Portal                                            |

Khi một skill hay bị làm sai, sửa skill (hoặc thêm kiểm tra vào `pnpm factory`), đừng chỉ nhắc bot.
