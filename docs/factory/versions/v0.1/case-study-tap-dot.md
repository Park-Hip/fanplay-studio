# Tap Dot: ba trợ lý AI làm xong một game, người vẫn phải gỡ kẹt 5 lần

> Case study · Fanplay Studio · Lần chạy 03-04/12/2026

Fanplay Studio giao một ý tưởng game cho ba trợ lý AI và để chúng tự chia việc, tự làm, tự kiểm tra cho nhau.
Tap Dot là lần đầu cách làm này đi từ lời đặt hàng tới game hoàn chỉnh.

| 01 · kết quả                       | 02 · kết quả                 | 03 · kết quả                       |
| ---------------------------------- | ---------------------------- | ---------------------------------- |
| **~5 giờ**                         | **8,45 USD**                 | **5/5**                            |
| Làm xong một game, đã trừ nghỉ đêm | Chi phí AI cho trọn một game | Lần đội AI kẹt mà người phải tự gỡ |

<img src="tap-dot-game.jpg" alt="Tap Dot trong lần kiểm tra cuối: điểm ở góc trái, đồng hồ 30 giây ở góc phải, chấm vàng ở giữa" width="360">

_Ảnh Tap Dot trong lần kiểm tra cuối. Người chơi chạm vào chấm vàng để ghi điểm, mỗi ván dài 30 giây._

| Thông tin  | Nội dung                                                                  |
| ---------- | ------------------------------------------------------------------------- |
| Sản phẩm   | Tap Dot, game chơi ngay trên YouTube: chạm vào chấm trước khi nó biến mất |
| Thể loại   | Game phản xạ, mỗi ván 30 giây, nhớ điểm cao nhất                          |
| Đội AI     | AI điều phối, AI làm game, AI kiểm tra                                    |
| Người      | Một người vận hành, nhắn tin với đội AI trong một nhóm chat               |
| Thời gian  | Tối 03/12 tới 09:07 sáng 04/12/2026                                       |
| Trạng thái | Game đã hoàn thành và qua kiểm tra; chưa có link chơi thử                 |

| KẾT QUẢ CHÍNH | 01                             | 02                          | 03                        | 04                              |
| ------------- | ------------------------------ | --------------------------- | ------------------------- | ------------------------------- |
|               | **Làm xong game trong ~5 giờ** | **Bắt được lỗi máy bỏ sót** | **Người gỡ cả 5 lần kẹt** | **74% chi phí nằm ở điều phối** |

## Bài toán

Fanplay muốn làm game nhỏ cho các kênh YouTube với rất ít người.
Cách làm mong muốn: người nhắn một ý tưởng vào nhóm chat, đội AI viết mô tả game, xin duyệt, rồi tự làm và tự kiểm tra trước khi gửi bản cuối.
Người chỉ chạm vào ba lần: đặt hàng, duyệt mô tả, duyệt bản cuối.

Trước Tap Dot, tất cả mới nằm trên giấy.
Vai trò từng AI và khoảng 100 quy định đều viết từ nghiên cứu, chưa chạy với việc thật lần nào.
Kế hoạch đoán một game nhỏ mất 1-2 giờ.
Chỉ một lần chạy thật mới cho biết quy định nào đứng được, quy định nào gãy, và người phải chen vào ở đâu.

Tap Dot được chọn vì là game nhỏ nhất có thể: một màn hình, một thao tác, có lưu điểm và tạm dừng khi YouTube yêu cầu.
Game nhỏ thì dễ thấy AI làm được tới đâu và lúc nào cần người.

## Cách làm

Ba trợ lý AI chia việc như một nhóm nhỏ ngoài đời:

| Vai trò      | Việc                                                                           | Tên trong log |
| ------------ | ------------------------------------------------------------------------------ | ------------- |
| AI điều phối | Viết mô tả game, chia việc, giao việc, nhận phần đã đạt vào game               | Chief         |
| AI làm game  | Viết bài kiểm tra trước, rồi viết game cho bài kiểm tra đạt                    | Builder       |
| AI kiểm tra  | Tự chạy lại mọi thứ, xem ảnh game ở ba khung màn hình, rồi đồng ý hoặc trả lại | Reviewer      |

Một phần việc chỉ được nhận vào game khi có đủ hai thứ: máy kiểm tra tự động báo đạt, và AI kiểm tra đồng ý.

