# Kế hoạch Factory vX.Y

> Kế hoạch · <ngày>
> Cơ sở: [hồi cứu vX.Y-1](../vX.Y-1/retrospective.md), [bảng chỉ số](../metrics.md), [sổ luật](../rule-ledger.md).
> Trạng thái: <nháp | đã chốt | đang chạy | đã đóng>

<!-- Chép file này sang docs/factory/versions/vX.Y/plan.md rồi điền. Xoá các ghi chú dạng này khi điền xong. -->

## 1. Mục tiêu

<Một hoặc hai câu: sau phiên bản này, factory làm được gì mà phiên bản trước chưa làm được.>

| Chỉ số (định nghĩa trong `metrics.md`) | vX.Y-1 thực tế | Đích vX.Y |
| -------------------------------------- | -------------- | --------- |
| Lần người tự chẩn đoán                 |                |           |
| Tin nhắn của người ngoài kế hoạch      |                |           |
| Phút đứng im, không tính đêm           |                |           |
| ...                                    |                |           |

## 2. Giả thuyết

Mỗi thay đổi một dòng.
Thay đổi không gắn với chỉ số nào thì ghi "không đo" ở cột chỉ số và nói lý do ở cột cách kiểm.

| #   | Thay đổi | Issue | Chỉ số bị tác động | Hiện tại | Dự kiến | Cách kiểm sau lần chạy |
| --- | -------- | ----- | ------------------ | -------- | ------- | ---------------------- |
| H1  |          |       |                    |          |         |                        |

## 3. Ngoài phạm vi

- <Việc có giá trị nhưng cố ý để lại, kèm lý do.>

## 4. Game dùng để đo

| Mục                      | Nội dung                                                   |
| ------------------------ | ---------------------------------------------------------- |
| Game và slug             |                                                            |
| Vì sao chọn              | <so trực tiếp với game trước, hay thử một loại game mới>   |
| Số issue dự kiến         |                                                            |
| Số tiêu chí nghiệm thu   |                                                            |
| Phần dễ gây khó cho test | <hoạt ảnh theo thời gian, ngẫu nhiên, lưu, nhiều màn, ...> |
| So với game của vX.Y-1   | <khó hơn, tương đương hay dễ hơn, và ở chỗ nào>            |

## 5. Cấu hình lần chạy

Điền ngay trước khi giao game; thứ gì đổi giữa chừng thì ghi thêm dòng, không sửa dòng cũ.

| Mục                                       | Giá trị                                       |
| ----------------------------------------- | --------------------------------------------- |
| Commit `main` lúc giao game               | `<sha>` (nhãn `factory-vX.Y` nếu có)          |
| PR vào `main` đồng bộ vào game giữa chừng | <PR, giờ đồng bộ, đổi gì>                     |
| Máy chạy bot                              | <máy cá nhân, VPS nào, cấu hình>              |
| Phiên bản MausBot                         |                                               |
| Model của Chief                           |                                               |
| Model của Builder                         |                                               |
| Model của Reviewer                        |                                               |
| Tài khoản Claude và ChatGPT của bot       | <riêng cho bot, hay dùng chung với người>     |
| Hạn mức gói trước khi chạy                | <phần trăm khung 5 giờ và khung tuần mỗi gói> |
| Đường dẫn log MausBot                     | <để chạy `pnpm factory report --mausbot-log`> |

## 6. Quyết định cần người chốt

1. <Câu hỏi, các lựa chọn, đề xuất.>

## 7. Danh sách issue

| Mã  | Ưu tiên | GitHub | Giả thuyết | Tiêu đề | Phụ thuộc | Phạm vi |
| --- | ------- | ------ | ---------- | ------- | --------- | ------- |
|     |         |        | H1         |         |           |         |

Chi tiết từng issue (mục tiêu, phạm vi, tiêu chí nghiệm thu, bằng chứng, ngoài phạm vi) viết thẳng trong issue trên GitHub.
