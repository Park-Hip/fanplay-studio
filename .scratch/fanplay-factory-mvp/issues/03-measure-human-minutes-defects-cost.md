# Đo phút người, lỗi lọt và chi phí

Type: grilling
Status: resolved

## Question

Phút người theo từng gate, lỗi lọt theo mức chặn chơi và chi phí token cộng Actions được đo bằng lệnh nào từ GitHub và artifact với thao tác ghi tay tối thiểu, sao cho số đo không bị méo vì tự khai sau?

## Answer

Timestamp sự kiện GitHub là xương sống bắt buộc cho mọi gate với một sự kiện mở gate và một sự kiện đóng gate đều là hành động trên GitHub, để report tính thời gian chờ ở gate và đếm lượt chạm theo từng PR và từng game.
Ngay lúc đóng gate, người khai đúng một dòng số phút đã làm trong comment có mẫu máy đọc được trên GitHub, và báo cáo luôn in thời gian chờ, tổng phút khai và độ lệch giữa hai số cạnh nhau.
Trần phút người cho game đầu của MVP được đặt trước khi chạy bằng cách suy từ số lượt chạm và thời gian chờ trong archive và ghi rõ cách suy này là yếu, còn trần cho game thứ hai chốt lại từ số phút chạm đo thật của game đầu.
Lượt chạm ngoài gate được report tự đếm từ các sự kiện GitHub của tài khoản người vận hành nằm ngoài mọi cửa sổ gate và bắt buộc gắn với một mục incidents trước khi game được tính là đạt điều kiện lặp lại.
Mỗi lỗi lọt là một dòng máy đọc được trong logs/incidents.md của vòng kèm comment bằng chứng trên GitHub, ghi mã lỗi, slug, SHA hoặc PR, mức chặn chơi, cổng phát hiện, cổng sâu nhất đã lọt qua, mã tiêu chí ACCEPTANCE tương ứng và liên kết bằng chứng.
Mức chặn chơi gồm ba mức là chặn chơi, sai BRIEF không chặn chơi và nhỏ không đổi cách chơi, report đếm riêng theo từng mức và từng cổng phát hiện, cấm một tổng gộp.
Số lỗi lọt chặn MVP là lỗi mức chặn chơi do gate chơi thử phát hiện từ đó trở đi, còn lỗi mức chặn chơi do Reviewer bắt trước merge vẫn ghi để chẩn đoán cổng nhưng không đếm vào số chính.
Lỗi tìm thấy sau khi nộp Portal vẫn bổ sung vào sổ và mở lại kết luận của game đó.
Chi phí được chuẩn hóa tại executor thành token từng loại ngay lúc chạy và ghi một dòng tóm tắt usage có mẫu máy đọc được bền trên PR, vì artifact của blueprint chỉ lưu 7 ngày.
Report khử trùng theo mã run của Actions và mã lượt agent, tính phút Actions theo từng job làm tròn lên phút nguyên gần nhất và không tính khoảng chờ giữa các job nối tiếp.
Giá mặc định cho runner Linux 2 lõi là 0,006 USD mỗi phút với khẩu hình runner in trong báo cáo, và USD token luôn tách khỏi USD Actions kèm nhãn reported, estimated hay fallback, số token và số phút luôn in cạnh số USD ước tính.
Chi tiết bằng chứng và đối chiếu archive nằm ở [measure-human-minutes-defects-cost.md](../../../factory/raw/measure-human-minutes-defects-cost.md).
