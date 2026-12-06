# Color Slide: dứt điểm lỗi kiểm tra chập chờn, nhưng cả đội vẫn kẹt mất 3 giờ

> Case study · Fanplay Studio · Lần chạy 05/12/2026

Sau Tap Dot, Fanplay Studio sửa bốn chỗ từng gây kẹt rồi đưa đội trợ lý AI lên máy chủ riêng để làm game thứ hai khó hơn: puzzle trượt khối màu trên lưới 4×4.
Color Slide chứng minh các bản vá cốt lõi có tác dụng, đồng thời lộ ra bài toán mới: chính dây chuyền công cụ đang kìm chân đội AI nhiều hơn cả việc làm game.

| 01 · kết quả                                                        | 02 · kết quả                                                   | 03 · kết quả                                                 |
| ------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------ |
| **0 lỗi**                                                           | **~4,06 USD**                                                  | **181 phút**                                                 |
| Phần việc phát sinh vì bài kiểm tra chập chờn (9/9 lượt CI đều đạt) | Chi phí AI ước tính cho trọn game, giảm một nửa so với Tap Dot | Thời gian cả đội đứng im chờ gỡ kẹt trong tổng 8 giờ 29 phút |

<img src="color-slide-game.png" alt="Color Slide trong lần kiểm tra cuối: lưới 4x4 với khối đỏ R, khối xanh A, ô đích xanh ở góc phải dưới và nút chơi lại màn" width="360">

_Ảnh Color Slide trong lần kiểm tra cuối. Người chơi trượt các khối màu trên lưới 4×4 để đưa khối đỏ vào ô đích xanh ở góc phải dưới với số bước ít nhất._

| Thông tin       | Nội dung                                                                                                   |
| --------------- | ---------------------------------------------------------------------------------------------------------- |
| Sản phẩm        | Color Slide, game puzzle chơi ngay trên YouTube: trượt các khối màu trên lưới 4×4 để đưa khối đỏ về ô đích |
| Thể loại        | Game giải đố 3 màn tăng dần độ khó, tính số bước tối ưu, lưu kỷ lục từng màn, hai ngôn ngữ Anh và Việt     |
| Đội AI          | AI điều phối (Sonnet), AI làm game (DeepSeek Flash), AI kiểm tra (GPT) — AI kiểm tra dùng tài khoản riêng  |
| Hạ tầng & Người | Máy chủ riêng 2 lõi dùng chung dịch vụ khác; một người vận hành nhắn tin với đội AI trong một nhóm chat    |
| Thời gian       | 12:22 tới 20:55 ngày 05/12/2026 (8 giờ 29 phút trọn vòng)                                                  |
| Trạng thái      | Game đã hoàn thành, qua đủ 45/45 bài kiểm tra, đã vào bản chính và có trang chơi thử                       |

| KẾT QUẢ CHÍNH | 01                                             | 02                                                 | 03                                          | 04                                                |
| ------------- | ---------------------------------------------- | -------------------------------------------------- | ------------------------------------------- | ------------------------------------------------- |
|               | **9/9 lượt kiểm tra tự động đạt, 0 chập chờn** | **Phần việc cuối xong trong 21 phút, 0 can thiệp** | **83% chi phí điều phối chỉ để chuyển tin** | **Chạy lặp 31 lượt kiểm tra trên máy chủ bị bóp** |

## Bài toán

Sau lần thử đầu với Tap Dot (v0.1), Fanplay biết mô hình ba trợ lý AI làm được game hoàn chỉnh, nhưng người vẫn phải gỡ kẹt 5 lần, gửi 13 tin ngoài kế hoạch, và AI điều phối ngốn tới 74% chi phí chỉ để chờ máy kiểm tra và chuyển lời.

Trước khi chạy v0.2, đội đưa vào bốn nâng cấp lớn: cố định đồng hồ trong bài kiểm tra để xóa lỗi lúc đạt lúc trượt; thêm cổng chặn xóa hoặc làm yếu bài kiểm tra; viết phần mềm tự chờ kết quả và soạn tin bàn giao thay AI điều phối; giao thêm vai chẩn đoán cho AI kiểm tra và đưa cả đội lên máy chủ riêng để không còn bị ngắt qua đêm.

Color Slide được chọn làm bài đo mới vì phức tạp hơn hẳn Tap Dot: không còn là một màn hình chạm chấm đơn giản, mà là game giải đố lưới 4×4 gồm 3 màn tăng dần độ khó, có lời giải tối ưu (`par`), lưu tiến độ và kỷ lục bước tốt nhất theo từng màn, nút chơi lại màn và đầy đủ tiếng Anh, tiếng Việt.
Mục tiêu vẫn giữ nguyên: game đi trọn vòng trên máy chủ riêng, người chỉ chạm đúng ba lần — đặt hàng, duyệt mô tả và duyệt bản cuối.

