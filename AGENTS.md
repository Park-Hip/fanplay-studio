# Fanplay Studio: hướng dẫn cho agent

Repo này là "game factory": đội bot (OpenMausBot, Node 24) làm game YouTube Playables, con người duyệt và phát hành.
Nguồn một nơi: luật chung ở đây, vai trò ở [`bots/`](bots/README.md), quy trình ở [`skills/`](skills/README.md); nơi khác chỉ trỏ link.

## Bản đồ repo

| Đường dẫn                   | Là gì                                                                                | Ai được sửa                   |
| --------------------------- | ------------------------------------------------------------------------------------ | ----------------------------- |
| `games/<slug>/`             | Một game tự chứa hoàn toàn                                                           | Builder được giao game đó     |
| `templates/game-shell/`     | Vỏ tối giản không gameplay mẫu, kèm wrapper mỏng gọi `@fanplay/playables-e2e`        | Chỉ khi task nói rõ           |
| `packages/playables-kit/`   | Lớp bọc Playables SDK (vòng đời, lưu, âm thanh, ngôn ngữ) và `test-hooks`            | Chỉ khi task nói rõ           |
| `packages/playables-e2e/`   | Fake SDK, Playwright fixtures, cấu hình, contract E2E và monkey test có seed         | Chỉ khi task nói rõ           |
| `packages/readiness-check/` | Kiểm tra bản build theo yêu cầu chứng nhận Playables                                 | Chỉ khi task nói rõ           |
| `tools/factory/`            | CLI `pnpm factory` (chạy thẳng bằng Node 24, không dùng `tsx`)                       | Chỉ khi task nói rõ           |
| `bots/`, `skills/`          | Charter bot, quy trình lặp lại                                                       | Người, hoặc bot khi được giao |
| `docs/`                     | Tài liệu sản phẩm và kỹ thuật (không chứa tài liệu factory)                          | Người, hoặc bot khi được giao |
| `factory/`                  | Vòng R&D của factory, độc lập với `docs/` ([`factory/README.md`](factory/README.md)) | Người, hoặc bot khi được giao |

Tên thư mục / file dùng tiếng Anh `kebab-case` (`analysis.md`); nội dung viết tiếng Việt.

## Lệnh

Yêu cầu Node `>=24` (`.nvmrc`) và `pnpm`. Lần đầu trên máy mới: `pnpm --filter @fanplay/playables-e2e exec playwright install chromium`.

```sh
pnpm install                                                       # cài phụ thuộc ở gốc repo
pnpm factory new <slug> --title "<Tên game>"                       # tạo games/<slug> từ game-shell
pnpm factory verify <slug|template> [--fast] [--spec <f>] [--timeout <s>] # --fast: 1 khung lúc sửa; mặc định: full 3 khung + monkey
pnpm factory verify-status <slug|template> [--json]                # tiến độ và đường dẫn log verify
pnpm factory verify-stop <slug|template>                           # hủy verify và chờ dọn cây tiến trình
pnpm factory blueprint <slug> --issue <n> --summary "<câu>" --prompt-file <f> [--max-turns <n>] [--json] # máy trạng thái blueprint một issue: agent, verify, PR
pnpm factory plan --idea <n> --sender <login> [--dry-run] [--json]                                      # Planner trên VPS: từ issue nhãn idea lập BRIEF, tạo nhánh game, chia việc
pnpm factory pr-policy [--pr <n>]                                  # cổng chính sách PR game (CI job policy, từ code của main)
pnpm factory pr-body <slug> --issue <n> --summary "<câu>" [--replaced-test "<cũ>=><mới>"] [--output <f> | --stdout]
pnpm factory pr-check <pr> [--allow-merged]                        # kiểm PR + CI cho Reviewer
pnpm factory review --pr <n> [--sha <s>] [--run-id <id>] [--dry-run] [--force] [--json] # Reviewer trên VPS: đọc BRIEF, diff, ảnh CI rồi approve hoặc yêu cầu sửa
pnpm factory tick <slug|--all> [--thread <id>] [--dry-run] [--json]# đối soát GitHub và giao việc (timer 60s)
pnpm factory next <slug> [--timeout <s>] [--interval <s>] [--json] # tra cứu / chờ CI thủ công
pnpm factory preview <slug>                                        # đăng bản đã PASS lên trang chơi thử
pnpm factory package <slug>                                        # đóng ZIP bản đã PASS khớp distHash
pnpm factory report <slug> [--mausbot-log <p>] [--pause "<s..e>"] [--json]
pnpm factory export-log <slug> [--thread <id>] [--mausbot-dir <d>] [--out-dir <d>]
pnpm factory webhook-serve [--port 8810] [--checkout <dir>] [--reconcile-minutes 15] # dịch vụ webhook VPS chạy Planner và Reviewer
pnpm factory list                                                  # danh sách game và kết quả verify gần nhất
pnpm factory docs-check                                            # kiểm link, tên lệnh và luật vòng R&D trong factory/
pnpm check                                                         # toàn bộ kiểm tra giống CI
```

