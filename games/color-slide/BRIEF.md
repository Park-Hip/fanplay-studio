# Brief: Color Slide (Trượt Màu)

> Chief điền file này trước khi Builder bắt đầu.
> Builder không tự bịa phần nào còn trống; hỏi lại Chief.
> Ví dụ đã điền: `templates/game-phaser/BRIEF.md`.

## Creator và kênh

| Mục         | Nội dung                          |
| ----------- | --------------------------------- |
| Kênh        | Không có (game nội bộ của studio) |
| Channel DNA | Không áp dụng                     |
| Khán giả    | 13+, chủ yếu xem trên điện thoại  |
| Ngôn ngữ    | Tiếng Anh (bắt buộc), tiếng Việt  |

## Ý tưởng

**Logline:** trượt các khối màu trên lưới 4x4 để đưa khối chính về ô đích với số bước ít nhất.

**Core loop 30 giây:** lưới 4x4 có một khối chính (đỏ), vài khối màu khác làm vật cản và một ô đích.
Người chơi vuốt/kéo một khối theo 4 hướng; khối trượt tới khi chạm tường hoặc khối khác thì dừng, mỗi lần trượt tính 1 bước.
Khối chính nằm đúng ô đích thì qua màn, hiện số bước và so với kỷ lục.
Có 3 màn cố định, tăng dần độ khó (ít khối → nhiều khối, lời giải ngắn → dài); mỗi màn có lời giải tối ưu (`par`) đã được kiểm.
Có nút "Chơi lại màn" (đặt lại bước về 0).

**Lưu game:** số màn đã qua (`levelsCleared`, 0–3) và số bước tốt nhất của từng màn (`bestMoves` theo màn).

**Nối với kênh:** không có.

## Tiêu chí nghiệm thu

Mỗi dòng phải thành một test trong `e2e/gameplay.spec.ts` hoặc một mục kiểm tra bằng mắt có ảnh chụp.

| #   | Hành động                                              | Kết quả mong đợi                                                                                                   | Kiểm bằng                         | Kiểm được thế nào                                                                                                                                                                                                              |
| --- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Mở game                                                | Thấy tên game, số màn đã qua, nút chơi; tiếng Anh hoặc tiếng Việt theo ngôn ngữ YouTube                            | test "shows the menu" + ảnh       | `DebugState.game`: `phase="menu"`, `levelsCleared`, `language`; chuỗi UI đọc qua `kit.language()`                                                                                                                              |
| 2   | Vào màn, vuốt/kéo một khối theo 4 hướng                | Khối trượt tới khi chạm tường hoặc khối khác rồi dừng; bước +1; vuốt mà khối không dịch được thì không tính bước   | test "slides until blocked"       | `DebugState.game`: `phase="playing"`, `level`, `moves`, `board` (chuỗi 4 dòng ngăn bởi `/`, ví dụ `R.../.AB./.../...`); `e2eNumber("startLevel", 1)` để test vào thẳng màn cần; vuốt bằng chuột/chạm thật, không cần thời gian |
| 3   | Đưa khối chính vào ô đích                              | Qua màn: hiện số bước và par; `levelsCleared` tăng; qua màn 3 thì hiện màn thắng chung cuộc                        | test "clears each level"          | `phase="cleared"`, `moves`, `par`, `levelsCleared`; mỗi màn có chuỗi lời giải `par` bước trong dữ liệu màn, test phát lại đúng chuỗi đó                                                                                        |
| 4   | Qua màn bằng số bước ít hơn kỷ lục cũ, rồi mở lại game | Kỷ lục bước tốt nhất của màn đó cập nhật (chỉ khi ít hơn) và còn nguyên sau khi mở lại; `levelsCleared` còn nguyên | test "restores progress"          | `DebugState.game`: `bestMoves1`, `bestMoves2`, `bestMoves3` (0 = chưa qua), `levelsCleared`, `bestScore` (= tổng số màn đã qua, để contract đọc); lưu qua `kit.save` có version                                                |
| 5   | Bấm "Chơi lại màn" giữa chừng; đổi sang tiếng Việt     | Bàn cờ về đúng thế ban đầu của màn, `moves=0`, kỷ lục không đổi; mọi chuỗi hiển thị có bản VI                      | test "restarts level" + test "vi" | `board` bằng thế ban đầu, `moves=0`, `bestMoves*` không đổi; ngôn ngữ giả lập qua fake SDK có sẵn                                                                                                                              |

## Assets

| File                   | Nguồn                                        | Giấy phép |
| ---------------------- | -------------------------------------------- | --------- |
| Âm thanh trượt/qua màn | Tổng hợp bằng code lúc chạy (`src/audio.ts`) | Tự làm    |
| Khối màu, lưới, nền    | Vẽ bằng Phaser Graphics                      | Tự làm    |

## Nguồn cảm hứng

Chỉ lấy luật "trượt tới khi chạm vật cản" của dòng puzzle trượt cổ điển; tên, màu, bố cục và level là của studio.

## Ngoài phạm vi

- Quảng cáo, bảng xếp hạng, hơn 3 màn, bộ đếm giờ, hoàn tác/gợi ý, tự sinh màn ngẫu nhiên.
