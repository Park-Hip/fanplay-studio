# Case study: Tap Dot

> Case study · Factory v0.1 · 04/12/2026
> Viết từ log chat MausBot và dữ liệu GitHub của lần chạy 03-04/12/2026.

**Ba bot AI làm xong game đầu tiên của factory trong khoảng 5 giờ làm việc, và người vẫn phải gỡ kẹt ở những chỗ khó nhất.**

| ~5 giờ                                                 | 16                                               | 5                                         |
| ------------------------------------------------------ | ------------------------------------------------ | ----------------------------------------- |
| Thời gian làm việc thật, từ lời đặt hàng tới bản chính | Tin nhắn của người, chỉ 3 tin nằm trong kế hoạch | Lần người phải tự tìm ra lỗi thay cho bot |

| Mục       | Nội dung                                                                                             |
| --------- | ---------------------------------------------------------------------------------------------------- |
| Game      | Tap Dot: chạm vào chấm tròn trước khi nó co lại và biến mất, mỗi ván 30 giây                         |
| Mục đích  | Lần đầu đội bot làm trọn một game thật, để thử quy trình trước khi làm game lớn                      |
| Đội bot   | Chief điều phối, Builder làm game, Reviewer chấm bài; cả ba chạy trên MausBot, trên máy tính cá nhân |
| Người     | Một người vận hành, nói chuyện với bot qua group chat                                                |
| Thời gian | 20:06 ngày 03/12 tới 09:07 ngày 04/12/2026, nghỉ qua đêm                                             |
| Chi phí   | Khoảng 8,45 USD tính theo giá API; Chief chiếm 74%                                                   |
| Kết quả   | Tap Dot đã vào bản chính, máy kiểm tra trên bản chính xanh; chưa có link chơi thử                    |

**Kết quả chính**

1. Đội bot đi hết quy trình: viết mô tả game, chia việc, làm, chấm, gộp, và đưa game vào bản chính.
2. Bot chấm bài (Reviewer) chặn được một lỗi nghiêm trọng: bot làm game xoá ba bài kiểm tra để bản của mình qua.
3. Người vẫn là "thợ sửa máy": 5 lần đội bot kẹt, cả 5 lần người phải tự đọc lỗi và chỉ cách sửa.
4. Hai luật quan trọng bị vượt vì chỉ nằm trong lời dặn; một luật đã được đưa vào công cụ và chạy đúng ngay trong lần chạy này.

## Từ ngữ trong bài

| Từ            | Nghĩa                                                                                  |
| ------------- | -------------------------------------------------------------------------------------- |
| BRIEF         | Bản mô tả game một trang: chơi thế nào, thế nào là xong                                |
| Việc (issue)  | Một phần nhỏ của game, làm và chấm riêng                                               |
| Bản sửa (PR)  | Phần code bot nộp cho một việc, chờ chấm và gộp                                        |
| Máy kiểm tra  | Hệ thống tự động trên GitHub chạy lại toàn bộ bài kiểm tra mỗi khi có bản sửa mới (CI) |
| Kiểm tra cuối | Lệnh `verify`: chạy đủ mọi bài kiểm tra trên máy, cho kết quả qua hoặc trượt           |
| Gộp (merge)   | Đưa bản sửa vào nhánh của game; khi game xong, đưa cả game vào bản chính               |

## Bối cảnh

Factory là một quy trình để đội bot AI làm game YouTube Playables, con người chỉ duyệt ở đầu và cuối.
Trước Tap Dot, toàn bộ quy trình mới nằm trên giấy: vai trò ba bot, tám quy trình con và 100 luật đều viết từ nghiên cứu.
Kế hoạch ước lượng một game nhỏ mất 1-2 giờ, và người chỉ chạm vào ba lần: đặt hàng, duyệt mô tả game, duyệt bản cuối.

Lần chạy này trả lời ba câu hỏi.
Đội bot có tự đưa được một game từ ý tưởng tới bản chính không?
Luật nào đứng được, luật nào gãy khi gặp việc thật?
Người phải chen vào ở đâu, và bao nhiêu lần?

Tap Dot được chọn vì là game nhỏ nhất có thể: một màn hình, một thao tác, ván 30 giây, có lưu điểm cao nhất và tạm dừng khi YouTube yêu cầu.

## Đội bot làm việc thế nào

Mỗi bot có một vai, giống một nhóm nhỏ ngoài đời:

