# Đội bot của factory

Mỗi file trong thư mục này là "bản mô tả công việc" (charter) của một bot.
Dán nội dung khối **Instructions** vào **Bot settings → Instructions** của bot tương ứng trong MausBot.
Mỗi khi cập nhật charter trong `bots/`, nhớ dán đè lại khối **Instructions** vào MausBot theo `docs/factory/mausbot-setup.md`; thiết kế ban đầu ở `docs/factory/versions/v0.1/plan.md`.

## Đội hình v0.2

| Bot                     | Model                     | Làm gì                                                                                                | Working folder     |
| ----------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------ |
| [Chief](chief.md)       | Sonnet 5.5                | Viết BRIEF, chia issue, xử lý `SHIP_GAME` và `ESCALATE_HUMAN` (không chuyển tin cơ học)               | Worktree `chief`   |
| [Builder](builder.md)   | GPT-6-Luna, effort medium | Mỗi lần một issue, ra một PR qua `pr-policy`, bật auto-merge và có CI xanh                            | Worktree `builder` |
| [Reviewer](reviewer.md) | Sonnet 5.5, effort medium | Duyệt từng PR bằng `gh pr review` (`CODEOWNERS`), chẩn đoán nguyên nhân gốc khi ca kẹt (`DIAGNOSIS:`) | Worktree `review`  |

[Producer](producer.md) chưa dùng ở v0.1–v0.2; Chief viết BRIEF theo `skills/new-game.md`.

## Nguyên tắc chung (theo cách Lauren Tan vận hành đội bot)

- **Bot là một vị trí, không phải một câu lệnh.** Mỗi bot có một vai hẹp, nói rõ nó sở hữu gì, thế nào là làm tốt, và dừng ở đâu.
- **Kỹ năng viết một lần.** Việc lặp lại được viết thành skill trong `skills/`, gọi lệnh `pnpm factory`, `git` hoặc `gh` để in ra bằng chứng.
- **Đường đi cố định nằm trong CLI.** Việc đối soát trạng thái GitHub, đóng issue đã auto-merge và giao lượt cho bot mỗi 60 giây do `pnpm factory tick` thực hiện tất định ngoài LLM; model chỉ làm phần cần suy luận.
- **Điều phối tất định, không chuyền tay qua LLM.** Dịch vụ `fanplay-tick` gọi thẳng HTTP API cục bộ của OpenMausBot vào luồng `[<slug>]`; bot không chuyền việc cho nhau bằng `@mention` hay `coordinate_bots`.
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
Bộ điều phối `pnpm factory tick` (60 giây) đọc GitHub và giao việc trực tiếp vào luồng `[<slug>]`; Builder và Reviewer kết thúc lượt bằng khối bàn giao không gắn thẻ bot nào, còn Chief chỉ xử lý BRIEF, chia issue, `SHIP_GAME` và `ESCALATE_HUMAN`.
Không bot nào gọi `close_thread` trong group.
Verdict chỉ có PASS, FAIL, BLOCKED; thiếu bằng chứng là BLOCKED; commit mới làm verdict cũ hết hiệu lực.
Merge vào main chỉ do người làm.
Luật lâu dài ghi vào repo (AGENTS.md, bots/, skills/), không chỉ nói trong chat.
```
