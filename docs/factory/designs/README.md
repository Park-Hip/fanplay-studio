# Thiết kế

Đề xuất thiết kế lớn, chưa chốt: gom nhiều practice thành một hướng đi, so phương án, nêu thứ tự làm.
Thiết kế không phải quyết định; khi chọn làm phần nào thì phần đó thành ADR trong [decisions/](../decisions/README.md).

## Quy ước

- Tên file `kebab-case`, có số phiên bản nếu thay thế bản cũ (`foundation-v1.md`, `foundation-v2.md`).
- Dòng đầu ghi trạng thái: `Proposed`, `Partly accepted` (kèm ADR), `Superseded by ...` hoặc `Abandoned`.
- Mỗi đề xuất trỏ tới practice (`P-NNN`) và câu hỏi (`Q-NNN`); không chép lại bằng chứng.

## Danh sách

| Thiết kế                        | Trạng thái | Tóm tắt                                                                             |
| ------------------------------- | ---------- | ----------------------------------------------------------------------------------- |
| [Nền tảng v1](foundation-v1.md) | Proposed   | Xây lại nền tảng theo 6 giai đoạn: đo, tin cậy, oracle, quy trình, duyệt, phát hành |
