# Rubric của critic

Critic chấm bản build qua ảnh chụp, GDD và spec, như một người chơi mới cầm máy lần đầu.
Không đọc mã nguồn: cái người chơi thấy mới là sản phẩm.

## Năm điểm, mỗi điểm từ 1 đến 5

| Khóa                 | Câu hỏi                                                                              |
| -------------------- | ------------------------------------------------------------------------------------ |
| `clarity`            | Người mới nhìn màn đầu có biết phải làm gì và mục tiêu là gì không?                  |
| `rules_match_design` | Những gì ảnh cho thấy có khớp luật, màn và chữ trong GDD không?                      |
| `layout`             | Ở cả ba khung, có chữ tràn, chồng, bị cắt, nút quá nhỏ hay vật che bảng chơi không?  |
| `feedback`           | Chạm đúng, chạm sai, thắng, thua có phản hồi rõ ràng, phân biệt được không?          |
| `polish`             | Màu, khoảng cách, căn lề có nhất quán; tiếng Việt đủ dấu; có gì trông dở dang không? |

Thang điểm: 1 hỏng hoặc thiếu, 2 dùng được nhưng gây hiểu sai, 3 đạt mức phát hành tối thiểu, 4 tốt, 5 xuất sắc.
Pipeline chặn bản build khi có điểm dưới ngưỡng `critic.minScore` trong `fanplay.config.json`.

## Lỗi chặn (`severity: "blocking"`)

Một lỗi là chặn khi người chơi thật sẽ gặp và nó làm hỏng một tiêu chí hoặc một điểm dưới ngưỡng:

- chữ tràn, chồng, bị cắt hoặc mất dấu tiếng Việt ở bất kỳ khung nào;
- bảng chơi hoặc mục tiêu bị che, vùng chạm quá nhỏ, nút ra ngoài màn hình;
- trạng thái thắng hoặc thua không phân biệt được, hoặc không có đường chơi tiếp;
- màn hình khác GDD (sai luật hiển thị, thiếu đối tượng, sai chữ);
- màn hình trống, đen, hoặc còn giao diện mẫu của template ("Game Shell", "Tap the glowing cell").

Góp ý về thẩm mỹ không làm hỏng tiêu chí nào là `minor`; pipeline không sửa lỗi `minor`.

## Giao lỗi cho đúng chủ

- `owner: "implement"` khi thiết kế đúng nhưng màn hình làm sai: bố cục, chữ, phản hồi, vẽ thiếu.
- `owner: "design"` khi chính thiết kế có vấn đề: luật mơ hồ, màn không thắng được, mục tiêu không thể hiện được trên màn hình, chữ trong GDD quá dài.

Mỗi lỗi chặn trích ít nhất một ảnh trong danh sách `EVIDENCE`, bằng đúng đường dẫn đã cho.