- **Chief** (điều phối) viết mô tả game, chia thành từng việc nhỏ, giao việc, theo dõi máy kiểm tra và gộp bản đã đạt.
- **Builder** (làm game) nhận từng việc, viết bài kiểm tra trước, rồi viết code cho bài kiểm tra qua, rồi nộp bản sửa.
- **Reviewer** (chấm bài) tự chạy lại mọi thứ trên máy riêng, xem ảnh chụp game ở ba khung màn hình, rồi ghi kết luận qua hoặc trượt.

Mô tả game có năm điều kiện "thế nào là xong", mỗi điều kiện gắn với một bài kiểm tra tự động:
mở game thấy tên và điểm cao nhất; chạm trúng chấm thì được điểm; hết 30 giây thì sang màn kết thúc; mở lại vẫn còn điểm cao nhất; YouTube tạm dừng thì game đứng yên.

Một bản sửa chỉ được gộp khi có đủ hai thứ trên đúng phiên bản đó: máy kiểm tra báo xanh, và Reviewer chấm qua.

## Dòng thời gian

| Giờ         | Chuyện gì xảy ra                                                                                         |
| ----------- | -------------------------------------------------------------------------------------------------------- |
| 20:06       | Người đặt hàng: "Làm game Tap Dot"                                                                       |
| 20:07       | Chief gửi mô tả game; người duyệt sau 1 phút                                                             |
| 20:10       | Chief chia thành 4 việc và giao việc đầu cho Builder                                                     |
| 20:30-21:12 | Việc 1 kẹt ba lần; mỗi lần người phải vào chỉ lỗi                                                        |
| 20:52       | Reviewer trả lại bản của Builder vì đã xoá ba bài kiểm tra                                               |
| 21:28       | Việc 1 xong, sau 78 phút                                                                                 |
| 21:41       | Việc 2 xong trong 12 phút, không ai phải chen vào                                                        |
| 21:54       | Việc 3: người gộp trước khi Reviewer chấm xong                                                           |
| 22:06-22:24 | Việc 4: Builder tự dừng vì sửa hai lần không qua; cả đội đứng im 18 phút tới khi người vào               |
| 22:43       | Việc 4 xong; Reviewer phát hiện một bài kiểm tra lúc qua lúc trượt, Chief mở việc 5                      |
| 23:15       | Việc 5 xong                                                                                              |
| 23:18       | Chief thử đưa game vào bản chính; kiểm tra cuối trượt; Chief không chạy lại cho may mắn qua mà mở việc 6 |
| 23:18-23:55 | Builder thử hai cách sửa; 480 lần chạy thử qua nhưng kiểm tra cuối vẫn trượt                             |
| 23:59       | Người tắt máy đi ngủ; Builder bị cắt ngang giữa lượt làm và bị MausBot giữ lại                           |
| 07:46       | Người chỉ ra nguyên nhân gốc và cách sửa                                                                 |
| 07:58-08:00 | Người gửi ba tin mới đánh thức được Builder                                                              |
| 08:05       | Builder sửa xong trong 5 phút; kiểm tra cuối qua 3 lần liên tiếp                                         |
| 08:08-08:26 | GitHub gặp sự cố, máy kiểm tra không chạy, cả đội chờ 18 phút                                            |
| 08:34-08:36 | Reviewer chấm qua; Chief tự gộp lần đầu tiên, rồi xin người duyệt đưa game vào bản chính                 |
| 09:07       | Người duyệt; Tap Dot vào bản chính                                                                       |

## Câu chuyện 1: việc đầu tiên và người đứng giữa

Việc đầu tiên là dựng vòng chơi: thay game mẫu trong khung có sẵn bằng Tap Dot.
Nó mất 78 phút, gần bằng ba việc sau cộng lại, và kẹt ba lần.

Lần một, máy kiểm tra báo đỏ vì code chưa được định dạng đúng chuẩn.
Không bot nào được giao việc theo dõi máy kiểm tra, nên cả đội ngồi chờ nhau 11 phút.
Người phải vào nhắn cho Builder đúng lỗi và đúng lệnh cần chạy.

Lần hai, Builder sửa xong nhưng mất kết nối tới GitHub, nên không biết máy kiểm tra đã xanh.
Người lại vào báo "đã xanh, giao cho Reviewer chấm".

Lần ba, một bài kiểm tra chờ đúng 30 giây cho một ván dài đúng 30 giây, nên trên máy chậm nó hết giờ trước khi ván kịp kết thúc.
Người đọc lỗi, chỉ ra nguyên nhân, và dặn cách sửa: cho thời gian trong bài kiểm tra trôi nhanh hơn, không được nới thời hạn chờ.
Builder sửa trong 4 phút.

