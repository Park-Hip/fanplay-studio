# Game Playables: hướng dẫn cho agent

Thư mục này là một game tự chứa, tạo từ `templates/game/`.
Luật chung của repo nằm ở [`../../AGENTS.md`](../../AGENTS.md).
Luật chơi nằm ở `GAME_DESIGN.md` và `design/spec.json`; hai file này do design-agent sở hữu, code game chỉ đọc.

## Ai được sửa gì

| Đường dẫn                                   | Chủ sở hữu      | Ghi chú                                                    |
| ------------------------------------------- | --------------- | ---------------------------------------------------------- |
| `PROMPT.md`                                 | pipeline        | Ý tưởng gốc của người vận hành, giữ nguyên văn             |
| `GAME_DESIGN.md`, `design/**`               | design-agent    | GDD và hợp đồng máy đọc (`spec.json`)                      |
| `src/**`, `e2e/**`, `public/**`             | implement-agent | Trừ file khóa và `public/generated/` do pipeline sở hữu    |
| File khóa (`ownership.ts` › `LOCKED_FILES`) | không ai        | Giống hệt `templates/game`; pipeline hoàn tác mọi thay đổi |
| `.playtest/**`                              | pipeline        | Trạng thái, báo cáo verify, ảnh bằng chứng, log agent      |

File khóa gồm `AGENTS.md`, `CLAUDE.md`, `index.html`, `package.json`, `tsconfig.json`, `vite.config.ts`, `playwright.config.ts`, `readiness.allow.json`, `e2e/contract.spec.ts`, `e2e/playthrough.spec.ts`, `src/playables-bridge.ts` và `src/viewport.ts`.
Không thêm phụ thuộc mới: `package.json` bị khóa.

## Cấu trúc

| File                       | Trách nhiệm                                                            |
| -------------------------- | ---------------------------------------------------------------------- |
| `src/main.ts`              | Khởi tạo `Phaser.Game`, nối Playables, co giãn theo màn hình           |
| `src/kit.ts`               | Playables Kit: kiểu `SaveData`, `SAVE_VERSION`, ngôn ngữ               |
| `src/spec.ts`              | Kiểu TypeScript cho `design/spec.json`; TypeScript kiểm JSON khớp kiểu |
| `src/i18n.ts`              | Chuỗi hiển thị `en` và `vi`; tiêu đề lấy từ `spec.title`               |
| `src/scenes/boot-scene.ts` | Màn tải, gọi `firstFrameReady()`, đọc save và ngôn ngữ                 |
| `src/scenes/play-scene.ts` | Scene chính (bản mẫu là trò chạm ô sáng; thay bằng game thật)          |
| `src/grid-view.ts`         | Lưới ô của bản mẫu; dùng lại hoặc thay                                 |
| `src/visual-assets.ts`     | Đọc manifest tùy chọn, queue PNG bằng Phaser loader, bố cục giữ tỷ lệ  |
| `e2e/gameplay.spec.ts`     | Test của từng tiêu chí `verify: "test"` trong spec                     |
| `e2e/contract.spec.ts`     | Wrapper khóa: hợp đồng nền tảng Playables                              |
| `e2e/playthrough.spec.ts`  | Wrapper khóa: chơi qua màn 1-3 bằng lời giải trong `design/spec.json`  |

## Luật Playables (lint và readiness đã khóa)

- Mọi lời gọi SDK đi qua `kit` trong `src/kit.ts`.
  Cấm `ytgame`, `localStorage`, `sessionStorage`, `indexedDB`, `navigator.language` và Page Visibility API.
- Cấm gọi mạng ra ngoài bản build, `eval`, `new Function`, Worker, WebAssembly và `import()` động.
  PNG đóng gói từ manifest là tài nguyên trong bản build (cùng origin), không phải tài nguyên mạng ngoài.
  Cấm URL `http(s)`, CDN và mọi đường dẫn tuyệt đối tới tài nguyên.
  Phần vẽ còn lại dùng Phaser (hình khối, chữ, màu).
- Tối đa 250 dòng code mỗi file trong `src/` (bỏ dòng trống và comment). Tách file theo trách nhiệm.
- Chơi được bằng chạm và chuột ở ba khung `phone-portrait` (Pixel 7, chạm), `desktop-landscape` (1280x720, chuột) và `square` (800x800, chuột).
  Tính mọi tọa độ, cỡ chữ và nút theo `this.scale.width` / `this.scale.height`, không dùng pixel cố định.
- Đủ chuỗi `en` và `vi`, tiếng Việt có dấu, không tràn hay chồng chữ ở cả ba khung.
- Chỉ lưu qua `kit.save` khi người chơi có tiến triển (qua màn, hết ván), không lưu lúc mở game hay mỗi frame.
  Đổi cấu trúc `SaveData` đã có thì tăng `SAVE_VERSION`.
