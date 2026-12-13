# Chốt ADR cho đóng gói và nộp Portal

Type: grilling
Status: resolved
Blocked by: 17

## Question

Dựa trên findings đóng gói, ADR chốt package tự kiểm entry point, tên file và dung lượng trước khi tạo ZIP ở mức nào, checklist tay nộp Portal gồm onboard kênh, IARC, metadata và thumbnail ra sao, và bằng chứng nộp thành công nào đóng gate cuối của MVP?

## Answer

Đóng ở dạng đặc tả đóng gói và checklist vận hành theo brief thay vì thành ADR, vì phần tự kiểm là hợp đồng của lệnh package còn phần Portal là thủ tục tay trên tài khoản thật không phải kiến trúc phải bảo vệ bằng ADR.
Package tự kiểm lại trên đúng dist sẽ đóng bằng cách gọi kiểm tra strict theo allowlist của game trước khi ghi ZIP và không build lại hay chạy e2e trong package, giữ khóa PASS full làm điều kiện nền.
Checklist tay đặt xác nhận kênh đã onboard và tài khoản nộp có quyền quản lý làm bước 0 bắt buộc trước verify phát hành và đóng gói, kèm xác nhận lời mời Private Preview và thỏa thuận bổ sung là tiên quyết trước lịch nộp.
Entry point chuẩn là index.html ở gốc ZIP và bắt buộc chọn đúng file đó ở bước Details, điền đủ metadata và thumbnail ở mọi tỉ lệ Portal yêu cầu trong lượt nộp đó.
IARC và kiểm trần 10 game chờ review là cổng trước Submit, đồng thời cấm sửa trừ khi chủ động hủy review.
Bằng chứng nộp thành công đóng gate cuối của MVP là Portal tiếp nhận lượt nộp cho đúng kênh, đúng game và đúng ZIP đã khóa với trạng thái chờ review nhìn thấy được, và Changes needed làm mất hiệu lực bằng chứng của nguyên ZIP đó cho tới khi bản sửa được verify, đóng gói lại và Portal tiếp nhận lượt mới.
Chi tiết từng quyết định nằm ở [adr-package-brief.md](../../../factory/raw/adr-package-brief.md).
