# Kiến trúc kỹ thuật

> Các quyết định kiến trúc của factory R&D (nền tảng từ `v0.1` và các thay đổi đã chốt cho `v0.3`) nằm tại [factory/decisions/](../../factory/archive/decisions/README.md).
> Factory là dự án R&D riêng, độc lập với các cổng sản phẩm; bản đồ ở [factory/](../../factory/README.md).

## Kiến trúc hệ thống theo đề xuất

![Kiến trúc hệ thống](../assets/system-architecture.jpg)

| Hạng mục           | Đề xuất                                                                                                                                                               | Lý do                                                                                 |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Game runtime       | Phaser hoặc PixiJS, viết bằng TypeScript, đóng gói bằng Vite hoặc esbuild                                                                                             | Có mẫu chính thức cho Playables; JS thuần, không cần WebAssembly; LLM viết tốt        |
| Điều phối agent    | Workflow nhiều agent có trạng thái, chạy nền, có checkpoint                                                                                                           | Một lần build kéo dài, cần tiếp tục được sau lỗi và có bước người duyệt               |
| Model AI           | Model router: Gemini cho hiểu video và ngữ cảnh dài; model code mạnh (Claude, GPT hoặc Gemini) cho Code Agent; model ảnh và nhạc (ví dụ Nano Banana, Lyria) cho asset | Chọn theo chất lượng và chi phí từng bước; không khoá vào một nhà cung cấp            |
| Build sandbox      | Mỗi dự án một container cô lập, không có mạng ngoài khi build                                                                                                         | An toàn khi chạy code do AI sinh; tái hiện đúng môi trường hạn chế mạng của Playables |
| QA                 | Headless Chromium, profile thiết bị, Test Suite Playables, bot chơi thử                                                                                               | Tự động hoá phần lớn checklist chứng nhận                                             |
| Dữ liệu và bảo mật | PostgreSQL, object storage và CDN, vector DB, secrets vault; mã hoá OAuth token; dữ liệu YouTube API tự hết hạn sau 30 ngày                                           | Hạ tầng tiêu chuẩn; đáp ứng YouTube API Developer Policies                            |

## Những gì repo đã có

Giai đoạn này, phần "điều phối agent" là đội bot chạy trên OpenMausBot cùng dịch vụ tất định `pnpm factory tick` (xem [bộ ADR](../../factory/archive/decisions/README.md), [kế hoạch v0.3](../../factory/archive/versions/v0.3/plan.md) và [đội bot](../../bots/README.md)).
Repo là "nhà máy": mọi thứ bot cần để làm ra một game đạt chuẩn, và mọi kiểm tra để biết game đã đạt chưa.
Factory là dự án R&D, độc lập với các cổng Gate 0-2 và tài liệu sản phẩm trong [`docs/product/`](../product/).

```
fanplay-studio/
├── AGENTS.md, CLAUDE.md         Luật chung một nguồn cho mọi agent
├── bots/                        Charter từng bot (Chief, Builder, Reviewer)
├── skills/                      Quy trình lặp lại: new-game, plan-issues, build-issue, wait-ci, review-pr, ship-game, package-game
├── packages/
│   ├── playables-kit/           Lớp bọc YouTube Playables SDK + test-hooks
│   ├── playables-e2e/           Fake SDK, Playwright fixtures, contract E2E và monkey test
│   └── readiness-check/         CLI playables-check: kiểm bản build theo yêu cầu chứng nhận
├── templates/game-shell/        Vỏ game Phaser 4 tối giản mà mọi game mới bắt đầu từ đó
├── games/<slug>/                Mỗi game một thư mục, tự chứa (tap-dot, color-slide...)
├── tools/factory/               CLI pnpm factory: new, verify, pr-policy, pr-body, pr-check, tick, next, package, preview, report, export-log
├── deploy/                      Script cài đặt VPS, systemd timer fanplay-tick và GitHub Ruleset
├── docs/                        Đề xuất sản phẩm và tài liệu kỹ thuật
└── factory/                     Kho tri thức factory R&D: ADR, lịch sử các phiên bản, nghiên cứu thô, runbook
```

### Playables Kit (`packages/playables-kit`)

Một API nhỏ, an toàn cho game, thay cho việc gọi `ytgame` trực tiếp.

- **Vòng đời:** `kit.lifecycle.firstFrameReady()` và `gameReady()` luôn đúng thứ tự, chỉ gọi một lần; `onPause`/`onResume`; save được ghi ngay khi game bị tạm dừng.
- **Lưu game:** `kit.save` bọc dữ liệu trong `{v, d}` có version, gọi `migrate` khi version cũ, từ chối dữ liệu quá 3 MiB, cảnh báo trên 500 KiB, gộp các lần ghi liên tiếp, không cho ghi trước khi đọc.
- **Ngôn ngữ:** `kit.language()` lấy từ `getLanguage()` rồi chọn ngôn ngữ gần nhất game hỗ trợ; bắt buộc có tiếng Anh.
- **Âm thanh:** `kit.audio.subscribe()` báo trạng thái tắt tiếng hiện tại và mọi thay đổi.
- **Khác:** điểm (`sendScore` chỉ nhận số nguyên an toàn), mở video hoặc Playable, log lỗi, quảng cáo.
- **Chạy ngoài YouTube:** `createLocalHost()` giả lập SDK để chạy `pnpm dev`; tham số `?lang=vi` để xem tiếng Việt.

Typings chính thức của SDK được vendor vào `packages/playables-kit/types/ytgame.d.ts`; cách cập nhật ở `types/README.md`.

### Readiness Check (`packages/readiness-check`)

