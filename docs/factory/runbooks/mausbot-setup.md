# Dựng đội bot trên MausBot

Hướng dẫn này dùng cho cả máy cá nhân (chạy thử) và VPS.
Cài đặt máy chủ và systemd timer trên VPS xem [`deploy/vps/README.md`](../../../deploy/vps/README.md); kiến trúc v0.3 xem [`docs/factory/decisions/README.md`](../decisions/README.md) và [`docs/factory/versions/v0.3/plan.md`](../versions/v0.3/plan.md).

MausBot (`openmausbot 0.1.195`) là ứng dụng chat mã nguồn mở (Apache 2.0) chạy trên các CLI agent cài sẵn (Claude Code, Codex, Command Code).
Tài liệu chính thức: <https://docs.openmausbot.com/docs>.

## 1. Chuẩn bị máy

- Node 24 trở lên, `pnpm` (`corepack enable`), Git, GitHub CLI `gh`.
- Đã đăng nhập các agent CLI: `claude`, `codex login` và `cmd login` (bật thêm `cmd config set --scope user image-vision enabled`).
- Tách hai tài khoản GitHub quyền Write (không Admin):
  - `parkhip-bot`: dùng cho Chief và Builder.
  - `parkhip-bot-junior`: dùng riêng cho Reviewer (Code Owner của `games/**` trong [`.github/CODEOWNERS`](../../../.github/CODEOWNERS)).

## 2. Tạo ba worktree

Mỗi bot làm trong một worktree riêng, không đụng vào bản clone của người vận hành:

```sh
pnpm install
pnpm --filter @fanplay/playables-e2e exec playwright install chromium
git fetch origin
for w in chief builder review; do
  git worktree add --detach "../fanplay-worktrees/$w" origin/main
  (cd "../fanplay-worktrees/$w" && pnpm install)
done
git worktree list
```

Cấu hình tên tác giả commit cho từng worktree (dùng email noreply của tài khoản `gh` tương ứng, không dùng `github-actions[bot]`):

```sh
git config extensions.worktreeConfig true
email="$(gh api user --jq '"\(.id)+\(.login)@users.noreply.github.com"')"
git -C ../fanplay-worktrees/chief config --worktree user.name "Fanplay Chief"
git -C ../fanplay-worktrees/builder config --worktree user.name "Fanplay Builder"
git -C ../fanplay-worktrees/review config --worktree user.name "Fanplay Reviewer"
for w in chief builder review; do
  git -C "../fanplay-worktrees/$w" config --worktree user.email "$email"
done
```

## 3. Tạo đội bot, ghim model và khóa công cụ MCP

Có thể dùng `openmausbot team apply` để nạp thẳng charter từ đĩa hoặc mở **Bot settings → Instructions** dán nội dung khối `## Instructions` tương ứng (mỗi khi sửa `bots/*.md` phải nạp/dán lại vì MausBot lưu bản sao trong DB):

| Bot      | Engine                            | Model                          | Instructions                                 | Working folder                             |
| -------- | --------------------------------- | ------------------------------ | -------------------------------------------- | ------------------------------------------ |
| Chief    | Claude Code (`claudeAgent`)       | `claude-sonnet-5-5`            | Khối `Instructions` trong `bots/chief.md`    | `<cha của repo>/fanplay-worktrees/chief`   |
| Builder  | Command Code (`commandCodeAgent`) | `deepseek/deepseek-v4.1-flash` | Khối `Instructions` trong `bots/builder.md`  | `<cha của repo>/fanplay-worktrees/builder` |
| Reviewer | Codex (`codex`)                   | `gpt-6.1-terra`                | Khối `Instructions` trong `bots/reviewer.md` | `<cha của repo>/fanplay-worktrees/review`  |

Thiết lập bắt buộc cho cả 3 bot trên VPS Ubuntu 24.04 (chi tiết lệnh ở [`deploy/vps/README.md`](../../../deploy/vps/README.md) mục 5):

