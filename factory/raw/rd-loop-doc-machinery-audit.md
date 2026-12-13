# Rà soát máy kiểm vòng R&D và tài liệu factory

Ngày: 2026-12-12. Trạng thái: bằng chứng cho ticket grilling số 19, chưa chốt quyết định.

Câu hỏi: Bộ máy questions, answers, raw, ADR và docs-check bắt được lỗi thật nào trong archive và vòng hiện tại, chỗ nào đang nhân bản luật ở AGENTS.md, bots và skills, và phần nào nên slim trước khi factory ổn định?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) về việc từng cổng trên đường MVP phải qua spike rà soát riêng trước khi được tin.
Hạn giờ: 2 giờ.
Điều kiện dừng: Bảng luật kèm test và bằng chứng lỗi thật đã xong và đề xuất giữ gộp bỏ đã có điều kiện an toàn cho từng luật.

## Đọc nhanh

- Máy kiểm hiện tại có 25 nhóm luật trong bảng dưới đây khi gộp mỗi bộ dòng bắt buộc thành một nhóm.
- Bằng chứng bắt lỗi thật ghi được trong lịch sử HEAD rất mỏng và chủ yếu là một lượt quét gạch dài và chi phí xóa trích dẫn khi đánh số lại.
- Không tìm thấy incident nào trong archive ghi lỗi do docs-check bắt và không có nhật ký lượt docs-check thất bại trong repo.
- Nhân bản nặng nhất nằm ở khối bàn giao, điều phối tick, bằng chứng đúng SHA, phạm vi file và lockfile, chống yếu test, nội dung game, quy tắc test chập chờn và cỡ issue.
- Ba chỗ chữ và máy lệch nhau gồm giới hạn 150 dòng cho file lối vào, Thẻ học bị chữ nói bắt buộc nhưng máy cho thiếu, và mục lục raw cùng dòng Nguồn không được máy kiểm.
- Chi phí chạy máy rất thấp với 0,853 giây cho một lượt docs-check PASS trên 123 file Markdown tại thời điểm đo.
- Chi phí vận hành thật nằm ở việc sửa một định dạng phải chạm nhiều file và việc luật chữ ở bots và skills bị các bot nạp vào DB nên dễ cũ hơn file trong repo.

## Phạm vi và cách đọc bằng chứng

- Lượt rà soát đọc bản worktree chưa commit ngày 2026-12-12 trong thư mục tools/factory/src và factory.
- Bản HEAD của rd-loop-adr.ts còn luật bảng căn cứ C1 C2 với độ tin và cột căn cứ yếu nhất còn bản worktree đã bỏ các luật đó.
- Mọi khẳng định về máy kiểm trong findings này dùng bản worktree trừ chỗ ghi rõ là HEAD.
- Lịch sử đếm trên HEAD vì git log mọi nhánh bị nhiễu bởi nhiều orca checkpoint ref không thuộc lịch sử phát hành.
- Commit được tính là bằng chứng bắt lỗi thật chỉ khi thông điệp hoặc diff cho thấy một sửa chữa cụ thể đi liền luật đó.
- Việc một file hiện tại thỏa luật chỉ chứng minh tuân thủ tại thời điểm đo chứ không chứng minh máy đã từng bắt lỗi đó.
- Tìm chuỗi docs-check và gạch dài trong factory/archive không cho kết quả nào.

## Bảng luật máy kiểm và bằng chứng bắt lỗi thật

