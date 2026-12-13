# Chốt ADR cho readiness-check

Type: grilling
Status: resolved
Blocked by: 14

## Question

Dựa trên bảng đối chiếu trong findings của ticket readiness-check, từng tiêu chí gồm `initial-bundle`, URL SDK, thuộc tính thẻ SDK, nhóm heuristic và allowlist được chốt giữ, đổi hay bỏ trong ADR riêng, và bằng chứng Portal hay Test Suite nào phải thu trước khi chốt các dòng còn tranh?

## Answer

Cả tám quyết định trong brief đều được người vận hành chốt theo đề xuất và đã thành [ADR-003](../../../factory/decisions/adr-003-readiness-check.md) đã chấp nhận ngày 2026-12-12.
Phép đo initial-bundle bỏ proxy tổng bundle thô và đo byte tải tới gameReady() qua Test Suite trên bản tải lên, với 30 MiB là MUST chặn khi có số đo runtime và 15 MiB chỉ là SHOULD khuyến cáo.
Heuristic tách cột mức Portal và mức factory cho từng rule, nhóm MUST ngoài giữ warning tĩnh kèm acknowledge có bằng chứng, nhóm quyền từ chối tùy quyết định giữ warning với thông điệp rủi ro, và nhóm SHOULD dừng ở khuyến cáo trừ rule factory chọn strict.
Google Fonts không mở ngoại lệ mặc định và ưu tiên tự host font, link kênh tách href sang warning acknowledge riêng trong khi tải asset ngoài vẫn giữ error.
URL SDK cho game mới chỉ nhận đúng v1 không dấu slash, thuộc tính async và defer và module trên thẻ SDK giữ error như luật factory chặt hơn Portal.
Biên đúng ngưỡng giữ phép đạt ngưỡng trở lên cho dung lượng và lớn hơn 8000 cho số file kèm ghi rủi ro tạm thời chờ fixture.
Allowlist và strict giữ làm quản trị nội bộ với error không waive được và cấm waive ngoại lệ tổng bundle ngoài 250 MiB.