## Cách làm

Ba trợ lý AI giữ nguyên vai trò như một nhóm nhỏ, nhưng được đổi loại AI và bổ sung công cụ tự động:

| Vai trò      | Thay đổi ở v0.2                                                                                     | Tên trong log |
| ------------ | --------------------------------------------------------------------------------------------------- | ------------- |
| AI điều phối | Dùng bản nhẹ hơn; không tự chờ kết quả nữa mà đọc bước tiếp từ công cụ tự động rồi giao việc        | Chief         |
| AI làm game  | Chuyển sang bản siêu nhanh giá rẻ; viết bài kiểm tra dùng đồng hồ cố định rồi làm từng phần việc    | Builder       |
| AI kiểm tra  | Có tài khoản độc lập; tự chạy lại mọi thứ, soi ảnh ba khung màn hình và nhận thêm vai chẩn đoán lỗi | Reviewer      |

Một phần việc chỉ được nhận vào game khi qua đủ cả hai cửa: máy kiểm tra tự động báo đạt, và AI kiểm tra đồng ý.

Khi không vướng hạ tầng hay lỗi công cụ, dây chuyền chạy đúng như kỳ vọng.
Phần việc thứ tư (nút chơi lại màn và tiếng Việt đầy đủ) đi trọn một vòng từ lúc mở việc, viết game, tự kiểm tra, AI kiểm tra đồng ý ngay lần đầu đến lúc ghép vào game chỉ trong **21 phút, 0 sự cố, 0 tin nhắn của người**.
Nhưng cả ngày chạy vẫn kéo dài **8 giờ 29 phút**, với **8 tin nhắn chat và 10 thao tác trên GitHub ngoài kế hoạch** — không phải vì game khó hay bài kiểm tra chập chờn, mà vì máy chủ nghẽn và các vết nứt của chính dây chuyền công cụ.

## Câu chuyện chính: máy chủ bị bóp CPU và cú gộp tay kẹt 68 phút

Nếu đêm Tap Dot bị chặn bởi một lỗi bài kiểm tra chập chờn, thì buổi chiều Color Slide lại vướng bởi chính hạ tầng và quy trình xung quanh hai phần việc giữa.

Phần việc thứ hai (ba màn chơi và màn thắng chung cuộc) ngốn gần **4 giờ** — gần nửa thời gian cả ngày.
Nguyên nhân không nằm ở logic game, mà ở hai tầng nghẽn chồng lên nhau: máy chủ 2 lõi chạy chung 7 dịch vụ dự án khác và chạm giới hạn gói thuê nên bị bóp từ 55% đến 74% sức tính toán, trong khi quy trình lại bắt mọi vai tự chạy lại trọn bộ kiểm tra từ đầu.
Cho một game chỉ khoảng 1.000 dòng thay đổi, cả đội đã chạy tới **31 lượt kiểm tra đầy đủ** (AI làm game 16 lượt, máy chủ CI 9 lượt, AI kiểm tra 5 lượt, AI điều phối 1 lượt).
Một lượt bình thường vài phút bị kéo thành 20 phút rồi quá hạn, để sót tiến trình chạy ngầm làm lượt sau lỗi theo.
Đến khi chạy qua, một lỗi 3 dòng trong công cụ chụp ảnh lại giấu hết ảnh màn qua ải vào gói báo cáo thay vì lưu ra thư mục chung; AI kiểm tra chỉ thấy ảnh bàn chơi nên chặn lại, buộc AI làm game mất gần 10 phút giải nén 9 tấm ảnh đẩy lên một nhánh phụ để chứng minh.

Sang phần việc thứ ba (lưu tiến độ và kỷ lục), một lỗi vặt khác lại đẩy đội vào vòng luẩn quẩn kéo dài 68,5 phút.
Khi tạo yêu cầu ghép mã, AI làm game gửi nhầm đường dẫn tệp tạm thay vì nội dung mô tả đúng mẫu.
Công cụ điều phối chưa có nhánh tự yêu cầu sửa mẫu nên báo thẳng về người; người thấy máy kiểm tra đã xanh liền bấm ghép tay luôn để đi tiếp.
Từ lúc đó, toàn bộ quy trình tự động khóa cứng: công cụ điều phối thấy phần việc chưa đóng nên đòi làm lại từ đầu, còn cổng kiểm tra lại chặn AI kiểm tra vì phần việc đã bị ghép mất rồi.

