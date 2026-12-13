# Điều phối blueprint và vòng đời runner

Type: prototype
Status: resolved
Blocked by: 03

## Question

Prototype chạy blueprint qua các job khi hủy giữa chừng, đổi nhánh giữa job, hết hạn token và đổi definition giữa run cho thấy trạng thái và bản chạy bị lệch ở đâu, và điều phối phải ép những bất biến nào?

## Answer

Prototype cục bộ trên code thật và kho git tạm cho thấy lệch ở ba khớp nối là nhánh di động so với SHA đã ghim, checkpoint đã push so với đầu ra chưa kịp ghi khi hủy, và definition nạp lại theo từng job so với nhu cầu một snapshot duy nhất cho một run.
Verify chứng thực cây nó tự checkout theo tên nhánh chứ không chứng thực SHA đầu vào, còn open-pr truyền SHA cũ xuống executor và chỉ lộ lệch ở chốt match-head-commit sau khi PR đã tạo.
Token đạt thiết kế vì chỉ mint lười ngay trước thao tác ghi, tái dùng trong cùng tiến trình khi hạn còn vượt đệm 60 giây, và không truyền qua job.
Prototype còn phát hiện job build không khai đầu ra number trong khi verify và open-pr đều đọc trường đó.
Quyết định chốt là ép đủ mười ba bất biến trong findings gồm checkout theo SHA và khẳng định HEAD, đối chiếu ba chiều trước khi tạo PR, ghim một definition snapshot cho cả run, hợp đồng job outputs kiểm tĩnh, checkpoint truy vết được tới attempt, retry không nhân đôi commit, push không force, hủy không phải rollback, token mint lười, artifact mang manifest gắn SHA, và trạng thái bỏ qua tường minh khi build hủy.
Manifest bền của run chứa slug, số issue, nhánh, SHA nguồn, definition SHA và số attempt sẽ sống thành comment máy đọc được trên issue của run.
Ngữ nghĩa GitHub Actions thật như hủy lượt cũ và từ chối match-head-commit mới là suy luận từ cấu hình, chưa chạy thật cho tới khi workflow được commit và chạy một lượt thử.
Chi tiết tám kịch bản và mức bằng chứng nằm ở [blueprint-runner-lifecycle.md](../../../factory/raw/blueprint-runner-lifecycle.md).
