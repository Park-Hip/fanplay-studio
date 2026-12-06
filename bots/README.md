# Đội bot của factory

Mỗi file trong thư mục này là "bản mô tả công việc" (charter) của một bot.
Dán nội dung khối **Instructions** vào **Bot settings → Instructions** của bot tương ứng trong MausBot.
Mỗi khi cập nhật charter trong `bots/`, nhớ dán đè lại khối **Instructions** vào MausBot theo `docs/factory/mausbot-setup.md`; thiết kế ban đầu ở `docs/factory/versions/v0.1/plan.md`.

## Đội hình v0.2

| Bot                     | Model                     | Làm gì                                                                                                | Working folder     |
| ----------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------ |
| [Chief](chief.md)       | Opus 5.5, effort high     | Viết BRIEF, chia issue, chạy `pnpm factory next <slug>` điều phối và mở PR ship vào `main`            | Worktree `chief`   |
| [Builder](builder.md)   | GPT-6-Luna, effort medium | Mỗi lần một issue, ra một PR qua `pr-policy`, bật auto-merge và có CI xanh                            | Worktree `builder` |
| [Reviewer](reviewer.md) | Sonnet 5.5, effort medium | Duyệt từng PR bằng `gh pr review` (`CODEOWNERS`), chẩn đoán nguyên nhân gốc khi ca kẹt (`DIAGNOSIS:`) | Worktree `review`  |

[Producer](producer.md) chưa dùng ở v0.1–v0.2; Chief viết BRIEF theo `skills/new-game.md`.

## Nguyên tắc chung (theo cách Lauren Tan vận hành đội bot)

- **Bot là một vị trí, không phải một câu lệnh.** Mỗi bot có một vai hẹp, nói rõ nó sở hữu gì, thế nào là làm tốt, và dừng ở đâu.
- **Kỹ năng viết một lần.** Việc lặp lại được viết thành skill trong `skills/`, gọi lệnh `pnpm factory`, `git` hoặc `gh` để in ra bằng chứng.
- **Đường đi cố định nằm trong CLI.** Việc chờ CI, đếm lỗi, dựng tin bàn giao và tham số giao việc do `pnpm factory next` thực hiện; model chỉ làm phần cần suy luận.
- **Một người điều phối.** Chief giao việc bằng `coordinate_bots` và được MausBot đánh thức khi teammate trả kết quả; bot không chuyền việc cho nhau bằng @mention (MausBot dừng chuỗi @mention sau 3 lượt bot).
- **Tin dựa trên bằng chứng.** CI xanh và verdict trên đúng SHA; thiếu bằng chứng là BLOCKED. Commit mới làm verdict cũ hết hiệu lực.
- **Luật nằm trong CI và cổng gốc của GitHub, không nằm trong lời nhắc.** Một nhận xét review lặp lại hai lần thì thành luật lint, test contract hoặc cổng trong `pr-policy`.
- **Sửa hệ thống, không chỉ sửa kết quả.** Khi bot làm sai, sửa charter, skill hoặc luật, rồi mới sửa sản phẩm.
- **Việc không đảo ngược được thì chờ người.** Merge vào `main`, nộp lên YouTube, gửi cho creator, xoá dữ liệu, tiêu tiền.

## Nhóm chat "Factory"

Tạo một group gồm ba bot, đặt Chief làm Chief of Staff.
Dán luật chung này vào instructions của group:

```
Việc và bằng chứng nằm trên GitHub: issue là việc, PR là bàn giao, CI cùng review gốc của GitHub (`APPROVED` / `CHANGES_REQUESTED`) và comment `DIAGNOSIS:` / `BLOCKED:` là kết quả.
Tin nhắn trong group chỉ để điều phối, theo mẫu bàn giao trong AGENTS.md.
Chief dùng `pnpm factory next <slug>` để chờ CI và giao việc bằng `coordinate_bots` với đúng tham số lệnh in ra; Builder và Reviewer không chuyền việc bằng @mention.
Câu trả lời cuối của Builder và Reviewer là khối bàn giao; nó tự quay về Chief.
Không bot nào gọi `close_thread` trong group.
Verdict chỉ có PASS, FAIL, BLOCKED; thiếu bằng chứng là BLOCKED; commit mới làm verdict cũ hết hiệu lực.
Merge vào main chỉ do người làm.
Luật lâu dài ghi vào repo (AGENTS.md, bots/, skills/), không chỉ nói trong chat.
```
