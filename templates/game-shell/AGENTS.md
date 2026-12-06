# Game: hướng dẫn cho agent

Đây là một game Playables, tự chứa trong thư mục này, khởi tạo từ vỏ tối giản `templates/game-shell/`.
Luật chung của repo ở `AGENTS.md` gốc; yêu cầu của game (ý tưởng, tiêu chí nghiệm thu, giấy phép) nằm trong `BRIEF.md`.
Vỏ không có gameplay mẫu; khi cần xem ví dụ tham chiếu chỉ đọc, xem `games/tap-dot/` (arcade chạm theo thời gian) hoặc `games/color-slide/` (puzzle trượt theo màn).

## Cấu trúc

| File                                           | Trách nhiệm                                                                     |
| ---------------------------------------------- | ------------------------------------------------------------------------------- |
| `src/main.ts`                                  | Tạo `Phaser.Game`, nối với Playables, co giãn theo màn hình                     |
| `src/kit.ts`                                   | Cấu hình Playables Kit: kiểu dữ liệu lưu `SaveData`, `SAVE_VERSION`, ngôn ngữ   |
| `src/i18n.ts`                                  | Mọi chuỗi hiển thị, tiếng Anh và tiếng Việt                                     |
| `src/scenes/boot-scene.ts`                     | Màn loading trung tính ngôn ngữ, gọi `firstFrameReady()`, đọc save và ngôn ngữ  |
| `src/scenes/play-scene.ts`                     | Scene chính của game, gọi `gameReady()`, công bố debug state và hook save       |
| `src/playables-bridge.ts`, `src/viewport.ts`   | Hạ tầng: tạm dừng, âm thanh, độ phân giải vật lý. Hiếm khi cần sửa              |
| `e2e/gameplay.spec.ts`                         | Tiêu chí nghiệm thu của game, viết thành test (import `@fanplay/playables-e2e`) |
| `e2e/contract.spec.ts`, `playwright.config.ts` | Wrapper mỏng gọi `@fanplay/playables-e2e`. Khóa bởi `pr-policy`, không sửa      |

## Vòng làm việc

1. Đọc `BRIEF.md`.
   Nếu thiếu tiêu chí nghiệm thu hay giấy phép asset, dừng lại và báo `BLOCKED:`.
2. Viết hoặc mở rộng `e2e/gameplay.spec.ts` (import `{ expect, test }` từ `@fanplay/playables-e2e`) theo tiêu chí nghiệm thu trước khi viết logic.
3. `pnpm dev` để chơi thử; xem ở cả khung dọc, ngang và vuông.
4. `pnpm factory verify <slug>` từ thư mục gốc cho đến khi PASS.
5. Mở ảnh trong `test-results/` ở cả 3 khung (`phone-portrait`, `desktop-landscape`, `square`): chữ bị cắt, lệch tâm, chồng lên nhau, mất dấu tiếng Việt đều là lỗi.
6. Commit, sinh thân PR bằng `pnpm factory pr-body`, rồi bàn giao theo mẫu trong `AGENTS.md` gốc.

## Trạng thái cho test và hook save

Import `publishDebugState`, `registerSaveRoundTrip`, `e2eNumber`, `e2eBoolean`, `e2eString` từ `@fanplay/playables-kit/test-hooks`.

- Phần contract (`frame`, `paused`, `muted`, `language`) giữ nguyên.
- Phần `game` là của riêng game: đưa vào những trường mà `e2e/gameplay.spec.ts` cần đọc (ví dụ `phase`, điểm, bàn cờ, tọa độ mục tiêu theo CSS pixel).
- Đăng ký hook `save` (`read` và `writeSample`) để bộ contract dùng chung kiểm tra vòng đời lưu và khôi phục có version mà không phụ thuộc tên trường riêng của game.
- Không bao giờ dùng trạng thái debug để điều khiển game; nó chỉ để đọc.

## Lưu game

Đổi cấu trúc `SaveData` đã phát hành thì tăng `SAVE_VERSION` và viết `migrate` để đọc được dữ liệu cũ.
Chỉ lưu khi người chơi có tiến triển (hết ván, qua màn, mở khóa), không lưu lúc mới mở game và không lưu mỗi frame.

## Assets & hiển thị

- Mọi asset nằm trong `public/` hoặc được import từ `src/`, đóng gói cùng game; không tải từ mạng.
- Tên file chỉ dùng `A-Z a-z 0-9 _ . -`; mỗi file nên dưới 512 KiB; ghi nguồn và giấy phép vào bảng `## Assets` trong `BRIEF.md`.
- Mọi kích thước tính theo `width`/`height` hiện tại của `this.scale`; không dùng số pixel cố định; chữ phải đọc rõ ở cả `en` và `vi`.
