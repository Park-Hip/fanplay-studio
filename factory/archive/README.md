# Giai đoạn trước vòng R&D

Ngày: 2026-12-11. Trạng thái: đóng băng; chỉ sửa đường dẫn và link.

## Đọc nhanh

- Thư mục này giữ ba lượt chạy đầu của factory (v0.1 đến v0.3), mười quyết định ADR-001 đến ADR-010 và nghiên cứu theo ngày.
- Chúng làm trước khi factory có [vòng R&D](../README.md), nên không theo khung của vòng.
- Các quyết định trong đây không còn hiệu lực; factory hiện hành nằm ở [factory.md](../factory.md).
- Log, báo cáo và phát hiện trong đây vẫn là bằng chứng cấp A để câu trả lời và ADR mới link tới.
- Mã nguồn cuối giai đoạn được gắn tag git `factory-v0.3`.

## Có gì

| Đường dẫn                         | Là gì                                                                                                                            |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| [decisions/](decisions/README.md) | ADR-001 đến ADR-010, không còn hiệu lực                                                                                          |
| [versions/](versions/README.md)   | Kế hoạch, log, báo cáo, phân tích và case study của v0.1 `tap-dot`, v0.2 `color-slide`, v0.3 `paper-kite`                        |
| [research/](research/README.md)   | Nghiên cứu theo ngày: thang tự động hóa, thực hành software factory, kiểm toán độ tin cậy sau v0.3 với phát hiện F-040 đến F-051 |

## Vì sao đóng giai đoạn

Ngày 2026-12-10, người vận hành quyết định làm lại factory bằng cách áp dụng một hệ thống đã kiểm chứng, thay vì tiếp tục vá từng chỗ.
Lý do là ba phiên bản vá nhỏ cứ dời vấn đề sang chỗ khác trong khi nguyên nhân gốc vẫn còn.
Mốc đầu của đợt làm lại là một hệ thống làm game ổn định và hiệu quả, chưa tính kênh hay creator.
Ngày 2026-12-11, người vận hành xác nhận ADR-001 đến ADR-010 không còn áp dụng, và chọn vòng R&D của `intern/rd` cho phần R&D ([ADR-011](../decisions/adr-011-adopt-the-rd-loop.md)).

## Lớp tri thức đã gỡ

Ngày 2026-12-10, lớp tri thức tổng hợp cũ đã bị gỡ: practice `P-NNN`, câu hỏi mở, chỉ mục phát hiện, thành phần, thiết kế, sổ luật và bảng chỉ số.
Tất cả vẫn còn trong lịch sử git, xem bằng `git show 071feff^:docs/factory/<đường dẫn>`.
Các tài liệu trong đây có thể còn nhắc mã `P-NNN` và `F-001` đến `F-039` của lớp đó; mã câu hỏi `Q-001` đến `Q-011` được giữ lại trong [danh mục câu hỏi](../questions.md) mới.