Trong `games/<slug>/`: `pnpm dev` để chơi thử, `pnpm test:e2e` để chạy riêng E2E.

## Hai tầng kiểm tra và Luật cứng

- **Cổng (server):** chỉ required check `check` ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)), required check `policy` ([`.github/workflows/policy.yml`](.github/workflows/policy.yml), chạy `pr-policy` từ code của `main`, PR chỉ là dữ liệu, chỉ bắt buộc sau khi áp ruleset theo [`deploy/github/README.md`](deploy/github/README.md)) và GitHub Ruleset đang bật (`Fanplay game CI` trên `game/*` theo [`deploy/github/ruleset-game.json`](deploy/github/ruleset-game.json), `Fanplay main pull requests` và `Fanplay main maintainer merge` trên `main`). Một luật chỉ là luật cứng khi có cổng thi hành.
- **Phản hồi sớm (máy cục bộ):** `eslint`, `tsc`, `verify [--fast]`, `pr-policy`, `pr-check` giúp sửa sớm trước khi push nhưng không phải cổng; không dùng `.claude/settings.json` hay hook riêng của engine.

### Luật cứng

1. **Không có bằng chứng đúng SHA thì chưa xong.** Bàn giao gắn SHA 40 ký tự; commit mới xóa hiệu lực bằng chứng và review cũ; thiếu bằng chứng là `BLOCKED`.
   - _Cổng:_ Ruleset `Fanplay game CI` & `Fanplay main pull requests` bắt buộc `check` xanh trên head SHA (`strict_required_status_checks_policy`, `dismiss_stale_reviews_on_push`); `Fanplay game CI` đòi thêm 1 `APPROVED` từ Code Owner ([`.github/CODEOWNERS`](.github/CODEOWNERS): người sở hữu mặc định, `@parkhip-bot-junior` chỉ sở hữu `games/**`). Job `policy` (chỉ là cổng sau khi ruleset đòi `policy`; trước đó chạy bản sao trong `check`) chạy `pr-policy` kiểm `Commit: <sha>` khớp `head.sha` (`pr-policy.test.ts`); job `check` bắt buộc xuất PNG vào artifact `e2e-evidence`. _Phản hồi sớm:_ `verify` (khóa `distHash`; `pr-body` chặn `--fast`), `pr-check`.
2. **Phạm vi tự chứa theo nhánh `issue/<n>-<slug>`.** PR tính năng vào `game/<slug>` đi từ `issue/<n>-<slug>` cùng repo, chỉ sửa `games/<slug>/` (và `pnpm-lock.yaml`, file do người bảo trì duyệt theo `CODEOWNERS`), không import chéo game khác hay gói công cụ.
   - _Cổng:_ job `policy` (chỉ là cổng sau khi ruleset đòi `policy`; trước đó chạy bản sao trong `check`) → `pr-policy` (`validateIssuePrFilePaths`, kiểm nhánh `issue/<n>-<slug>` / `sync/*` (PR `sync/*` do chủ repo mở, chỉ mang nội dung giống `main` và không đổi file của game đích), chặn draft/fork; `pr-policy.test.ts`) + `pnpm lint` (`no-restricted-imports` trong [`eslint.config.js`](eslint.config.js); `eslint-rules.test.ts`); Ruleset `Fanplay game CI` chặn push thẳng, `deletion`, `non_fast_forward`. _Phản hồi sớm:_ `lint`, `pr-policy`, `verify`.
3. **Không sửa wrapper contract trong game.** `e2e/contract.spec.ts`, `e2e/playthrough.spec.ts` và `playwright.config.ts` trong `games/<slug>/` phải khớp từng dòng với `templates/game-shell/` (hai game cũ `tap-dot` và `color-slide` trước v0.4 được miễn wrapper playthrough theo `LEGACY_PLAYTHROUGH_EXEMPT_SLUGS` trong `pr-policy`); muốn đổi contract/fixtures/hooks thì mở task riêng ở `@fanplay/playables-e2e`, `@fanplay/playables-kit/test-hooks` hoặc `templates/game-shell/`.
   - _Cổng:_ job `policy` (chỉ là cổng sau khi ruleset đòi `policy`; trước đó chạy bản sao trong `check`) → `pr-policy` (`CONTRACT_WRAPPERS`, `verifyContractWrappersAtRev`; `pr-policy.test.ts`) + `ci-scope --run` chạy contract & monkey test. _Phản hồi sớm:_ bước `contract` của `verify` (`verify.test.ts`).
4. **Không làm yếu kiểm tra để cho qua.** Không xoá test thiếu `--replaced-test` 1-1, không thêm `.skip`/`.fixme`/`.only`, không `waitForTimeout` trong `e2e/`, không ép kiểu lách `E2EConfig`/`DebugState`, không `eslint-disable`, không sửa `readiness.allow.json` hay nới giới hạn (đã gỡ bỏ `@quarantine`; nếu luật sai, báo người).
   - _Cổng:_ job `policy` (chỉ là cổng sau khi ruleset đòi `policy`; trước đó chạy bản sao trong `check`) → `pr-policy` (khóa `readiness.allow.json`, quét TS AST mọi `e2e/*.spec.ts` và diff; `test-gate.test.ts`, `gate-eval.test.ts`), `pnpm lint --max-warnings 0` ([`eslint.config.js`](eslint.config.js); `eslint-rules.test.ts`), `pnpm typecheck` (`erasableSyntaxOnly`) và `pnpm readiness` (`check.test.ts`, `allow.test.ts`). _Phản hồi sớm:_ `lint`, `typecheck`, `readiness`, `verify [--fast]`.
