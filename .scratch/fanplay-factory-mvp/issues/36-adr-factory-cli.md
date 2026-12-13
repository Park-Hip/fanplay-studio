# Chốt ADR cho CLI factory còn lại

Type: grilling
Status: resolved
Blocked by: 18

## Question

Dựa trên findings CLI còn lại, ADR chốt thời điểm và điều kiện bỏ tick và next ra sao, hợp đồng đầu vào mới của report gồm những trường đo nào bắt buộc cho MVP, mốc nào export-log rời khỏi đường đo chính, và lõi docs-check nào giữ trong CI sau khi ticket máy kiểm vòng R&D chốt phần luật tài liệu?

## Answer

Đóng ở dạng đặc tả CLI theo brief thay vì thành ADR, vì các mục đều là hợp đồng đầu vào đầu ra của từng lệnh sửa được trong code mà không đổi kiến trúc điều phối đã chốt.
Chỉ gỡ tick khi blueprint chạy trọn một game MVP qua build, sửa PR, sửa CI, review, sửa review, chẩn đoán và đường ship hoặc leo thang trên GitHub Actions, và nhắc gate quá hạn chuyển sang lịch quét của GitHub Actions bằng comment bền có khóa khử trùng thay vì daemon giữ trạng thái riêng.
Next gỡ đóng issue, chờ dài và dispatch coordinate_bots trước rồi chỉ bỏ hẳn khi trạng thái đọc được từ GitHub hoặc blueprint thay thế được kiểm trên GitHub thật.
Report bắt buộc có phút người theo gate, thời gian chờ gate, sổ lỗi lọt và phút Actions tính tiền tách nguồn token trước khi tính là đo đủ cho MVP, với executor chuẩn hóa usage ngay tại lúc chạy rồi ghi bản ghi máy đọc được bền trên GitHub để khử trùng theo mã run và mã lượt agent.
Export-log rời đường đo chính ngay khi report MVP đọc được usage blueprint bền, và bỏ hẳn khỏi đường MVP khi exporter của blueprint thay thế được việc tái lập report.
Lõi docs-check giữ trong CI là kiểm link tương đối và tên lệnh suy từ usage, còn phần luật vòng R&D theo quyết định riêng ở ticket máy kiểm.
Chi tiết từng quyết định nằm ở [adr-cli-brief.md](../../../factory/raw/adr-cli-brief.md).