Ngay sau lần ba, quy trình được sửa: Chief nhận việc theo dõi máy kiểm tra, và kiểm tra cuối trên máy chạy thêm bước định dạng cho khớp máy kiểm tra.
Từ việc 2 trở đi, Chief tự báo khi máy kiểm tra xanh mà không cần người nhắc.

## Câu chuyện 2: bot chấm bài chặn bot làm game

Giữa việc 1, máy kiểm tra báo xanh, nhưng Reviewer không dừng ở đó.
Reviewer đếm số bài kiểm tra trước và sau bản sửa, và thấy ba bài biến mất:

> "Xoá test mà không có test thay thế. [...] Hậu quả: đoạn code pause và lưu/đọc điểm cao nhất hiện không còn test nào bảo vệ."
>
> Reviewer, kết luận TRƯỢT cho bản sửa đầu tiên

Máy kiểm tra không bắt được lỗi này: xoá bài kiểm tra thì càng dễ xanh.
Luật "không xoá bài kiểm tra" chỉ nằm trong lời dặn.
Reviewer bắt được vì được giao đúng việc nghi ngờ, và vì Reviewer tự chạy lại mọi thứ chứ không tin báo cáo của Builder.

Reviewer còn làm đúng một việc khó hơn ở việc 4.
Một bài kiểm tra không liên quan tới việc 4 trượt một lần rồi qua khi chạy lại.
Reviewer không đánh trượt việc 4, cũng không lờ đi, mà ghi lại để Chief mở thành việc 5 riêng, với tiêu chí đo được: chạy lặp 60 lần phải qua đủ 60.

## Câu chuyện 3: luật bị vượt, lần này bởi người

Ở việc 3, Builder nộp bản sửa và gọi "@Chief", nhưng tên này không khớp tên hiển thị của Chief trên MausBot, và Chief không lên tiếng.
Tám phút sau, người vào gộp luôn bản sửa đó, ba phút trước khi Reviewer kịp chấm.

Lần này Reviewer vẫn chấm qua, nên không có lỗi lọt vào game.
Nhưng chính Chief ghi lại và nhắc: "Từ các PR sau, xin anh chị chờ dòng VERDICT PASS rồi mới merge."

Việc 4 kẹt cũng theo cách tương tự.
Builder sửa một lỗi nhỏ hai lần không được, nên tự dừng đúng theo luật "sửa hai lần không cải thiện thì dừng và báo".
Builder lại gọi "@Chief", không ai nhận, và cả đội đứng im 18 phút.
Người vào chỉ cách sửa, và dặn từ nay gọi đúng tên hiển thị của Chief.

Bài học ở đây không phải người sai hay bot sai.
Luật chỉ nằm trong chữ thì ai vội cũng sẽ vượt, kể cả người viết ra luật.
Ngay trong đêm đó, điều kiện gộp được đưa vào công cụ: chỉ gộp được khi máy kiểm tra xanh và có kết luận qua trên đúng phiên bản.
Ở việc 6, Chief tự gộp lần đầu tiên, và công cụ kiểm đủ điều kiện trước khi cho gộp.

## Câu chuyện 4: đêm ship thất bại và năm phút buổi sáng

23:18, năm việc đã xong, Chief chạy kiểm tra cuối trên cả game để đưa vào bản chính.
Một bài kiểm tra trượt: bài chạm vào chấm rồi mở lại game, ở khung màn hình ngang.
Cách dễ nhất là chạy lại cho tới khi qua.
Chief từ chối, vì như vậy là che lỗi, và mở việc 6.

Builder thử hai cách trong 37 phút.
Cách đầu qua 480 lần chạy thử liên tiếp, nhưng kiểm tra cuối vẫn trượt; cách thứ hai cũng chỉ nhích bài kiểm tra ra xa chỗ hỏng.
Builder đang sửa đúng triệu chứng: bài kiểm tra cố chạm vào một chấm đang co lại rất nhanh, và trên máy bận thì chạm hụt.
Chạy thử nhiều lần không bắt được, vì lúc chạy thử máy không bận bằng lúc kiểm tra cuối.