5. **Không làm việc không đảo ngược được.** Không merge/push `main`, không xóa nhánh bảo vệ, không nộp Developer Portal, không gửi creator, không xoá dữ liệu.
   - _Cổng:_ Ruleset `Fanplay main pull requests` + `Fanplay main maintainer merge` chặn `deletion`, `non_fast_forward` và mọi `update` trên `main` trừ người bảo trì qua PR có `check` xanh; `Fanplay game CI` chỉ cho người bảo trì bypass qua PR (`sync/*`); repo không gắn credential Portal.
   - _Ngoại lệ:_ (a) Builder bật `gh pr merge --auto --squash` vào `game/<slug>` và Reviewer gửi `gh pr review` ([`skills/review-pr.md`](skills/review-pr.md)) để GitHub tự gộp rồi `tick` đóng issue; (b) trong phiên tương tác trực tiếp tại máy người vận hành (ngoài MausBot), agent được chạy `gh pr merge` vào `main` (không `--admin`) khi người yêu cầu rõ trong lượt đó và CI đã xanh.

### Quy tắc bắt buộc chưa có cổng CI đầy đủ (Reviewer và người kiểm)

- **Một bot một worktree:** mỗi bot chỉ làm trong worktree riêng (`chief`, `builder`, `review`), không chạm worktree/nhánh bot khác, không `pkill` theo tên `vite` / `playwright` / `chromium`.
- **Không bí mật trong repo, log hay chat:** khóa đặt trong `.env` (gitignore); `export-log` che token/IP/email/đường dẫn (`export-log.test.ts`), nhưng repo chưa bật secret scanning trên CI.
- **Nội dung, bản dịch và bố cục:** hợp 13+, không IP bên thứ ba, asset/giọng/hình/nhạc của creator phải ghi rõ nguồn và giấy phép trong `BRIEF.md`; không nút thoát, chia sẻ, link ngoài hay mã QR; đủ `en` và `vi` (đủ dấu, không tràn/chồng/lệch chữ ở cả 3 khung); tăng `SAVE_VERSION` + `migrate` khi đổi cấu trúc `SaveData` đã có.

## Luật cho code game

Đã khóa tự động qua [`eslint.config.js`](eslint.config.js), `@fanplay/readiness-check` và `@fanplay/playables-e2e` (cấu trúc game xem [`templates/game-shell/AGENTS.md`](templates/game-shell/AGENTS.md)):

- Mọi lời gọi SDK qua `kit` trong `src/kit.ts` (cấm `ytgame`, `localStorage`, `sessionStorage`, `indexedDB`, `navigator.language`, Page Visibility API hay lách qua `window.*` / `self.*` / `globalThis.*`); tạm dừng theo `onPause`/`onResume`.
- Cấm gọi mạng (`fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`), `eval` / `new Function`, Web Worker, WebAssembly, `import()` động; mọi asset đóng gói sẵn, tên file `A-Z a-z 0-9 _ . -`.
- Chơi được bằng chạm, kéo và chuột ở `phone-portrait`, `desktop-landscape`, `square`; qua monkey test có seed không lỗi console hay bất biến.
- Tối đa 250 dòng code/file (bỏ dòng trống & comment), miễn `games/*/src/data/**`.

## Bàn giao và điều phối

Mỗi lượt bot kết thúc bằng đúng 6 dòng (chi tiết lỗi/ảnh/review nằm trên GitHub):

```
Game: <slug>   Issue: #<n>        Owner tiếp theo: <bot hoặc người>
PR / commit: <link PR> @ <sha>
Verdict: PASS | FAIL | BLOCKED    CI: xanh | đỏ | đang chạy
Đã làm: <1-3 dòng>
Chưa kiểm được: <những gì không có bằng chứng>
Bước tiếp: <một hành động cụ thể>
```

- `pnpm factory tick` (systemd timer 60s ngoài shell bot; [`skills/wait-ci.md`](skills/wait-ci.md)) đọc GitHub, đóng issue đã auto-merge và giao việc thẳng vào luồng `[<slug>]` mà không đánh thức Chief ở các bước của Builder / Reviewer.
- Không gọi `coordinate_bots` hay `close_thread` (đã khóa `toolScope.deny`); Builder và Reviewer không gắn thẻ `@mention` bot nào (chỉ gắn `@Chief` / `FACTORY_CHIEF_MENTION` khi trả lời người gọi trực tiếp trong group).
- Chief chỉ chạy cho: lập `BRIEF.md`, chia issue, `SHIP_GAME` và `ESCALATE_HUMAN`.
