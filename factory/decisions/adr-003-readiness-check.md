# ADR-003: readiness-check tách mức Portal khỏi mức factory và cấm allowlist miễn trừ lỗi cứng

Ngày: 2026-12-12. Trạng thái: đã chấp nhận ngày 2026-12-12; người vận hành duyệt sau lượt grill cùng ngày trên hồ sơ đối chiếu chứng nhận chính thống, các dòng còn tranh về biên ngưỡng và ngoại lệ runtime ghi là rủi ro tạm thời chờ Test Suite và Portal thật, chưa đo trên Portal. Đã gầy lại ngày 2026-12-13 theo rà soát ngưỡng ADR.

Readiness tĩnh dùng tổng bundle thô làm proxy cho dung lượng khởi đầu và một nhãn warning chung cho mọi nhóm heuristic, trong khi chứng nhận định nghĩa dung lượng khởi đầu là byte tải tới lúc gọi `gameReady()` và tách yêu cầu MUST khỏi SHOULD cùng quyền từ chối tùy quyết định.
Ta bỏ proxy tổng bundle, lấy byte tải tới `gameReady()` qua Test Suite trên bản tải lên làm phép đo dung lượng khởi đầu chính thức, và tách cột mức Portal và mức factory cho từng rule trong đặc tả của gói.
Allowlist chỉ là quản trị nội bộ của factory và không bao giờ waive được error, vì exemption thật của tổng bundle thuộc hồ sơ hỗ trợ riêng thay vì tự duyệt trong game.

## Phương án đã xét

- Giữ proxy tổng bundle và strict fail như hiện tại: bị bác vì mâu thuẫn định nghĩa chính thức và có thể chặn oan game lazy load.
- Cho allowlist waive được cả error: bị bác vì FAQ không miễn trừ giới hạn dung lượng file lẻ và ngoại lệ tổng bundle thuộc hồ sơ hỗ trợ riêng qua kênh hỗ trợ chứ không qua tự duyệt trong game.
- Nâng nhóm heuristic thuộc MUST ngoài thành error tĩnh luôn: bị bác vì mã thư viện có thể chứa API mà game không kích hoạt, và bằng chứng runtime mới phân xử được đường gọi thật.

## Hệ quả

- Readiness tĩnh PASS không đồng nghĩa dung lượng khởi đầu PASS hay chứng nhận PASS cho tới khi verify có bước đo runtime tới `gameReady()` và có kết quả Test Suite hoặc Portal trên bản tải lên.
- Bảng từng rule gồm ngưỡng, thuộc tính thẻ SDK, ngoại lệ font và link kênh, biên đúng ngưỡng và nhãn mức cho từng rule nằm ở [đặc tả của gói readiness-check](../../packages/readiness-check/SPEC.md) thay vì trong ADR này.
- Mọi thay đổi bảng rule đó sau này sửa đặc tả và code cùng test đi kèm, chỉ quay lại ADR khi chính ranh giới Portal và factory ở trên bị đề xuất đổi.
