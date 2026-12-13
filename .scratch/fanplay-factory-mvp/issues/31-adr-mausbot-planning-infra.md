# Chốt ADR hạ tầng MausBot planning-only

Type: grilling
Status: resolved
Blocked by: 11

## Question

Dựa trên kiểm kê MausBot, ADR chốt host và cấu hình sống planning-only ra sao gồm tắt timer tick và gỡ hai bot còn lại khỏi host planning, deny đầy đủ MCP tool giao việc, thu hẹp shell và credential của Chief, và kiểm chứng trực tiếp trên VPS máy thật?

## Answer

Đóng ở dạng quyết định vận hành theo brief thay vì thành ADR, vì các bước đều là cấu hình và kiểm chứng trên máy thật có thể làm lại được mà không đổi kiến trúc điều phối đã chốt ở ADR-002.
Host planning mặc định là máy vận hành cục bộ khi người duyệt BRIEF trao đổi trực tiếp, chỉ giữ VPS nhỏ khi cần mặt planning sẵn sàng ngoài giờ và mốc đo ứng viên 2 vCPU, 4 GB RAM, 20 GB đĩa đạt ngưỡng đã chốt trước.
Tắt cả timer tick trên host planning và gỡ Builder cùng Reviewer khỏi group planning, giữ deny close_thread và coordinate_bots rồi chỉ bổ sung deny sau khi có danh mục MCP tool thật của Chief trên VPS cho mọi tool gửi tin cho bot khác, giao việc, đóng luồng, ngắt lượt bot khác hoặc quản trị group.
Không ghi đã thu hẹp được shell của Chief bằng MausBot khi chưa spike chứng minh tắt shell hoặc allowlist theo từng bot, và xét tách user Linux cùng credential GitHub riêng cho Chief kèm ghi rõ rủi ro shell còn lại nếu không tách được.
Sửa factory next bỏ khối dispatch coordinate_bots khỏi đầu ra mặc định kèm test khẳng định đầu ra không chứa nó.
Kiểm chứng cấu hình sống chỉ đọc bằng GET loopback, doctor, trạng thái timer và danh tính tài khoản, lọc ngay tại chỗ mọi trường token và khóa trước khi lưu bằng chứng.
Chi tiết từng quyết định và phần chưa kiểm chứng trên máy thật nằm ở [adr-mausbot-brief.md](../../../factory/raw/adr-mausbot-brief.md).
