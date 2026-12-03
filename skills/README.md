# Skills

Mỗi skill là một quy trình lặp lại, viết một lần để mọi bot làm giống nhau.
Skill chỉ gọi lệnh `pnpm factory`, `git` hoặc `gh`, và mỗi bước đều in ra bằng chứng để kiểm.
Dạy bot một skill bằng cách dán đường dẫn file vào chat: "làm theo skills/new-game.md cho slug cho-dem-rush".

| Skill                           | Ai dùng  | Kết quả                                                      |
| ------------------------------- | -------- | ------------------------------------------------------------ |
| [new-game](new-game.md)         | Chief    | Nhánh `game/<slug>` có `BRIEF.md` đã điền, chờ người duyệt   |
| [plan-issues](plan-issues.md)   | Chief    | 3-6 issue nhãn `game:<slug>`, làm được theo thứ tự           |
| [build-issue](build-issue.md)   | Builder  | Một PR vào `game/<slug>` có verify PASS, bàn giao cho Chief  |
| [wait-ci](wait-ci.md)           | Chief    | CI xong trên SHA mới nhất, rồi gọi Reviewer hoặc Builder     |
| [review-pr](review-pr.md)       | Reviewer | Comment `VERDICT` trên đúng SHA mới nhất của PR              |
| [merge-pr](merge-pr.md)         | Chief    | PR đủ điều kiện được squash merge vào `game/<slug>`          |
| [ship-game](ship-game.md)       | Chief    | Link chơi thử và PR `game/<slug>` vào `main` chờ người duyệt |
| [package-game](package-game.md) | Người    | File ZIP đúng bản đã PASS, để nộp lên Developer Portal       |

Khi một skill hay bị làm sai, sửa skill (hoặc thêm kiểm tra vào `pnpm factory`), đừng chỉ nhắc bot.