| Nhóm | Luật đang thi hành | Test bao phủ | Bằng chứng lỗi thật |
| --- | --- | --- | --- |
| 1 Docs nền | Link tương đối tới file phải tồn tại và không thoát khỏi repo | docs-check.test mục broken relative links và rejects links that escape the repository | Không có dữ liệu bắt lỗi thật; các commit ba20f89 và 5f7fd1c sửa link sau khi dời thư mục nhưng thông điệp không ghi máy bắt |
| 2 Docs nền | Bỏ qua thư mục logs và raw capture trừ factory/raw | docs-check.test mục skips raw captures and exported logs | Đây là phạm vi thiết kế giữ nguyên bản ghi nên không tính là lỗi bắt được |
| 3 Docs nền | Lệnh pnpm factory lạ trong file sống gồm AGENTS và bots và skills và template AGENTS và factory README và factory.md và runbooks | docs-check.test mục rejects unknown factory commands in living instructions only | Không có dữ liệu lần bắt thật; fixture dùng merge-pr vốn là cổng cũ được nhắc trong sự cố archive v0.1 |
| 4 Viết | Cấm ký tự em dash trong mọi file vòng | rd-loop-check.test mục requires the metadata line và forbids the em dash | Có bằng chứng sửa một lượt ở commit b7a974b chạm 11 file với 23 dòng thêm và 23 dòng bớt |
| 5 Viết | Tiêu đề phải theo sau bằng dòng Ngày và Trạng thái đúng định dạng YYYY-MM-DD | rd-loop-check.test mục requires the metadata line | Không có dữ liệu lần bắt thật trên file thật; lượt đo hiện tại mọi file vòng đều thỏa |
| 6 Viết | File trong ENTRY_FILE không quá 150 dòng | rd-loop-check.test mục caps entry files at 150 lines | Không có file thật bị bắt; factory/README dài 223 dòng được miễn vì nằm ngoài ENTRY_FILE |
| 7 Neo | Anchor của link tới tiêu đề phải tồn tại theo slug GitHub kể cả tiếng Việt và tiêu đề trùng | rd-loop-check.test mục checks that linked headings exist và markdown helpers | Không có incident ghi lỗi anchor trong archive |
| 8 Mã | Mã Q trong văn xuôi ngoài code phải có trong factory/questions.md | rd-loop-check.test mục resolves question and ADR codes | Không có dữ liệu lần bắt thật tách riêng cho mã Q |
| 9 Mã | Mã ADR trong văn xuôi ngoài code phải có file trong decisions hoặc nằm trong bảng Đã xóa | rd-loop-check.test mục resolves question and ADR codes | Commit 5797b9a phải xóa trích dẫn ADR cũ khỏi AGENTS và bots và skills và deploy và docs và code và test để số mới không đụng số cũ |
| 10 Câu hỏi | Trạng thái Q phải thuộc năm giá trị Mở và Đang tìm hiểu và Có hướng và Đã đo và Bỏ | rd-loop-check.test mục known state | Không có dữ liệu lần bắt thật |
| 11 Câu hỏi | Mỗi Q phải có mục trong answers.md đủ năm tiền tố dòng mở đầu | rd-loop-check.test mục known state và full answer section | Sáu claim hiện tại đều có mục trả lời đầy đủ nhưng không có ghi lần sửa do máy bắt |
| 12 Câu hỏi | Mỗi claim trong answers.md cần ít nhất hai link phát hiện phân biệt | rd-loop-check.test mục two distinct findings | Không có dữ liệu lần bắt thật; test chỉ phủ loại link raw trong claim |
| 13 Spike | Spike chưa đóng băng phải có dòng Câu hỏi và Hạn giờ và Điều kiện dừng | rd-loop-check.test mục four spike lines | 24 spike tại snapshot rà soát đều có đủ bốn dòng nên bằng chứng cho thấy tuân thủ theo mẫu chứ không cho thấy lần bắt |
| 14 Spike | Dòng Quyết định mở khóa phải link tới file ADR đúng mẫu adr-NNN-slug | rd-loop-check.test mục four spike lines | Spike dựng vòng phải đóng băng ở commit 5797b9a vì đề xuất đi thẳng vào README thay vì qua ADR |
| 15 Spike | Dòng Hạn giờ phải ghi một số kèm chữ giờ | rd-loop-check.test mục four spike lines | Mọi spike đếm được đều ghi dạng số giờ nên không có dữ liệu lần bắt thật |
| 16 Thí nghiệm | Phải có Thẻ thử đủ bốn dòng tin rằng và kiểm bằng và đo và đúng nếu | rd-loop-check.test mục test card | Thí nghiệm thật duy nhất có đủ Thẻ thử và chưa có Thẻ học |
| 17 Thí nghiệm | Khi có Thẻ học phải đủ ba dòng và dòng Vì vậy ta sẽ phải link ADR | rd-loop-check.test mục test card và học ADR | Chưa có Thẻ học thật nào nên chưa có bằng chứng bắt lỗi thật |
| 18 Tổng kết vòng | review.md phải có đủ năm mục Đọc nhanh và Quyết định đã đổi và Đã làm và đã đo và Chuyển sang vòng sau và Sửa vòng R&D | rd-loop-check.test mục every section of a version review | Chưa có review.md nào trong versions nên luật chưa từng áp trên file thật |
| 19 ADR | Tên file adr-NNN-slug và tiêu đề ADR-NNN phải khớp số | rd-loop-check.test mục ADR rules matches the file name | Không có dữ liệu lần bắt thật trên ADR-001 và ADR-002 |
| 20 ADR | Chỉ được dùng hai mục tùy chọn Phương án đã xét và Hệ quả | rd-loop-check.test mục keeps the body to optional sections | Worktree phải sửa đồng bộ code và test và fixture và hai README khi đổi định dạng này |
| 21 ADR | Phải có đoạn quyết định phi trống trước mục đầu tiên | rd-loop-check.test mục keeps the body to decision paragraph | ADR-001 và ADR-002 đều có đoạn quyết định nên chỉ thấy tuân thủ chứ không thấy lần bắt |
| 22 ADR | Dòng trạng thái ADR phải ghi đề xuất hoặc đã chấp nhận và khớp cột trạng thái trong catalog | rd-loop-check.test mục ADR rules status mismatch | Không có dữ liệu lần bắt thật; hai ADR đều đã chấp nhận và khớp catalog |
| 23 ADR | Mỗi ADR phải có dòng catalog và mỗi dòng catalog phải có file và số đã xóa không được còn file | rd-loop-check.test mục ADR rules catalog và deleted | Commit 5797b9a xóa toàn bộ ADR cũ rồi để catalog rỗng nên luật hai chiều này tạo chi phí lớn khi khởi động lại đánh số |
| 24 Hỗ trợ | Link phát hiện gồm raw có anchor và experiments có anchor thẻ-học và incidents và archive theo định nghĩa isFindingLink | rd-loop-check.test chỉ phủ trực tiếp loại raw trong claim hai findings | Không có dữ liệu lỗi thật cho bốn loại link phát hiện |
| 25 Hỗ trợ | Markdown helpers xử lý slug tiếng Việt và tiêu đề trùng và fence và giải mã phần trăm | rd-loop-check.test mục markdown helpers gồm ba test | Không có lỗi thật ghi lại; đây là hạ tầng cho luật link và luật anchor |

## Bằng chứng trong lịch sử repo

