# Fanplay Studio

Game factory làm game YouTube Playables "may đo" cho creator, vận hành bởi một đội bot AI và được con người duyệt.

- **Sản phẩm:** đề xuất, mục tiêu, lộ trình ở [`docs/`](docs/README.md).
- **Đội bot:** charter ở [`bots/`](bots/README.md), quy trình ở [`skills/`](skills/README.md), luật chung ở [`AGENTS.md`](AGENTS.md).
- **Cài MausBot:** [`docs/factory/runbooks/mausbot-setup.md`](docs/factory/runbooks/mausbot-setup.md).

## Bắt đầu

Cần Node.js 24+ và pnpm 10 (`corepack enable`).

```sh
pnpm install
pnpm exec playwright install chromium
pnpm check            # format, lint, typecheck, unit test, build, readiness, e2e
pnpm dev              # chạy game mẫu ở http://localhost:5173 (thêm ?lang=vi để xem tiếng Việt)
```

## Làm một game

```sh
pnpm factory new cho-dem-rush --title "Chợ Đêm Rush"   # tạo games/cho-dem-rush từ template
# điền games/cho-dem-rush/BRIEF.md, viết game
pnpm factory verify cho-dem-rush                        # PASS / FAIL / BLOCKED, kèm báo cáo và ảnh
pnpm factory package cho-dem-rush                       # ZIP để nộp Developer Portal
```

## Cấu trúc

| Thư mục                    | Nội dung                                                                                     |
| -------------------------- | -------------------------------------------------------------------------------------------- |
| `packages/playables-kit`   | Lớp bọc YouTube Playables SDK: vòng đời, lưu game có version, âm thanh, ngôn ngữ, test-hooks |
| `packages/playables-e2e`   | Fake SDK, Playwright fixtures, cấu hình và bộ Playables contract E2E dùng chung              |
| `packages/readiness-check` | CLI `playables-check`: kiểm bản build theo yêu cầu chứng nhận Playables                      |
| `templates/game-shell`     | Vỏ tối giản Phaser 4 + TypeScript + Vite, kèm wrapper contract mỏng                          |
| `games/`                   | Các game do factory làm, mỗi game một thư mục                                                |
| `tools/factory`            | CLI `pnpm factory`                                                                           |
| `bots/`, `skills/`         | Charter và quy trình cho đội bot                                                             |
| `docs/`                    | Tài liệu sản phẩm, kỹ thuật, vận hành                                                        |
