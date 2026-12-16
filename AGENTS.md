# Fanplay Studio: hướng dẫn cho agent

Repo R&D: biến một ý tưởng thành game YouTube Playables chơi thử được, bằng một pipeline học kiến trúc từ [Tencent Game-Creation-Agents](https://github.com/Tencent/Game-Creation-Agents) (GCA).
Con người đưa ý tưởng, chơi thử và merge; mọi bước giữa do pipeline và ba subagent làm.
Kiến trúc đầy đủ: [`docs/pipeline.md`](docs/pipeline.md).

Đề xuất sản phẩm ở [`docs/product.md`](docs/product.md) chỉ là bối cảnh, không dùng để quyết định việc trong repo.

## Bản đồ repo

| Đường dẫn                       | Là gì                                                                             |
| ------------------------------- | --------------------------------------------------------------------------------- |
| `packages/pipeline/`            | Bộ điều phối: máy trạng thái, gate, verify, ràng buộc bằng chứng, giao kết quả    |
| `.opencode/agents/`             | `design-agent`, `implement-agent` chạy bằng OpenCode, kèm quyền của từng agent    |
| `.opencode/references/`         | Tài liệu các agent đọc: mẫu GDD, schema spec, luật Playables, rubric critic       |
| `.claude/agents/`               | `critic-agent` chạy bằng Claude Code (thuê bao Claude)                            |
| `.claude/skills/game-pipeline/` | Skill để người vận hành chạy và điều tra pipeline từ Claude Code                  |
| `fanplay.config.json`           | Giới hạn và ngưỡng của pipeline (số vòng sửa, thời gian, điểm critic)             |
| `packages/playables-kit/`       | Lớp bọc Playables SDK (vòng đời, lưu, âm thanh, ngôn ngữ) và `test-hooks`         |
| `packages/playables-e2e/`       | Fake SDK, Playwright fixtures, contract nền tảng, playthrough, monkey test        |
| `packages/readiness-check/`     | Kiểm bản build theo yêu cầu chứng nhận Playables                                  |
| `templates/game/`               | Template mọi game bắt đầu từ đó; hướng dẫn code game ở `templates/game/AGENTS.md` |
| `games/<slug>/`                 | Một game tự chứa do pipeline làm ra                                               |
| `docs/`                         | Tài liệu sản phẩm và kỹ thuật                                                     |

Tên thư mục và file dùng tiếng Anh `kebab-case`; nội dung tài liệu viết tiếng Việt.

## Lệnh

Cần Node `>=24` (`.nvmrc`) và `pnpm`. Lần đầu: `pnpm install` rồi `pnpm --filter @fanplay/playables-e2e exec playwright install chromium`.

```sh
pnpm fanplay run --idea-file idea.md [--slug <s>]  # một lượt trọn tại máy, không push
pnpm fanplay verify <slug>                         # kiểm, build, chơi game ở 3 khung; in độ phủ tiêu chí
pnpm fanplay new <slug> --idea-file idea.md        # chỉ dựng games/<slug> từ template
pnpm fanplay preflight                             # chứng minh model của mọi agent trả lời được
pnpm check                                         # toàn bộ kiểm tra giống CI
```

Trên GitHub, issue gắn nhãn `idea` (MausBot mở) chạy workflow [`Idea`](.github/workflows/idea.yml): một lượt, một PR vào `main`, một bản chơi thử, một comment.

## Luật cứng và cổng thi hành

Một luật chỉ là luật cứng khi có cổng thi hành nó.

1. **Không có bằng chứng đúng bản build thì chưa xong.**
   Báo cáo verify và phiếu critic gắn `buildDigest` (hash nguồn và `dist/`); critic chỉ được trích ảnh của đúng lượt verify; bản chơi thử chỉ được đăng khi digest khớp.
   _Cổng:_ `packages/pipeline` (`critic.ts`, `deliver.ts`); merge vào `main` cần check `check` xanh trên đúng commit.
2. **Mỗi artifact một người ghi.**
   design-agent ghi `GAME_DESIGN.md` và `design/`; implement-agent ghi `src/`, `e2e/` và phần `public/` ngoài `public/generated/`; critic chỉ ghi báo cáo; pipeline ghi `art/`, `public/generated/` và phần còn lại.
   _Cổng:_ `permissions` của agent OpenCode và `CLAUDE_PERMISSIONS` (`runtimes.ts`) của agent Claude Code chặn ghi, đọc và lệnh shell ngoài phạm vi ngay lúc chạy; `ownership.ts` chụp trạng thái trước mỗi agent và hoàn tác mọi chỗ ghi ngoài phạm vi, kể cả ngoài thư mục game.
3. **File khóa của game giống hệt template.**
   Wrapper contract, playthrough, cấu hình build và test, bridge Playables (`LOCKED_FILES` trong `ownership.ts`).
   _Cổng:_ bước `locked-files` của verify và `locked.test.ts` trong CI.
4. **Không làm yếu kiểm tra để cho qua.**
   Không xóa hay `.skip` test, không `waitForTimeout`, không ép kiểu `E2EConfig` / `DebugState`, không `eslint-disable`, không sửa `readiness.allow.json`.
   _Cổng:_ `eslint.config.js` (`--max-warnings 0`), file khóa, readiness, và tiêu chí thiếu bằng chứng luôn tính là `chưa kiểm`.
5. **Không làm việc không đảo ngược được.**
   Không push hay merge `main`, không nộp Developer Portal, không xóa dữ liệu. Agent không bao giờ nhận token GitHub.
   _Cổng:_ ruleset `main` trên GitHub; `agentEnv()` trong `agents.ts` chỉ chuyển credential của model.

## Khi sửa repo

- Code và test là tài liệu chính mô tả hành vi, schema và hợp đồng của hệ thống.
  Dùng tên rõ nghĩa, kiểu dữ liệu và test để diễn đạt ý định; không thêm hoặc giữ comment giải thích trong code.
  Giữ nguyên thông báo bản quyền, giấy phép và chỉ thị công cụ có tác dụng thực thi; không sửa file sinh tự động hoặc mã bên thứ ba để xóa comment.
- Không tạo tài liệu GCA mô tả lại code, schema hoặc tiến độ triển khai.
  Theo dõi công việc và bằng chứng trên GitHub Issues hoặc PR; chỉ giữ hướng dẫn vận hành cần thiết, glossary và ADR giải thích quyết định đủ điều kiện.
- Sửa pipeline: viết test cho gate hoặc luồng mới (`packages/pipeline/src/*.test.ts`), rồi chạy một lượt thật (`workflow_dispatch` với `--ref` của nhánh) trước khi merge; lỗi thường nằm ở chỗ code gặp môi trường thật.
- Sửa agent: prompt ở `.opencode/agents/*.md` hoặc `.claude/agents/*.md` tùy runtime; runtime, model, thời gian và ngưỡng ở `fanplay.config.json`, không nhúng trong prompt.
- Sửa template hay gói Playables: chạy `pnpm check`; mọi game hiện có phải vẫn xanh.
- Không bí mật trong repo, log hay chat; khóa đặt trong biến môi trường hoặc GitHub Secrets.
