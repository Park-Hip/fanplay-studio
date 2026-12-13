# ADR-007: cấm dùng điểm benchmark của hãng làm thước thắng thay model

Ngày: 2026-12-13. Trạng thái: đã chấp nhận ngày 2026-12-13; người vận hành duyệt sau rà soát ngưỡng ADR cùng ngày trên hồ sơ đối chiếu trang model của hãng và archive ba game, chưa chạy benchmark đối chứng nào trên factory.

Cùng một model Flash bị trang model của hãng ghi chỉ số intelligence và coding khác nhau ở các vị trí khác nhau, nên điểm hãng không phải một thước đo ổn định cho quyết định thay model tốn kém.
Ta cấm dùng điểm benchmark của hãng làm thước thắng hay điều kiện thay model trong mọi tranh luận đổi model của factory.
Ứng viên mặc định từng vai chỉ thay khi benchmark trên bộ việc đóng băng từ lỗi thật của archive thắng theo ngưỡng ghi trước lúc chạy.

## Phương án đã xét

- Chọn model mạnh hơn theo thứ hạng benchmark công khai của hãng rồi thử trên một việc dễ đại diện: bị bác vì việc dễ vốn đã đạt ngay lượt đầu ở cả hai ứng viên trong archive nên không phân xử được câu hỏi thật là giảm lượt sửa và thời gian chờ trên việc cứng.
- Đổi Builder sang Flash Fast ngay theo giá list đầu vào và đầu ra thấp hơn: bị bác vì giá cache read của hai biến thể lệch nhau nhiều lần đúng thành phần token chiếm phần lớn đầu vào của Builder, nên thắng giá list có thể thua tiền thật.
- Giữ ứng viên mặc định vĩnh viễn mà không mở benchmark nào: bị bác vì lỗi phụ thuộc issue và lỗi review đã ghi trong archive là lỗi rẻ để kiểm trên bộ đóng băng, trong khi một quyết định giữ vĩnh viễn không có bằng chứng cũng là một quyết định thiếu căn cứ.

## Hệ quả

- Mọi tranh luận đổi model phải dựng bộ việc đóng băng từ lỗi thật của archive, ghi thước thắng trước khi chạy, và ghi token đã chuẩn hóa cùng nhãn nguồn giá ngay lúc chạy thay vì đọc lại từ artifact đã hết hạn.
- Thứ tự kích hoạt các tranh luận là Flash so Flash Fast trước, rồi Flash so model mạnh hơn cùng harness, rồi Sonnet so Opus cho planning, sau cùng là Codex so Claude cho review.
- Hợp đồng cài đặt cho parse đầu ra, quy đổi chi phí và trần harness nằm ở [đặc tả hợp đồng model và harness](../../tools/factory/MODEL-HARNESS-CONTRACTS.md), không nằm trong ADR này.
