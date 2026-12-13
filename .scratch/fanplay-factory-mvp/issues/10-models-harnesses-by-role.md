# Model và harness từng vai

Type: research
Status: resolved
Blocked by: 03

## Question

Tài liệu và số đo sẵn có của từng harness cho biết rào cản độ tin cậy nào cho đầu ra máy đọc được và usage, và tranh luận đổi model nào phải dựng bộ việc đóng băng để phân xử?

## Answer

Ứng viên mặc định giữ nguyên cả ba vai vì chưa tranh luận nào có số đối chứng để thay.
Điểm gãy đã chứng minh là Builder thiếu `costUsd` từ engine ở cả v0.2 và v0.3 nên USD chỉ là ước tính, executor blueprint bỏ mất trường lỗi và văn bản cuối của dòng kết quả Command Code, Codex không có cờ trần lượt hay ngân sách nên phải tự áp bằng timeout và cộng usage, còn tổng tiền phiên nối tiếp của Claude gồm cả lượt trước.
Bốn tranh luận phải dựng bộ việc đóng băng mới phân xử được là Builder Flash so với Flash Fast, Builder Flash so với model mạnh hơn cùng harness, Reviewer Codex so với Claude, và Chief Sonnet so với Opus.
Chi tiết bằng chứng cấp A từ code và archive cùng cấp B từ tài liệu hãng nằm ở [model-harness-by-role.md](../../../factory/raw/model-harness-by-role.md).
