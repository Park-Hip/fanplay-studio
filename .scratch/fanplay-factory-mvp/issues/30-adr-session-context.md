# Chốt ADR cho session và ngữ cảnh

Type: grilling
Status: resolved
Blocked by: 08

## Question

Dựa trên findings session, ADR chốt giữ gọi một lần cho MVP ở mức nào, bộ lọc nén tóm tắt verify nới giữ Received và locator ra sao, và điều kiện nào kích hoạt thí nghiệm nối session thật 12 lượt gọi?

## Answer

Đóng ở dạng đặc tả cài đặt theo brief thay vì thành ADR, vì cả bốn quyết định đều sửa được trong executor và test của vòng sửa mà không đổi kiến trúc điều phối.
Giữ gọi một lần kèm buildFixPrompt làm mặc định cho MVP và chỉ đo nối session thật khi một điều kiện kích hoạt đã chốt xảy ra gồm nâng lên nhiều hơn một vòng sửa, tỉ lệ sửa đúng vòng đầu thấp hơn ngưỡng đặt trước, trượt lặp lại đúng các loại thông tin bị nén mất, hoặc lần gọi đầu thường chạm gần trần 100 lượt.
Nới bộ lọc nén để giữ Received cùng locator cùng vị trí file cùng ngữ cảnh quanh dòng lỗi kèm test hồi quy cho bộ nén.
Lưu sessionId vào kết quả và artifact rồi chỉ nối lại bằng id tường minh kèm rơi về prompt mới khi vắng mặt, và thí nghiệm đối chứng tối thiểu là 12 lượt gọi trên ba mẫu lỗi đóng băng với hai nhánh phân xử bằng số vòng sửa tới PASS, tổng token và thời lượng.
Chi tiết từng quyết định nằm ở [adr-session-brief.md](../../../factory/raw/adr-session-brief.md).
