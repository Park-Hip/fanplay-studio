# Đặc tả readiness-check

Trạng thái: đặc tả sau ADR-003, mô tả trạng thái đích của từng rule. Code hiện tại chưa đổi theo tài liệu này ở các dòng ghi là chờ thay đổi.

## Nguyên tắc hai cột mức

Mỗi rule có hai nhãn tách riêng là mức Portal theo tài liệu chứng nhận chính thống và mức factory theo lựa chọn đã chốt.
Mức Portal dùng ba giá trị là MUST, SHOULD và quyền từ chối tùy quyết định của YouTube.
Mức factory dùng ba giá trị là error làm fail cổng, warning có acknowledge bằng allowlist kèm lý do kiểm chứng được, và khuyến cáo không chặn.
Warning tĩnh không bao giờ tự suy thành lỗi runtime vì mã thư viện có thể chứa API mà game không kích hoạt.
Readiness tĩnh PASS không đồng nghĩa dung lượng khởi đầu PASS hay chứng nhận PASS.

## Đo dung lượng khởi đầu

Phép đo chính thức là tổng byte tải xuống từ lúc bắt đầu tải trang tới lúc game gọi `gameReady()` trên bản tải lên qua Test Suite.
Ngưỡng 30 MiB là MUST chặn khi đã có số đo runtime và ngưỡng 15 MiB là SHOULD chỉ khuyến cáo.
Proxy tổng bundle thô không còn là điều kiện chặn cho dung lượng khởi đầu.
Trần tổng bundle 250 MiB vẫn là luật tĩnh riêng trên toàn bộ file trong bundle.

## Bảng rule