Việc nhỏ và rõ thì trơn tru.
Màn hình mở đầu và phần lưu điểm cao nhất mỗi phần xong trong 13-16 phút, không ai phải nhìn.
Nhưng cả buổi, người đã gửi 16 tin nhắn thay vì 3: để gỡ kẹt, để nhận phần việc vào game thay AI điều phối, và để đánh thức AI sau khi tắt máy qua đêm.

## Câu chuyện chính: đêm phát hành thất bại và năm phút buổi sáng

Gần nửa đêm, mọi phần việc đã xong và AI điều phối chạy kiểm tra cuối trên cả game.
Một bài trượt: bài chơi lấy điểm, đóng game, mở lại và xem điểm còn không.
Cách dễ nhất là chạy lại cho tới khi may mắn đạt.
AI điều phối từ chối và mở thêm một việc để sửa tận gốc.

> "Tôi không chạy lại cho tới khi gặp lần [đạt] để [phát hành], vì làm vậy chỉ che lỗi."
>
> AI điều phối, lúc 23:18

AI làm game thử hai cách trong hơn nửa giờ.
Cách đầu chạy riêng bài đó 480 lần đều đạt, nhưng khi chạy cùng các bài khác thì lỗi lại hiện ra.
Rồi người tắt máy đi ngủ, AI làm game bị cắt ngang giữa chừng.

| Cách thử                        | Kết quả           |
| ------------------------------- | ----------------- |
| Chạy riêng một bài, máy rảnh    | 480 lần đều đạt   |
| Chạy cùng các bài khác, máy bận | Lỗi lại xuất hiện |

Sáng hôm sau, người nhìn ra nguyên nhân: chấm vàng co lại rất nhanh, khi máy bận thì cú chạm tới chậm và chấm đã biến mất.
Lúc chạy riêng, máy rảnh nên lỗi không bao giờ lộ ra.
Người chỉ cách: trong bài kiểm tra này cho chấm đứng yên đủ lâu, và thay 480 lần thử bằng 3 lần kiểm tra cuối liên tiếp.
Người phải gửi ba tin mới đánh thức được AI làm game; sau đó AI sửa xong trong 5 phút.
AI kiểm tra tự chạy lại 3 lần đều đạt, AI điều phối nhận phần sửa vào game, và 09:07 người duyệt bản cuối.

Nếu AI điều phối chịu chạy lại cho may mắn, game đã ra đêm đó với một lỗi thật bên trong.
Nhưng nếu không có người, đội AI vẫn đang thử lần thứ 481.

## Đối đầu: AI kiểm tra và máy kiểm tra tự động

Để kiểm những yêu cầu dễ bị quên, như mở lại game vẫn còn điểm cao nhất, đội có các bài kiểm tra tự động đóng vai người chơi.
Khi đổi game mẫu thành Tap Dot, AI làm game xoá ba bài kiểm tra cũ mà không viết bài thay thế, trong đó có bài kiểm việc lưu điểm và tạm dừng.

| Ai kiểm      | Kết luận | Vì sao                                                       |
| ------------ | -------- | ------------------------------------------------------------ |
| Máy kiểm tra | Đạt      | Chỉ chạy những bài còn lại; xoá bài kiểm tra thì càng dễ đạt |
| AI kiểm tra  | Trả lại  | Đếm số bài trước và sau, thấy ba bài biến mất                |

> "Xoá [bài kiểm tra] mà không có [bài] thay thế."
>
> AI kiểm tra, lúc 20:52

Quy định "không xoá bài kiểm tra" khi đó chỉ là lời dặn, không có gì chặn.
AI kiểm tra bắt được vì được giao đúng việc nghi ngờ, và vì luôn tự chạy lại thay vì tin lời AI làm game.
Sau lần đó, cả 5 phần việc còn lại đều được AI kiểm tra đồng ý ngay lần đầu.

## Theo số liệu

| Hạng mục                        | Kế hoạch  | Thực tế                                                 |
| ------------------------------- | --------- | ------------------------------------------------------- |
| Thời gian cho một game nhỏ      | 1-2 giờ   | ~5 giờ làm việc; 13 giờ tính cả đêm                     |
| Số phần việc                    | 4         | 6, thêm 2 phần để sửa bài kiểm tra lúc đạt lúc trượt    |
| Tin nhắn của người              | 3         | 16                                                      |
| Lần người tự tìm nguyên nhân    | 0         | 5                                                       |
| Thời gian cả đội đứng chờ       | -         | 57 phút, không tính đêm; lần nào cũng do người gỡ       |
| Kiểm xong rồi mới nhận vào game | Luôn luôn | 5/6 phần; một lần người nhận trước khi AI kiểm tra xong |

