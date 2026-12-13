# Session và ngữ cảnh

Type: prototype
Status: resolved
Blocked by: 04

## Question

Prototype so lần gọi một lần không nhớ hội thoại với vòng sửa nối lại session trên cùng lỗi verify cho thấy chất lượng và chi phí khác nhau ra sao, và prompt sửa nén mất thông tin gì?

## Answer

Code hiện tại không nối lại session vì sessionId được parse nhưng không lưu hay dùng lại, mỗi vòng sửa spawn một tiến trình mới với prompt gốc nguyên văn cộng tóm tắt verify đã nén.
Đo trên mẫu đuôi Playwright dựng từ archive cho thấy bộ nén giữ 10 trên 44 dòng và 27,1% số ký tự, cắt toàn bộ dòng Received, tiêu đề test không chứa từ khóa và dòng vị trí file độc lập.
Chốt giữ gọi một lần cho MVP vì trần mặc định tối đa hai lần gọi nên nối lại cùng lắm đỡ một lần khám phá lại, ưu tiên rẻ hơn là nới bộ lọc nén để giữ Received, locator, vị trí file và ngữ cảnh quanh dòng lỗi.
Thí nghiệm nối session thật tối thiểu tốn 12 lượt gọi agent và chỉ chạy khi một tranh luận cụ thể cần số để phân xử.
Chi tiết bảng mất mát và thiết kế thí nghiệm nằm ở [session-context-model.md](../../../factory/raw/session-context-model.md).