- Commit ed1fbf6 ngày 2026-12-11 dựng vòng R&D và thêm máy kiểm gồm anchor và mã Q và mã ADR và năm dòng trả lời và hai findings và bảng căn cứ ADR và bốn dòng spike và thẻ thử thẻ học và tổng kết và độ dài file lối vào.
- Commit b7a974b ngày 2026-12-11 sửa gạch dài trong 11 file gồm hai file Markdown và chín file code hoặc test với tổng 23 dòng thêm và 23 dòng bớt.
- Commit b7a974b không chạm file Markdown trong factory nên lượt quét đó không chứng minh riêng luật em dash trong vòng đã bắt lỗi trong factory.
- Commit 5797b9a ngày 2026-12-12 bỏ hết ADR và câu hỏi và nghiên cứu cũ và chạm 68 file với 502 dòng thêm và 3720 dòng bớt chủ yếu do xóa nội dung cũ.
- Commit 5797b9a ghi rõ phải gỡ trích dẫn ADR khỏi AGENTS và bots và skills và deploy và docs và chú thích code và tên test để số cũ không đụng số mới.
- Commit 5797b9a cũng phải nới máy kiểm để chấp nhận vòng rỗng không có câu hỏi và không đếm ADR trong archive là ADR hiện hành.
- Commit 5797b9a đóng băng spike dựng vòng vì đề xuất đã vào thẳng README của vòng thay vì qua một ADR.
- Dòng máy kiểm trước vòng này là 2a43a7a ngày 2026-12-09 thêm kiểm ID nghiên cứu và metadata practice và component trong docs-check.
- Commit 4181fde ngày 2026-12-10 gỡ các luật đó khỏi docs-check.ts với 6 dòng thêm và 250 dòng bớt vì lớp tri thức tổng hợp không còn tồn tại.
- Cặp commit 2a43a7a và 4181fde cho thấy một bộ luật dày có thể bị dựng và gỡ trong hai ngày khi tài liệu đích bị thay.
- Bản worktree slim ADR chạm rd-loop-adr.ts với 24 dòng thêm và 102 dòng bớt và rd-loop-check.test.ts với 12 dòng thêm và 31 dòng bớt và rd-loop-fixtures.ts với 8 dòng thêm và 35 dòng bớt.
- Bản worktree slim ADR chạm thêm factory/decisions/README.md với 22 dòng thêm và 59 dòng bớt và factory/README.md với 9 dòng thêm và 6 dòng bớt.
- Năm file trên là bằng chứng định lượng cho chi phí sửa một định dạng ADR khi chữ ở hai README và máy và test và fixture cùng chép một luật.
- Luật bảng căn cứ ở HEAD bắt mỗi lý do phải có mã C và độ tin không mạnh hơn bằng chứng và phương án phải trích mã C và catalog phải ghi căn cứ yếu nhất.
- Sau commit 5797b9a không còn ADR nào ở HEAD dùng định dạng bảng căn cứ nên không còn bằng chứng tồn tại cho giá trị thực tế của luật đó trên ADR đang sống.
- Archive v0.1 có 16 dòng sự cố từ S1 đến S16 và chủ đề là theo dõi CI và xóa test và gọi sai bot và gộp PR thay người.
- Archive v0.2 có 15 dòng sự cố từ S1 đến S15 và chủ đề là phụ thuộc issue và quyền file và close_thread và coordinate_bots và verify treo và VPS quá tải.
- Archive v0.3 có 4 dòng sự cố và chủ đề là HUD che diều và vùng va chạm lệch và chọn nhầm run CI bị hủy và xuất log sai nhãn.
- Ba mươi lăm dòng sự cố trong archive không dòng nào ghi lỗi link hỏng hoặc anchor sai hoặc định dạng tài liệu hoặc docs-check thất bại.
- Số lượt sửa định dạng thuần túy trong các phiên gần đây không suy được từ HEAD ngoài một commit b7a974b vì repo không lưu log lượt docs-check thất bại.
- Các orca checkpoint ref xuất hiện dày trong git log mọi nhánh không được tính là lịch sử phát hành của vòng.

## Chỗ nhân bản luật nặng nhất

### Khối bàn giao và cấm gọi bot khác

- `AGENTS.md` dòng 85 đến dòng 94 định nghĩa khối bàn giao đúng 6 dòng.
- `AGENTS.md` dòng 97 cấm coordinate_bots và close_thread và cấm Builder và Reviewer gắn thẻ bot.
- `bots/README.md` dòng 30 nhắc khối 6 dòng cho group chat.
- `bots/README.md` dòng 31 lặp lại cấm coordinate_bots và close_thread.
- `bots/builder.md` dòng 23 nhắc khối 6 dòng và SHA 40 ký tự và cấm gắn thẻ bot.
- `bots/builder.md` dòng 32 lặp cấm gọi coordinate_bots và close_thread.
- `bots/chief.md` dòng 30 lặp cấm coordinate_bots và close_thread và gắn thẻ Builder hoặc Reviewer để chuyển bước.
- `bots/reviewer.md` dòng 27 nhắc khối 6 dòng và cấm gắn thẻ bot.
- `bots/reviewer.md` dòng 32 lặp cấm gọi close_thread và coordinate_bots.
- `skills/build-issue.md` dòng 58 nhắc khối 6 dòng và ghi thêm CI đang chạy sau khi push.
- `skills/review-pr.md` dòng 86 nhắc khối 6 dòng và ghi thêm CI run vào dòng Đã làm.
- `skills/review-pr.md` dòng 130 nhắc khối 6 dòng kèm link comment DIAGNOSIS.
- `skills/plan-issues.md` dòng 42 lặp cấm coordinate_bots và gắn thẻ bot khi kết thúc lượt chia issue.

### Tick điều phối và mẫu bot

