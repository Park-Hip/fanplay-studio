# CLI factory còn lại

Type: grilling
Status: resolved
Blocked by: 03, 04

## Question

Sau khi blueprint thay điều phối, các lệnh tick, next, report, export-log và docs-check còn lệnh nào tạo giá trị đã đo được, lệnh nào đo sai, rò rỉ yếu hoặc đáng bỏ hẳn?

## Answer

Bỏ vai điều phối MausBot của tick ngay khi blueprint chứng minh được vòng build, verify, PR, sửa CI, sửa review và đường ship hoặc leo thang trên một game MVP, trước đó giữ đường cũ mà không mở rộng thêm tính năng điều phối mới.
Việc nhắc gate quá hạn chuyển sang lịch quét của GitHub Actions thay vì daemon giữ trạng thái riêng để gửi chat.
Đổi next thành tra cứu trạng thái chỉ đọc cho planning và bỏ khối coordinate_bots khỏi đầu ra, bỏ tác dụng phụ đóng issue sau auto-merge và bỏ chờ auto-merge dài.
Bỏ hẳn next khi Chief và người vận hành đọc được trạng thái từ GitHub hoặc blueprint mà không cần decideNextStep nữa.
Giữ report làm lệnh đo duy nhất và đổi hợp đồng đầu vào từ log MausBot sang blueprint cộng GitHub, với phút người theo gate, thời gian chờ gate, lỗi lọt theo mức chặn chơi và phút Actions tách nguồn là điều kiện trước khi tính là đo đủ cho MVP.
Thu hẹp export-log thành công cụ lưu trữ archive và planning, bỏ hẳn khỏi đường đo chính của MVP khi đường xuất bằng chứng bền của blueprint thay thế được.
Giữ lõi kiểm link tương đối và tên lệnh của docs-check trong CI, phần luật vòng R&D chờ ticket máy kiểm vòng R&D phân xử riêng.
Chi tiết hồ sơ từng lệnh kèm bằng chứng archive nằm ở [factory-cli-remaining-audit.md](../../../factory/raw/factory-cli-remaining-audit.md).
