# Chốt ADR cho máy kiểm vòng R&D và nguồn luật duy nhất

Type: grilling
Status: resolved
Blocked by: 19

## Question

Dựa trên findings máy kiểm, ADR chốt tập luật docs-check còn lại sau slim gồm những nhóm nào ở mức cổng cứng và khuyến cáo, cách sửa ba chỗ chữ và máy lệch nhau cho khớp một chiều ở từng chỗ, và cơ chế đồng bộ charter từ AGENTS.md xuống DB của MausBot mỗi khi luật nguồn thay đổi ra sao?

## Answer

Đóng ở dạng đặc tả máy kiểm theo brief thay vì thành ADR, vì tập luật còn lại là hợp đồng của công cụ tài liệu sửa được trong code kiểm tra mà không đổi kiến trúc factory.
Giới hạn 150 dòng sửa chữ cho khớp mẫu ENTRY_FILE trong máy và bỏ giới hạn với plan.md, thẻ thử giữ bắt buộc trong máy trong khi thẻ học chỉ bắt buộc khi rút ra sau khi chạy xong kèm link ADR như một mốc ở bước tổng kết vòng, và mục lục raw cùng dòng Nguồn hạ xuống quy ước biên tập không có máy kiểm.
Tập luật giữ cứng gồm link tương đối và anchor, tên lệnh lạ, em dash, dòng meta, mã Q và ADR tồn tại, mỗi claim hai findings phân biệt, spike đủ bốn dòng, thẻ thử đủ bốn dòng, và catalog ADR khớp hai chiều, trong khi mẫu năm dòng mở đầu của answers và tính mới của meta hạ xuống khuyến cáo và whitelist ADR cùng luật review rời khỏi máy cho tới khi có review thật đầu tiên.
Mọi PR đổi AGENTS.md hoặc bots hoặc skills ở phần luật phải nạp lại charter và group instructions bằng team apply trước, dán tay khi cần, kèm bằng chứng nạp trong PR hoặc lượt bàn giao.
Việc rút luật nhân bản ở bots và skills về trỏ mục của AGENTS.md cắt theo giai đoạn với cổng là cơ chế đồng bộ ở trên, link AGENTS qua docs-check, và bằng chứng nạp lại DB cho từng khối.
Chi tiết từng quyết định nằm ở [adr-rd-machinery-brief.md](../../../factory/raw/adr-rd-machinery-brief.md).
