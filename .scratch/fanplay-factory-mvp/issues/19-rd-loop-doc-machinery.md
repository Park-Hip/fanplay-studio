# Máy kiểm vòng R&D và tài liệu factory

Type: grilling
Status: resolved

## Question

Bộ máy questions, answers, raw, ADR và docs-check bắt được lỗi thật nào trong archive và vòng hiện tại, chỗ nào đang nhân bản luật ở AGENTS.md, bots và skills, và phần nào nên slim trước khi factory ổn định?

## Answer

Slim bộ máy về lõi kiểm có bằng chứng gồm link tương đối tồn tại và không thoát repo, anchor tiêu đề tồn tại, tên lệnh pnpm factory lạ trong tài liệu sống, và mã Q cùng ADR phải có trong catalog hoặc bảng Đã xóa.
Các luật hình thức chưa từng ghi một lần bắt lỗi thật trên file thật như dòng Ngày và Trạng thái, đủ bốn dòng spike, thẻ học bắt buộc và giới hạn 150 dòng được hạ xuống khuyến cáo biên tập thay vì cổng fail.
Sửa ba chỗ chữ và máy lệch nhau cho khớp một chiều duy nhất gồm giới hạn 150 dòng chỉ áp đúng các file trong ENTRY_FILE như máy đang chạy, thẻ học là mẫu khuyến nghị không bắt buộc, và mục lục raw cùng dòng Nguồn là quy ước biên tập không có máy kiểm.
Questions và answers rút còn một dòng một câu hỏi, file raw chỉ sinh khi một spike đóng băng một quyết định thật.
AGENTS.md là nguồn luật vận hành duy nhất, bots và skills chỉ trỏ tới đúng mục thay vì chép lại khối bàn giao, cấm gọi bot chéo, tick, bằng chứng đúng SHA, phạm vi file và cấm yếu kiểm tra.
Mỗi lần sửa luật nguồn phải có bước đồng bộ tường minh cho charter đã dán vào DB của MausBot, vì sửa repo một mình đã được chứng minh là không đủ.
Chi phí chạy máy đo được là 0,853 giây cho một lượt docs-check, nên chi phí thật nằm ở sửa định dạng chạm nhiều file và lệch giữa các bản chép luật chứ không nằm ở thời gian chạy.
Chi tiết bảng 25 nhóm luật và các điểm nhân bản nặng nhất nằm ở [rd-loop-doc-machinery-audit.md](../../../factory/raw/rd-loop-doc-machinery-audit.md).