- `AGENTS.md` dòng 36 liệt kê lệnh tick với timer 60 giây.
- `AGENTS.md` dòng 96 mô tả tick đọc GitHub và giao việc thẳng vào luồng mà không đánh thức Chief ở bước Builder và Reviewer.
- `bots/README.md` dòng 20 mô tả tick là điều phối cơ học bằng mã tất định với timer 60 giây.
- `bots/README.md` dòng 29 lặp mô tả tick giao việc trực tiếp vào luồng.
- `bots/chief.md` dòng 4 và dòng 16 mô tả tick chuyển tiếp giữa Builder và Reviewer thay Chief.
- `bots/builder.md` dòng 8 mô tả tick giao BUILD_ISSUE và FIX_PR và FIX_CI và FIX_REVIEW.
- `bots/reviewer.md` dòng 8 mô tả tick giao REVIEW_PR và DIAGNOSE.
- `skills/README.md` dòng 11 mô tả tick là hệ thống đối soát GitHub với timer 60 giây.
- `skills/wait-ci.md` dòng 3 đến dòng 25 mô tả máy trạng thái tick chi tiết gồm khóa và dedupKey và threadId và HTTP API.
- `factory/factory.md` dòng 18 chép lại tick chạy mỗi 60 giây trong luồng một game.
- `bots/README.md` dòng 8 đến dòng 12 ghi bảng engine và model và tài khoản và worktree cho cả ba bot.
- `bots/chief.md` dòng 6 đến dòng 8 lặp engine và model và tài khoản và worktree của Chief.
- `bots/builder.md` dòng 5 đến dòng 7 lặp engine và model và tài khoản và worktree của Builder.
- `bots/reviewer.md` dòng 5 đến dòng 7 lặp engine và model khác họ và tài khoản và worktree của Reviewer.
- `factory/factory.md` dòng 29 đến dòng 40 lặp lại vai bot và model khác họ và tick và các thành phần khác trong bảng giả định.
- `factory/runbooks/mausbot-setup.md` dòng 47 ghi mỗi khi sửa bots thì phải nạp lại charter vì MausBot lưu bản sao trong DB.
- `factory/runbooks/mausbot-setup.md` dòng 59 ghi khóa cứng close_thread và coordinate_bots bằng toolScope ở tầng máy chủ.
- Phần nhân bản ở charter vì vậy có thêm rủi ro lệch giữa file trong repo và bản đã dán vào MausBot DB khi người vận hành quên nạp lại.

### Bằng chứng đúng SHA và thứ tự verify

- `AGENTS.md` dòng 56 đến dòng 57 cấm bàn giao thiếu bằng chứng đúng SHA 40 ký tự và mô tả cổng Ruleset và policy và artifact.
- `bots/builder.md` dòng 19 chép thứ tự commit rồi full verify rồi xem PNG ba khung rồi pr-body rồi push rồi mở PR bật auto-merge.
- `skills/build-issue.md` dòng 27 chép lại commit trước rồi đúng một lượt full verify trên commit cuối.
- `skills/build-issue.md` dòng 36 chép lại một lượt PASS là đủ trừ việc sửa test chập chờn.
- `skills/build-issue.md` dòng 58 chép lại SHA 40 ký tự trong khối bàn giao.
- `skills/review-pr.md` dòng 13 chép lại đối chiếu headSha đúng 40 ký tự và lấy run CI xanh.
- `skills/review-pr.md` dòng 53 chép lại xác nhận headRefOid trước khi gửi review.
- `skills/ship-game.md` dòng 14 và dòng 30 chép lại ghi SHA đầu nhánh và không chạy lại full verify khi CI đã xanh.
- `skills/package-game.md` dòng 9 và dòng 19 chép lại hướng ngược là phải full verify trên commit phát hành rồi package mới khóa distHash được.
- Hai hướng ship-game và package-game khác nhau theo ngữ cảnh nên người đọc phải đối chiếu cả hai skill nếu chỉ đọc một chỗ.

### Phạm vi games và lockfile

- `AGENTS.md` dòng 58 cấm PR tính năng sửa ngoài games và cho ngoại lệ pnpm-lock.yaml do người bảo trì duyệt theo CODEOWNERS.
- `bots/builder.md` dòng 16 lặp phạm vi games và pnpm-lock.yaml cho mỗi lượt Builder.
- `bots/builder.md` dòng 21 mô tả lockfile do người bảo trì sở hữu và Builder không tự sửa lại hay mở PR mới.
- `bots/builder.md` dòng 31 lặp cấm sửa ngoài games và pnpm-lock.yaml.
- `bots/reviewer.md` dòng 25 lặp quy tắc chỉ chấp nhận phụ thuộc theo issue hoặc BRIEF và ghi Owner tiếp theo là người bảo trì.
- `skills/build-issue.md` dòng 52 đến dòng 56 mô tả cả bốn ý gồm quyền sở hữu lockfile và chỉ thêm khi có yêu cầu và ghi owner và chờ Code Owner.
- `skills/build-issue.md` dòng 56 ghi thêm tick chuyển PR lockfile cho người qua ESCALATE_HUMAN và @Chief trong khi AGENTS và charter Reviewer không ghi cơ chế đó.
- `skills/review-pr.md` dòng 36 lặp quy tắc lockfile và ghi owner là người bảo trì sau approve.
- `skills/wait-ci.md` dòng 22 lặp trường hợp PR đã APPROVED nhưng đổi file người bảo trì sở hữu như pnpm-lock.yaml thì Chief nhận ESCALATE_HUMAN.
- `skills/new-game.md` dòng 32 dùng git add gồm games và pnpm-lock.yaml khi commit BRIEF nên ngoại lệ lockfile xuất hiện cả ở bước lập game.

