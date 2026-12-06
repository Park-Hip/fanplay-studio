# ADR-002: Vỏ game tối giản `game-shell` và contract E2E một nguồn

- **Trạng thái:** Accepted (người vận hành chốt 06/12/2026)
- **Ngày:** 06/12/2026
- **Phạm vi:** `templates/`, `packages/playables-kit/`, gói mới `packages/playables-e2e/`, lệnh `new` và kiểm contract trong `tools/factory/`, `games/<slug>/`
- **Liên quan:** [ADR-001](adr-001-monorepo-phaser-playables-kit.md) · [ADR-003](adr-003-build-once-and-evidence-review.md) · [ADR-004](adr-004-split-pr-policy-and-native-merge-gate.md) · [ADR-009](adr-009-issue-size-and-file-line-limit.md) · [Phân tích v0.2, D7](../../factory/versions/v0.2/analysis.md#d7-template-game-shell-contract-e2e-và-nhịp-chia-issue-adr-002-adr-009)

## Bối cảnh

`pnpm factory new` sao chép cả `templates/game-phaser/`, một game hoàn chỉnh, kèm 5 file contract phải khớp từng byte với template.
Lần chạy v0.2 cho thấy 3 ma sát:

- Issue đầu tiên của mỗi game phải xóa gameplay mẫu và khai báo `--replaced-test` để qua cổng chống làm yếu test.
- Contract test kiểm cứng trường của game arcade (`bestScore`, `roundSeconds`), nên game puzzle phải giữ trường giả.
- Sửa một lỗi trong fixtures, như `game.evidence()` không ghi file ảnh, phải đồng bộ lại vào từng game bằng `sync-contract`, nên chi phí tăng theo số game.

## Phương án đã cân nhắc

- **A. Vỏ không có gameplay và contract trong package dùng chung.**
  Được chọn, với vị trí test hooks và cách gọi tên theo phản biện ở mục Quyết định.
- **B. Giữ template hiện tại, chỉ bỏ `bestScore`/`roundSeconds` khỏi contract.**
  Không giải quyết việc phá dỡ ở issue đầu và chi phí đồng bộ theo số game.
- **C. Vỏ nền tảng cộng bộ khung theo thể loại có test** (ví dụ `grid-puzzle` rút từ `color-slide`, `tap-reflex` rút từ `tap-dot`).
  Không chọn: người vận hành giữ vỏ không có gameplay mẫu.

## Quyết định

1. **`templates/game-shell/` thay cho `templates/game-phaser/`** cho mọi game tạo mới.
   - Vỏ chỉ chứa hạ tầng Playables: `index.html`, `vite.config.ts`, `src/kit.ts`, `src/playables-bridge.ts`, màn loading gọi `firstFrameReady()` rồi `gameReady()`, khung `i18n` `en`/`vi`, `BRIEF.md` theo mẫu hiện hành và một scene trống.
   - Vỏ không có gameplay mẫu và không có test gameplay mẫu.
   - `games/tap-dot/` và `games/color-slide/` là mẫu tham chiếu chỉ đọc; không game nào được tạo bằng cách sao chép chúng.
2. **Test hooks nằm trong `@fanplay/playables-kit` dưới một subpath riêng.**
   Đây là mã chạy trong bundle game, và ESLint cấm game import gói tooling.
3. **Gói mới `@fanplay/playables-e2e` chứa phần kiểm thử dùng chung:**
   - Fake SDK và fixtures.
     `game.evidence()` ghi PNG qua `testInfo.outputPath()` rồi đính kèm bằng `{ path }`, và có thêm `game.drag()` cho game kéo thả.
   - `createPlayablesConfig()`, trong đó `webServer` chỉ chạy `vite preview` trên `dist/` có sẵn, không build lại.
   - Contract nền tảng Playables: thứ tự `firstFrameReady` rồi `gameReady`, không request mạng ngoài, `onPause`/`onResume` dừng và chạy lại vòng lặp, âm thanh theo `audio.isEnabled`, đổi ngôn ngữ `en`/`vi`, save round-trip có version qua một hook do game cung cấp, và không lỗi console trên 3 tỉ lệ màn hình.
   - Monkey test có seed theo [ADR-003](adr-003-build-once-and-evidence-review.md).
   - Contract không kiểm tên trường của game; trường đặc thù thể loại do từng game khai báo trong debug state của mình.
4. **Mỗi game chỉ còn wrapper mỏng** (`e2e/contract.spec.ts`, `playwright.config.ts`) gọi vào package.
   `pr-policy` ([ADR-004](adr-004-split-pr-policy-and-native-merge-gate.md)) cấm PR game sửa các wrapper này và cấm sửa file ngoài `games/<slug>/`.
   Kiểm wrapper trong `pr-policy` thay cho `sync-contract` và `check-contracts`.
5. **Gọi đúng là "một nguồn duy nhất", không phải "có version".**
   Trong workspace, `workspace:*` luôn trỏ bản mới nhất.
   Bảo vệ thật là CI chạy E2E của mọi game khi có file ngoài `games/<slug>/` đổi, điều `ci-scope` đã làm.
6. **Migrate `tap-dot` và `color-slide` ngay trong PR giới thiệu package,** rồi xóa `templates/game-phaser/`, `sync-contract`, `check-contracts` và danh sách 5 file contract.
   Luật cứng 3 trong `AGENTS.md` đổi theo: không sửa wrapper contract trong game.

## Lý do

- Bỏ việc phá dỡ ở issue đầu, bỏ trường giả ở game không phải arcade, và sửa fixtures ở một chỗ cho mọi game.
- Builder vẫn không sửa được contract: package nằm ngoài phạm vi PR game, còn wrapper bị `pr-policy` khóa.
- Đặt test hooks trong kit giữ đúng ranh giới lint giữa mã game và tooling.

## Đánh đổi

- Một lỗi trong package dùng chung làm mọi game fail cùng lúc; bù bằng test riêng của package và CI chạy E2E mọi game khi package đổi.
- Vỏ không có ví dụ gameplay; Builder tham chiếu hai game cũ ở chế độ chỉ đọc.
- Save round-trip tổng quát cần mỗi game cung cấp một hook nhỏ.

## Kiểm chứng

1. `pnpm factory new smoke-shell --title "Smoke Shell"` tạo game không có gameplay mẫu, và `verify` PASS trên 3 tỉ lệ màn hình ngay từ commit đầu.
2. `game.evidence("smoke")` tạo PNG trong `test-results/` và có trong HTML report.
3. Một game không có `bestScore`/`roundSeconds` qua trọn contract.
4. PR game sửa wrapper contract hoặc sửa `packages/playables-e2e/` bị `pr-policy` chặn.
5. `tap-dot` và `color-slide` qua CI sau khi migrate.

## Điều kiện xem lại

- Một thể loại mới (ví dụ game nhịp nhạc cần đồng hồ Web Audio) không kiểm được bằng fixtures và đồng hồ tất định hiện có.
- Issue đầu của game trên vỏ mới tốn nhiều lượt hơn rõ rệt vì thiếu ví dụ bố cục; khi đó xét lại phương án C bằng một ADR mới.