| Rule | Mức Portal | Mức factory đã chốt | Ghi chú hiện trạng |
| --- | --- | --- | --- |
| `entry` thiếu `index.html` ở gốc | SHOULD theo hướng dẫn có file ở gốc và Portal cho chọn entry point khi nộp | error theo quy ước build của factory | Chưa đổi, code đang error |
| `sdk-script` thiếu SDK hoặc SDK không đứng trước mã game | MUST tải trước mọi mã game và được kiểm lúc publishing | error | Giữ nguyên |
| `sdk-script` chấp nhận URL `v0` hoặc dấu slash cuối | Getting started chỉ đưa thẻ `v1` không dấu slash, `v0` chỉ xuất hiện trong CSP của Test Suite | Chỉ nhận đúng `https://www.youtube.com/game_api/v1` không dấu slash cho game mới, `v0` là error tới khi có bằng chứng Portal chấp nhận lại | Chờ sửa regex và test |
| Thuộc tính `async`, `defer`, `module` trên thẻ SDK | Không có câu cấm trực tiếp, chỉ yêu cầu SDK tải trước mọi mã game | error như luật factory chặt hơn Portal, mở lại từng thuộc tính khi có bằng chứng runtime và Portal | Giữ code hiện tại, sửa chú thích cho đúng nguồn gốc |
| `max-files` trên 8000 file | MUST tối đa 8000 file | error khi lớn hơn 8000, đúng 8000 vẫn qua | Giữ như hiện tại |
| `max-total-size` tổng bundle từ 250 MiB | MUST dưới 250 MiB | error khi đạt ngưỡng trở lên | Rủi ro biên tạm thời chờ fixture đúng ngưỡng qua analyzer chính thức |
| `initial-bundle` theo proxy tổng bundle | MUST dưới 30 MiB và SHOULD dưới 15 MiB đo tới `gameReady()` | Bỏ proxy làm điều kiện chặn, chuyển sang bước đo runtime trong verify sau này | Chờ thay đổi code, hiện vẫn là warning proxy bị strict nâng thành fail |
| `max-file-size` từng file từ 30 MiB và ngưỡng mềm 512 KiB | MUST dưới 30 MiB là hard limit và SHOULD dưới 512 KiB | error từ 30 MiB theo phép đạt ngưỡng trở lên, warning ở ngưỡng mềm 512 KiB | Rủi ro biên tạm thời chờ fixture đúng ngưỡng qua analyzer chính thức |
| `file-name` ký tự ngoài tập cho phép | MUST chỉ alphanumeric cùng gạch dưới, gạch ngang và dấu chấm | error áp sẵn trên từng đoạn đường dẫn kể cả thư mục | Giữ như hiện tại |
| `relative-paths` tham chiếu bắt đầu bằng `/` | MUST chỉ dùng đường tương đối | error cho HTML và CSS hiện quét, ghi rõ JS runtime chưa được quét | Giữ như hiện tại |
| `no-external-resource` tải asset ngoài trong HTML và CSS | MUST NOT gọi ngoài trừ API Google hoặc YouTube được yêu cầu rõ và mọi dữ liệu game nằm trong bundle | error cho tải asset ngoài, không mở ngoại lệ mặc định cho Google Fonts và ưu tiên tự host font trong bundle | Mở đúng `fonts.googleapis.com` và `fonts.gstatic.com` chỉ sau khi Test Suite với CSP và Portal cùng xanh trên biến thể thật |
| `href` thẻ neo dẫn ra ngoài | Lệnh cấm link ngoài có ngoại lệ link kênh theo trang trợ giúp kênh | Rule warning riêng được acknowledge khi Reviewer xác nhận kênh thuộc game hoặc creator, tách khỏi tải asset vẫn error | Chờ tách rule khỏi `no-external-resource` |
| `no-external-network` host lạ trong chuỗi JS | MUST NOT gọi ngoài và FAQ không miễn trừ analytics nội bộ | warning vì chuỗi xuất hiện không chứng minh có tải mạng thật, ngoại lệ `www.w3.org` trong code là suy luận nội bộ cho chuỗi namespace chứ không phải của Portal | Giữ warning |
| `no-eval` | Quyền từ chối tùy quyết định khi không đánh giá được tuân thủ | warning với thông điệp rủi ro bị từ chối thay vì lệnh cấm tuyệt đối | Chờ sửa thông điệp |
| `no-web-worker` | Quyền từ chối tùy quyết định cùng nhóm với eval | warning với thông điệp rủi ro bị từ chối | Giữ warning |
| `no-webassembly` file `.wasm` | Quyền từ chối tùy quyết định nhưng FAQ Unity mô tả đường tiền nén zip và tự giải nén để đạt chứng nhận | warning với thông điệp WASM có đường đạt điều kiện chứ không mặc định là cấm | Chờ sửa thông điệp |
| `no-navigator-language` | MUST NOT dùng `navigator.language` và `navigator.languages`, game phải hỗ trợ tiếng Anh | warning tĩnh vì thư viện có thể chứa mã game không dùng tới, chỉ acknowledge khi có bằng chứng không kích hoạt | Giữ warning |
| `no-other-save-mechanism` | MUST NOT dùng cơ chế khác để lưu tiến trình trong Playables, SDK reference có ví dụ localStorage khi ngoài môi trường Playables | warning có phạm vi cho tiến trình trong Playables, fallback ngoài môi trường theo `IN_PLAYABLES_ENV` không kết luận là vi phạm và chỉ acknowledge khi có bằng chứng khóa theo ngữ cảnh | Chờ sửa thông điệp và phạm vi |
| `no-page-visibility` | MUST NOT dùng Page Visibility API và chỉ dùng `onPause` cùng `onResume` | warning tĩnh kèm acknowledge cho mã engine không kích hoạt | Giữ warning |
| `stale-allow-entry`, allowlist và `--strict` | Không có cơ chế acknowledge tương đương trong tài liệu Portal, FAQ chỉ khớp ở điểm error không miễn trừ | Quản trị nội bộ của factory, error không acknowledge được, warning thừa nhận phải có lý do kiểm chứng được và phạm vi hẹp nhất, mục stale bị strict buộc xóa, cấm dùng allowlist cho ngoại lệ tổng bundle ngoài 250 MiB vì đường đó thuộc hồ sơ hỗ trợ riêng | Giữ như hiện tại trừ cấm waive tổng bundle ghi thêm vào validator của allowlist |

## Bằng chứng còn thiếu để chốt các dòng tạm thời

Fixture đúng 262144000 byte và đúng 31457280 byte qua analyzer chính thức phân xử biên dung lượng.
Fixture đúng 8000 file và 8001 file qua analyzer phân xử biên số file.
Biến thể chỉ dùng Google Fonts và chỉ có link kênh qua Test Suite với header CSP rồi đọc Changes needed của Portal phân xử hai ngoại lệ tài nguyên ngoài.
Biến thể thẻ SDK kèm `defer` và `module` qua Test Suite và Portal phân xử việc mở lại từng thuộc tính.
Nhật ký runtime ở Test Suite cho thấy từng API heuristic có được gọi thật hay chỉ nằm trong thư viện để giữ mức warning hiện tại.
