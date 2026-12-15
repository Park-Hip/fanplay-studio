# Roadmap

Ngày: 2026-12-15.
Trạng thái: đề xuất, chờ người vận hành chốt.

Mỗi phiên bản trả lời một câu hỏi và chỉ đóng khi có bằng chứng từ lượt chạy thật.
Phiên bản sau được chọn lại theo số liệu của phiên bản trước, nên các dòng dưới là thứ tự ưu tiên, không phải lịch giao hàng.

| Phiên bản | Câu hỏi                                             | Đóng khi                                                                                               |
| --------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| **v0.4**  | Pipeline mới có chạy ổn định từ đầu tới cuối không? | 3 ý tưởng liên tiếp đi từ MausBot tới bản chơi thử mà không cần gỡ kẹt giữa chừng                      |
| **v0.5**  | Game làm ra hay tới đâu, so với GCA?                | 3 ý tưởng cố định chạy trên cả Fanplay và GCA, người chơi chấm mà không biết bản nào của bên nào       |
| **v0.6**  | Sửa điểm yếu lớn nhất có làm game hay hơn không?    | Chọn một điểm yếu v0.5 chỉ ra (hình ảnh, hướng dẫn hoặc độ khó), sửa, rồi chấm lại trên cùng 3 ý tưởng |
| **v0.7**  | Pipeline có làm được loại game khác puzzle không?   | Một loại game mới đạt chất lượng ngang puzzle trên cùng cách chấm                                      |

## Trạng thái v0.4

- Kiến trúc mới đã chạy tại máy: thiết kế, code, kiểm tự động và critic đều hoạt động.
- Chưa có lượt nào PASS, và chưa có lượt nào chạy trên GitHub Actions với kiến trúc mới.
- Lỗi còn mở: monkey test ở khung vuông đôi khi kết thúc với màn hình đen, kể cả ở template, chưa rõ nguyên nhân.
- Lỗi còn mở: phiên OpenCode của một lượt bị ngắt có thể tự chạy tiếp ở nền và ghi đè file game; pipeline chưa dừng hẳn phiên đó.

## Để dành

Các việc này chỉ làm khi số liệu cho thấy chúng là nút thắt:

- Chạy tiếp một lượt bị ngắt: làm sớm nếu v0.4 hay bị ngắt giữa chừng.
- Asset tạo bằng AI và âm thanh: làm khi người chơi thử chỉ ra hình ảnh là vấn đề chính.
- So màn hình chạy thật với bản phác thảo như GCA: xét cùng lúc với asset.
