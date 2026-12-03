# Game: hướng dẫn cho agent

Đây là một game Playables, tự chứa trong thư mục này.
Luật chung của repo ở `AGENTS.md` gốc; file này nói cách game được tổ chức và cách sửa nó.
Yêu cầu của game (ý tưởng, tiêu chí nghiệm thu, giấy phép) nằm trong `BRIEF.md`.

## Cấu trúc

| File                                             | Trách nhiệm                                                        |
| ------------------------------------------------ | ------------------------------------------------------------------ |
| `src/main.ts`                                    | Tạo `Phaser.Game`, nối với Playables, co giãn theo màn hình        |
| `src/kit.ts`                                     | Cấu hình Playables Kit: kiểu dữ liệu lưu, version, ngôn ngữ hỗ trợ |
| `src/i18n.ts`                                    | Mọi chuỗi hiển thị, tiếng Anh và tiếng Việt                        |
| `src/theme.ts`                                   | Màu, font, và luật chơi dạng số (`RULES`)                          |
| `src/scenes/boot-scene.ts`                       | Màn loading, tải asset, đọc save và ngôn ngữ                       |
| `src/scenes/play-scene.ts`                       | Vòng chơi chính                                                    |
| `src/hud.ts`, `src/background.ts`                | Giao diện chữ và nền, tự bố cục theo kích thước                    |
| `src/playables-bridge.ts`, `src/viewport.ts`     | Hạ tầng: tạm dừng, âm thanh, độ phân giải. Hiếm khi cần sửa        |
| `e2e/gameplay.spec.ts`                           | Tiêu chí nghiệm thu của game, viết thành test. Sửa theo `BRIEF.md` |
| `e2e/contract.spec.ts` và các file contract khác | Chuẩn chung của factory. Không sửa                                 |

## Vòng làm việc

1. Đọc `BRIEF.md`.
   Nếu thiếu tiêu chí nghiệm thu hay giấy phép asset, dừng lại và hỏi.
2. Viết hoặc sửa test trong `e2e/gameplay.spec.ts` theo tiêu chí nghiệm thu trước khi viết logic.
3. `pnpm dev` để chơi thử; xem ở cả khung dọc, ngang và vuông.
4. `pnpm factory verify <slug>` từ thư mục gốc cho đến khi PASS.
5. Mở ảnh trong `test-results/` và tự nhìn: chữ bị cắt, lệch tâm, chồng lên nhau, quá nhỏ trên điện thoại đều là lỗi, kể cả khi test qua.
6. Commit, rồi bàn giao theo mẫu trong `AGENTS.md` gốc.

## Trạng thái cho test

`publishDebugState()` trong `play-scene.ts` công bố trạng thái cho Playwright và bot QA.
Phần contract (`frame`, `paused`, `muted`, `language`) giữ nguyên.
Phần `game` là của riêng game: đưa vào những gì test gameplay cần đọc, ví dụ phase, điểm, vị trí mục tiêu tính bằng CSS pixel.
Không bao giờ dùng trạng thái này để điều khiển game; nó chỉ để đọc.

## Lưu game

Đổi cấu trúc `SaveData` thì tăng `SAVE_VERSION` và viết `migrate` để đọc được dữ liệu cũ.
Người chơi thật có save của bản trước; mất tiến trình là lỗi nghiêm trọng.
Chỉ lưu khi người chơi có tiến triển (hết ván, mở khoá), không lưu mỗi frame.

## Assets

- Mọi asset nằm trong `public/` hoặc được import từ `src/`, đóng gói cùng game.
  Không tải từ mạng.
- Tên file chỉ dùng `A-Z a-z 0-9 _ . -`.
  Mỗi file nên dưới 512 KiB; ảnh dùng WebP hoặc PNG đã nén, âm thanh dùng OGG hoặc MP3 ngắn.
- Ghi nguồn và giấy phép của mỗi asset vào bảng "Assets" trong `BRIEF.md`: tự vẽ, AI sinh (model nào), của creator (giấy phép nào).
- Hình ảnh, giọng nói, nhạc của creator chỉ dùng khi `BRIEF.md` ghi rõ đã có giấy phép.
  Ưu tiên bản cách điệu, không làm giống thật.
- Không dùng nhân vật, nhạc, logo, font của bên thứ ba.

## Hiển thị

- Mọi kích thước tính theo `width`/`height` hiện tại (xem `layout()` trong `hud.ts`); không dùng số pixel cố định.
- Vùng trên cùng (khoảng 18% cạnh ngắn) dành cho điểm và thời gian; không đặt mục tiêu chơi ở đó.
- Chữ phải đọc được trên điện thoại nhỏ ở cả hai ngôn ngữ; tiếng Việt có dấu nên cần nhiều chiều cao hơn.