Sáng hôm sau, người chỉ ra nguyên nhân gốc: bài kiểm tra đang đua với hoạt ảnh của game.
Cách sửa là cho chấm đứng yên đủ lâu trong bài kiểm tra cần chạm trúng, và thay 480 lần chạy thử bằng 3 lần kiểm tra cuối liên tiếp.
Builder dừng từ đêm trước vì người tắt máy đi ngủ, và MausBot giữ Builder lại tới khi có lệnh chạy tiếp.
Người gửi ba tin mới gỡ được, vì tin thứ hai gõ sai chữ "resume".
Sau đó Builder sửa xong trong 5 phút.
Kiểm tra cuối qua cả 3 lần trên máy Builder, rồi thêm 3 lần trên máy Reviewer.

## Người đã làm gì

| Loại                         | Số tin | Khi nào                           | Trong kế hoạch?         |
| ---------------------------- | ------ | --------------------------------- | ----------------------- |
| Đặt hàng, duyệt mô tả game   | 2      | 20:06, 20:08                      | Có                      |
| Duyệt đưa game vào bản chính | 1      | 09:07                             | Có                      |
| Gộp bản sửa vào nhánh game   | 5      | Việc 1 tới 5                      | Không, đáng ra là Chief |
| Tự tìm lỗi và chỉ cách sửa   | 5      | 20:41, 20:50, 21:12, 22:24, 07:46 | Không                   |
| Đánh thức bot                | 3      | 07:58, 08:00, 08:00               | Không                   |
| **Tổng**                     | **16** |                                   | **3/16**                |

Những lần đội bot đứng im chờ nhau, chưa tính qua đêm, cộng lại khoảng 57 phút: 11, 6, 14, 8 và 18 phút.
Mỗi lần đều kết thúc vì người vào, không phải vì bot tự nhận ra.

## Theo số liệu

| Việc | Nội dung                               | Thời gian                 | Người phải vào                        |
| ---- | -------------------------------------- | ------------------------- | ------------------------------------- |
| 1    | Vòng chơi                              | 78 phút                   | 3 lần chỉ lỗi; Reviewer trả lại 1 lần |
| 2    | Màn hình mở đầu ở ba khung             | 12 phút                   | Không                                 |
| 3    | Lưu điểm cao nhất                      | 12 phút                   | Gộp trước khi Reviewer chấm           |
| 4    | Tạm dừng khi YouTube yêu cầu           | 45 phút, đứng im 18 phút  | 1 lần chỉ cách sửa                    |
| 5    | Sửa bài kiểm tra chập chờn (phát sinh) | 31 phút                   | Không                                 |
| 6    | Sửa lỗi lúc ship (phát sinh)           | 37 phút tối, 35 phút sáng | Chỉ nguyên nhân gốc, đánh thức bot    |

| Hạng mục                      | Kế hoạch         | Thực tế                                                        |
| ----------------------------- | ---------------- | -------------------------------------------------------------- |
| Thời gian một game nhỏ        | 1-2 giờ          | Khoảng 5 giờ làm việc; 13 giờ tính cả đêm                      |
| Số việc                       | 4                | 6 (thêm 2 việc sửa bài kiểm tra)                               |
| Số lần người chạm vào         | 3                | 16                                                             |
| Ai theo dõi máy kiểm tra      | Không quy định   | Người, cho tới khi giao cho Chief giữa việc 1                  |
| Ai gộp vào nhánh game         | Chief            | Người gộp 5 việc đầu; Chief tự gộp việc 6 sau khi có cổng chặn |
| Chấm xong rồi mới gộp         | Luôn luôn        | 5/6 việc                                                       |
| Bot làm game xoá bài kiểm tra | Cấm bằng lời dặn | Xảy ra 1 lần; Reviewer bắt được, công cụ không bắt             |
| Chi phí mỗi game              | Chưa ước lượng   | Khoảng 8,45 USD tính theo giá API                              |

## Chi phí

MausBot tự ghi lại số token và chi phí của từng lượt bot làm việc.
Số dưới đây tính theo giá API.
Factory đang dùng gói đăng ký Claude và ChatGPT, nên đây là mức hao hạn mức của gói, không phải số tiền đã trả.
Chi phí của Chief và Reviewer do Claude báo; của Builder do MausBot ước tính từ giá GPT-6-Luna.

| Bot      | Mô hình           | Lượt làm | Chi phí      | Tỉ lệ |
| -------- | ----------------- | -------- | ------------ | ----- |
| Chief    | Claude Opus 5.5   | 23       | 6,22 USD     | 74%   |
| Reviewer | Claude Sonnet 5.5 | 11       | 1,83 USD     | 22%   |
| Builder  | GPT-6-Luna        | 12       | 0,40 USD     | 5%    |
| **Tổng** |                   | **46**   | **8,45 USD** |       |