> "Vòng này cứ lặp mãi: [phần việc] đã [ghép] thì cổng nào cũng chặn, và [công cụ điều phối] thì đòi [AI làm game] làm lại [phần việc đó]. Tôi dừng ở đây."
>
> AI điều phối, lúc 18:56

| Điểm nghẽn chính trong ngày                                  | Tác động đo được                                             |
| ------------------------------------------------------------ | ------------------------------------------------------------ |
| Nhóm chat chạm giới hạn 3 lượt gọi tên liên tiếp giữa các AI | Cả đội đứng im 77 phút ngay sau phần việc đầu                |
| Máy chủ 2 lõi bị bóp CPU và chạy lặp 31 lượt kiểm tra        | ~182 phút chạy và chờ kiểm tra (60% tổng thời gian AI chạy)  |
| Lỗi mẫu mô tả và cú gộp tay trước khi AI kiểm tra chấm       | 68,5 phút vòng luẩn quẩn hậu kiểm, thêm 4 tin nhắn của người |

Phải tới khi người đồng ý cho AI kiểm tra chấm theo diện tư vấn (bỏ qua cổng chặn phần việc đã ghép) rồi tự tay đóng phần việc thứ ba lúc 19:59, dây chuyền mới thông trở lại.
Ngay sau đó, phần việc cuối chạy một mạch 21 phút là xong, và 20:55 người duyệt đưa game vào bản chính.
Hai nửa của cùng một ngày nói lên một sự thật rõ ràng: đội AI đã làm game ổn định hơn, thứ làm chúng đứng yên suốt 3 giờ là những kẽ hở của chính dây chuyền.

## Đối đầu: AI kiểm tra và bài kiểm tra tự động

Ở Tap Dot, AI kiểm tra từng ghi điểm khi bắt được việc AI làm game xóa bớt bài kiểm tra.
Sang Color Slide, không còn chuyện xóa bài kiểm tra nữa — nhưng AI kiểm tra lại một lần nữa bắt được lỗi thật mà máy kiểm tra tự động cho qua.

Ở phần việc thứ hai, tiêu chí yêu cầu màn thắng chung cuộc phải hiện cả số bước đã đi lẫn số bước tối ưu (`par`).
AI làm game viết nhầm biến truyền vào dòng chữ màn thắng (truyền tổng số màn thay vì số bước).
Toàn bộ bài kiểm tra tự động vẫn báo đạt, vì bài kiểm tra chỉ đọc con số trong dữ liệu ẩn bên trong game chứ không đọc dòng chữ hiện thật cho người chơi nhìn.

| Ai kiểm      | Kết luận | Vì sao                                                                             |
| ------------ | -------- | ---------------------------------------------------------------------------------- |
| Máy kiểm tra | Đạt      | Chỉ kiểm tra số bước trong dữ liệu ẩn, không kiểm dòng chữ hiển thị trên màn thắng |
| AI kiểm tra  | Trả lại  | Đọc mã giao diện và đối chiếu tiêu chí, thấy màn thắng thiếu số bước               |

> "Màn thắng cuối không hiển thị số bước, trái tiêu chí... [Bài kiểm tra] chỉ kiểm tra số bước trong [dữ liệu ẩn] nên không phát hiện thiếu thông tin trên giao diện."
>
> AI kiểm tra, lúc 14:58

AI làm game sửa lại dòng chữ cho cả tiếng Anh lẫn tiếng Việt, đồng thời sửa bài kiểm tra để đọc thẳng chữ hiện trên màn hình.
Ở lượt kế tiếp, AI kiểm tra tiếp tục giữ nguyên kỷ luật: thấy thiếu ảnh chụp màn qua ải và màn thắng ở ba khung màn hình thì kiên quyết chặn lại cho tới khi xem tận mắt đủ 9 tấm ảnh, không chữ nào bị cắt hay chồng.

## Theo số liệu

