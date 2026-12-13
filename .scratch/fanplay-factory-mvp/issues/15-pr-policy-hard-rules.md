# pr-policy và luật trong code

Type: research
Status: resolved
Blocked by: 01

## Question

Trên các PR thật trong archive, các luật khóa file, chống yếu test và chống bỏ kiểm bắt đúng vi phạm bao nhiêu lần, báo sai bao nhiêu lần, và trùng lặp check với policy bỏ được phần nào?

## Answer

Trên 14 PR issue trong archive chỉ đếm được một lần bắt đúng thật, thuộc luật thân PR trên PR #54 của color-slide, và không có lần báo sai nào của pr-policy được ghi nhận.
Luật xóa và đổi tên test có 0 lần bắt thật vì vi phạm thật duy nhất xảy ra ở v0.1 trước khi cổng tồn tại và do Reviewer bắt, còn 2 test giữ nguyên tiêu đề nhưng assertion yếu ở v0.3 lọt qua mọi cổng.
Các luật có từ 2026-12-09 gồm chạy từ tip của main, sync chỉ mang nội dung main, plain diff và wrapper theo merge-base không có dữ liệu PR thật trong archive để kiểm.
Trùng lặp bỏ được là bản pr-policy phản hồi sớm trong job check của ci.yml sau khi ruleset đòi context policy, còn bản trong policy.yml phải giữ vì là cổng không tự chấm.
Chi tiết bảng từng luật kèm mốc thời gian cổng và khuyến nghị giữ đổi bỏ nằm ở [pr-policy-effectiveness.md](../../../factory/raw/pr-policy-effectiveness.md).
