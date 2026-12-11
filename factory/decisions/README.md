# Quyết định

Ngày: 2026-12-11. Trạng thái: vòng mới bắt đầu từ ADR-011; các quyết định trước đó đã vào archive và không còn hiệu lực.

## Đọc nhanh

- Mỗi quyết định lớn của factory là một file ADR (bản ghi quyết định, architecture decision record) trong thư mục này.
- Quyết định lớn là quyết định khó đảo ngược, hoặc đổi luồng, vai trò, cổng hay cách đo của factory; lựa chọn nhỏ hơn chỉ là một dòng trong `plan.md`.
- Mỗi ADR có bảng căn cứ: mỗi lý do trỏ tới bằng chứng, một ràng buộc của dự án, hoặc ghi thẳng là suy luận của ta.
- Cột "Căn cứ yếu nhất" cho biết lý do yếu nhất mà kết luận dựa vào, để thấy ngay quyết định nào còn đứng trên suy luận.
- ADR giữ lý do; factory hiện hành nằm ở [factory.md](../factory.md).

## Danh mục

| Mã                                      | Quyết định                                                                                      | Căn cứ yếu nhất | Trạng thái |
| --------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------- | ---------- |
| [ADR-011](adr-011-adopt-the-rd-loop.md) | Áp dụng nguyên vòng R&D của `intern/rd` cho factory, thêm bốn điểm cho hệ thống agent chạy thật | Thấp            | Đề xuất    |

ADR-001 đến ADR-010 thuộc giai đoạn trước vòng, không còn hiệu lực và nằm ở [archive/decisions/](../archive/decisions/README.md).
Số của chúng không dùng lại.

## Đã xóa

ADR bị thay hoặc không còn là quyết định lớn thì được xóa; số của nó được giữ ở bảng dưới và không dùng lại.
Nội dung cũ xem bằng `git log --all -- factory/decisions/<tên file>`.

| Mã  | Quyết định | Vì sao xóa |
| --- | ---------- | ---------- |

## Trạng thái

| Trạng thái   | Nghĩa                                                                        |
| ------------ | ---------------------------------------------------------------------------- |
| Đề xuất      | Có căn cứ từ nguồn hoặc suy luận, chưa được duyệt                            |
| Đã chấp nhận | Người vận hành đã duyệt; ghi ngày, lý do, và số đo nếu có, ở dòng trạng thái |

Dòng trạng thái của file và cột trạng thái ở bảng trên phải khớp nhau.

## Căn cứ

Mỗi dòng của bảng căn cứ có mã `C1`, `C2`..., một điều ta dựa vào, bằng chứng và độ tin.
Cột bằng chứng là một trong ba loại:

| Loại       | Cột bằng chứng ghi                                                                                                            | Độ tin                                                                                  |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Bằng chứng | Link tới một ý trong [answers.md](../answers.md), mục nguồn trong `raw/`, thẻ học, sự cố hoặc mục có tiêu đề trong `archive/` | Không cao hơn bằng chứng: cao với thẻ học, vừa với một ý, thấp với một phát hiện đơn lẻ |
| Ràng buộc  | `Ràng buộc:` kèm link tới yêu cầu của dự án, kế hoạch vòng, câu hỏi hoặc ADR khác                                             | Ràng buộc                                                                               |
| Suy luận   | `Suy luận của ta`                                                                                                             | Thấp                                                                                    |

Bảng tổng hợp hay đề xuất của ta trong `raw/` không phải bằng chứng; cần ý nào thì link tới mục nguồn hoặc ý trong `answers.md` chứa ý đó.
Ô "Được" của phương án chọn và ô "Mất" của mỗi phương án bị loại nêu lý do bằng mã C.
Dòng "Kết luận" nêu các mã C mà lựa chọn dựa vào; căn cứ yếu nhất trong các mã đó là giá trị của cột "Căn cứ yếu nhất".
Thứ tự từ mạnh tới yếu là ràng buộc, cao, vừa, thấp.
Một ADR có kết luận dựa vào suy luận vẫn được duyệt, nhưng dòng trạng thái ghi rõ "chưa đo".

## Cách viết

Tên file là `adr-NNN-<slug>.md`, số tăng dần và không dùng lại.
Mỗi file theo khung:

```markdown
# ADR-NNN: <Quyết định trong một câu>

Ngày: YYYY-MM-DD. Trạng thái: đề xuất; <đang chờ gì>.

## Đọc nhanh

- Vấn đề, quyết định, hệ quả và việc tiếp theo, mỗi ý một câu.
- Căn cứ: <độ mạnh của các lý do trong một câu, nói rõ ý nào là suy luận>.

## 1. Bối cảnh

Quyết định này phục vụ Q-NNN (tên ngắn).

## 2. Căn cứ

| Mã  | Điều ta dựa vào | Bằng chứng                       | Độ tin    |
| --- | --------------- | -------------------------------- | --------- |
| C1  | <một ý>         | [<tên ý>](../answers.md#<tên-ý>) | Vừa       |
| C2  | <một ý>         | Ràng buộc: <link>                | Ràng buộc |
| C3  | <một ý>         | Suy luận của ta                  | Thấp      |

## 3. Phương án đã xét

| Phương án | Được       | Mất        | Kết quả  |
| --------- | ---------- | ---------- | -------- |
| A. <...>  | <...> (C1) | <...> (C3) | **Chọn** |
| B. <...>  | <...>      | <...> (C2) | Loại     |

**Kết luận:** chọn A vì <...> (C1, C3).

## 4. Quyết định

## 5. Hệ quả

## 6. Xem lại khi
```

Khi một quyết định được duyệt, sửa dòng trạng thái thành `Trạng thái: đã chấp nhận ngày YYYY-MM-DD; <lý do, kèm số đo nếu có>.` và sửa cột ở bảng trên.
Khi một quyết định bị thay, ADR mới ghi trong phần bối cảnh nó thay ADR nào; ADR cũ được xóa và thêm vào bảng "Đã xóa".
PR nào đổi cách factory chạy thì sửa cả [factory.md](../factory.md).