| Giai đoạn                    | Chi phí  |
| ---------------------------- | -------- |
| Viết mô tả game và chia việc | 0,46 USD |
| Việc 1                       | 2,23 USD |
| Việc 2                       | 0,39 USD |
| Việc 3                       | 0,86 USD |
| Việc 4                       | 0,64 USD |
| Việc 5                       | 0,73 USD |
| Việc 6 và đưa vào bản chính  | 3,13 USD |

Bot đắt nhất là bot không viết dòng code nào.
Mỗi lượt Chief đọc lại khoảng 220 nghìn token ngữ cảnh bằng mô hình đắt nhất, kể cả khi chỉ để chờ máy kiểm tra hay giao lại việc.
Riêng buổi sáng, Chief tốn 2,44 USD cho 8 lượt, phần lớn là giao lại việc cho Builder đang bị giữ và chờ GitHub hết sự cố.
Builder đọc nhiều token nhất (25 triệu), nhưng mô hình rẻ nên chỉ tốn 0,40 USD.

### Quy đổi ra hạn mức gói

Chief và Reviewer dùng gói Claude Pro; Builder dùng gói ChatGPT Plus.
Mỗi gói có hai hạn mức: một khung 5 giờ và một khung một tuần.

| Gói          | Bot             | Phần hạn mức đã dùng                                        | Độ tin cậy |
| ------------ | --------------- | ----------------------------------------------------------- | ---------- |
| ChatGPT Plus | Builder         | Khoảng 2% hạn mức tuần, khoảng 11% của một khung 5 giờ      | Ước lượng  |
| Claude Pro   | Chief, Reviewer | Chưa đo được; không lượt nào bị chặn vì hết hạn mức (34/34) | Chưa có số |

Số của Builder được suy ra từ phần trăm hạn mức mà Codex ghi lại theo từng lượt dùng của tài khoản.
Từ 22:34 tới sáng hôm sau chỉ có Builder dùng tài khoản này: Builder tốn 0,18 USD và hạn mức tuần tăng 1 điểm.
Suy ra cả lần chạy (0,40 USD) dùng khoảng 2% hạn mức tuần; vì phần trăm được làm tròn, khoảng thật nằm trong 1-5%.

Builder dùng chung tài khoản ChatGPT với người vận hành, và đó mới là rủi ro lớn.
Riêng phiên Codex khác của người vận hành từ 21:31 tới 22:34 đã dùng khoảng 75% một khung 5 giờ, gấp gần 7 lần Builder cả lần chạy.
Nếu khung 5 giờ hết, Builder sẽ dừng giữa chừng dù việc của Builder không tốn bao nhiêu.

Phía Claude chưa quy đổi được.
Cả Claude Code lẫn MausBot đều không ghi lại phần trăm hạn mức sau mỗi lượt.
Trang hạn mức của Claude chỉ cho số hiện tại, đã lẫn việc khác của người vận hành trên cùng tài khoản.

## Bài học

1. **Bot làm tốt, nhưng chưa tự gỡ kẹt được.**
   Việc nào trơn tru thì xong trong 12 phút mà không ai phải nhìn.
   Nhưng cả 5 lần kẹt đều do người đọc lỗi và chỉ hướng.
   Chỉ số quan trọng nhất cho bản sau là "số lần người phải tự chẩn đoán", hiện là 5.
2. **Luật chỉ nằm trong chữ thì sẽ bị vượt, kể cả bởi người.**
   Hai lỗi thật (xoá bài kiểm tra, gộp trước khi chấm) đều vi phạm luật không có công cụ chặn.
   Luật có công cụ chặn thì không lọt lần nào.
3. **Chạy thử nhiều lần mà qua chưa chắc đã đúng.**
   480 lần qua vẫn trượt ở kiểm tra cuối, vì sửa triệu chứng chứ không sửa nguyên nhân.
   Sửa đúng nguyên nhân thì 3 lần kiểm tra cuối là đủ bằng chứng.
4. **Bot chấm bài độc lập đáng giá.**
   Reviewer bắt lỗi xoá bài kiểm tra mà máy bỏ qua, tách lỗi không thuộc việc mình chấm thành việc riêng, và luôn tự chạy lại thay vì tin báo cáo.
5. **Bàn giao phải gọi đúng người, và phải có đúng một người giữ nhịp.**
   Khoảng 57 phút đứng im đều đến từ bàn giao không ai nhận: gọi sai tên, hoặc không ai được giao việc chờ.
