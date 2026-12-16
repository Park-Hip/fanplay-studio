# Fanplay Studio

Dự án R&D: một pipeline agent nhận một ý tưởng và trả về một game YouTube Playables chơi thử được, cùng bằng chứng game đúng thiết kế.
Repo không xây sản phẩm thương mại cho creator; xem [bối cảnh](docs/product.md).
Kiến trúc pipeline học từ [Tencent Game-Creation-Agents](https://github.com/Tencent/Game-Creation-Agents).

- **Pipeline:** cách một lượt chạy, vai trò agent, gate và bằng chứng ở [`docs/pipeline.md`](docs/pipeline.md).
- **Lộ trình:** việc còn thiếu và thứ tự làm ở [`docs/roadmap.md`](docs/roadmap.md).
- **Checklist Playables:** yêu cầu chứng nhận và nơi repo kiểm từng mục ở [`docs/playables-checklist.md`](docs/playables-checklist.md).
- **Bối cảnh sản phẩm:** đề xuất gợi ra bài toán và phần repo nhận ở [`docs/product.md`](docs/product.md).
- **Luật cho agent:** [`AGENTS.md`](AGENTS.md).

## Bắt đầu

Cần Node.js 24+ và pnpm 10 (`corepack enable`), cùng [OpenCode](https://opencode.ai) (`npm i -g @opencode/cli`, biến `OPENROUTER_API_KEY`) cho design và implement, [Claude Code](https://claude.com/claude-code) đã đăng nhập cho critic.
Một lượt làm game mới cần `CLOUDFLARE_ACCOUNT_ID` và `CLOUDFLARE_API_TOKEN` để pipeline tạo ảnh.
Đặt chúng trong biến môi trường khi chạy tại máy hoặc repository Secrets khi chạy GitHub Actions.

```sh
pnpm install
pnpm --filter @fanplay/playables-e2e exec playwright install chromium
pnpm check            # format, lint, typecheck, unit test, build, readiness, e2e
pnpm dev              # chạy game mẫu ở http://localhost:5173 (thêm ?lang=vi để xem tiếng Việt)
```

## Làm một game

```sh
echo "# Chuyển Đèn

Bàn 4x4, chạm để xoay ô dây dẫn, nối nguồn sáng tới bóng đèn trong số lượt cho phép." > idea.md
pnpm fanplay run --idea-file idea.md --out result.json   # 30-90 phút; xem tiến độ ở games/<slug>/.playtest/audit.jsonl
pnpm --filter @fanplay/game-<slug> dev                    # chơi thử
```

Trên GitHub: mở issue, gắn nhãn `idea`; workflow `Idea` chạy lượt, mở PR vào `main`, đăng bản chơi thử và comment kết quả.

## Cấu trúc

| Thư mục                    | Nội dung                                                                    |
| -------------------------- | --------------------------------------------------------------------------- |
| `packages/pipeline`        | Bộ điều phối lượt: máy trạng thái, gate, verify, critic, giao kết quả       |
| `.opencode/agents`         | design-agent, implement-agent (OpenCode) và quyền của từng agent            |
| `.claude/agents`           | critic-agent (Claude Code)                                                  |
| `packages/playables-kit`   | Lớp bọc YouTube Playables SDK: vòng đời, lưu có version, âm thanh, ngôn ngữ |
| `packages/playables-e2e`   | Fake SDK, Playwright fixtures, contract nền tảng, playthrough, monkey test  |
| `packages/readiness-check` | CLI `playables-check`: kiểm bản build theo yêu cầu chứng nhận Playables     |
| `templates/game`           | Template Phaser 4 + TypeScript + Vite mọi game bắt đầu từ đó                |
| `games/`                   | Game do pipeline làm ra, mỗi game một thư mục                               |
| `docs/`                    | Pipeline, roadmap, checklist, bối cảnh                                      |
