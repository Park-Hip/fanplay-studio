# Contract E2E và monkey

Type: research
Status: resolved
Blocked by: 02

## Question

Trên bằng chứng của ba game cũ, contract đóng băng và monkey có seed bắt được lỗi thật nào, báo sai và trượt giả bao nhiêu, và phần nào trùng với verify?

## Answer

Số lỗi thật được archive ghi rõ là do contract bắt được bằng đúng tên test là 0, và số lỗi thật monkey bắt được trên game thật cũng là 0, trong đó monkey chỉ tồn tại từ game thứ ba.
Có 6 lỗi sản phẩm lọt qua CI xanh do Reviewer bắt sau, cộng thêm 2 lỗi ngoài sản phẩm lọt CI là xóa test ở tap-dot và harness evidence không xuất ảnh ở color-slide.
Trượt giả đếm được gồm 1 test contract timeout vì máy quá tải, 11 test timeout trong hai lượt quá tải ở color-slide, và 3 cơ chế test chập chờn ở tap-dot, còn monkey trượt giả đếm được là 0 và archive không có tổng lượt chạy từng test nên không tính được tỉ lệ.
Cơ chế contract và monkey đã được chứng minh bắt lỗi trên fixture tổng hợp, nên kết luận là chưa có bằng chứng trên game thật chứ không phải đã chứng minh vô dụng.
Chi tiết bảng lỗi thật và đối chiếu verify nằm ở [e2e-contract-monkey-effectiveness.md](../../../factory/raw/e2e-contract-monkey-effectiveness.md).
