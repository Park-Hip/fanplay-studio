# Brief: Tap Dot

> Chief điền file này trước khi Builder bắt đầu.
> Builder không tự bịa phần nào còn trống; hỏi lại Chief.
> Mẫu trống: `templates/game-shell/BRIEF.md`.

## Creator và kênh

| Mục         | Nội dung                          |
| ----------- | --------------------------------- |
| Kênh        | Không có (game nội bộ của studio) |
| Channel DNA | Không áp dụng                     |
| Khán giả    | 13+, chủ yếu xem trên điện thoại  |
| Ngôn ngữ    | Tiếng Anh (bắt buộc), tiếng Việt  |

## Ý tưởng

**Logline:** chạm vào chấm tròn trước khi nó co lại và biến mất; 30 giây, càng nhiều chấm càng nhiều điểm.

**Core loop 30 giây:** mỗi lúc có một chấm tròn hiện ở vị trí ngẫu nhiên trong màn hình, co nhỏ dần và biến mất sau khoảng 1,2 giây.
Chạm trúng chấm được 1 điểm và chấm mới hiện ngay; để chấm biến mất thì không mất điểm.
Chấm hiện nhanh hơn dần theo thời gian.
Hết 30 giây thì kết thúc ván, hiện điểm ván này và điểm cao nhất.

**Nối với kênh:** không có.

## Tiêu chí nghiệm thu

Mỗi dòng phải thành một test trong `e2e/gameplay.spec.ts` hoặc một mục kiểm tra bằng mắt có ảnh chụp.

| #   | Hành động                     | Kết quả mong đợi                                                                                  | Kiểm bằng                                             |
| --- | ----------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| 1   | Mở game                       | Thấy tên "Tap Dot", điểm cao nhất và lời mời chạm để chơi, gọn trong màn hình dọc, ngang và vuông | test "shows the menu" và ảnh `first-screen` ở 3 tỉ lệ |
| 2   | Chạm để chơi, chạm trúng chấm | Điểm tăng 1; chạm ra ngoài chấm thì điểm không đổi                                                | test "scores a hit"                                   |
| 3   | Chơi hết 30 giây              | Sang màn kết thúc; gửi điểm qua `sendScore`, lưu điểm cao nhất                                    | test "plays a round"                                  |
| 4   | Mở lại game                   | Điểm cao nhất của lần trước vẫn còn                                                               | test "restores progress"                              |
| 5   | YouTube tạm dừng giữa ván     | Đồng hồ và chấm đứng yên cho tới khi tiếp tục                                                     | test "freezes the round timer"                        |

## Assets

| File                          | Nguồn                       | Giấy phép |
| ----------------------------- | --------------------------- | --------- |
| Âm thanh "pop" khi chạm trúng | Tổng hợp bằng code lúc chạy | Tự làm    |
| Chấm tròn, nền, chữ           | Vẽ bằng Phaser Graphics     | Tự làm    |

## Ngoài phạm vi

- Combo, chấm phạt hay chấm thưởng, nhiều chấm cùng lúc.
- Nhiều màn chơi, bảng xếp hạng riêng, quảng cáo.

<!-- rollout test ADR-010: sync attack doi file game -->
