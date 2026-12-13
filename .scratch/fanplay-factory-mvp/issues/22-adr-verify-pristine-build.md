# Chốt ADR cho verify và dựng sạch

Type: grilling
Status: resolved
Blocked by: 02

## Question

Dựa trên findings tấn công cổng verify, ADR verify chốt mô hình đe dọa nào, có đối chiếu commit và dirty của report với HEAD không, phạm vi băm mở rộng tới đầu vào ngoài game ở mức nào, và cổng server chạy lại trên head SHA giữ vai trò cứng ra sao trước khi factory mới dựa vào cổng cục bộ?

## Answer

Bảy quyết định trong brief đều được người vận hành chốt theo đề xuất và đã thành [ADR-004](../../../factory/decisions/adr-004-verify-pristine-build.md) đã chấp nhận ngày 2026-12-12.
Cổng cục bộ tuyên bố chỉ chống sửa đổi tình cờ sau PASS, server xanh trên đúng head SHA là bằng chứng cứng duy nhất cho merge, và job verify dựng sạch chỉ là bổ sung cho tới khi ghim SHA cùng snapshot definition.
Assert trên đường mở PR và đóng gói từ chối khi HEAD khác report.commit hoặc report bẩn, trong khi lượt sửa cục bộ vẫn ghi dirty để phản hồi sớm.
Phạm vi băm giữ nguyên thư mục game trừ năm segment bị bỏ qua và ghi tường minh các đầu vào ngoài game là rủi ro chấp nhận kèm cổng server, không mặc định mở rộng băm và không băm node_modules.
Report full phải đủ sáu bước xanh, evidence không rỗng và tồn tại, runId và log có mặt, với hiểu biết rõ các kiểm này chỉ chặn report tối giản.
Tám kịch bản tấn công thành test hồi quy bền trong tools/factory, mỗi đường lọt được chấp nhận ghi kỳ vọng lọt kèm tên quyết định trong ADR.
