# Nhật ký can thiệp: color-slide, Factory v0.2

> Nhật ký · bắt đầu 12:26 ngày 05/12/2026 (issue #42 mở) · người ghi: người vận hành
> Kế hoạch: [v0.2](ke-hoach.md)
> Lần này điền lại từ log chat MausBot sau khi chạy, vì khuôn nhật ký có sau khi game đã bắt đầu; từ v0.3 ghi ngay trong lúc chạy.

## Cách ghi

- Mỗi lần người chen vào là một dòng: gửi tin cho bot, tự gõ lệnh, tự sửa code, tự gộp, đánh thức bot, trả lời câu hỏi của bot.
  Ba lần chen vào trong kế hoạch (đặt hàng, duyệt BRIEF, duyệt đưa game vào `main`) cũng ghi, với cột "Trong kế hoạch" là "Có".
- Mỗi khoảng đội bot đứng im chờ nhau cũng là một dòng, kể cả khi người không làm gì, với loại `KET`.
- Giờ ghi theo giờ Việt Nam; thời lượng tính bằng phút.
- Ghi tự do trước, phân loại sau; đừng bỏ qua một lần vì nó nhỏ.

| Mã    | Nghĩa                                                           |
| ----- | --------------------------------------------------------------- |
| CHAN  | Người đọc lỗi và chỉ ra nguyên nhân hoặc cách sửa thay cho bot  |
| LOT   | Sai mà `verify`, CI và Reviewer đều không bắt (lỗi lọt)         |
| LUAT  | Bot hoặc người vi phạm hay cố lách một luật                     |
| NGU   | Thiếu ngữ cảnh, BRIEF hay issue mơ hồ                           |
| SAI   | Sai kỹ thuật mà công cụ đã bắt, nhưng bot không tự sửa được     |
| HUONG | Chọn hướng, thẩm mỹ, cảm giác game                              |
| KET   | Kẹt, lặp, đứng im, bot bị giữ cần đánh thức                     |
| MOI   | Thiếu quyền, công cụ, môi trường; sự cố ngoài (GitHub, máy tắt) |
| DUYET | Duyệt theo kế hoạch hoặc duyệt việc không đảo ngược             |
| TAY   | Người tự làm việc của bot vì nhanh hơn                          |

## Nhật ký

| #   | Giờ   | Ai khởi xướng                     | Trong kế hoạch | Loại | Issue / PR | Chuyện gì xảy ra | Người đã làm gì | Phút | Luật thiếu hoặc gãy | Khoá đề xuất |
| --- | ----- | --------------------------------- | -------------- | ---- | ---------- | ---------------- | --------------- | ---- | ------------------- | ------------ |
| 1   | hh:mm | người tự vào / bot hỏi / cảnh báo | Có / Không     |      |            |                  |                 |      |                     |              |

Cột "Khoá đề xuất" chọn một trong: công cụ, eval, bước trong skill, charter, giữ làm cổng người, chưa.

## Tổng kết cuối lần chạy

| Mục                                | Giá trị                               |
| ---------------------------------- | ------------------------------------- |
| Số dòng theo loại                  | CHAN: , LOT: , LUAT: , KET: , ...     |
| Tin nhắn của người, trong kế hoạch |                                       |
| Tin nhắn của người, ngoài kế hoạch |                                       |
| Phút đứng im, không tính đêm       |                                       |
| Hạn mức gói sau khi chạy           | <phần trăm khung 5 giờ và khung tuần> |
| Sự cố môi trường                   | <GitHub, mạng, máy, MausBot>          |

## Quan sát khác

- <Những gì không phải can thiệp nhưng đáng ghi: hành vi lạ của bot, quyết định tốt của bot, cảm nhận khi chơi thử.>
