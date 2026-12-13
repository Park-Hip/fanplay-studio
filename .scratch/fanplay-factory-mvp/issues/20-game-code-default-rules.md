# Luật mặc định cho code game

Type: research
Status: resolved
Blocked by: 13

## Question

Các giới hạn 250 dòng, migrate khi đổi save và ràng buộc asset trong AGENTS.md và template có căn cứ trong chứng nhận Playables không, hay là luật tự đặt đang gây vòng sửa thừa?

## Answer

Trần 250 dòng mỗi file không có căn cứ trong chứng nhận, là luật tự đặt chống God Scene và đã gây ít nhất sáu lần né trần trên ba game trong khi file dài nhất hiện tại vẫn ở 238 dòng.
Tăng SAVE_VERSION kèm migrate có căn cứ một phần ở yêu cầu đọc được save cũ mà không lỗi, nhưng cơ chế tăng số là tự đặt của repo và chưa có cổng máy nào bắt được việc quên tăng version.
Tên file theo tập ký tự cho phép và cấm gọi ngoài có căn cứ MUST khớp từng chữ, còn cấm eval, Worker và WebAssembly cứng hơn chứng nhận vì chứng nhận chỉ nói quyền từ chối tùy quyết định.
Cấm import động, globalThis và gọi ytgame trực tiếp không có dòng MUST tương ứng mà là luật tự đặt chống lách, nhưng đều có cổng eslint thật.
Yêu cầu nội dung 13+ và quyền sở hữu IP có căn cứ, còn bảng nguồn giấy phép trong BRIEF và các cấm nút thoát, chia sẻ, link ngoài hay mã QR mới chỉ có Reviewer và người kiểm chứ không có cổng máy.
Yêu cầu en là MUST còn vi là lựa chọn sản phẩm của factory, và chưa có cổng máy cho độ đầy đủ của vi cũng như chưa có số đếm riêng cho vi phạm ngôn ngữ.
Chi tiết bảng từng luật kèm mức thi hành và số lần né trần nằm ở [game-default-rules-audit.md](../../../factory/raw/game-default-rules-audit.md).
