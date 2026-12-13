# ADR-006: contract E2E và monkey giữ có điều kiện với bằng chứng lượt đầu bắt buộc

Ngày: 2026-12-12. Trạng thái: đề xuất; hạ từ đã chấp nhận ngày 2026-12-12 xuống đề xuất ngày 2026-12-13 theo rà soát ngưỡng ADR vì quyết định giữ có điều kiện chờ bằng chứng lượt chạy đầu, chưa có lần bắt lỗi thật nào trên game thật và chưa đo trên factory mới.

Archive ba game ghi 0 lần contract bắt lỗi thật bằng đúng tên test và 0 lần monkey bắt lỗi thật trên game thật, trong khi 6 lỗi sản phẩm lọt qua CI xanh đều do Reviewer bắt và đều là lỗi hình học hoặc chữ vẽ.
Ta giữ contract là lớp hành vi runtime duy nhất ở lượt full và CI nhưng ghi thành giữ có điều kiện kèm điều kiện mở lại bằng bằng chứng lượt đầu, chứ không khẳng định đã chứng minh hiệu lực.
Monkey giữ seed tái hiện và 24 bước cho lượt đầu, fake SDK được bổ sung ngay các đường tiêm lỗi mà kit đã có nhánh phòng vệ, và retries giữ bằng 0 để không che lỗi chập chờn thật.

## Phương án đã xét

- Bỏ 7 test contract riêng và chỉ giữ readiness tĩnh cộng gameplay test của từng game: bị bác làm mặc định vì cả sáu lỗi sản phẩm lọt CI xanh trong archive đều là lỗi hành vi runtime mà readiness tĩnh không bắt được, và unit test tổng hợp đã chứng minh cơ chế bắt được soft-lock, console error và bỏ qua pause trên fixture.
- Hạ contract thành khuyến cáo không chặn ở CI: bị bác ở lượt đầu vì chi phí 24 lần chạy mỗi lượt full là có thật nhưng chưa có đo thời lượng riêng từng test để biết phần đắt nằm ở đâu, và điều kiện mở lại ở quyết định bằng chứng lượt đầu sẽ phân xử việc giữ tiếp hay thay thế.
- Đổi mỗi lượt full sang seed suy ra từ commit và chạy đa seed mặc định: bị bác làm mặc định vì chưa có đo nào cho thấy thêm giá trị bắt lỗi thật nào, trong khi seed cố định cho khả năng tái hiện lỗi chính xác từng bước.
- Tăng timeout và bật retry tự động để giảm đỏ giả: bị bác vì che mất lỗi chập chờn thật và nhân thời gian CI mà chưa có số đo tỉ lệ cứu được, thay vào đó đầu tư báo cáo máy đọc theo từng test và phân loại quá tải thành trạng thái chặn chạy lại thủ công.
- Dựa vào Test Suite và Developer Portal làm oracle chính thay cho ma trận tiêm lỗi nội bộ: bị bác làm phương án duy nhất vì Portal là cổng ngoài không tái lập được trong vòng sửa cục bộ và không đo được tỉ lệ bắt theo loại lỗi.

## Hệ quả

- Contract vẫn là lớp duy nhất kiểm envelope save, canvas lấp đầy viewport, thứ tự vòng đời lúc chạy, đóng băng khi pause và bỏ qua Page Visibility, còn phần trùng với readiness chỉ là tín hiệu tĩnh sớm.
- Hai wrapper khóa giữ nguyên không mở lựa chọn tắt monkey hay thêm locale cho từng game, alias trùng tên bị bỏ để thu nhỏ bề mặt API, và fast mode tiếp tục chỉ chạy gameplay một khung cho tới khi có đo thời lượng riêng của contract.
- Monkey chỉ tính là đạt khi game đã khai báo ít nhất một bất biến soft-lock hoặc phase, game chưa khai báo chỉ được ghi là đã kiểm crash và pause.
- Fake SDK đợt đầu phải tiêm được từ chối cho loadData, saveData, getLanguage, sendScore, openYTContent và quảng cáo gồm rewarded trả false, tự kiểm hạn mức 3 MiB và UTF-16 hợp lệ cho saveData ở tầng host, và có ca pause không resume để kiểm flush save trong cửa sổ ngắn.
- Lượt prototype đầu bắt buộc thu báo cáo máy đọc theo từng test, ma trận tiêm lỗi tối thiểu, chạy đa seed trên tap-dot và color-slide, bảng lỗi lọt CI xanh và soát ảnh evidence ở en và vi trên ba khung bằng mắt đối chiếu với debug state, với ngưỡng giữ tiếp hay thay thế chốt bằng số trước khi chạy.
- Mô phỏng độ trễ, race bất đồng bộ, giới hạn tốc độ logError và lỗi tải script SDK được hoãn sang sau lượt chạy đầu vì các hàng này mới dừng ở suy luận từ code fake.
