# Chốt ADR cho contract E2E và monkey

Type: grilling
Status: resolved
Blocked by: 12

## Question

Dựa trên findings về hiệu lực contract và monkey, ADR chốt giữ cơ chế hiện tại ở mức nào cho factory mới khi archive chưa ghi lần bắt lỗi thật nào trên game thật, và bằng chứng trên game thật nào phải thu ở lượt chạy đầu để giữ tiếp hay thay thế?

## Answer

Sáu quyết định trong brief đều được người vận hành chốt theo đề xuất và đã thành [ADR-006](../../../factory/decisions/adr-006-contract-monkey.md) đã chấp nhận ngày 2026-12-12.
Contract giữ vai trò lớp hành vi runtime duy nhất cho vòng đời, envelope save, đóng băng pause, bỏ qua Page Visibility, theo mute, rơi ngôn ngữ và canvas lấp đầy, còn phần trùng với readiness chỉ là tín hiệu tĩnh sớm.
Contract đóng băng giữ bắt buộc ở lượt full và CI nhưng ghi thành giữ có điều kiện kèm điều kiện mở lại bằng bằng chứng lượt đầu, hai wrapper giữ khóa không mở lựa chọn monkey hay locale cho từng game, và alias trùng tên bị bỏ khỏi bề mặt API.
Monkey giữ một seed tái hiện và 24 bước cho lượt đầu, và chỉ tính là đạt khi game đã khai báo ít nhất một bất biến soft-lock hoặc phase.
Fake SDK đợt đầu bổ sung tiêm từ chối có cấu hình cho các lời gọi async, kiểm hạn mức 3 MiB và UTF-16 hợp lệ cho saveData ở tầng host, và ca pause không resume để kiểm flush save trong cửa sổ ngắn.
Retries giữ bằng 0 và timeout giữ nguyên cho lượt đầu, thay vào đó đầu tư báo cáo máy đọc theo từng test và phân loại timeout do quá tải thành trạng thái chặn chạy lại thủ công trên cùng SHA.
Lượt prototype đầu bắt buộc thu báo cáo máy đọc theo từng test, ma trận tiêm lỗi tối thiểu, chạy đa seed trên tap-dot và color-slide, bảng lỗi lọt CI xanh, và soát ảnh evidence ở en và vi trên ba khung bằng mắt đối chiếu với debug state, với ngưỡng giữ tiếp hay thay thế chốt bằng số trước khi chạy.
