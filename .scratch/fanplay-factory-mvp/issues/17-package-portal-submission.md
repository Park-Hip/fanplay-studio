# Đóng gói và nộp Portal

Type: task
Status: resolved
Blocked by: 14

## Question

Chạy thử đóng gói ZIP bằng distHash và đối chiếu checklist nộp Portal hiện tại cho thấy khâu kỹ thuật nào ngoài code game có thể làm game đầu trượt ở cổng cuối?

## Answer

Đóng gói thử trên fixture cho ZIP hợp lệ chứa index.html ở gốc và khớp distHash sau đóng, còn sửa dist, sửa nguồn sau verify và verify fast đều bị chặn trước khi tạo ZIP.
packageGame chỉ khóa hash của bản đã verify chứ không tự kiểm entry point, tên file, dung lượng hay SDK, nên fixture thiếu index.html ở gốc và có tên file chứa dấu cách vẫn đóng gói thành công trong khi readiness báo lỗi entry và file-name trên cùng bản đó.
Các khâu ngoài code game có bằng chứng từ tài liệu Portal gồm trạng thái Private Preview chỉ theo lời mời, kênh phải được onboard và người nộp có quyền quản lý kênh, chọn entry point khi tải ZIP, metadata và thumbnail bắt buộc, xếp hạng IARC trước khi nộp review, và tối đa 10 game chờ review mỗi kênh kèm khóa sửa lúc đang review.
Checklist trong repo đã nêu đúng IARC và giới hạn 10 game nhưng thiếu entry point, điều kiện kênh, Private Preview, bước Test trên bốn nền tảng và khóa sửa lúc review.
Phần nộp thật trên Portal vẫn là việc tay của người vận hành theo checklist trong findings.
Chi tiết từng biến thể đã chạy và bảng đối chiếu Portal nằm ở [package-portal-submission.md](../../../factory/raw/package-portal-submission.md).