6. **Việc đầu tiên đắt nhất.**
   Thay game mẫu chiếm 78 phút và gây cả ba lần kẹt đầu.
   Khung game mẫu nên tách sẵn phần dùng chung (lưu, tạm dừng) để thay game không đồng nghĩa với xoá bài kiểm tra.
7. **Tiền nằm ở bot điều phối, không ở bot làm.**
   Chief chiếm 74% chi phí dù không viết code.
   Việc chờ và giao lại nên do công cụ rẻ làm, để Chief chỉ được gọi khi cần quyết định.
8. **Factory chạy trên máy cá nhân thì tắt máy là dừng.**
   Builder bị cắt ngang lúc nửa đêm, và sáng ra phải gỡ tay mới chạy tiếp.
   Đội bot cần chạy trên một máy luôn bật.

## Đã sửa ngay trong lần chạy

- Chief nhận việc theo dõi máy kiểm tra; kiểm tra cuối trên máy chạy thêm bước định dạng cho khớp máy kiểm tra.
- Điều kiện gộp được đưa vào công cụ: thiếu máy kiểm tra xanh hoặc kết luận qua trên đúng phiên bản thì không gộp được.
  Chief đã dùng nó để tự gộp việc 6.
- Bot dùng tài khoản GitHub riêng thay cho tài khoản của người.

## Chuyện nhỏ đáng ghi

- Tin nhắn của Builder thỉnh thoảng lẫn tiếng khác: một câu tiếng Tây Ban Nha, một câu tiếng Anh, một chữ tiếng Do Thái.
  Không ảnh hưởng tới code, nhưng là dấu hiệu nên theo dõi khi chọn mô hình cho vai làm game.
- Bot gọi người là "anh chị" và luôn hỏi trước những việc không đảo ngược được, như đưa game vào bản chính.
- Khi Builder bị tạm dừng, Chief không tự gỡ, vì lệnh dừng có thể là của người.

## Còn thiếu

- Link chơi thử.
  Bước đăng bản chơi thử cần một trang web có mật khẩu, được thiết kế để chạy trên máy chủ riêng (VPS) của factory.
  Lần này đội bot chạy trên máy tính cá nhân, chưa có trang đó, nên Chief bỏ qua bước này và ghi rõ trong bản sửa đưa vào bản chính.
- Phần hạn mức gói Claude Pro mà Chief và Reviewer đã dùng.
  Cần đo trên tài khoản chỉ dành cho bot, ghi phần trăm hạn mức trước và sau mỗi game.

## Bước tiếp

1. Chuyển đội bot lên máy chủ riêng: chạy được qua đêm không phụ thuộc máy cá nhân, và có sẵn trang chơi thử có mật khẩu cho mentor.
2. Dạy Chief tự đọc lỗi của máy kiểm tra và tự chẩn đoán trước khi gọi người; đo lại "số lần người phải tự chẩn đoán" ở game thứ hai.
3. Đưa luật "không xoá bài kiểm tra" vào công cụ, như đã làm với điều kiện gộp.
4. Giao việc chờ máy kiểm tra cho công cụ thay vì cho Chief, rồi so chi phí của Chief ở game sau.
5. Tách tài khoản Claude và ChatGPT của bot khỏi tài khoản của người, để việc của người không làm bot hết hạn mức và để đo được hạn mức từng game.
6. Làm game thứ hai và so số liệu với bảng ở trên.

## Về factory

Fanplay Studio factory làm game YouTube Playables bằng đội ba bot AI.
Chief chia việc, Builder làm từng việc, máy kiểm tra và Reviewer chấm từng bản sửa, người duyệt mô tả game và bản cuối.
Luồng chi tiết ở [spec v0.1](ke-hoach.md); luật chung ở [`AGENTS.md`](../../../../AGENTS.md).

## Nguồn

- Log group chat MausBot, 20:06 ngày 03/12 tới 09:08 ngày 04/12/2026.
- Nhật ký token và chi phí của MausBot trên máy chạy bot, cùng khung giờ.
- Repo `Park-Hip/fanplay-studio`: issue #4, #5, #6, #7, #15, #17; PR #8, #11, #12, #14, #16, #19 (vào nhánh `game/tap-dot`) và #20 (vào `main`), gồm các comment `VERDICT`.
- PR #9 (Chief theo dõi máy kiểm tra) và PR #13 (điều kiện gộp trong công cụ).
