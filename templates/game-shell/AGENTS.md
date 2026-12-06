# Game: hướng dẫn cho agent

Game tự chứa trong thư mục này, khởi tạo từ vỏ `templates/game-shell/` (không có gameplay mẫu).
Luật chung của repo và code game xem [`../../AGENTS.md`](../../AGENTS.md); quy trình làm issue (**commit trước → full `verify` trên commit cuối → `pr-body` → `push`**) xem [`../../skills/build-issue.md`](../../skills/build-issue.md); yêu cầu riêng của game nằm trong `BRIEF.md`.
Khi cần đọc ví dụ tham chiếu (chỉ đọc): `games/color-slide/` (puzzle trượt theo màn) hoặc `games/tap-dot/` (arcade chạm theo thời gian).

## Cấu trúc

| File                                           | Trách nhiệm                                                                        |
| ---------------------------------------------- | ---------------------------------------------------------------------------------- |
| `src/main.ts`                                  | Khởi tạo `Phaser.Game`, nối Playables và co giãn theo màn hình                     |
| `src/kit.ts`                                   | Cấu hình Playables Kit: kiểu `SaveData`, `SAVE_VERSION`, `migrate`, ngôn ngữ       |
| `src/i18n.ts`                                  | Chuỗi hiển thị tiếng Anh (`en`) và tiếng Việt (`vi`)                               |
| `src/data/`                                    | Dữ liệu tĩnh (màn chơi, bảng cấu hình) — được miễn trần 250 dòng                   |
| `src/scenes/boot-scene.ts`                     | Màn tải trung tính ngôn ngữ, gọi `firstFrameReady()`, đọc save và ngôn ngữ         |
| `src/scenes/play-scene.ts`                     | Scene chính, gọi `gameReady()`, công bố debug state và đăng ký hook save           |
| `src/playables-bridge.ts`, `src/viewport.ts`   | Hạ tầng tạm dừng, âm thanh, độ phân giải vật lý (hiếm khi cần sửa)                 |
| `e2e/gameplay.spec.ts`                         | Test nghiệm thu của game (`import { expect, test } from "@fanplay/playables-e2e"`) |
| `e2e/contract.spec.ts`, `playwright.config.ts` | Wrapper mỏng gọi `@fanplay/playables-e2e` (khóa bởi `pr-policy`, cấm sửa)          |

## Hook kiểm thử, lưu game và bố cục

- Import `publishDebugState`, `registerSaveRoundTrip`, `e2eNumber`, `e2eBoolean`, `e2eString` từ `@fanplay/playables-kit/test-hooks`:
  - Giữ nguyên các trường contract (`frame`, `paused`, `muted`, `language`); đặt trạng thái riêng của game trong `game` (chỉ để đọc cho test, không bao giờ dùng để điều khiển logic game) và khai báo `invariants` / `checkInvariants` nếu cần bắt lỗi soft-lock trong monkey test.
  - Đăng ký `registerSaveRoundTrip({ read, writeSample })` để contract dùng chung kiểm tra lưu và khôi phục có version.
- Chỉ lưu qua `kit.save` khi người chơi có tiến triển (hết ván, qua màn, mở khóa), không lưu lúc mới mở game và không lưu mỗi frame; đổi cấu trúc `SaveData` đã có thì tăng `SAVE_VERSION` và viết `migrate`.
- Tính mọi tọa độ, cỡ chữ và nút bấm theo `this.scale.width` / `this.scale.height` hiện tại, không gắn pixel cố định.
