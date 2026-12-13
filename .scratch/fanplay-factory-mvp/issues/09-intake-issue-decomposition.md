# Intake và chia issue

Type: grilling
Status: resolved
Blocked by: 01

## Question

Mẫu BRIEF và giới hạn cỡ issue hiện tại có làm ra việc một agent làm một mình được không, lỗi thường nằm ở chia việc hay ở model, và intake phải đổi gì trước khi build?

## Answer

Thước cỡ issue chính là lát dọc một mục tiêu cộng hợp đồng kiểm được đóng băng gồm một đến hai tiêu chí ACCEPTANCE, tên test chính, điều kiện đại diện kèm khung hình và tải, một ca âm hoặc biên, phạm vi file, và bất biến từ issue trước phải giữ.
Số dòng đổi chỉ còn là cảnh báo mềm vì phép đếm chưa được định nghĩa và ba trong bốn PR của v0.3 vượt mốc 300 mà vòng sửa không tăng đơn điệu theo số dòng.
Trước khi giao headless, issue bắt buộc qua đúng một checklist độ rõ gồm mục tiêu một câu, kết quả mong đợi quan sát được qua màn hình hoặc DebugState, điều kiện đại diện, cách kiểm bằng test hoặc ảnh kể cả trường hợp âm, phạm vi và ngoài phạm vi, bất biến từ issue trước, phụ thuộc đã phân giải và dấu hiệu dừng hỏi khi mơ hồ.
Thiếu một mục trong checklist là trả issue về planning, không giao cho Builder.
Bằng chứng archive gồm 12 trên 35 incidents có yếu tố lập kế hoạch hoặc chia việc góp phần, trong đó tiêu chí đặt sai điều kiện đo có 5 incidents và ghi nhầm phụ thuộc hoặc giao việc sai có 3 incidents.
Mẫu BRIEF hiện tại đã gần ở khâu tiêu chí kiểm được nhưng thiếu cột điều kiện đại diện, kết quả nhìn thấy, bất biến giữ qua các issue và lệnh dừng khi mơ hồ.
Chi tiết bảng lỗi theo nhóm và bốn góc bằng chứng ngoài nằm ở [intake-issue-decomposition.md](../../../factory/raw/intake-issue-decomposition.md).