### Không làm yếu kiểm tra

- `AGENTS.md` dòng 60 cấm sửa wrapper contract trong game.
- `AGENTS.md` dòng 62 cấm xóa test thiếu thay thế 1-1 và cấm skip và fixme và only và waitForTimeout và ép kiểu lách E2EConfig và DebugState và eslint-disable và sửa readiness.allow.json.
- `bots/builder.md` dòng 27 cấm lách khi một luật lint hoặc contract hoặc pr-policy hoặc readiness có vẻ sai.
- `bots/builder.md` dòng 31 lặp cấm chạm wrapper contract và readiness.allow.json và làm yếu test hay lint.
- `bots/reviewer.md` dòng 31 lặp cấm cho qua lách kiểu E2EConfig và DebugState.
- `skills/build-issue.md` dòng 23 trỏ tới Luật cứng 2 đến 4 thay vì chép lại nên đây là chỗ nhân bản thấp.
- `skills/review-pr.md` dòng 34 lặp cấm lách E2EConfig và DebugState và yêu cầu kiểm test thay thế thật.
- `skills/new-game.md` dòng 45 lặp cấm sửa wrapper contract và ép kiểu trong checklist duyệt BRIEF.
- `skills/plan-issues.md` dòng 70 lặp cấm sửa wrapper contract và thêm skip hoặc fixme trong mẫu issue test chập chờn.

### Nội dung game và bản dịch

- `AGENTS.md` dòng 72 chép nội dung hợp 13+ và không IP bên thứ ba và asset ghi nguồn giấy phép và đủ en và vi và tăng SAVE_VERSION khi đổi SaveData.
- `bots/reviewer.md` dòng 18 chép lại gần đủ các ý đó trong một dòng dài khi chấm PR.
- `skills/review-pr.md` dòng 35 chép lại đủ en và vi và tăng SAVE_VERSION và migrate khi đổi SaveData.
- `skills/review-pr.md` dòng 37 chép lại 13+ và IP bên thứ ba và giấy phép asset và cấm nút thoát và chia sẻ và link ngoài và mã QR.
- `skills/new-game.md` dòng 25 chép vòng chơi và điều khiển và nguồn cảm hứng và asset ghi nguồn giấy phép trong BRIEF.
- `skills/new-game.md` dòng 47 lặp 13+ và IP bên thứ ba và giấy phép asset trong checklist duyệt BRIEF.
- `skills/build-issue.md` dòng 39 chép lại tiêu chí ảnh ba khung gồm cắt và chồng và lệch tâm và mất dấu tiếng Việt.
- `bots/builder.md` dòng 19 chép lại xem PNG ba khung gồm cắt và chồng và lệch chữ và mất dấu tiếng Việt.
- `bots/reviewer.md` dòng 19 chép lại tải artifact và mở PNG ba khung và kiểm cắt và chồng và lệch chữ và mất dấu.

### Quy trình test chập chờn

- `bots/builder.md` dòng 20 yêu cầu tái hiện trước và chạy retries bằng 0 đúng điều kiện tải và cấm workers bằng 1 và cộng ba lượt verify liên tiếp PASS.
- `skills/build-issue.md` dòng 37 chép lại đúng bộ ba yêu cầu đó.
- `skills/review-pr.md` dòng 38 chép lại kiểm bằng chứng retries bằng 0 và cấm workers bằng 1 cho lỗi máy bận.
- `skills/plan-issues.md` dòng 46 ghi rõ chưa có cổng CI kiểm điều kiện tải nên bắt buộc ghi đủ trong issue.
- `skills/plan-issues.md` dòng 48 và dòng 49 chép lại mục Điều kiện tái hiện và bằng chứng retries bằng 0 và ba lượt verify PASS.
- `skills/plan-issues.md` dòng 63 và dòng 64 chép lại bằng chứng đó lần thứ hai trong cùng file dưới dạng mẫu issue.
- Luật test chập chờn vì vậy không có máy kiểm thay thế và phải lặp ở bốn file để các vai đều thấy.

### Cỡ issue

- `factory/factory.md` dòng 32 ghi 3 đến 6 issue mỗi game và mỗi PR dưới khoảng 300 dòng đổi.
- `bots/chief.md` dòng 18 ghi 3 đến 6 issue sau khi người duyệt BRIEF.
- `bots/builder.md` dòng 16 ghi phạm vi khoảng dưới 300 dòng thay đổi cho một lượt Builder.
- `skills/README.md` dòng 9 ghi 3 đến 6 issue trong bảng đầu ra của plan-issues.
- `skills/plan-issues.md` dòng 5 ghi đầu ra 3 đến 6 issue.
- `skills/plan-issues.md` dòng 10 ghi mỗi issue khoảng dưới 300 dòng thay đổi.
- `skills/new-game.md` dòng 46 ghi tách thành 3 đến 6 issue dưới khoảng 300 dòng mỗi issue trong checklist.
- Bốn cách nói khoảng dưới và dưới khoảng và khoảng gây lệch ngưỡng mềm trong khi incident v0.2 S3 ghi một PR cộng 605 bớt 249 dòng cho việc đầu đã được Reviewer chấp nhận.

### Chẩn đoán sau hai lần thất bại

