# ADR-004: cổng verify cục bộ chỉ chống sửa đổi tình cờ, server trên head SHA là bằng chứng cứng

Ngày: 2026-12-12. Trạng thái: đã chấp nhận ngày 2026-12-12; người vận hành duyệt sau lượt grill cùng ngày trên hồ sơ tấn công cổng và mô phỏng vòng đời runner, chưa chạy thử trên GitHub Actions thật.

Prototype tấn công cho thấy cổng cục bộ bắt được sửa source, sửa dist, mode fast, khóa hoặc trạng thái chưa PASS và thiếu report, nhưng lọt report PASS tự ghi với hash tính lại, commit giả không đối chiếu HEAD, và sửa đầu vào ngoài thư mục game.
Ta tuyên bố cổng cục bộ chỉ chống sửa đổi tình cờ sau PASS chứ không chống kẻ ghi được cùng thư mục game, và server xanh trên đúng head SHA là bằng chứng cứng duy nhất cho phép merge qua PR.
Assert trên đường mở PR và đóng gói phải từ chối khi HEAD khác `report.commit` hoặc report bẩn, kiểm tra tối thiểu tính nhất quán của report full, và mọi đường lọt được chấp nhận phải có test tấn công hồi quy ghi rõ kỳ vọng.

## Phương án đã xét

- Tin cổng cục bộ một mình để ship từ máy cá nhân: bị bác vì report tự ghi trong thư mục game và mọi hash đều công khai tất định nên giả mạo toàn bộ đã lọt trong prototype.
- Đòi bằng chứng verify nằm ngoài thư mục game hoặc chữ ký bằng khóa ngoài ngay trong ADR này: bị hoãn vì chữ ký chỉ có ý nghĩa khi khóa nằm ngoài thư mục kẻ tấn công kiểm soát, và lớp cứng thay thế là cổng server trên head SHA đã có sẵn.
- Mở rộng băm mặc định sang mọi đầu vào ngoài game: bị bác làm mặc định vì khi HEAD sạch đã ghim mọi file tracked thì cây đó đã cố định các đầu vào, và `node_modules` dựng lại được từ lockfile đóng băng nên không băm.
- Chỉ cảnh báo lệch commit và cây bẩn thay vì chặn: bị bác vì giữ nguyên đường lọt đã đo được là SHA trong report chỉ là lời tự khai không nối với cây thật được verify.

## Hệ quả

- Job verify dựng sạch của blueprint chỉ là bằng chứng bổ sung cho tới khi nó checkout theo SHA đã ghim, khẳng định HEAD sau checkout, và dùng cùng một snapshot definition cho cả run theo ADR điều phối sẽ lập riêng.
- `match-head-commit` chỉ là chốt cuối sau khi HEAD, SHA của build và report đã khớp ba chiều, không được là lần kiểm tra đầu tiên phát hiện lệch và không được chạy sau khi PR đã tạo trong tình huống lệch đã biết trước.
- Report bẩn vẫn được ghi cho phản hồi sớm lúc sửa ở máy, nhưng không dùng được cho mở PR và đóng gói ship.
- Phạm vi băm ghi tường minh là mọi file dưới thư mục game trừ năm segment bị bỏ qua, các đầu vào ngoài game gồm lockfile gốc, cấu hình gốc và gói dùng chung là rủi ro chấp nhận kèm cổng server trên head SHA.
- Report mode full phải đủ sáu bước xanh, evidence không rỗng và tồn tại dưới thư mục game, runId và log có mặt, với hiểu biết rõ các kiểm này chỉ chặn report tối giản chứ không chống kẻ ghi toàn bộ nhất quán.
- Tám kịch bản tấn công đã đo thành test bền trong `tools/factory`, và mỗi đường lọt được chấp nhận có test ghi kỳ vọng lọt kèm tên quyết định này để khi cổng được làm chặt thì đổi kỳ vọng thay vì xóa lặng.
