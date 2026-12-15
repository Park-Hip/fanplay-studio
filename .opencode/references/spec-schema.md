# design/spec.json

Hợp đồng máy đọc của thiết kế.
Design-agent là người ghi duy nhất; code game đọc nó qua `src/spec.ts`, test playthrough đọc lời giải trực tiếp từ nó, pipeline kiểm nó bằng `validateSpec` (`packages/pipeline/src/spec.ts`).

## Trường

| Trường                  | Kiểu                                      | Luật                                                                     |
| ----------------------- | ----------------------------------------- | ------------------------------------------------------------------------ |
| `schemaVersion`         | `1`                                       | Bắt buộc                                                                 |
| `title`                 | `{ "en": string, "vi": string }`          | Không rỗng, tối đa 40 ký tự mỗi ngôn ngữ                                 |
| `summary`               | string                                    | Một câu tiếng Việt                                                       |
| `levels`                | mảng                                      | Ít nhất `MIN_LEVELS` màn; `id` là 1, 2, 3... đúng thứ tự                 |
| `levels[].solution`     | mảng bước, không rỗng                     | Chuỗi bước chạm thắng màn đó, từ trạng thái đầu màn                      |
| `levels[].*`            | tùy game                                  | Dữ liệu màn (kích thước bảng, vị trí, số lượt...), mô tả ở mục 4 của GDD |
| `objectives`            | mảng                                      | Ít nhất `MIN_OBJECTIVES` mục; ít nhất một mục `verify: "test"`           |
| `objectives[].id`       | `"AC1"`, `"AC2"`...                       | Duy nhất                                                                 |
| `objectives[].action`   | string                                    | Thao tác của người chơi                                                  |
| `objectives[].expected` | string                                    | Kết quả quan sát được                                                    |
| `objectives[].verify`   | `"test"`, `"playthrough"` hoặc `"visual"` | Cách chứng minh (xem dưới)                                               |

## Bước trong lời giải

Mỗi bước là một object JSON nhỏ mô tả một lần chạm bằng dữ liệu của game, không bằng tọa độ màn hình, ví dụ `{ "cell": 5 }` hoặc `{ "row": 1, "col": 2 }`.
Test playthrough đưa từng bước cho hook `pointFor(step)` của game để biết chạm ở đâu, rồi chạm thật vào giao diện.
Sau bước cuối, màn phải ở trạng thái thắng; nút "màn tiếp" phải đưa tới màn sau.
Lời giải phải đúng theo luật trong GDD: tự lần theo từng bước trên dữ liệu màn trước khi ghi.

## Cách chứng minh tiêu chí

- `test`: một test gameplay có tên bắt đầu bằng `[ACn]` qua ở cả ba khung hình.
  Dùng cho hành vi cụ thể: chạm sai không đổi gì, hết lượt thì thua, chơi lại, lưu và mở lại.
- `playthrough`: hợp đồng playthrough chơi lời giải màn 1-3 qua giao diện thật ở cả ba khung hình.
  Dùng cho "các màn đều thắng được".
- `visual`: critic xem ảnh chụp trong lượt verify.
  Dùng cho điều chỉ mắt người thấy được: chữ không chồng, bảng không bị che, phản hồi thắng rõ ràng.
  Mỗi tiêu chí `visual` cần một ảnh chụp đúng khoảnh khắc; implement-agent chụp bằng `game.evidence(...)`.

Tiêu chí thiếu bằng chứng được tính là `chưa kiểm`, không bị bỏ khỏi mẫu số.

## Ví dụ

```json
{
  "schemaVersion": 1,
  "title": { "en": "Lamp Turn", "vi": "Chuyển Đèn" },
  "summary": "Xoay các ô dây dẫn để nối nguồn sáng tới bóng đèn trong số lượt cho phép.",
  "levels": [
    {
      "id": 1,
      "cols": 3,
      "rows": 3,
      "moves": 2,
      "tiles": ["S", "I1", ".", ".", "L0", ".", ".", "I0", "E"],
      "solution": [{ "cell": 1 }, { "cell": 4 }]
    }
  ],
  "objectives": [
    {
      "id": "AC1",
      "action": "Chạm một ô dây dẫn",
      "expected": "Ô xoay 90 độ theo chiều kim đồng hồ và số lượt giảm 1",
      "verify": "test"
    },
    {
      "id": "AC2",
      "action": "Chơi lời giải màn 1 đến 3",
      "expected": "Đèn sáng và màn chuyển sang thắng",
      "verify": "playthrough"
    },
    {
      "id": "AC3",
      "action": "Dùng hết lượt mà chưa nối được",
      "expected": "Màn báo thua và có nút chơi lại",
      "verify": "test"
    },
    {
      "id": "AC4",
      "action": "Thắng màn trên điện thoại dọc",
      "expected": "Chữ thắng và nút màn tiếp hiện rõ, không che bảng",
      "verify": "visual"
    }
  ]
}
```