| Hạng mục                                  | Tap Dot (v0.1)              | Mục tiêu v0.2 | Color Slide (v0.2)                                             |
| ----------------------------------------- | --------------------------- | ------------- | -------------------------------------------------------------- |
| Thời gian làm xong game                   | ~5 giờ (13 giờ tính cả đêm) | ≤ 2,5 giờ     | 8 giờ 29 phút tổng (5 giờ AI chạy, 3 giờ đứng im)              |
| Phần việc phát sinh vì kiểm tra chập chờn | 2 (tổng 6 phần việc)        | 0             | **0** (đúng 4/4 phần việc, 9/9 lượt kiểm tra tự động đạt)      |
| Lần người tự tìm nguyên nhân              | 5                           | ≤ 1           | **0 lỗi game**; 2 lần hạ tầng và nhóm chat                     |
| Tin nhắn và thao tác ngoài kế hoạch       | 13 tin chat                 | ≤ 3           | 8 tin chat + 10 thao tác trên GitHub                           |
| Thời gian cả đội đứng im                  | 57 phút                     | ≤ 10 phút     | 181 phút (6 khoảng chờ gỡ kẹt)                                 |
| Kiểm xong rồi mới nhận vào game           | 5/6 phần việc               | Luôn luôn     | 3/4 phần việc (1 lần người gộp tay trước khi AI kiểm tra chấm) |
| Qua AI kiểm tra ngay lần đầu              | 5/6 (83%)                   | -             | 2/4 (50%)                                                      |
| Số liệu tự tổng hợp bằng một lệnh         | Chưa có                     | Có            | Một phần (sinh được bảng nhưng sai 2 phép tính, phải soát tay) |

| Chi phí theo vai trò | Số lượt | Chi phí ước tính        | Tỉ lệ |
| -------------------- | ------: | ----------------------- | ----: |
| AI điều phối         |      25 | 2,37 USD (hệ thống ghi) |  ~58% |
| AI làm game          |       8 | ~0,93 USD (quy đổi)     |  ~23% |
| AI kiểm tra          |       8 | 0,77 USD (ước tính)     |  ~19% |
| **Cả game**          |  **41** | **~4,06 USD**           |       |

Tổng chi phí quy đổi giảm hơn một nửa so với 8,45 USD ở Tap Dot, dù Color Slide phức tạp hơn.
Tuy nhiên, AI điều phối vẫn chiếm khoảng 58% — không phải vì suy luận nhiều: 4 lượt lập kế hoạch và xử lý quyết định chỉ tốn 0,41 USD, còn **1,96 USD (83% chi phí điều phối)** nằm ở 21 lượt chỉ đọc kết quả từ công cụ rồi chuyển lời lại cho hai AI kia sau mỗi khoảng chờ dài làm hết bộ nhớ đệm.
Ngoài ra, cả ba AI đều đổi loại cùng lúc với lần chuyển lên máy chủ riêng, nên chưa tách riêng được mức tiết kiệm đến từ quy trình hay từ việc đổi loại AI.

## Sửa ngay trong lần chạy

Bốn chỗ hở được vá thẳng vào bản chính ngay trong ngày chạy mà không đợi tới phiên bản sau:

