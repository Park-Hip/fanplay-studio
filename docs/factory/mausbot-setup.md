# Dựng đội bot trên MausBot

Hướng dẫn này dùng cho cả máy cá nhân (chạy thử) và VPS (bản cho mentor).
Cài server trên VPS xem [`deploy/vps/README.md`](../../deploy/vps/README.md); thiết kế tổng thể xem [spec v0.1](spec-v0.1.md).

MausBot là ứng dụng chat mã nguồn mở (Apache 2.0) cho một đội agent AI.
Mỗi bot chạy trên agent CLI đã cài và đăng nhập trên máy (Claude Code, Codex...), dùng gói đăng ký của chủ máy.
Tài liệu chính thức: <https://docs.openmausbot.com/docs>.

## 1. Chuẩn bị máy

- Node 22.12 trở lên, pnpm (qua `corepack enable`), Git, GitHub CLI `gh`.
- Claude Code và Codex CLI đã đăng nhập: chạy `claude` và `codex login` một lần trong terminal.
- `gh auth status` báo đã đăng nhập.
  Trên VPS dùng tài khoản máy `parkhip-bot`; trên máy cá nhân, bot sẽ tạo issue và PR bằng tài khoản của bạn.

## 2. Tạo ba worktree

Mỗi bot làm trong một worktree riêng, nên bot không bao giờ đụng vào bản clone bạn đang dùng.
Chạy ở thư mục gốc repo:

```sh
pnpm install
pnpm exec playwright install chromium
git fetch origin
for w in chief builder review; do
  git worktree add --detach "../fanplay-worktrees/$w" origin/main
  (cd "../fanplay-worktrees/$w" && pnpm install)
done
git worktree list
```

Bằng chứng: `git worktree list` có ba dòng `fanplay-worktrees/chief`, `builder`, `review`.

## 3. Tạo bot

Với mỗi bot: **New bot**, đặt tên đúng như bảng (group gọi nhau bằng tên), chọn engine và model, rồi mở **Bot settings**.

| Bot      | Engine | Model      | Effort | Instructions                                 | Working folder                             |
| -------- | ------ | ---------- | ------ | -------------------------------------------- | ------------------------------------------ |
| Chief    | Claude | Opus 5.5   | high   | Khối "Instructions" trong `bots/chief.md`    | `<cha của repo>/fanplay-worktrees/chief`   |
| Builder  | Codex  | GPT-6-Luna | medium | Khối "Instructions" trong `bots/builder.md`  | `<cha của repo>/fanplay-worktrees/builder` |
| Reviewer | Claude | Sonnet 5.5 | medium | Khối "Instructions" trong `bots/reviewer.md` | `<cha của repo>/fanplay-worktrees/review`  |

Chế độ duyệt:

- Lần chạy thử đầu tiên: **Ask** cho cả ba, để đọc từng lệnh trước khi bot chạy.
- Khi đã thấy bot làm đúng một issue trọn vẹn: chuyển **Auto**.

Bot dùng Claude đọc `CLAUDE.md`, file này nạp `AGENTS.md`; bot dùng Codex đọc `AGENTS.md` trực tiếp.

## 4. Group "Factory"

1. Tạo group gồm Chief, Builder, Reviewer.
2. Đặt Chief làm Chief of Staff.
3. Dán luật chung trong `bots/README.md` (mục "Nhóm chat Factory") vào instructions của group.

Trong group, bot khác chỉ đọc tin nhắn cuối của mỗi bot, nên mẫu bàn giao phải nằm trong tin nhắn cuối.
Dừng một bot: `stop @Builder`; tiếp tục: `@Builder ...` hoặc `resume`.

## 5. Việc đầu tiên

Gửi cho Chief trong group:

```
Làm game "<Tên game>", slug <slug>: <ý tưởng một câu>.
Theo skills/new-game.md, gửi tôi BRIEF để duyệt trước khi chia issue.
```

Sau khi trả lời "ok", Chief tự chạy tiếp: chia issue, giao Builder, giao Reviewer, merge, và cuối cùng gửi link chơi thử cùng PR vào `main`.

## 6. Khi bot làm sai

1. Ghi lại: bot nào, ở bước nào, bằng chứng gì.
2. Hỏi: luật nào lẽ ra phải bắt lỗi này?
   - Lỗi kỹ thuật tự phát hiện được: thêm luật lint, test contract hoặc luật readiness.
   - Hiểu sai vai: sửa charter trong `bots/` rồi dán lại vào Bot settings.
   - Làm sai quy trình: sửa skill trong `skills/`, hoặc thêm kiểm tra vào `pnpm factory`.
3. Đưa bản sửa tới bot đang làm:
   - Merge PR sửa luật vào `main`.
   - Merge `main` vào mọi nhánh `game/*` đang làm, vì bot đọc luật và chạy `pnpm factory` từ nhánh game, không từ `main`:

     ```sh
     git fetch origin
     git switch --detach origin/game/<slug>
     git merge --no-ff origin/main -m "[<slug>] Merge main: <luật vừa sửa>"
     git push origin HEAD:game/<slug>
     ```

   - Worktree `chief` và `review` đang rảnh: `git switch --detach origin/main` rồi `pnpm install`.
   - Sửa charter thì dán lại khối Instructions vào Bot settings.
4. Rồi mới sửa game.
