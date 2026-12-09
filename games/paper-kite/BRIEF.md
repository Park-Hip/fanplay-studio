# Brief: Paper Kite (Diều Giấy)

> Chief điền file này trước khi Builder bắt đầu.
> Builder không tự bịa phần nào còn trống; đăng `BLOCKED:` hỏi lại Chief.
> Mẫu trống: `templates/game-shell/BRIEF.md`.

## Creator và kênh

| Mục         | Nội dung                          |
| ----------- | --------------------------------- |
| Kênh        | Không có (game nội bộ của studio) |
| Channel DNA | Không áp dụng                     |
| Khán giả    | 13+, chủ yếu xem trên điện thoại  |
| Ngôn ngữ    | Tiếng Anh (bắt buộc), tiếng Việt  |

## Ý tưởng

**Logline:** một chạm để diều giấy vọt lên, thả ra thì diều rơi dần; luồn qua khe giữa các dây chuông gió càng nhiều càng tốt.

**Core loop 30 giây:** diều giấy đứng cố định theo chiều ngang, chỉ di chuyển theo chiều dọc.
Mỗi lần chạm/click, diều nhận một xung bay vọt lên; không chạm thì diều rơi dần theo trọng lực.
Các cặp dây chuông gió (một dây treo từ trên xuống, một dây mọc từ dưới lên) trôi từ phải sang trái, chừa một khe ở giữa; vị trí khe ngẫu nhiên nhưng luôn nằm trong tầm với của diều.
Diều đi qua hết một cặp dây thì +1 điểm.
Chạm dây hoặc mép trên/mép dưới màn hình là thua; màn thua hiện điểm ván này, điểm cao nhất và nút chơi lại.
Tốc độ trôi tăng dần theo số điểm để một ván thường kết thúc dưới 30 giây.

**Lưu game:** `bestScore` (điểm cao nhất) lưu qua `kit.save` có version, ghi khi ván kết thúc nếu điểm vượt kỷ lục; gửi điểm bằng `sendScore`.

**Nối với kênh:** không có.

## Tiêu chí nghiệm thu

Mỗi dòng phải thành một test trong `e2e/gameplay.spec.ts` hoặc một mục kiểm tra bằng mắt có ảnh chụp.

| #   | Hành động                                    | Kết quả mong đợi                                                                                                              | Kiểm bằng                                           | Kiểm được thế nào                                                                                                                                                                                      |
| --- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Mở game; đổi sang tiếng Việt                 | Thấy tên game, điểm cao nhất và lời mời chạm để chơi, gọn trong màn hình dọc, ngang và vuông; mọi chuỗi UI có bản EN và VI    | test "shows the menu" + test "vi" + ảnh ở 3 tỉ lệ   | `DebugState.game`: `phase="menu"`, `bestScore`, `language`; chuỗi UI đọc qua `kit.language()`; ngôn ngữ giả lập qua fake SDK có sẵn                                                                    |
| 2   | Chạm/click khi đang chơi, rồi thả không chạm | Mỗi chạm làm diều vọt lên (vận tốc dọc hướng lên); không chạm thì diều rơi dần xuống                                          | test "flaps and falls"                              | `DebugState.game`: `phase="playing"`, `kiteY`, `kiteVy`; `game.advance(ms)` để quan sát rơi; chạm bằng chuột/chạm thật                                                                                 |
| 3   | Điều khiển diều luồn qua khe của một cặp dây | Dây trôi phải sang trái chừa khe giữa; luồn qua mỗi khe +1 điểm; điểm không đổi nếu chưa qua hết dây                          | test "scores a gap"                                 | `DebugState.game`: `score`, `nextGapX`, `nextGapY`, `gapSize`; `e2eNumber("seed", 1)` cho khe tất định, `e2eNumber("gapSize", 180)` nới khe để test; `game.advance(ms)` lái diều bám `nextGapY`        |
| 4   | Chạm dây, hoặc để diều chạm mép trên/dưới    | Ván thua ngay: `phase="over"`, hiện điểm ván này, điểm cao nhất và nút chơi lại; chơi lại đặt `score=0`; ván dài dưới 30 giây | test "dies on obstacle and edge" + test "speeds up" | `phase="over"`, `score`, `bestScore`, `scrollSpeed` (tăng theo `score`, đọc ở `score=0` và `score=5`); `game.advance(ms)` thả diều rơi chạm đáy và để diều đâm vào dây; `e2eNumber("startSpeed", 160)` |
| 5   | Thua với điểm kỷ lục mới, rồi mở lại game    | Điểm cao nhất cập nhật (chỉ khi cao hơn), gửi qua `sendScore`, còn nguyên sau khi mở lại                                      | test "restores progress"                            | `DebugState.game`: `bestScore`, `lastScore`; lưu qua `kit.save` có version; mở lại bằng cách tải lại trang với cùng bộ nhớ giả lập                                                                     |

## Assets

| File                           | Nguồn                                        | Giấy phép |
| ------------------------------ | -------------------------------------------- | --------- |
| Diều giấy, dây chuông gió, nền | Vẽ bằng Phaser Graphics                      | Tự làm    |
| Âm thanh vọt/ghi điểm/thua     | Tổng hợp bằng code lúc chạy (`src/audio.ts`) | Tự làm    |

## Nguồn cảm hứng

Chỉ lấy luật của dòng game một chạm bay qua khe (chạm để bay lên, thả thì rơi, qua khe +1 điểm, chạm vật cản là thua). Tên, nhân vật, hình ảnh, âm thanh, màu sắc và bố cục là của studio; không dùng tên hay hình ảnh của game có sẵn.

## Ngoài phạm vi

- Quảng cáo, bảng xếp hạng, nhiều màn hoặc nhiều nhân vật, huy chương, chế độ khác, nhạc nền, hình ảnh/âm thanh từ nguồn ngoài.
