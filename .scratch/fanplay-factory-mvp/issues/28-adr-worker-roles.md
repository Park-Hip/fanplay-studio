# Chốt ADR cho vai và tách nhiệm vụ

Type: grilling
Status: resolved
Blocked by: 06

## Question

Dựa trên findings về vai và tách nhiệm vụ, ADR chốt định nghĩa từng worker gồm model ứng viên, công cụ và phạm vi được phép, đầu vào ngữ cảnh sạch của Reviewer, và bộ lỗi đóng băng nào kích hoạt khi có tranh luận gộp hay bỏ một vai ra sao?

## Answer

Đóng ở dạng đặc tả worker theo brief thay vì thành ADR, vì quyết định tách vai đã được ghi ở ticket Vai và tách nhiệm vụ còn phần này là định nghĩa cài đặt của từng worker.
Chief là worker planning-only trên Claude Sonnet với quyền ghi hẹp ở BRIEF và issue, Builder là vai ghi duy nhất trong games với hình dạng headless qua blueprint và agent không giữ token GitHub, Reviewer là worker đọc và chấm độc lập khác họ model với Builder mà không sửa code và không tự gộp.
Reviewer chỉ đọc diff, issue, BRIEF, CI và ảnh ba khung tại đúng SHA, cấm hội thoại build và vết suy luận của Builder.
Blueprint là đường điều phối duy nhất từ khi BRIEF đã duyệt và issue đã lên GitHub, chat của Chief không giữ trạng thái việc.
Bộ lỗi đóng băng gồm nhóm lỗi hành vi Reviewer bắt được cộng lỗi planning của Chief và lỗi cổng bằng chứng, và chỉ gộp hay bỏ một vai khi benchmark cùng commit và cùng model trên bộ đó thắng theo ngưỡng ghi trước.
Chi tiết từng định nghĩa kèm hiện trạng charter nằm ở [adr-roles-brief.md](../../../factory/raw/adr-roles-brief.md).
