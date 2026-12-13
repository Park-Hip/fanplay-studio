# Hợp đồng cài đặt model và harness

Trạng thái: hợp đồng cài đặt sau ADR-007, tách khỏi ADR-005 cũ đã bị xóa ngày 2026-12-13 theo rà soát ngưỡng ADR. Code hiện tại chưa đổi ở các mục ghi là chờ thay đổi.

## Ghim model tường minh

Mọi đường gọi agent qua MausBot và qua blueprint đều phải ghi tên model thật ngay lúc chạy.
Lượt còn ghi model là `agent-default` là metric hỏng phải báo rõ thay vì quy đổi giá bằng fallback âm thầm.
Executor blueprint đã ghim cứng model mặc định trong code, đường MausBot phải ghim bằng lệnh vận hành tương ứng và được kiểm chứng trên máy thật khi dựng lại host planning.

## Parse đầu ra Command Code

Chỉ lấy dòng kết quả có trường `type` đúng literal của dòng kết quả và `subtype` thuộc tập `success`, `error`, `max_turns` làm kết quả cuối.
Giữ `error` khi là chuỗi, `stopReason` khi là chuỗi, `finalText` khi là chuỗi, `sessionId` khi là chuỗi, `usage` nguyên văn kèm token đã chuẩn hóa, `durationMs` và một bản stderr đã cắt ngắn có ghi lúc chạy.
Timeout do code gọi áp là cờ `timedOut` tách riêng và không được ghi đè `subtype` thật của engine khi dòng kết quả kịp phát ra trước lúc tiến trình bị giết.
Lượt lỗi sớm thiếu `stopReason` hoặc `sessionId` là kết quả hợp lệ cần ghi nhận thiếu trường, không suy diễn thành công.

## Quy đổi chi phí thiếu costUsd

Builder không có `costUsd` từ engine ở cả giao thức ACP lẫn headless nên USD quy đổi từ token đã chuẩn hóa theo loại bằng bảng giá ghi trước trong kết quả lượt chạy.
Mọi con số USD luôn kèm nhãn nguồn là `reported`, `estimated` hoặc `fallback` và không bao giờ gộp thành một con số không nhãn.
Bảng giá ghi rõ biến thể model, mức giá cache read và giả định giờ cao điểm hay thấp điểm tại thời điểm chạy.
Token theo loại luôn in cạnh số USD để đối chiếu lại khi bảng giá đổi.

## Ứng viên mặc định từng vai

Chief giữ Claude Sonnet 5.5 cho tới khi tranh luận Sonnet so Opus thắng rubric BRIEF và phụ thuộc issue trên bộ đóng băng.
Builder giữ DeepSeek Flash cho tới khi tranh luận Flash so Flash Fast thắng về thời gian tường sau quy giá cache read, hoặc tranh luận Flash so model mạnh hơn thắng về số lượt sửa trên việc cứng.
Reviewer giữ Codex Terra cho tới khi tranh luận Codex so Claude thắng về độ bao phủ lỗi đã biết mà không tăng báo động sai trên bộ đóng băng có cả PR sạch đối chứng.
Điểm benchmark trên trang model của hãng không được dùng làm thước thắng hay điều kiện thay model theo ADR-007.

## Trần ngoài cho Codex reviewer

Code gọi Codex headless tự đặt timeout tường minh ngoài tiến trình làm trần thời gian duy nhất vì tài liệu đã đọc không có cờ trần lượt hay trần tiền.
Usage chỉ cộng từ các sự kiện `turn.completed` đã hoàn thành, lượt `turn.failed` không có usage đầy đủ ghi là lượt hỏng chứ không cộng như không.
Phán quyết cuối lấy từ file ghi bằng cờ `-o` và ép schema bằng `--output-schema` khi cần máy đọc được thay vì bóc văn xuôi từ luồng sự kiện.
Adapter phải chọn sandbox và approval tường minh ngay từ đầu thay vì kế thừa mặc định auto đã gãy trên Ubuntu 24.04 vì AppArmor chặn sandbox hiện hành.

## Tổng tiền nối phiên của Claude

Adapter Claude headless lưu cả chi phí tăng thêm của lượt hiện tại tính bằng hiệu của hai tổng phiên liên tiếp và `total_cost_usd` nguyên văn của phiên tại lúc chạy.
Cấm cộng nguyên văn `total_cost_usd` qua các lần gọi nối tiếp trong cùng phiên vì tổng đó đã gồm mọi lượt trước.
`structured_output` vắng mặt khi lượt kết thúc không hợp lệ là một kết quả lỗi riêng, và khi đọc stream-json phải tìm thông điệp kết quả theo trường `type` chứ không dừng ở thông điệp kết quả đầu tiên.
Luôn mở phiên mới mỗi lần gọi chỉ là phương án thay thế khi ngữ cảnh hội thoại liên tục không còn giá trị, không phải mặc định.