- `bots/builder.md` dòng 25 đến dòng 28 mô tả đăng BLOCKED sau hai lần sửa liên tiếp không tốt lên rồi chuyển DIAGNOSE.
- `bots/reviewer.md` dòng 21 đến dòng 23 mô tả DIAGNOSE khi trượt review hoặc CI hai lần liên tiếp hoặc Builder báo BLOCKED.
- `skills/build-issue.md` dòng 64 đến dòng 74 chép lại mẫu comment BLOCKED kèm SHA và kết thúc bằng Verdict BLOCKED.
- `skills/review-pr.md` dòng 90 đến dòng 112 mô tả chế độ DIAGNOSE gồm checkout tách rời và đăng DIAGNOSIS trên issue.
- `skills/wait-ci.md` dòng 21 mô tả DIAGNOSE khi trượt CHANGES_REQUESTED từ hai lần hoặc trượt FIX_CI từ hai lần hoặc Builder đăng BLOCKED.
- `factory/README.md` dòng 128 mô tả sự cố lặp lại qua hai vòng mở câu hỏi mới thay vì thêm luật vá là một ý khác ở tầng vòng nhưng cùng con số hai.

### Định dạng ADR ở ba nơi

- `factory/README.md` dòng 145 đến dòng 155 mô tả ngưỡng mở ADR và format Pocock và cách xóa ADR bị thay và sửa factory.md khi đổi cách chạy.
- `factory/decisions/README.md` dòng 5 đến dòng 10 chép lại format và ba điều kiện mở ADR và vai trò của ADR và factory.md.
- `factory/decisions/README.md` dòng 42 đến dòng 63 chép lại tên file và mẫu thân bài và điều kiện dùng hai mục tùy chọn và cách cập nhật trạng thái.
- `tools/factory/src/rd-loop-adr.ts` dòng 4 đến dòng 13 chép lại cùng format trong chú thích code của máy kiểm.
- `factory/README.md` dòng 154 và `factory/decisions/README.md` dòng 63 cùng chép câu PR đổi cách factory chạy thì sửa factory.md.
- `factory/factory.md` dòng 36 link tới AGENTS.md#luật-cứng nên anchor đó là một liên kết sống giữa hai tầng tài liệu.

### Mẫu spike và trả lời và tổng kết

- `factory/README.md` dòng 65 đến dòng 80 mô tả spike có hạn giờ và bốn dòng đầu file.
- `factory/raw/README.md` dòng 15 đến dòng 23 chép lại quy tắc lưu gồm tên file và dòng Ngày và bốn dòng và dòng Nguồn và trích ngắn và cấm bí mật.
- `factory/README.md` dòng 206 đến dòng 212 tóm tắt máy kiểm gồm link và mã và meta và ADR và answers và spike và thẻ và review.
- `factory/answers.md` dòng 12 đến dòng 31 mô tả mẫu năm dòng mở đầu và claim và định nghĩa phát hiện và cách ADR dẫn căn cứ.
- `factory/README.md` dòng 133 đến dòng 140 mô tả phát hiện và câu trả lời và quyết định và factory và nguyên tắc mỗi điều viết một lần.
- `factory/questions.md` dòng 20 đến dòng 21 chép lại mẫu dòng danh mục và trỏ tới README của vòng cho trạng thái và mã.
- `factory/README.md` dòng 26 đến dòng 28 chép lại giới hạn 150 dòng và dòng trạng thái và trạng thái việc chỉ ở plan.md.
- `AGENTS.md` dòng 4 tuyên bố nguồn một nơi với luật chung ở AGENTS và vai trò ở bots và quy trình ở skills.
- `bots/README.md` dòng 18 tuyên bố charter không lặp lại luật repo hay bước CLI của skill.
- `skills/README.md` dòng 16 tuyên bố sửa skill hoặc khóa thêm kiểm tra thay vì lặp lời nhắc ở nhiều file.
- Ba tuyên bố chống nhân bản trên tự mâu thuẫn với mức lặp thật đo được ở các mục trên.

## Chỗ mâu thuẫn hoặc lệch phiên bản

- `factory/README.md` dòng 26 nói mỗi file lối vào dài không quá 150 dòng nhưng `tools/factory/src/rd-loop-check.ts` dòng 14 đến dòng 16 chỉ áp giới hạn cho factory.md và questions.md và decisions/README.md và plan.md.
- `factory/README.md` bản thân dài 223 dòng tại snapshot và được miễn giới hạn theo ENTRY_FILE.
- `tools/factory/src/rd-loop-check.test.ts` dòng 53 đến dòng 59 khóa việc factory.md 154 dòng bị lỗi trong khi factory/README.md 154 dòng lại qua.
- `factory/README.md` dòng 212 nói thí nghiệm có thẻ thử và thẻ học trỏ tới ADR nhưng code ở `tools/factory/src/rd-loop-check.ts` dòng 166 đến dòng 187 cho qua khi không có Thẻ học.
- Thí nghiệm thật ở `factory/versions/v0.4/experiments/headless-issue-run.md` chưa có Thẻ học và vẫn qua docs-check vì lượt chạy chưa xảy ra.
- `factory/raw/README.md` dòng 18 yêu cầu mỗi mục nguồn mở đầu bằng dòng Nguồn có link và cấp bằng chứng nhưng máy kiểm không hề kiểm dòng Nguồn.
- Đo bổ sung trên 24 spike tại snapshot cho thấy 258 mục ### và 183 dòng Nguồn nên luật chữ và thực tế đã lệch số lượng lớn.
- `factory/raw/README.md` dòng 29 đến dòng 33 chỉ có mục lục ba lượt trong khi thư mục raw chứa hơn hai mươi spike tại snapshot.
- Máy kiểm không kiểm tính đầy đủ của mục lục nên lượt docs-check vẫn PASS khi mục lục thiếu phần lớn file.
- `factory/questions.md` dòng 16 và dòng 17 để Q-001 và Q-002 ở trạng thái Mở trong khi `factory/answers.md` dòng 35 đến dòng 38 và dòng 63 đến dòng 66 ghi grill v0.5 đã chốt hướng cho cùng hai câu.
- Máy kiểm chỉ kiểm từ trạng thái thuộc tập hợp nên lệch ngữ nghĩa Mở so với Có hướng trong `factory/README.md` dòng 196 đến dòng 202 không bị bắt.
- `AGENTS.md` dòng 96 và toàn bộ bots và skills trình bày tick như luồng điều phối hiện hành ổn định.
- `factory/decisions/adr-002-rebuild-factory-for-mvp.md` dòng 6 thu hẹp MausBot xuống planning và giữ blueprint làm điều phối.
- `factory/factory.md` dòng 3 ghi ADR-001 đã chấp nhận nhưng chưa cài vào luồng đang chạy nên tick hiện hành là đúng tại snapshot nhưng sẽ cũ khi blueprint thay luồng.
- Khi blueprint thay tick thì ít nhất AGENTS và ba charter và group instructions và sáu skill và factory.md và runbook phải sửa hoặc nạp lại cùng lúc.
- `factory/raw/README.md` dòng 9 nói người đọc không cần mở raw vì answers và factory là nơi đọc.
- Máy kiểm lại bắt answers mỗi claim có hai link phát hiện nên raw vẫn là hồ sơ bắt buộc để kiểm chứng dù mục lục raw được phép thiếu.

