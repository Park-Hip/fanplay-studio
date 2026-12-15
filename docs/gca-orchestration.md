# Điều phối GCA

Tài liệu này ghi quyết định tiền kiểm của cổng pipeline trước các ticket GCA 03, 04 và 07.
Hợp đồng #142 đã được supervisor duyệt nên ticket #144 nối kế hoạch hình ảnh vào cổng thiết kế trong đợt này.
Ticket #145 và #148 không thuộc đợt triển khai này.
Phần dưới mô tả cách nhận diện game nguồn cho gate file khóa và cách cổng thiết kế xử lý kế hoạch hình ảnh.

## Kế hoạch hình ảnh ở cổng thiết kế

Mọi lượt mới qua `runPipeline` đều yêu cầu kế hoạch hình ảnh tại `design/visual-plan.json`.
Pipeline truyền `VISUAL_PLAN_PATH` cho design-agent ở cả lượt tạo mới và lượt sửa.
Design-agent ghi kế hoạch hình ảnh cùng GDD và spec cho màn chơi chính.
`designGate` nhận tùy chọn `requireVisualPlan` và mặc định không bắt buộc để giữ tương thích với game cũ.
Chế độ mặc định vẫn kiểm cấu trúc khi game cũ đã có sẵn kế hoạch hình ảnh.
Cổng thiết kế dùng `validateVisualPlan` chỉ để kiểm cấu trúc và không đòi ảnh mẫu hay manifest tồn tại.
Pipeline tạo ảnh mẫu trong `art/` và PNG runtime trong `public/generated/` ở công đoạn sau.
Pipeline ghi manifest tại `public/generated/manifest.json` sau khi đo file thật.
Cổng thiết kế báo lỗi riêng cho kế hoạch bị thiếu, JSON hỏng, định danh trùng, vùng tham chiếu sai, thiếu tài nguyên bắt buộc và đường dẫn ảnh mẫu sai vùng `art/`.
Lỗi cổng thiết kế đi vào vòng lặp sửa của design hiện hữu và lượt chỉ qua khi cổng đạt.
Các tiêu chí `"verify": "visual"` của spec phải nêu mọi định danh của tài nguyên bắt buộc như một định danh đầy đủ trong `action` hoặc `expected`.
Một tiêu chí hình ảnh có thể nêu nhiều định danh bắt buộc trong cùng một câu.
Các tiêu chí hình ảnh đó cho phép ảnh chụp của lượt verify chứng minh từng tài nguyên bắt buộc hiện trên màn hình.
Ví dụ production dùng ảnh mẫu `1024x768` hoặc `768x1024`.
Kích thước `16x12` của bộ fixture chỉ dùng trong kiểm thử đơn vị.
PNG đóng gói cùng bản build được phép dùng bằng đường dẫn tương đối.
Tài nguyên từ mạng ngoài khi chơi vẫn bị cấm như luật Playables hiện hữu.

## Nhận diện game nguồn

Gate file khóa chỉ liệt kê các thư mục con của `games/` còn chứa file nguồn.
File thuộc `dist/`, `node_modules/`, `.playtest/`, `test-results/`, `playwright-report/` hoặc `.factory/` không tính là file nguồn.
Thư mục chỉ còn đầu ra build, phụ thuộc đã cài hoặc bằng chứng không được coi là game nguồn.
Game còn file nguồn vẫn bị gate kiểm đầy đủ, kể cả khi game đó thiếu `package.json` hoặc thiếu một file khóa.
`package.json` không được dùng làm điều kiện lọc duy nhất vì cách lọc đó sẽ bỏ sót game hỏng.
Hai thư mục cũ còn sót tại máy hiện chỉ chứa đầu ra nên không còn bị tính là game nguồn, nhưng chúng không bị xóa hay khôi phục trong đợt này.

## Bài học từ GCA áp dụng trong đợt này

Gate cấu trúc của GCA coi file nguồn bắt buộc bị thiếu là lỗi thay vì bỏ qua âm thầm.
Fanplay giữ nguyên tắc fail-closed đó cho mọi game còn nguồn.
Danh sách file bắt buộc và cách tổ chức thư mục của GCA không được chép máy móc vì Fanplay dùng template và hợp đồng Playables riêng.

## Bài học từ GCA cho kế hoạch hình ảnh

Mọi đường dẫn dưới đây trỏ tới mã GCA tại commit `ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824`.
GCA đo vị trí bằng hộp chuẩn hóa từ `detect_layout` rồi mới đổi hộp đó thành ảnh cắt bằng `ground_crop`.
Fanplay áp dụng bài học đó bằng cách chốt `referenceRegion` chuẩn hóa trong kế hoạch và buộc manifest giữ đúng vùng đó.
GCA phân biệt rõ hộp cắt trong ảnh mẫu với kích thước và vị trí hiển thị trong cảnh.
Fanplay ghi rõ vùng tham chiếu không phải vị trí hay kích thước hiển thị và để mục 5 của GDD quyết phần hiển thị.
GCA giữ một khóa hình ảnh trên một trục xuyên suốt từ kế hoạch bố cục tới hàng tài nguyên và UI.
Fanplay giữ cùng nguyên tắc đó bằng định danh tài nguyên dùng chung trong kế hoạch, manifest, GDD mục 5 và tiêu chí hình ảnh.
GCA không áp dụng nguyên văn vì Fanplay chốt một ảnh mẫu cho màn chính, PNG tĩnh và cổng cấu trúc riêng tại thời điểm thiết kế.
Chưa áp dụng `detect_layout` bằng mô hình thị giác và `ground_crop` ở cổng thiết kế vì kế hoạch được viết trước khi ảnh mẫu tồn tại.
