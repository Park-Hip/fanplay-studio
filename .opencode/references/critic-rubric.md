# Rubric của critic

Critic chấm bản build qua ảnh chụp runtime, GDD và spec, như một người chơi mới cầm máy lần đầu.
Khi game có hợp đồng hình ảnh, critic còn đọc kế hoạch hình ảnh, manifest và ảnh mẫu tham chiếu để đối chiếu.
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

## Ảnh mẫu không chứng minh được runtime

Ảnh mẫu là hình thiết kế dự kiến của màn chính.
PNG trong manifest là tài nguyên đóng gói đưa vào bản build.
Cả hai chỉ là tham chiếu để đối chiếu, không chứng minh tài nguyên đang hiện trên màn hình khi chơi.
Tiêu chí `visual` nêu định danh đầy đủ của tài nguyên bắt buộc trong `action` hoặc `expected` chỉ đạt khi ảnh runtime của đúng lượt verify cho thấy tài nguyên đó ở cả ba khung hình.
Critic phải trích đúng các ảnh runtime đó cho từng tài nguyên và từng khung hình.
So ảnh runtime với ảnh mẫu, `role` và `appearsIn` trong kế hoạch hình ảnh để đánh giá hình dạng, vị trí, kích thước và khả năng đọc của tài nguyên.
Tài nguyên thiếu, sai hình, bị che hoặc bị cắt trong ảnh runtime là lỗi chặn.
Thiếu ảnh runtime cho một tài nguyên hoặc một khung hình thì tiêu chí là chưa kiểm, không phải đạt.
Ảnh mẫu, PNG trong manifest hay ảnh của lượt verify khác không bao giờ thay được ảnh runtime cần thiết.

## Lỗi chặn (`severity: "blocking"`)

Một lỗi là chặn khi người chơi thật sẽ gặp và nó làm hỏng một tiêu chí hoặc một điểm dưới ngưỡng:

- chữ tràn, chồng, bị cắt hoặc mất dấu tiếng Việt ở bất kỳ khung nào;
- bảng chơi hoặc mục tiêu bị che, vùng chạm quá nhỏ, nút ra ngoài màn hình;
- trạng thái thắng hoặc thua không phân biệt được, hoặc không có đường chơi tiếp;
- màn hình khác GDD (sai luật hiển thị, thiếu đối tượng, sai chữ);
- tài nguyên bắt buộc thiếu, sai hình hoặc khác xa ảnh mẫu trong ảnh runtime;
- màn hình trống, đen, hoặc còn giao diện mẫu của template ("Game Shell", "Tap the glowing cell").

Góp ý về thẩm mỹ không làm hỏng tiêu chí nào là `minor`; pipeline không sửa lỗi `minor`.

## Giao lỗi cho đúng chủ

- `owner: "implement"` khi thiết kế đúng nhưng màn hình làm sai: bố cục, chữ, phản hồi, vẽ thiếu.
- `owner: "design"` khi chính thiết kế có vấn đề: luật mơ hồ, màn không thắng được, mục tiêu không thể hiện được trên màn hình, chữ trong GDD quá dài.
- `owner: "assets"` khi chính PNG trong manifest sai hình, sai vai trò hoặc khác xa ảnh mẫu dù game hiển thị đúng tài nguyên đó; pipeline tạo lại tài nguyên, vì implement-agent không ghi được `public/generated/`.

Mỗi lỗi chặn trích ít nhất một ảnh trong danh sách `EVIDENCE`, bằng đúng đường dẫn đã cho.