- Không nút thoát, chia sẻ, link ngoài hay mã QR.

## Tài nguyên hình ảnh từ manifest

- Khi game có `design/visual-plan.json` và `public/generated/manifest.json`, hai file này do design-agent và pipeline sở hữu nên code game chỉ đọc.
- `BootScene` gọi `queueManifestVisualAssets(this.load)` theo mẫu sẵn trong `src/visual-assets.ts`.
- Cách viết tay tương đương là `this.load.image("<id>", "generated/<id>.png")` cho từng id bắt buộc trong manifest.
- Id trong manifest chính là texture key nên khi hiển thị phải dùng đúng id đó, ví dụ `this.add.image(x, y, "<id>")`.
- URL runtime luôn là `generated/<id>.png` tương đối, không có dấu `/` ở đầu và không có máy chủ ngoài.
- URL tương đối giúp game chạy đúng dưới đường dẫn con của Pages vì cấu hình build dùng `base: "./"`.
- Thư mục `art/` chỉ chứa ảnh mẫu tham chiếu nên không bao giờ tải lúc runtime.
- Không tự tạo hay sửa file trong `public/generated/`, kể cả manifest và PNG, vì pipeline sở hữu các file này.
- Khi hiển thị ảnh phải giữ tỷ lệ gốc bằng cách tính kích thước theo `contain-fit` từ kích thước texture và `this.scale.width` / `this.scale.height`.
- Game cũ không có plan và manifest thì glob của manifest rỗng, loader không queue gì và game vẫn vẽ bằng Phaser như trước.
- Không tạo manifest rỗng cho game cũ vì manifest rỗng không đúng schema của hợp đồng hình ảnh.

## Hook kiểm thử

Import từ `@fanplay/playables-kit/test-hooks`; mọi hook trơ khi không chạy dưới Playwright.

- `publishDebugState(state, { game, save, invariants })` trong `create()` của scene chính.
  Giữ các trường `frame`, `paused`, `muted`, `language`; trạng thái riêng của game đặt trong `game` (chỉ để test đọc, không điều khiển logic).
  Nếu game queue tài nguyên manifest thì đặt `visualAssets: [{ id, loaded, visible, width, height }]` trong `game`.
- `registerLevelPlaythrough({ levelCount, currentLevel, status, pointFor, nextLevelPoint })` ngay sau `publishDebugState`.
  `status()` trả `"playing"`, `"won"` hoặc `"lost"` theo trạng thái quan sát được.
  `pointFor(step)` đổi một bước trong `solution` của spec thành tâm điểm cần chạm, tính bằng CSS pixel (chia cho `pixelRatio()`).
  `nextLevelPoint()` trả tâm nút "màn tiếp" khi đã thắng, ngược lại `null`.
  Hai hàm này chỉ tra bố cục, không kiểm luật chơi.
- Đăng ký `save: { read, writeSample }` để contract kiểm lưu và khôi phục có version.
- Khai báo `invariants` nếu có trạng thái không bao giờ được xảy ra (ví dụ kẹt màn); monkey test kiểm chúng sau mỗi bước.

## Test gameplay

- Mỗi tiêu chí `verify: "test"` trong `design/spec.json` cần ít nhất một test trong `e2e/gameplay.spec.ts` có tên bắt đầu bằng mã của nó, ví dụ `[AC1] ...`.
  Pipeline chỉ tính tiêu chí là đạt khi các test đó qua ở cả ba khung hình.
- Mỗi tiêu chí `verify: "visual"` cần một ảnh chụp đúng khoảnh khắc mô tả: gọi `await game.evidence("ac3-...")` trong một test.
  Critic chỉ được dùng ảnh trong danh sách bằng chứng của lượt verify.
- Thao tác qua giao diện thật: `game.tap`, `game.drag`, `game.tapCenter`; đọc trạng thái bằng `game.gameState<T>()`.
  Dùng `await game.advance(ms)` để tua thời gian; cấm `waitForTimeout`, `.skip`, `.only`, ép kiểu `E2EConfig` hay `DebugState`.
- Có thể chuẩn bị trạng thái bằng `game.open({ hooks: { game: { ... } } })` và đọc bằng `e2eNumber` / `e2eBoolean` / `e2eString`, nhưng đường thắng cốt lõi phải đi bằng thao tác thật từ đầu màn.
- Test `manifest PNG assets are loaded and visible in the play scene` trong `e2e/gameplay.spec.ts` kiểm cả debug state của game lẫn `game.sceneTextures()`.
- `game.sceneTextures()` tự duyệt scene đang chạy để liệt kê texture đã tải và ảnh đang hiển thị trong khung camera, nên test không chỉ tin lời khai của game.
- Game cũ không có manifest thì danh sách `visualAssets` rỗng và test trên vẫn qua mà không cần tải PNG nào.
