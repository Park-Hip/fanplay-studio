# Skills

Mỗi skill là một quy trình lặp lại, viết một lần để mọi bot làm giống nhau.
Skill chỉ gọi lệnh `pnpm factory` hoặc `git`, và mỗi bước đều in ra bằng chứng để kiểm.
Dạy bot một skill bằng cách dán đường dẫn file vào chat: "làm theo skills/new-game.md cho slug cho-dem-rush".

| Skill                           | Ai dùng                              | Kết quả                                                      |
| ------------------------------- | ------------------------------------ | ------------------------------------------------------------ |
| [new-game](new-game.md)         | Producer                             | Worktree, nhánh và `games/<slug>` mới với `BRIEF.md` đã điền |
| [verify-game](verify-game.md)   | Builder                              | Báo cáo verify PASS / FAIL / BLOCKED trên một commit         |
| [review-game](review-game.md)   | Reviewer                             | Verdict độc lập trên đúng commit được giao                   |
| [package-game](package-game.md) | Con người (hoặc Chief khi được giao) | File ZIP đúng bản đã PASS, để nộp lên Developer Portal       |

Khi một skill hay bị làm sai, sửa skill (hoặc thêm kiểm tra vào `pnpm factory`), đừng chỉ nhắc bot.
