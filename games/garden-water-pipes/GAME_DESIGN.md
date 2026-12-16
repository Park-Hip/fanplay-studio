# Tưới Nước Cho Cây (Garden Water Pipes)

## 1. Tóm tắt

Người chơi từ 13+ trên điện thoại hoặc máy tính xoay các ô ống bằng chạm để dẫn nước từ vòi nguồn tới chậu cây trong ba màn ngắn, mỗi lượt chơi đầu khoảng 60–120 giây. Cảm giác chính là lúc đường ống khô chuyển xanh dần từ nguồn tới cây và chậu cây nhận nước bật phản hồi vui mắt, khiến người chơi muốn qua màn sau và chơi lại để nối nhanh hơn.

## 2. Vòng chơi

Người chơi thấy bảng ống với nguồn nước ở ô trái nhất, chậu cây ở ô phải nhất của đường đi và các ô ống thẳng/cong màu đất nung khô. Người chơi chạm một ô ống để xoay nó 90 độ theo chiều kim đồng hồ; ngay sau mỗi lần chạm, game tính lại đoạn ống đã nối được từ nguồn và tô xanh những đoạn đó, đoạn chưa nối vẫn màu khô. Khi có đường liên tục từ nguồn tới chậu cây, màn thắng ngay: toàn bộ đường nước xanh, cây hiện giọt nước và nảy nhẹ, chữ thắng hiện cùng nút màn tiếp.

Game không có trạng thái thua, không giới hạn lượt và không có đồng hồ: người chơi xoay tự do cho tới khi nối đúng. Nút chơi lại luôn hiện để đưa màn hiện tại về hướng ống đầu màn bất cứ lúc nào. Thắng màn cuối hiện chữ qua hết và vẫn có nút chơi lại để chơi tiếp.

## 3. Luật và điều khiển

| Thao tác                          | Điều kiện                      | Kết quả                                                                                    | Bắt buộc / cấm     |
| --------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------ | ------------------ |
| Chạm ô ống thẳng hoặc cong        | Đang chơi                      | Ô xoay 90 độ theo chiều kim đồng hồ (cộng 1 modulo 4) và game tính lại đường nước từ nguồn | Bắt buộc           |
| Chạm ô trống, ô nguồn hoặc ô đích | Đang chơi                      | Game bỏ qua: không xoay, không đổi trạng thái, không trừ gì vì game không có lượt          | Cấm đổi trạng thái |
| Chạm nút chơi lại                 | Đang chơi hoặc đã thắng        | Màn hiện tại trở về hướng ống ban đầu, đường nước bị xoá, trạng thái về playing            | Bắt buộc           |
| Chạm nút màn tiếp                 | Đã thắng và chưa phải màn cuối | Sang màn tiếp theo ở trạng thái đầu màn                                                    | Bắt buộc           |
| Chạm ngoài bảng và nút            | Bất kỳ lúc nào                 | Game bỏ qua, không có tác dụng phụ                                                         | Cấm đổi trạng thái |

Chuột trên máy tính hành xử giống chạm. Bốn lần chạm liên tiếp vào cùng một ô ống đưa nó về hướng ban đầu vì xoay theo modulo 4. Nước chỉ chảy qua một cạnh khi cả hai ô kề nhau đều có đầu ống hướng vào cạnh đó; nguồn chỉ mở sang phải, ô đích chỉ nhận từ phía trái. Sau mỗi lần xoay, game thắng ngay khi ô đích tới được từ nguồn theo luật này. Trạng thái debug của scene chính gồm ít nhất `level`, `status` (`playing` hoặc `won`), `rotations` của mọi ô ống và `visualAssets`, kèm tâm nút chơi lại để test chạm thật vào nút.

## 4. Màn chơi

Mỗi màn trong `levels[]` của spec gồm: `id` (1, 2, 3), `cols`, `rows`, `tiles` là mảng chuỗi đọc theo hàng với độ dài `cols * rows`, và `solution` là chuỗi bước chạm `{ "cell": index }` theo chỉ số hàng chính. Giá trị của `tiles`: `.` là ô trống không có ống; `S` là nguồn cố định chỉ mở sang phải; `G` là ô đích chậu cây cố định chỉ nhận từ phía trái; `I0`–`I3` là ống thẳng, trong đó `I0` mở lên+xuống và mỗi lần xoay cộng 1 modulo 4 nên `I1`/`I3` mở trái+phải; `L0`–`L3` là ống cong, trong đó `L0` mở lên+phải, `L1` mở phải+xuống, `L2` mở xuống+trái, `L3` mở trái+lên.