- `computer: off`, `approval: full`.
- Ghim rõ model Builder: `openmausbot set-model Builder --model commandCode/deepseek/deepseek-v4.1-flash`.
- Khóa cứng `toolScope.deny: ["mcp:agents:close_thread", "mcp:agents:coordinate_bots"]` ở tầng máy chủ cho cả 3 bot.

## 4. Group `"Factory"` và điều phối `pnpm factory tick`

1. Tạo group tên `Factory` gồm Chief, Builder, Reviewer; đặt Chief làm Chief of Staff.
2. Dán khối luật chung trong [`bots/README.md`](../../../bots/README.md) (mục `Nhóm chat "Factory"`) vào instructions của group.
3. Ở v0.3, các bước giữa Builder và Reviewer không đi qua `coordinate_bots` của Chief nữa mà do dịch vụ `pnpm factory tick` (systemd timer 60 giây, xem [`skills/wait-ci.md`](../../../skills/wait-ci.md) và [`deploy/vps/README.md`](../../../deploy/vps/README.md) mục 6) gửi trực tiếp qua HTTP API loopback `http://127.0.0.1:8799`.
4. Mỗi luồng (thread) của một game trong group `Factory` bắt buộc đặt tiêu đề mở đầu bằng `[<slug>] <Tên game>` để `tick` tự gắn kết đúng `threadId`.

## 5. Biến môi trường và GitHub Ruleset

| Biến                       | Mặc định                | Vai trò                                                                           |
| -------------------------- | ----------------------- | --------------------------------------------------------------------------------- |
| `OPENMAUSBOT_URL`          | `http://127.0.0.1:8799` | Endpoint loopback cục bộ của OpenMausBot cho `pnpm factory tick`                  |
| `OPENMAUSBOT_TOKEN`        | _(rỗng trên loopback)_  | Bearer token nếu đặt `OMB_LOOPBACK_TRUST=service`                                 |
| `FACTORY_CHANNEL`          | `Factory`               | Tên hoặc UUID của room chứa đội bot                                               |
| `FACTORY_REVIEWER_LOGIN`   | _(bắt buộc)_            | Login GitHub riêng của Reviewer (`parkhip-bot-junior`, Code Owner của `games/**`) |
| `FACTORY_CHIEF_MENTION`    | `@Chief`                | Mention của Chief trong room                                                      |
| `FACTORY_BUILDER_MENTION`  | `@Builder`              | Mention của Builder trong room                                                    |
| `FACTORY_REVIEWER_MENTION` | `@Reviewer`             | Mention của Reviewer trong room                                                   |
| `FACTORY_PREVIEW_DIR`      | _(tùy chọn)_            | Thư mục trang chơi thử tĩnh cho `pnpm factory preview`                            |
| `FACTORY_PREVIEW_URL`      | _(tùy chọn)_            | URL gốc của trang chơi thử                                                        |

Cấu hình `allow_auto_merge` và GitHub Ruleset `Fanplay game CI` trên `game/*` xem [`deploy/github/README.md`](../../../deploy/github/README.md).

## 6. Giao game đầu tiên và đồng bộ khi sửa luật

Mở một luồng mới trong group `Factory` với tiêu đề `[<slug>] <Tên game>` và nhắn cho Chief:

```
Làm game "<Tên game>", slug <slug>: <ý tưởng một câu>.
Theo skills/new-game.md, gửi tôi BRIEF để duyệt trước khi chia issue.
```

Sau khi bạn rà checklist 5 câu và trả lời `"ok"`, Chief chia issue rồi kết thúc lượt; timer `fanplay-tick` 60 giây tự điều phối trọn vòng Builder ↔ CI ↔ Reviewer auto-merge cho tới khi đánh thức Chief chạy `SHIP_GAME`.

Khi cập nhật công cụ/luật trên `main` giữa lúc đang có nhánh `game/<slug>` mở:

1. Cập nhật các worktree đang rảnh về `origin/main` + `pnpm install`, và nạp lại charter nếu có sửa `bots/*.md`.
2. Mở PR `sync/<slug>-main` vào `game/<slug>` (`git merge --no-ff origin/main`) và dùng quyền pull-request bypass của người bảo trì để gộp khi CI `check` xanh.
