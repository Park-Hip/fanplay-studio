# Gate người và trạng thái chờ

Type: grilling
Status: resolved
Blocked by: 04

## Question

Gate plan và leo thang chờ người nhiều giờ đến nhiều ngày bằng sự kiện GitHub rồi khởi động lại stage giữ đúng ngữ cảnh ra sao, và chạm nào được tính là gate hợp lệ thay vì sự cố?

## Answer

Gate plan và leo thang nhận câu trả lời bằng comment có cấu trúc trên issue của work item, chứa gate name, SHA của đối tượng được duyệt và kết quả duyệt hoặc yêu cầu sửa.
MausBot chỉ chuyển câu hỏi tới người vận hành, quyết định chỉ có hiệu lực khi nằm thành comment đúng mẫu trên GitHub.
Ngữ nghĩa gate giữ đúng mẫu Warp là stage giữ mở khi chưa có câu trả lời hợp lệ, trả lời lạc đề không tính là duyệt, plan đã sửa cần câu trả lời riêng, và mọi gate đang mở phải được trả lời trước khi stage kết thúc.
Run kết thúc ở trạng thái parked tại gate thay vì giữ runner chờ, trạng thái sống bền trên issue, nhánh và manifest của run.
Comment đóng gate là sự kiện GitHub khởi động lượt mới, lượt mới nạp manifest và SHA đã ghim rồi chạy tiếp đúng stage thay vì lặp intake.
Gate hợp lệ là comment đúng mẫu cho gate đang mở và các chốt phát hành hiện hành gồm review gốc, merge và nộp Portal, mọi chạm khác của người ngoài cửa sổ gate là chạm ngoài gate phải gắn incidents.
Gate chờ vô hạn không tự hết hạn, quá ngưỡng ngày sẽ được nhắc lại trên issue và nổi bật trong danh sách chờ quyết định, còn thời gian chờ báo cáo riêng và không tính vào phút chạm.
Ngưỡng ngày cụ thể cho nhắc và leo thang cùng cú pháp chi tiết của comment sẽ chốt trong ADR gate tách riêng.
Chi tiết bằng chứng từ Warp, GitHub Actions, Inngest, Spotify Honk và Stripe Minions nằm ở [human-gates-waiting-states.md](../../../factory/raw/human-gates-waiting-states.md).