| Màn | Kích thước     | Mục tiêu                             | Điều mới học được                                                                                                             | Lời giải tóm tắt                                                                                                                                                                         |
| --- | -------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | 4 x 2          | Nối 3 ô ống giữa nguồn và cây        | Xoay ống thẳng và ống cong đầu tiên; một ô cong cần xoay hai lần                                                              | Chạm ô 1 một lần, ô 2 hai lần, ô 6 một lần; đường đi 0 → 1 → 2 → 6 → 7                                                                                                                   |
| 2   | 4 x 3          | Nối đường cong chữ S qua 7 ô ống     | Nhiều góc rẽ; ô cong ở ô 3 ban đầu chỉ sang phải là lựa chọn sai rõ ràng, xoay một lần vẫn chưa nối được phía trái            | Chạm ô 1, 2 mỗi ô một lần, ô 3 hai lần, ô 7 một lần, ô 6 một lần, ô 5 hai lần, ô 9 hai lần; đường đi 0 → 1 → 2 → 3 → 7 → 6 → 5 → 9 → 10                                                  |
| 3   | 4 x 3 đầy bảng | Nối đường rắn qua 10 ô ống liền nhau | Phối hợp cả hàng trên, giữa và dưới; các ô kề theo chiều dọc không tự tạo đường tắt vì ống thẳng nằm ngang không mở lên/xuống | Chạm ô 1, 2 mỗi ô một lần, ô 3 hai lần, ô 7 hai lần, ô 6 một lần, ô 5 một lần, ô 4 hai lần, ô 8 hai lần, ô 9, 10 mỗi ô một lần; đường đi 0 → 1 → 2 → 3 → 7 → 6 → 5 → 4 → 8 → 9 → 10 → 11 |

Cách tự kiểm lời giải: áp từng bước chạm vào `tiles` theo luật mục 3 rồi lần theo đường đi ở bảng trên. Màn 1 kết thúc với ô 1 là `I1`, ô 2 là `L2`, ô 6 là `L0`. Màn 2 kết thúc với ô 1 là `I1`, ô 2 là `I3`, ô 3 là `L2`, ô 7 là `L3`, ô 6 là `I1`, ô 5 là `L1`, ô 9 là `L0`. Màn 3 kết thúc với ô 1 là `I1`, ô 2 là `I3`, ô 3 là `L2`, ô 7 là `L3`, ô 6 là `I1`, ô 5 là `I3`, ô 4 là `L1`, ô 8 là `L0`, ô 9 và ô 10 là `I1`. Ở cả ba màn, trước bước chạm cuối cùng đường xanh đều dừng ở ô ống cuối chưa khớp, và bước cuối cùng nối ô đó tới ô đích nên thắng đúng ở bước cuối chứ không thắng sớm.

Đường cong độ khó: màn 1 dạy một lần xoay và một lần xoay đôi trong 4 lần chạm; màn 2 dài hơn với hai góc chữ S trong 10 lần chạm; màn 3 là bảng đầy không ô trống, phải đi trọn đường rắn 14 lần chạm và không có đường tắt dọc.

## 5. Bố cục và hình ảnh

Bảng ống nằm giữa màn hình, kích thước ô suy từ cạnh ngắn: bước ô bằng giá trị nhỏ hơn của `0.92 * width / cols` và `0.44 * height / rows`, tâm bảng ở `(width / 2, height * 0.47)`. Ở cả ba khung điện thoại dọc, máy tính ngang và khung vuông, tiêu đề ở khoảng 7% chiều cao, chữ màn và hướng dẫn ở khoảng 13% và 19% chiều cao, chữ thắng hiện ngay dưới bảng ở khoảng 76% chiều cao khi thắng, nút màn tiếp ở đáy chính giữa khoảng 90% chiều cao, và nút chơi lại là nút nhỏ hơn ở hàng đáy, bên trái nút màn tiếp khi nút này hiện và ở chính giữa khi chưa thắng. Vùng chạm của mỗi ô là toàn bộ bước ô, tối thiểu khoảng 44 CSS pixel ở cả ba khung vì bảng chỉ có tối đa 4 cột. Chữ, nút và bảng không chồng lên nhau ở cả ba khung.

Bảng màu: nền `#17352a`, ô trống `#1e3d31`, viền ô `#9fd8b4`, ống khô `#d98c5f`, ống có nước `#38b6ff`, nguồn `#2ea8ff`, chữ chính `#f4f6ff`, chữ thắng `#ffd66b`, nút màn tiếp nền `#ffc83d` chữ `#17352a`, nút chơi lại nền `#27513f` chữ `#f4f6ff`. Ống, nguồn, giọt nước và tia nảy của cây do game vẽ bằng code; hình cây là PNG do pipeline tạo từ ảnh mẫu của màn chơi chính và được nạp bằng đường dẫn tương đối `generated/plant-pot.png`. Game không tải tài nguyên từ mạng ngoài khi chơi.

Tài nguyên hình ảnh của màn chính trong `design/visual-plan.json` như sau:

| id        | role                                                                                               | appearsIn                                           | required |
| --------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------- | -------- |
| plant-pot | Cây trong chậu ở ô đích mà đường ống phải nối tới; khi có nước, cây hiện giọt nước xanh và nảy nhẹ | Màn chơi chính, trong ô đích G ở phía phải bảng ống | true     |