## Chi phí vận hành đo được

- Lượt chạy pnpm factory docs-check với Node v24.23.0 cho kết quả PASS trên 123 file Markdown.
- Thời gian lượt docs-check đo bằng đồng hồ ngoài lệnh là 852 mili giây và làm tròn là 0,853 giây.
- Lượt chạy đầu bằng Node v22.21.0 bị chặn bởi engines nên số đo chỉ tính lượt Node 24 thành công.
- Tại thời điểm đếm bổ sung ngay sau lượt đo thì factory có 60 file Markdown và phần vòng trừ archive và runbooks có 35 file.
- Tại thời điểm đếm bổ sung thì factory/raw có 24 spike gồm 11 spike đóng băng và 13 spike đang mở.
- Máy kiểm vòng gồm rd-loop-check.ts có 207 dòng và rd-loop-adr.ts có 117 dòng và docs-check.ts có 124 dòng và markdown.ts có 118 dòng.
- Test gồm rd-loop-check.test.ts có 236 dòng và docs-check.test.ts có 128 dòng và fixture rd-loop-fixtures.ts có 97 dòng.
- Tổng code máy kiểm và test và fixture ở các file trên là 1027 dòng theo số dòng đọc được.
- CI chạy docs-check gián tiếp qua pnpm test trong `.github/workflows/ci.yml` dòng 44 thay vì một bước docs-check riêng.
- Test repository docs pass trong docs-check.test.ts chạy checkDocs trên toàn repo nên luật vòng có cổng CI qua test.
- Cổng CI đó chạy code của PR nên một PR sửa cả máy kiểm và tài liệu có thể tự cho qua nếu maintainer không rà soát diff máy kiểm riêng.
- Chỉ job policy có bản chạy từ main theo ghi chú trong `.github/workflows/ci.yml` dòng 45 đến dòng 50 còn docs-check chưa có bản main-sourced tương đương.
- Một lượt sửa định dạng ADR trong worktree chạm năm file gồm mã kiểm và test và fixture và hai README như số dòng ở mục lịch sử.
- Một lượt khởi động lại đánh số ADR trong commit 5797b9a chạm 68 file và xóa 3720 dòng ở tổng commit.
- Không có số liệu thời gian người sửa định dạng trong repo nên chi phí phút người cho docs-check là không có dữ liệu.

## Đề xuất slim theo luật và loại file

