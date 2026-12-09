# Đội bot của factory

Mỗi file trong thư mục này là bản mô tả vai trò (charter) của một bot ([ADR-006](../docs/factory/decisions/adr-006-engine-agnostic-gates-and-single-source-instructions.md)).
Luật chung của repo nằm ở [`AGENTS.md`](../AGENTS.md); quy trình từng bước nằm ở [`skills/`](../skills/README.md); hướng dẫn nạp charter vào OpenMausBot xem [`docs/factory/runbooks/mausbot-setup.md`](../docs/factory/runbooks/mausbot-setup.md) và [`deploy/vps/README.md`](../deploy/vps/README.md).

## Đội hình v0.3

| Bot                     | Engine / Model                                                     | Tài khoản GitHub                     | Sở hữu                                                                                  | Worktree  |
| ----------------------- | ------------------------------------------------------------------ | ------------------------------------ | --------------------------------------------------------------------------------------- | --------- |
| [Chief](chief.md)       | Claude Code (`claudeAgent`) · `claude-sonnet-5-5`                  | `@parkhip-bot`                       | Lập `BRIEF.md`, chia issue, `SHIP_GAME`, xử lý `ESCALATE_HUMAN` (không chuyển tin)      | `chief`   |
| [Builder](builder.md)   | Command Code (`commandCodeAgent`) · `deepseek/deepseek-v4.1-flash` | `@parkhip-bot`                       | Hiện thực từng issue thành PR vào `game/<slug>` qua `pr-policy`, bật auto-merge         | `builder` |
| [Reviewer](reviewer.md) | Codex (`codex`) · `gpt-6.1-terra`                                  | `@parkhip-bot-junior` (`CODEOWNERS`) | Duyệt PR độc lập từ diff + `e2e-evidence` của CI (`gh pr review`), chẩn đoán `DIAGNOSE` | `review`  |

Chief kiêm viết `BRIEF.md` theo [`skills/new-game.md`](../skills/new-game.md) (chưa tách vai Producer riêng).

## Nguyên tắc vận hành đội bot (theo Lauren Tan)

- **Bot là một vị trí hẹp:** mỗi charter chỉ định rõ bot sở hữu gì, tiêu chuẩn đạt và điểm dừng; không lặp lại luật repo hay các bước CLI của skill.
- **Quy trình viết một lần trong `skills/`:** mỗi bước gọi `pnpm factory`, `git` hoặc `gh` để để lại bằng chứng kiểm được.
- **Điều phối cơ học bằng mã tất định:** `pnpm factory tick` (systemd timer 60 giây) đọc GitHub, tự đóng issue đã auto-merge và giao việc thẳng vào luồng `[<slug>]`; LLM chỉ chạy ở bước cần suy luận.
- **Cổng trên server, phản hồi sớm ở máy:** luật cứng nằm ở CI `check` và GitHub Ruleset ([`AGENTS.md`](../AGENTS.md)); khi lỗi lặp lại hai lần, khóa thành luật lint, contract hoặc `pr-policy`.

## Nhóm chat `"Factory"`

Tạo group gồm Chief, Builder, Reviewer (Chief là Chief of Staff) và cấu hình instructions của group:

```
Nguồn sự thật nằm trên GitHub: issue là việc, PR là bàn giao, CI `check` + review gốc (`APPROVED` / `CHANGES_REQUESTED`) + comment `DIAGNOSIS:` / `BLOCKED:` là bằng chứng.
Dịch vụ `pnpm factory tick` (60 giây) giao việc trực tiếp vào luồng `[<slug>] <Tên game>`.
Kết thúc mỗi lượt bằng khối bàn giao 6 dòng trong AGENTS.md; Builder và Reviewer không gắn thẻ bot nào (trừ khi người gọi trực tiếp).
Không gọi `coordinate_bots` hay `close_thread`; việc không đảo ngược được (`main`, phát hành) chờ con người.
```
