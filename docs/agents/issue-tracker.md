# Theo dõi công việc bằng GitHub Issues

Ticket của repo được quản lý tại [Park-Hip/fanplay-studio](https://github.com/Park-Hip/fanplay-studio/issues).
Người vận hành đã chọn GitHub Issues cho kế hoạch áp dụng GCA.

Dùng GitHub CLI với repo đích được chỉ rõ khi đọc hoặc ghi ticket.
Khi xuất bản một kế hoạch đã duyệt, tạo một issue cho mỗi ticket theo thứ tự phụ thuộc.
Ghi quan hệ chặn bằng native issue dependencies của GitHub; nếu tính năng không khả dụng, ghi các issue chặn trong phần `Blocked by` của từng ticket.
Dùng file nội dung và `--body-file` cho nội dung nhiều dòng.
Không đóng hoặc sửa issue cha khi chia ticket.

Ticket đủ điều kiện giao agent dùng nhãn `ready-for-agent`.
Agent chỉ nhận ticket khi mọi ticket chặn đã hoàn tất.
PR bên ngoài không được dùng làm nguồn yêu cầu triage.