- **Đội đứng im 77 phút vì giới hạn 3 lượt gọi tên trong nhóm chat:** đổi cách giao việc từ gắn thẻ bằng chữ sang cơ chế gọi trực tiếp của hệ thống để câu trả lời của các AI tự đánh thức AI điều phối (PR #47).
- **Tệp công cụ kiểm tra tự đổi quyền thực thi mỗi lần cài gói:** khóa sẵn quyền chạy tệp trong kho mã để AI làm game không phải bỏ qua thủ công (PR #49).
- **Lượt kiểm tra quá hạn để sót tiến trình chạy ngầm:** bổ sung theo dõi tiến độ trực tiếp cùng lệnh xem trạng thái và dừng đúng lượt kiểm tra (PR #51).
- **Máy chủ 2 lõi khởi chạy công cụ quá chậm:** bỏ bước nạp trung gian khi khởi động lệnh và dừng 7 dịch vụ dự án khác đang chạy chung máy, giúp thời gian kiểm tra mã và kiểu dữ liệu giảm khoảng 6 lần (PR #53).

## Tiếp theo

Bài học lớn nhất của v0.2: hệ thống công cụ tự viết đang phình nhanh hơn giá trị nó mang lại (mã công cụ tăng 7,4 lần lên hơn 6.100 dòng, tài liệu hướng dẫn phình lên 75 KB với nhiều quy định lặp lại tới 10 nơi).
Thay vì đắp thêm lớp mới, phiên bản v0.3 đi theo hướng **xóa bớt và dựa vào tính năng sẵn có**, với năm thay đổi đã chốt sau buổi phản biện ngày 06/12/2026:

- **Dựng và kiểm tra một lần trên máy chủ CI:** bỏ bước dựng trùng và không bắt AI kiểm tra chạy lại trọn bộ bài kiểm tra trên máy chủ 2 lõi; AI kiểm tra xem ảnh bằng chứng và mã thay đổi, còn độ ổn định tương tác có thêm bài kiểm tra ngẫu nhiên cố định hạt giống trên CI.
- **Dùng cổng khóa sẵn có của GitHub:** đưa kiểm tra mẫu và chống xóa bài kiểm tra lên chạy tự động trên CI, khóa quyền ghép mã bằng nút duyệt chính thức của AI kiểm tra và bật tự động ghép khi đủ điều kiện — chặn hẳn đường gộp tay trước khi chấm.
- **Thay AI chuyển tin bằng bộ điều phối tự động:** chạy vòng đối soát định kỳ mỗi 60 giây bằng phần mềm thuần để giao việc và phục hồi sau sự cố; AI điều phối chỉ chạy khi cần lập kế hoạch hoặc xử lý ngoại lệ.
- **Vỏ game tối giản và công cụ gọn lại:** bỏ game mẫu cũ để phần việc đầu không phải phá dỡ mã thừa, gom bộ kiểm tra nền tảng về một nguồn chung, gỡ các cơ chế không dùng tới và sửa dứt điểm lỗi đo báo cáo.
- **Đo thẳng công sức thật của con người:** không lấy tỉ lệ chi phí AI điều phối làm mục tiêu chính nữa (vì chỉ số này tự tăng ảo mỗi khi AI làm game rẻ đi), mà tập trung vào bốn chỉ số chính: phút người vận hành, tổng thời gian xong game đạt nghiệm thu, số lỗi lọt qua kiểm tra và tổng chi phí tách rõ nguồn.

| Trục cải thiện                           | Color Slide (v0.2)                           | Hướng làm ở v0.3                                                         |
| ---------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------ |
| Số lượt kiểm tra đầy đủ cho một game     | 31 lượt (lặp trên máy chủ 2 lõi)             | Dựng và kiểm tra 1 lần trên CI; chế độ chạy nhanh cho AI làm game        |
| Lượt chuyển tin cơ học của AI điều phối  | 21/25 lượt (83% chi phí điều phối)           | Phần mềm đối soát định kỳ 60 giây, không gọi AI chỉ để chuyển lời        |
| Cổng chặn gộp trước khi AI kiểm tra chấm | Cổng mềm bằng công cụ (vẫn gộp tay được)     | Khóa cứng bằng quyền duyệt chính thức và tự động ghép của GitHub         |
| Bộ chỉ số đánh giá chính                 | 9 chỉ số cũ, nặng về tỉ lệ chi phí điều phối | 4 chỉ số mới: phút người, tổng thời gian, lỗi lọt, chi phí tách rõ nguồn |

## Về Fanplay Studio

Fanplay Studio làm game nhỏ chơi ngay trên YouTube cho các creator, bằng một đội trợ lý AI.
AI điều phối chia việc, AI làm game làm từng phần, máy kiểm tra và AI kiểm tra soát từng phần, con người duyệt ý tưởng và bản cuối.
Mỗi phiên bản của cách làm được đo bằng một game thật, để so lần sau với lần trước bằng số liệu.

## Đọc thêm

- [Case study v0.1: Tap Dot](../v0.1/case-study-tap-dot.md)
- [Phân tích nguyên nhân và các quyết định v0.3](analysis.md)
- [Danh sách sự cố](logs/incidents.md) và [log chat đầy đủ](logs/chat.md)
- [Bản game đã được nhận vào bản chính](https://github.com/Park-Hip/fanplay-studio/pull/56)
- [Kết quả kiểm tra cuối và ảnh game](https://github.com/Park-Hip/fanplay-studio/actions/runs/47524983929)

**Cách đọc số liệu.**
Số liệu dựng lại từ log chat, log lượt chạy trên máy chủ và GitHub của lần chạy ngày 05/12/2026.
Báo cáo tự sinh ban đầu có hai lỗi đo (không trừ bộ nhớ đệm của AI làm game và trừ nhầm hai khoảng kẹt thành giờ nghỉ), nên số liệu trong bài lấy từ bản đối chiếu lại trên log gốc.
Chi phí AI làm game là mức quy đổi ước tính vì hệ thống chạy AI chưa ghi đơn giá trực tiếp; toàn đội dùng gói thuê bao nên số USD là mức sử dụng quy đổi, không phải tiền đã trả.
Chưa có số đo một người tự làm game tương tự, nên chưa kết luận được cách này nhanh hơn hay rẻ hơn.

Cách kể và trình bày tham khảo [case study Shopmonkey của GREP AI](https://grep.ai/case-studies/shopmonkey).