Vùng tham chiếu chuẩn hoá trong kế hoạch hình ảnh chỉ nói hình của `plant-pot` lấy từ đâu trong ảnh mẫu, không phải vị trí hay kích thước hiển thị. Khi hiển thị, `plant-pot` đặt ở tâm ô `G`, giữ nguyên tỷ lệ gốc theo kích thước thật trong manifest, co vừa trong 92% cạnh ô và nằm trên ống của ô đích nhưng dưới chữ thắng và các nút. Không dùng vị trí mặc định ở góc trên phải của hàm bố cục ảnh mẫu sẵn trong template; implement-agent đặt ảnh theo tâm ô đích của từng màn. Nguồn nước vẽ bằng code ở tâm ô `S` với hình vòi xanh dương chiếm khoảng 70% cạnh ô, miệng vòi hướng sang phải.

Phản hồi thị giác: chạm đúng ô ống thì ống xoay kèm một nhịp phóng nhẹ rồi các đoạn đã nối với nguồn chuyển xanh dương; chạm ô không hợp lệ thì không đổi gì; khi một đoạn mới nối được, chỉ đoạn đó chuyển xanh trong khi phần còn lại vẫn màu khô; khi thắng, toàn bộ đường đi xanh, cây trong ảnh `plant-pot` nảy nhẹ theo nhịp và có ba giọt nước xanh dương vẽ bằng code ở quanh chậu, chữ thắng hiện dưới bảng không che bảng; khi chơi lại, mọi ống trở về màu khô và hướng ban đầu.

## 6. Chữ hiển thị

| Khóa        | en                      | vi                |
| ----------- | ----------------------- | ----------------- |
| title       | Garden Water Pipes      | Tưới Nước Cho Cây |
| loading     | Loading…                | Đang tải…         |
| level       | Level                   | Màn               |
| instruction | Tap a pipe to rotate it | Chạm ống để xoay  |
| won         | The plant got water!    | Cây đã có nước!   |
| nextLevel   | Next level              | Màn tiếp          |
| allClear    | All levels clear!       | Qua hết 3 màn!    |
| replay      | Replay                  | Chơi lại          |

## 7. Lưu game

Trường lưu qua `kit.save` gồm `sessions` giữ từ template và `highestLevel` là màn cao nhất đã mở, mặc định 1 và bị chặn trong khoảng 1 tới 3. Vì thêm trường so với template nên `SAVE_VERSION` tăng lên 2. Game chỉ ghi lưu khi người chơi thắng một màn: `highestLevel` bằng giá trị lớn hơn của cũ và màn vừa thắng cộng một, không vượt quá 3; thắng màn 3 giữ `highestLevel` bằng 3. Game không ghi lưu lúc mở game, lúc xoay ống hay lúc chơi lại. Khi mở lại game, người chơi bắt đầu ở màn `highestLevel` với bảng ở trạng thái đầu màn và có thể chơi lại từ đó tới cuối.

## 8. Tiêu chí nghiệm thu

| Mã  | Thao tác                                              | Kết quả mong đợi                                                                                                                 | Kiểm bằng   |
| --- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| AC1 | Chạm ô ống 1 (I0) ở màn 1                             | Ô xoay 90 độ theo chiều kim đồng hồ thành I1, rotations của ô 1 tăng 1 modulo 4, trạng thái vẫn playing vì chưa nối tới cây      | test        |
| AC2 | Chạm ô trống, ô nguồn hoặc ô đích khi đang chơi       | Không ô nào xoay, trạng thái đứng nguyên là playing và không có lượt bị trừ                                                      | test        |
| AC3 | Chạm các ô theo solution của màn 1, 2 và 3 trong spec | Mỗi màn chuyển sang won khi đường xanh nối từ nguồn tới chậu cây; nút màn tiếp đưa sang màn sau                                  | playthrough |
| AC4 | Chạm nút chơi lại sau khi đã xoay vài ô ống           | Mọi ô ống trở về hướng đầu màn, trạng thái playing và vẫn ở màn hiện tại                                                         | test        |
| AC5 | Thắng màn 1 rồi mở lại game                           | Game bắt đầu ở màn 2 nhờ highestLevel đã lưu qua kit.save                                                                        | test        |
| AC6 | Thắng màn 1 trên điện thoại dọc và chụp ảnh màn hình  | Tài nguyên plant-pot hiện trong ô đích ở cuối đường ống, cây có giọt nước xanh, chữ thắng và nút màn tiếp hiện rõ không che bảng | visual      |

## 9. Ngoài phạm vi

Bản này cố ý không làm hệ thống tính lượt hay bấm giờ, không có trạng thái thua, không có gợi ý đường đi, không có màn tự sinh ngẫu nhiên ngoài ba màn trong spec, không có bảng xếp hạng, không có âm thanh từ file, không có nhiều chậu cây hay nhiều đích trên một màn, và không có chọn màn từ danh sách ngoài việc mở lại ở màn cao nhất đã mở.
