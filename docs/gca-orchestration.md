# Điều phối GCA

Tài liệu này ghi quyết định tiền kiểm của cổng pipeline trước các ticket GCA 03, 04 và 07.
Ba ticket đó vẫn chưa được triển khai vì hợp đồng #142 chưa được supervisor duyệt.
Phần dưới chỉ mô tả cách nhận diện game nguồn cho gate file khóa trong đợt chuẩn bị này.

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