`playables-check dist --strict --allow readiness.allow.json` đọc thư mục build và đối chiếu với yêu cầu chứng nhận.
Lỗi mức MUST làm FAIL; ở chế độ `--strict`, cảnh báo chưa được chấp nhận cũng làm FAIL.
Mỗi ngoại lệ trong file allow cần lý do; ngoại lệ không còn dùng tới bị báo `stale-allow-entry`.
Danh sách luật ở [checklist Playables](playables-checklist.md).

### Template game (`templates/game-phaser`)

Game mẫu "Star Catcher / Hái Sao", viết bằng Phaser 4, TypeScript, Vite.
Mọi game mới là một bản sao của template, nên mọi thứ template làm đúng thì game mới cũng đúng từ ngày đầu:

- Nối Playables: tạm dừng thật sự dừng vòng lặp, âm thanh theo YouTube, không dùng Page Visibility.
- Vẽ đúng độ phân giải màn hình (Phaser 4 không tự xử lý devicePixelRatio), co giãn theo mọi tỉ lệ.
- Màn loading không phụ thuộc ngôn ngữ, gọi `firstFrameReady` ở frame đầu tiên và `gameReady` khi menu chơi được.
- Bộ e2e chạy bản build production ở ba khung: điện thoại dọc (cảm ứng), máy tính ngang, vuông (DPR 2).

### Factory CLI (`tools/factory`)

| Lệnh                                                                      | Làm gì                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm factory new <slug> --title "..."`                                   | Sao chép template sang `games/<slug>` (bỏ build, dependency, bằng chứng cũ), đổi tên package và tiêu đề trong `src/i18n.ts`, tạo `BRIEF.md` và `game.json`, chạy `pnpm install` và format                                              |
| `pnpm factory verify <slug\|template>`                                    | Kiểm format, lint, khớp file contract với template, typecheck, build, readiness, e2e. Ghi `.factory/verify-report.{json,md}` gồm commit, trạng thái chưa commit, hash nguồn/build, log và ảnh. Trả PASS (0), FAIL (1) hoặc BLOCKED (3) |
| `pnpm factory package <slug>`                                             | ZIP đúng bản build đã PASS; từ chối nếu nguồn hay bản build đã đổi sau lần verify                                                                                                                                                      |
| `pnpm factory preview <slug>`                                             | Đăng đúng bản build đã PASS sang thư mục trang chơi thử (`FACTORY_PREVIEW_DIR`) và in link chơi thử                                                                                                                                    |
| `pnpm factory sync-contract <slug>`                                       | Chép file contract mới nhất từ template vào game                                                                                                                                                                                       |
| `pnpm factory check-contracts`                                            | Kiểm tra file contract của mọi game trong `games/` so với template; chạy tự động trong `pnpm check` và CI                                                                                                                              |
| `pnpm factory pr-body <slug> --issue <n> --summary "..." --output <file>` | Sinh nội dung PR đúng mẫu từ kết quả `verify` PASS trên commit hiện tại                                                                                                                                                                |
| `pnpm factory pr-check <pr>`                                              | Kiểm tra metadata PR, nhánh issue, phạm vi file và CI xanh trên đúng SHA cho Reviewer                                                                                                                                                  |
| `pnpm factory merge-pr <pr> [--apply]`                                    | Kiểm tra đủ cổng (mẫu PR, phạm vi, CI xanh, `VERDICT: PASS` của Reviewer trên đúng SHA); với `--apply` thì squash merge vào `game/<slug>` và đóng issue                                                                                |
| `pnpm factory list`                                                       | Danh sách game, trạng thái, verdict gần nhất                                                                                                                                                                                           |

Mỗi lần verify chạy e2e trên một cổng trống riêng và không dùng lại server có sẵn, nên nhiều bot verify nhiều game cùng lúc không lẫn kết quả của nhau.

## File contract

Các file sau giống hệt nhau ở template và mọi game; `verify` FAIL nếu khác:

| File                   | Vì sao là contract                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------ |
| `src/test-hooks.ts`    | Định nghĩa trạng thái test đọc được (`frame`, `paused`, `muted`, `language`, `game`) |
| `e2e/fake-sdk.ts`      | SDK giả hành xử như YouTube, ghi lại mọi lời gọi                                     |
| `e2e/fixtures.ts`      | Chặn mọi request ra ngoài, điều khiển game như người chơi                            |
| `e2e/contract.spec.ts` | Các yêu cầu Playables mọi game phải qua                                              |
| `playwright.config.ts` | Ba khung màn hình, chạy trên bản build production                                    |

Nếu không khoá các file này, một bot muốn "cho qua" có thể sửa chính bài kiểm tra.
Cải tiến contract được làm ở template, rồi `pnpm factory sync-contract <slug>` cho từng game.

## Luật kiến trúc trong CI

Theo cách Lauren Tan làm: luật nằm trong công cụ, không nằm trong lời nhắc.
`eslint.config.js` áp riêng cho code game:

- cấm `ytgame` trực tiếp, `localStorage`, `sessionStorage`, `indexedDB`, `fetch`, `XMLHttpRequest`, `WebSocket`, `eval`, `new Worker`, `new Function`, dynamic `import()`;
- cấm `navigator.language`, `document.hidden`, `visibilitychange`;
- cấm import game khác, ra khỏi thư mục game, hoặc import công cụ test;
- tối đa 250 dòng code mỗi file.

Mỗi thông báo lỗi nói cần làm gì thay thế, để bot tự sửa mà không cần người giải thích.
Khi review gặp cùng một lỗi lần thứ hai, thêm nó thành luật ở đây.

## Lệnh kiểm tra toàn repo

```sh
pnpm check   # format, lint, typecheck, unit test, build, readiness, e2e
```

CI (`.github/workflows/ci.yml`) chạy đúng các bước này cho mọi pull request.
