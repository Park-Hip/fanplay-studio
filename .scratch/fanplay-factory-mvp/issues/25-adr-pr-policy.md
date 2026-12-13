# Chốt ADR cho pr-policy và luật trong code

Type: grilling
Status: resolved
Blocked by: 15

## Question

Dựa trên findings về hiệu lực pr-policy, ADR chốt giữ đổi bỏ từng luật ra sao khi archive chỉ có một lần bắt đúng thật và các luật từ 2026-12-09 chưa có dữ liệu PR thật, và điều kiện nào gỡ bản phản hồi sớm trong ci.yml an toàn?

## Answer

Đóng ở dạng đặc tả theo brief thay vì thành ADR, vì từng luật sửa trực tiếp được trong code và test mà không cần một quyết định kiến trúc riêng.
Giữ phạm vi file kèm ngoại lệ lockfile có kiểm soát, khóa readiness.allow.json, khóa wrapper theo đường dẫn và nội dung theo merge-base, mẫu thân PR, luật nhánh kèm cấm draft và fork, luật sync chỉ mang nội dung của main, khai báo thay thế 1-1 khi xóa đổi tên test kèm tuyên bố rõ chỉ chặn xóa chứ không chứng minh assertion mạnh, và toàn bộ nhóm cấm skip, eslint-disable, waitForTimeout và ép kiểu hook.
Giữ chạy từ tip của main kèm plain diff chỉ ở job policy, bỏ bản phản hồi sớm trong job check có điều kiện khi ruleset đang áp thật đòi context policy và tick đọc được context đó, và gộp quét trùng phần spec trong khi giữ quét diff ngoài spec.
Chi tiết từng nhóm kèm số đếm bắt đúng và báo sai nằm ở [adr-pr-policy-brief.md](../../../factory/raw/adr-pr-policy-brief.md).
