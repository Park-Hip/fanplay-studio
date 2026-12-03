# Brief: Star Catcher (Hái Sao)

> Producer điền file này trước khi Builder bắt đầu.
> Builder không tự bịa phần nào còn trống; hỏi lại Producer.
> Đây là brief của game mẫu trong template, dùng làm ví dụ.

## Creator và kênh

| Mục         | Nội dung                         |
| ----------- | -------------------------------- |
| Kênh        | Không có (game mẫu của template) |
| Channel DNA | Không áp dụng                    |
| Khán giả    | 13+, chủ yếu xem trên điện thoại |
| Ngôn ngữ    | Tiếng Anh (bắt buộc), tiếng Việt |

## Ý tưởng

**Logline:** chạm thật nhanh vào những ngôi sao vừa hiện ra trước khi chúng biến mất.

**Core loop 30 giây:** sao xuất hiện ở vị trí ngẫu nhiên, mỗi sao sống khoảng 1,4 giây; chạm trúng được 1 điểm; hết 20 giây thì kết thúc ván và lưu điểm cao nhất.

**Nối với kênh:** không có.
Game thật phải nói rõ nhân vật, câu cửa miệng hoặc video nào của kênh xuất hiện trong game, và game dẫn người chơi về video nào (`kit.openVideo`).

## Tiêu chí nghiệm thu

Mỗi dòng phải thành một test trong `e2e/gameplay.spec.ts` hoặc một mục kiểm tra bằng mắt có ảnh chụp.

| #   | Hành động                    | Kết quả mong đợi                                     | Kiểm bằng                                   |
| --- | ---------------------------- | ---------------------------------------------------- | ------------------------------------------- |
| 1   | Mở game                      | Thấy tên game, điểm cao nhất và lời mời chạm để chơi | test "shows the menu" và ảnh `first-screen` |
| 2   | Chạm để chơi, chạm trúng sao | Điểm tăng; hết giờ thì sang màn kết thúc             | test "plays a round"                        |
| 3   | Kết thúc ván                 | Gửi điểm qua `sendScore`, lưu điểm cao nhất          | test "plays a round"                        |
| 4   | Mở lại game                  | Điểm cao nhất của lần trước vẫn còn                  | test "restores progress"                    |
| 5   | YouTube tạm dừng giữa ván    | Đồng hồ đứng yên cho tới khi tiếp tục                | test "freezes the round timer"              |

## Assets

| File           | Nguồn                                        | Giấy phép |
| -------------- | -------------------------------------------- | --------- |
| Âm thanh "pop" | Tổng hợp bằng code lúc chạy (`src/audio.ts`) | Tự làm    |
| Hình sao, nền  | Vẽ bằng Phaser Graphics                      | Tự làm    |

## Ngoài phạm vi

- Quảng cáo, bảng xếp hạng riêng, nhiều màn chơi.
