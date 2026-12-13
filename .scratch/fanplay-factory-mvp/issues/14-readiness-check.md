# readiness-check

Type: research
Status: resolved

## Question

Tiêu chí readiness hiện tại khớp với yêu cầu Portal và chứng nhận chính thức nào, tiêu chí nào không có căn cứ ngoài, và bằng chứng từ chối thật nào phân xử được từng tiêu chí?

## Answer

Phần lớn ngưỡng cứng khớp văn bản chứng nhận chính thức gồm tổng bundle, dung lượng file, số file, tên file, đường dẫn tương đối và thứ tự SDK.
`initial-bundle` mâu thuẫn ở phương pháp vì cộng tổng bundle thô thay vì đo byte tải tới `gameReady()`.
Ba chỗ không có căn cứ ngoài trực tiếp gồm chấp nhận SDK `v0`, cấm thuộc tính `async`, `defer`, `module` trên thẻ SDK, và cơ chế allowlist cùng `--strict` nếu được hiểu là luật Portal.
Nhóm heuristic khớp nội dung nhưng mức warning thấp hơn chữ MUST hoặc quyền từ chối tùy quyết định.
Không tìm thấy kho từ chối công khai theo từng rule, các điểm còn tranh phải phân xử bằng Test Suite, bundle analyzer chính thức và kết quả publishing validation hoặc Changes needed thật trong Developer Portal.
Chi tiết đối chiếu từng tiêu chí nằm ở [readiness-portal-criteria.md](../../../factory/raw/readiness-portal-criteria.md).
