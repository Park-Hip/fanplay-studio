# Mẫu GAME_DESIGN.md

`GAME_DESIGN.md` là nửa đọc-bằng-người của thiết kế; `design/spec.json` là nửa máy đọc ([spec-schema.md](spec-schema.md)).
Hai nửa phải nói cùng một điều: tiêu chí, màn và lời giải trong GDD khớp từng mục với spec.
Gate kiểm đủ chín mục đánh số dưới đây, đúng thứ tự, tiêu đề bắt đầu bằng `## <số>. `, và không còn chữ `TODO`.
Viết tiếng Việt; chuỗi hiển thị trong game ghi cả `en` và `vi`.

```markdown
# <Tên tiếng Việt> (<Tên tiếng Anh>)

## 1. Tóm tắt

Một câu logline. Ai chơi (13+), chơi trên điện thoại hay máy tính, một ván dài bao lâu (30-120 giây).
Điều gì làm game này đáng chơi lại: cảm giác chính người chơi nhận được.

## 2. Vòng chơi

Vòng chơi 30 giây: người chơi thấy gì, làm gì, game phản hồi ra sao, khi nào thắng, khi nào thua.
Một cơ chế chính duy nhất. Nêu rõ trạng thái thua (hết lượt, hết giờ, sai nước) và cách chơi lại.

## 3. Luật và điều khiển

Bảng hợp đồng cơ chế, mỗi hàng là một luật kiểm được:

| Thao tác | Điều kiện | Kết quả | Bắt buộc / cấm |
| -------- | --------- | ------- | -------------- |

Chỉ dùng chạm (tap) và, nếu cần, kéo (drag). Chuột trên máy tính hành xử giống chạm.
Ghi rõ thao tác không hợp lệ thì game làm gì (bỏ qua, rung nhẹ, trừ lượt).

## 4. Màn chơi

Mô hình dữ liệu một màn (các trường trong `levels[]` của spec) và ý nghĩa từng trường.
Bảng các màn: mục tiêu, độ khó, điều mới người chơi học được, lời giải tóm tắt.
Đường cong độ khó: màn 1 dạy cơ chế, màn 2 có một lựa chọn sai rõ ràng, màn 3 trở đi kết hợp.
Lời giải ghi trong spec là chuỗi bước chạm; nêu cách tự kiểm lời giải đúng (lần theo từng bước trên bảng).

## 5. Bố cục và hình ảnh

Bố cục theo ba khung: điện thoại dọc, máy tính ngang, vuông. Vùng nào chứa bảng chơi, chữ, nút.
Kích thước tương đối (tỷ lệ theo cạnh ngắn của màn hình), vùng chạm tối thiểu khoảng 44 CSS pixel.
Bảng màu (mã hex), hình khối dùng cho từng đối tượng; game vẽ bằng code, không dùng ảnh ngoài.
Phản hồi thị giác cho từng sự kiện: chạm đúng, chạm sai, thắng, thua.

## 6. Chữ hiển thị

Bảng mọi chuỗi trên màn hình:

| Khóa | en  | vi  |
| ---- | --- | --- |

Chuỗi ngắn để không tràn ở khung điện thoại dọc. Tiếng Việt đủ dấu.

## 7. Lưu game

Trường lưu qua `kit.save` (ví dụ màn cao nhất đã mở, số sao), khi nào ghi (qua màn, hết ván).
Khi mở lại game, người chơi thấy gì.

## 8. Tiêu chí nghiệm thu

Bảng trùng khớp với `objectives` trong spec:

| Mã  | Thao tác | Kết quả mong đợi | Kiểm bằng |
| --- | -------- | ---------------- | --------- |

`Kiểm bằng` là `test` (test tự động qua giao diện), `playthrough` (chơi lời giải màn 1-3) hoặc `visual` (critic xem ảnh).
Mỗi tiêu chí là một hành vi quan sát được, không phải cảm nhận ("chữ thắng hiện và không che bảng" thay vì "đẹp").

## 9. Ngoài phạm vi

Những gì cố ý không làm trong bản này (nhạc, bảng xếp hạng, nhiều chế độ...).
```

## Phạm vi một lượt

- Game theo lượt hoặc theo màn, một cơ chế chính, ít nhất ba màn có lời giải là chuỗi chạm hữu hạn.
- Không thời gian thực đòi phản xạ theo khung hình, không nhiều người chơi, không mạng, không tài khoản.
- Không IP của bên thứ ba (nhân vật, thương hiệu, tên game có sẵn); nội dung hợp 13+.
- Ý tưởng nằm ngoài phạm vi thì trả `status: "blocked"` kèm lý do và gợi ý một phiên bản vừa phạm vi.
