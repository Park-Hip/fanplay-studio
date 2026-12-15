# Kế hoạch hình ảnh cho màn chính

Kế hoạch hình ảnh là nửa thứ ba của thiết kế, nằm tại `design/visual-plan.json` và do design-agent ghi.
File này có `schemaVersion: 1` và được pipeline kiểm bằng `validateVisualPlan` tại cổng thiết kế.
Cổng thiết kế chỉ kiểm cấu trúc của kế hoạch tại thời điểm thiết kế.
Cổng thiết kế không đòi ảnh mẫu hay manifest tồn tại, vì pipeline mới tạo ảnh trong công đoạn tiếp theo.
Design-agent không ghi hash và không ghi kích thước đo của file chưa tồn tại.
Manifest đo file thật thuộc về pipeline và nằm tại `public/generated/manifest.json`.
Thư mục `art/` và thư mục `public/generated/` do pipeline ghi, nên design-agent không ghi vào hai thư mục đó.
Tài liệu này không đặt runtime, model, thời gian chờ hay ngưỡng điểm vào prompt.
Các giá trị vận hành đó nằm trong `fanplay.config.json` và trong mã của pipeline.

## Ảnh mẫu

Trường `sample` mô tả đúng một ảnh mẫu của màn chơi chính.
Trường `sample.id` là định danh ổn định viết thường nối bằng dấu gạch ngang.
Trường `sample.path` là đường dẫn tương đối trong thư mục game và phải nằm trong thư mục `art/`.
Trường `sample.path` không được là URL và không được chỉ ra ngoài thư mục game.
Trường `sample.width` và `sample.height` là kích thước dự định của ảnh mẫu theo pixel.
Ví dụ production dùng `1024x768` cho màn chính ngang hoặc `768x1024` cho màn chính dọc.
Mỗi cạnh của ảnh mẫu production nằm trong khoảng `256..1920`.
Kích thước `16x12` chỉ dành cho fixture trong kiểm thử đơn vị và không dùng làm ví dụ production.
Trường `sample.prompt` là câu lệnh dùng để tạo ảnh mẫu.
Câu lệnh ảnh mẫu mô tả màn chính dạng phẳng hai chiều nhìn từ trên xuống hoặc nhìn ngang.
Câu lệnh ảnh mẫu nêu vị trí tương đối của từng đối tượng để vùng tham chiếu bên dưới cắt đúng đối tượng.
Câu lệnh ảnh mẫu không chứa chữ, số và nhãn sẽ đóng băng giá trị thay đổi theo tiến độ chơi.
Pipeline tạo ảnh mẫu đúng kích thước đã khai báo để manifest khớp với kế hoạch.

## Tài nguyên

Mảng `assets` có ít nhất một tài nguyên.
Định danh của ảnh mẫu và định danh của mọi tài nguyên dùng chung một không gian định danh.
Không định danh nào được trùng nhau trong cùng một kế hoạch.
Pipeline dùng lại định danh của tài nguyên trong manifest và trong đường dẫn `public/generated/<id>.png`.
Định danh đã chốt không đổi theo thứ tự trong mảng.

| Trường            | Kiểu    | Luật                                                                  |
| ----------------- | ------- | --------------------------------------------------------------------- |
| `id`              | string  | Định danh ổn định, không trùng với ảnh mẫu hay tài nguyên khác        |
| `role`            | string  | Tài nguyên là gì và người chơi tương tác với nó như thế nào           |
| `appearsIn`       | string  | Nơi tài nguyên xuất hiện trên màn hình của màn chính                  |
| `required`        | boolean | `true` nghĩa là pipeline phải tạo tài nguyên này và game phải dùng nó |
| `referenceRegion` | object  | Vùng chuẩn hóa trong ảnh mẫu mà hình của tài nguyên lấy từ đó         |

Trường `role` trả lời câu hỏi tài nguyên là đối tượng gì trong lối chơi.
Trường `appearsIn` trả lời câu hỏi tài nguyên hiện trên màn hình ở đâu trong màn chính.
Kế hoạch phải có ít nhất một tài nguyên với `"required": true`.
Tài nguyên có `"required": true` phải xuất hiện trong manifest sau khi pipeline tạo ảnh.
Tài nguyên có `"required": false` có thể vắng mặt trong manifest.
Game dùng tài nguyên bắt buộc bằng định danh trong kế hoạch thay vì tự đoán tên file.

## Vùng tham chiếu chuẩn hóa

Trường `referenceRegion` có bốn số là `x`, `y`, `width` và `height`.
Bốn số này chuẩn hóa theo ảnh mẫu với gốc ở góc trên bên trái.
Mỗi số nằm trong khoảng từ 0 đến 1 và `width` cùng `height` phải lớn hơn 0.
Tổng `x + width` không vượt quá 1 và tổng `y + height` không vượt quá 1.
Vùng tham chiếu chỉ nói hình của tài nguyên lấy từ đâu trong ảnh mẫu.
Vùng tham chiếu không phải vị trí hiển thị của tài nguyên trong game.
Vùng tham chiếu cũng không phải kích thước hiển thị của tài nguyên trong game.
Thiết kế tự quyết vị trí và kích thước hiển thị trong mục 5 của GDD.
Game co giãn PNG đã đóng gói theo bố cục của ba khung hình thay vì bê nguyên vùng chuẩn hóa sang màn hình.

## Liên kết với GDD và spec

Mục 5 của GDD liệt kê từng tài nguyên bắt buộc bằng đúng `id` trong kế hoạch hình ảnh.
Mục 5 của GDD ghi `role` và `appearsIn` khớp với kế hoạch hình ảnh.
Mục 5 của GDD quyết vị trí và kích thước hiển thị riêng cho ba khung hình.
Mọi định danh của tài nguyên bắt buộc phải xuất hiện như một định danh đầy đủ trong `action` hoặc `expected` của ít nhất một tiêu chí với `"verify": "visual"`.
Một tiêu chí hình ảnh có thể nêu nhiều định danh bắt buộc trong cùng một câu.
Định danh chỉ xuất hiện bên trong một từ dài hơn không được tính là đã nêu.
Tiêu chí hình ảnh mô tả khoảnh khắc chụp được cảnh từng tài nguyên bắt buộc đang hiện trên màn hình.
Cổng thiết kế báo lỗi kèm danh sách định danh bắt buộc còn thiếu khi một định danh chưa được nêu như định danh đầy đủ.
PNG do pipeline tạo và đóng gói cùng bản build được phép dùng trong game.
Game nạp PNG bằng URL tương đối `generated/<id>.png` vì Vite phục vụ thư mục `public/` ở gốc bản build.
Game không tải tài nguyên từ mạng ngoài khi chơi.

## Ví dụ production

```json
{
  "schemaVersion": 1,
  "sample": {
    "id": "main-level",
    "path": "art/reference/main.png",
    "width": 1024,
    "height": 768,
    "prompt": "Flat 2D top-down puzzle board on a plain background: a pipe source and rotatable pipe tiles on the left two thirds, a small green sprout in a pot on the right, no text, no letters, no numbers."
  },
  "assets": [
    {
      "id": "pipe-source",
      "role": "pipe source the player rotates",
      "appearsIn": "main level, left third of the board",
      "required": true,
      "referenceRegion": { "x": 0.04, "y": 0.28, "width": 0.22, "height": 0.44 }
    },
    {
      "id": "sprout-goal",
      "role": "sprout the pipes must reach",
      "appearsIn": "main level, right edge of the board",
      "required": true,
      "referenceRegion": { "x": 0.78, "y": 0.34, "width": 0.14, "height": 0.42 }
    }
  ]
}
```
