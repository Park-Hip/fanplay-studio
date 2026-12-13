# Danh mục câu hỏi

Ngày: 2026-12-12. Trạng thái: ba câu đầu tiên đã xếp vào v0.4; câu về cách đo đi trước vì các câu sau cần nó để so.

## Đọc nhanh

- Câu hỏi lớn của factory là đội bot có làm ra game đạt chuẩn với ít công người, nhanh, ít lỗi lọt và chi phí rõ ràng hay không.
- Mỗi câu trong danh mục là một phần của câu hỏi lớn đó, có câu trả lời hiện tại trong một câu.
- Câu hỏi và câu trả lời của giai đoạn trước đã bị xóa; chúng chỉ còn trong lịch sử git.
- Log, báo cáo và sự cố của v0.1 đến v0.3 trong [archive](archive/README.md) vẫn là bằng chứng để câu hỏi mới link tới.

## Danh mục

| Mã                          | Câu hỏi                                                                                                                              | Phiên bản | Trạng thái | Trả lời hiện tại                                                                                                                              | Bước tiếp theo                                                                           |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | --------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Q-001 (đo factory)          | Làm sao biết một phiên bản factory tốt hơn bản trước, đo trên cùng máy, cùng model và cùng cỡ việc?                                  | v0.4      | Mở         | [Hướng đã chốt ở grill v0.5: archive ba game làm mốc tham khảo không chạy lại hệ cũ, bộ việc đóng băng chỉ dựng khi tranh luận cần số, phút người và lỗi lọt chặn MVP](answers.md#q-001-đo-factory) | Bổ sung đo phút người theo gate và sổ lỗi lọt theo [kế hoạch v0.5](versions/v0.5/plan.md) |
| Q-002 (oracle nghiệm thu)   | Ai viết và giữ phần kiểm nghiệm thu, để CI xanh có nghĩa là game đúng với `BRIEF.md`?                                                | v0.4      | Mở         | [Hướng đã chốt ở grill v0.5: Chief soạn checklist nghiệm thu từ BRIEF, người duyệt cùng BRIEF, cổng khóa sửa sau duyệt, Builder viết test truy vết từng tiêu chí](answers.md#q-002-oracle-nghiệm-thu)       | Spike rà soát verify và dựng cơ chế checklist theo [kế hoạch v0.5](versions/v0.5/plan.md)                                                    |
| Q-003 (kiến trúc điều phối) | Factory nên điều phối bằng một luồng tất định gọi agent chạy một lần cho mỗi issue, hay bằng đội bot bàn giao qua chat như hiện nay? | v0.4      | Có hướng   | [ADR-001 đã chấp nhận blueprint thay điều phối; ADR-002 đã chấp nhận thu hẹp vai trò chat xuống mặt planning và rà soát cổng trước khi dựa vào](answers.md#q-003-kiến-trúc-điều-phối) | Spike rà soát điều phối theo hàng đợi trong [kế hoạch v0.5](versions/v0.5/plan.md)   |

Mỗi dòng có dạng `| Q-NNN (tên ngắn) | <câu hỏi>? | vX.Y hoặc Chưa xếp | <trạng thái> | [<câu trả lời trong một câu>](answers.md#<tiêu-đề>) | <một việc> |`.
Trạng thái và cách đánh mã nằm ở [README của vòng](README.md#mã-và-trạng-thái-câu-hỏi).
Phiên bản ghi ở đây là dự kiến; kế hoạch của từng phiên bản là nơi chốt.
