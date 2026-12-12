# Giai đoạn trước vòng R&D

Ngày: 2026-12-11. Trạng thái: đóng băng; chỉ sửa đường dẫn và link.

## Đọc nhanh

- Thư mục này giữ kế hoạch, log, báo cáo và sự cố của ba lượt chạy đầu của factory (v0.1 đến v0.3).
- Chúng làm trước khi factory có [vòng R&D](../README.md), nên không theo khung của vòng.
- Mười ADR và nghiên cứu theo ngày của giai đoạn này đã bị xóa; tài liệu ở đây trỏ tới chúng bằng permalink ở commit `d6f6889`, và không quyết định nào trong đó còn hiệu lực.
- Factory hiện hành nằm ở [factory.md](../factory.md).
- Log, báo cáo và sự cố trong đây vẫn là bằng chứng cấp A để câu trả lời và ADR mới link tới.
- Mã nguồn cuối giai đoạn được gắn tag git `factory-v0.3`.

## Có gì

| Đường dẫn                       | Là gì                                                                                                     |
| ------------------------------- | --------------------------------------------------------------------------------------------------------- |
| [versions/](versions/README.md) | Kế hoạch, log, báo cáo, phân tích và case study của v0.1 `tap-dot`, v0.2 `color-slide`, v0.3 `paper-kite` |

## Vì sao đóng giai đoạn

Ngày 2026-12-10, người vận hành quyết định làm lại factory bằng cách áp dụng một hệ thống đã kiểm chứng, thay vì tiếp tục vá từng chỗ.
Lý do là ba phiên bản vá nhỏ cứ dời vấn đề sang chỗ khác trong khi nguyên nhân gốc vẫn còn.
Mốc đầu của đợt làm lại là một hệ thống làm game ổn định và hiệu quả, chưa tính kênh hay creator.
Ngày 2026-12-11, người vận hành xác nhận mười ADR cũ không còn áp dụng, và chọn vòng R&D của `intern/rd` cho phần R&D ([spike dựng vòng](../raw/rd-loop-for-agent-factory.md#đề-xuất)).
Cùng ngày, người vận hành quyết định bỏ hết ADR, câu hỏi và nghiên cứu cũ để nghiên cứu lại từ đầu; chúng chỉ còn trong lịch sử git.

## Lớp tri thức đã gỡ

Ngày 2026-12-10, lớp tri thức tổng hợp cũ đã bị gỡ: practice `P-NNN`, câu hỏi mở, chỉ mục phát hiện, thành phần, thiết kế, sổ luật và bảng chỉ số.
Tất cả vẫn còn trong lịch sử git, xem bằng `git show 071feff^:docs/factory/<đường dẫn>`.
Các tài liệu trong đây có thể còn nhắc mã `P-NNN`, `F-NNN`, `Q-NNN` và `ADR-NNN` của giai đoạn trước; các mã đó không liên quan tới mã cùng số trong vòng mới.