| Đối tượng | Đề xuất | Điều kiện an toàn trước khi đổi |
| --- | --- | --- |
| Link tồn tại và anchor tiêu đề | Giữ nguyên trong docs-check cho mọi Markdown | Không có cổng khác thay thế nên bỏ sẽ mất khả năng bắt link sau khi dời thư mục |
| Lệnh factory lạ trong file sống | Giữ nguyên cho AGENTS và bots và skills và factory README và factory.md | Runbooks chỉ nên giữ khi còn được bot đọc như chỉ dẫn sống nếu không thì thu hẹp diện file sống |
| Cấm em dash | Giữ tạm vì thi hành bằng một phép gồm chuỗi và đã có một lượt quét làm sạch | Chỉ bỏ khi người vận hành chấp nhận Prettier không cấm ký tự này và style sẽ dựa vào thói quen người viết |
| Dòng Ngày và Trạng thái | Giữ định dạng máy kiểm và bỏ kỳ vọng máy kiểm sẽ bắt trạng thái cũ | Máy hiện chỉ kiểm định dạng chứ không kiểm ngày mới nên chữ ở README không được hứa quá khả năng máy |
| Giới hạn 150 dòng | Gộp chữ cho khớp ENTRY_FILE và bỏ giới hạn với plan.md | Chỉ giữ giới hạn với plan.md khi plan thật vượt 150 dòng gây khó đọc và có bằng chứng sửa do độ dài |
| Mã Q và mã ADR | Giữ kiểm tồn tại trong catalog và bảng đã xóa | Chỉ an toàn khi không khởi động lại đánh số nữa nếu khởi động lại thì phải chấp nhận quét xóa trích dẫn như commit 5797b9a |
| Trạng thái câu hỏi và năm dòng answers | Gộp thành kiểm trạng thái hợp lệ và mục Q tồn tại và bỏ kiểm đủ năm tiền tố | Chỉ bỏ khi mẫu năm dòng trong answers.md vẫn là hướng dẫn tay và claim hai findings vẫn được giữ để giữ chất lượng bằng chứng |
| Claim hai findings | Giữ nguyên | Đây là luật chất lượng cốt lõi của vòng và chi phí chỉ áp trên answers.md |
| Bốn dòng spike và giờ số và link ADR mở khóa | Giữ máy kiểm và gộp chữ về một nguồn trong factory/README rồi raw/README chỉ link tới | Chỉ gộp khi link neo tới mục spike vượt qua docs-check sau khi sửa |
| Dòng Nguồn trong raw và mục lục raw | Bỏ mục lục liệt kê trong raw/README và hạ dòng Nguồn thành hướng dẫn không có máy kiểm | Chỉ bỏ khi người đọc chính dùng answers.md và factory.md như raw/README đã tuyên bố và không thêm máy kiểm mới khi chưa có lỗi thật do thiếu Nguồn gây quyết định sai |
| Thẻ thử và Thẻ học | Giữ Thẻ thử bắt buộc và sửa chữ thành Thẻ học bắt buộc khi rút ra và có link ADR | Chỉ siết máy cho Thẻ học ở bước tổng kết vòng nếu khi đó có file thật thứ hai để đối chiếu |
| Năm mục review.md | Bỏ khỏi máy kiểm đến khi có review.md thật đầu tiên | Khung tổng kết vẫn nằm trong factory/README cho người viết tay và chỉ thêm lại máy sau khi một review thật bị lệch khung |
| ADR tên và tiêu đề và trạng thái và catalog hai chiều | Giữ nguyên | Chi phí thấp và bắt đúng lệch giữa file ADR và catalog là lỗi khó thấy bằng mắt khi số ADR tăng |
| ADR chỉ hai mục tùy chọn | Bỏ whitelist mục và chỉ giữ yêu cầu có đoạn quyết định | Chỉ bỏ khi số ADR còn ít để đọc tay được và chấp nhận một ADR có thêm mục ngoài mẫu |
| Bảng căn cứ C1 C2 ở HEAD | Hoàn tất hướng slim trong worktree và không khôi phục bảng độ tin và cột yếu nhất | Chỉ khôi phục khi có ADR thật dùng bảng đó lâu dài và có lỗi thật do độ tin thổi phồng bị reviewer bắt |
| AGENTS.md | Giữ làm nguồn luật cứng duy nhất và xóa câu chữ chép lại quy trình ở nơi khác | Mọi link neo từ factory.md và skills tới AGENTS phải qua docs-check sau khi cắt |
| bots charter | Giữ cấm cứng và sở hữu hẹp trong khối Instructions đã dán vào MausBot và xóa bước lệnh đã có trong skills | Chỉ cắt khi xác nhận bot tự mở AGENTS và skill đầu phiên và đã nạp lại charter vào MausBot DB theo runbook |
| bots/README và group instructions | Gộp group instructions thành ba dòng trỏ AGENTS và kỹ năng tick thay vì chép khối bàn giao | Chỉ cắt khi group instructions trong MausBot DB được dán lại và nhóm chat vẫn nhận đúng cấm gọi bot |
| skills | Giữ làm nguồn quy trình duy nhất và thay đoạn chép luật cứng bằng link tới đúng mục AGENTS | Chỉ cắt khi link đích tồn tại và anchor qua docs-check |
| factory/README | Gộp phần máy kiểm thành danh sách luật máy thi hành và link tới decisions README cho format ADR và answers.md cho mẫu trả lời | Chỉ cắt khi chữ còn lại không hứa luật nào mà máy không kiểm như dòng Nguồn và mục lục raw |
| factory/factory.md | Giữ bảng giả định và link cổng tới AGENTS thay vì chép distHash và CI | Chỉ cắt khi người đọc đi theo link AGENTS tới được cổng tương ứng |
| factory/versions plan | Bỏ giới hạn 150 dòng với plan.md và giữ cấu trúc ba trạng thái việc bằng chữ | Chỉ bỏ khi plan dài vẫn đọc được và không có file lối vào nào khác bị phình |

## Kết luận để mang vào grilling

- Bằng chứng hiện có chưa cho thấy máy kiểm vòng bắt được nhiều lỗi tài liệu thật trên file sống ngoài một lượt quét gạch dài.
- Bằng chứng mạnh hơn cho thấy máy kiểm tạo chi phí khi đánh số lại và khi đổi định dạng ADR vì luật bị chép ở nhiều nơi.
- Phần nên giữ là link và anchor và mã tồn tại và catalog ADR hai chiều và claim hai findings và bốn dòng spike.
- Phần nên gộp ngay là chữ mô tả ADR và spike và answers và meta ở các README theo một nguồn cho mỗi mẫu.
- Phần nên bỏ hoặc hoãn là whitelist mục ADR và giới hạn plan 150 dòng và luật review khi chưa có review thật và kỳ vọng mục lục raw đầy đủ.
- Phần nhân bản ở bots và skills chỉ nên cắt sau khi chốt cơ chế nạp charter vào MausBot để bản repo và bản DB không lệch nhau.
- Chưa đủ dữ liệu để kết luận máy kiểm vòng đã bắt được lỗi thật trong archive vì archive không có sự cố tài liệu và repo không lưu log docs-check thất bại.