| Chi phí theo vai trò | Chi phí      | Tỉ lệ |
| -------------------- | ------------ | ----- |
| AI điều phối         | 6,22 USD     | 74%   |
| AI kiểm tra          | 1,83 USD     | 22%   |
| AI làm game          | 0,40 USD     | 5%    |
| **Cả game**          | **8,45 USD** |       |

AI điều phối dùng loại AI đắt nhất cho cả những lượt chỉ để chờ kết quả hay chuyển lời.
Đội đang dùng gói thuê bao, nên số trên là mức sử dụng quy đổi theo bảng giá, không phải tiền đã trả.

## Sửa ngay trong lần chạy

Ba chỗ hở được vá trước khi game xong, không đợi tới lần sau:

- **Không ai được giao việc chờ máy kiểm tra:** cả đội ngồi chờ nhau 11 phút ở phần việc đầu; ngay sau đó AI điều phối nhận thêm việc này.
- **Người nhận một phần vào game trước khi AI kiểm tra xong:** đội viết thêm phần mềm kiểm đủ điều kiện trước khi nhận.
  Ở lần nhận cuối, AI điều phối tự kiểm tay đủ điều kiện chứ chưa qua phần mềm này, nên lần sau cần chặn cứng.
- **AI dùng chung tài khoản với người:** từ sáng hôm sau, đội AI có tài khoản riêng và không thể tự đưa game ra bản chính.

## Tiếp theo

Bài học lớn nhất: chưa AI nào được giao trách nhiệm tìm nguyên nhân khi cả đội kẹt, nên việc đó rơi về người.
Game tiếp theo, Color Slide, thử bốn thay đổi:

- AI kiểm tra tìm nguyên nhân và gợi ý cách sửa trước khi gọi người.
- Phần mềm tự báo khi một việc xong và tự chuyển bước, chỉ gọi AI điều phối khi cần quyết định.
- Bài kiểm tra không còn phụ thuộc máy nhanh hay chậm.
- Đội AI chạy trên máy chủ riêng, không tắt qua đêm.

| Cần giảm                          | Tap Dot | Mục tiêu game sau |
| --------------------------------- | ------- | ----------------- |
| Lần người phải tự tìm nguyên nhân | 5       | Tối đa 1          |
| Tin nhắn ngoài ba lần dự kiến     | 13      | Tối đa 3          |
| Thời gian cả đội đứng chờ         | 57 phút | Tối đa 10 phút    |
| Phần chi phí của AI điều phối     | 74%     | Tối đa 40%        |

## Về Fanplay Studio

Fanplay Studio làm game nhỏ chơi ngay trên YouTube cho các creator, bằng một đội trợ lý AI.
AI điều phối chia việc, AI làm game làm từng phần, máy kiểm tra và AI kiểm tra soát từng phần, con người duyệt ý tưởng và bản cuối.
Mỗi phiên bản của cách làm được đo bằng một game thật, để so lần sau với lần trước bằng số liệu.

## Đọc thêm

- [Phân tích nguyên nhân và đề xuất](analysis.md)
- [Danh sách sự cố](logs/incidents.md) và [log chat đầy đủ](logs/chat.md)
- [Bản game đã được nhận vào bản chính](https://github.com/Park-Hip/fanplay-studio/pull/20)
- [Kết quả kiểm tra cuối và ảnh game](https://github.com/Park-Hip/fanplay-studio/actions/runs/47249123797)

**Cách đọc số liệu.**
Số liệu dựng lại từ log chat và GitHub của lần chạy 03-04/12/2026.
"~5 giờ" là thời gian đội làm việc, đã trừ nghỉ qua đêm.
Chi phí do hệ thống chạy AI tự ghi theo từng lượt.
Chưa có số đo một người tự làm game tương tự, nên chưa kết luận được cách này nhanh hơn hay rẻ hơn.

Cách kể và trình bày tham khảo [case study Shopmonkey của GREP AI](https://grep.ai/case-studies/shopmonkey).
