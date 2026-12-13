# Kiểm kê CLI factory còn lại sau blueprint

Ngày: 2026-12-12. Trạng thái: hồ sơ bằng chứng cho ticket grilling 18, chưa chốt quyết định cuối thay người vận hành.

Câu hỏi: Sau khi blueprint thay điều phối, các lệnh tick, next, report, export-log và docs-check còn lệnh nào tạo giá trị đã đo được, lệnh nào đo sai, rò rỉ yếu hoặc đáng bỏ hẳn?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) chốt blueprint làm điều phối và MausBot chỉ làm mặt planning.
Hạn giờ: 2 giờ.
Điều kiện dừng: đủ hồ sơ năm lệnh gồm caller, đầu vào, đầu ra, bằng chứng archive ba game, bằng chứng đo sai hoặc rò rỉ và điều kiện thay thế trước khi bỏ.

## Phạm vi và cách đọc

- Lượt này chỉ rà soát trong repo và không chạy tick thật lên MausBot.
- Lượt này không chạy docs-check và không tốn phí agent thật.
- Các đường dẫn trong file này là bằng chứng trong repo tại thời điểm rà soát.
- Mục đề xuất ở cuối là chuẩn bị cho grilling và không phải quyết định cuối.
- Ba game archive được đối chiếu là các lần chạy trong thư mục archive của factory ở các phiên bản cũ.

## Đối chiếu chốt đã có

- ADR-002 giữ blueprint tất định làm điều phối cho MVP.
- ADR-002 thu hẹp MausBot thành mặt giao tiếp planning không giao việc build hay review.
- File đóng băng về đo lường chốt report phải có phút người theo gate và chi phí Actions cộng với chi phí token.
- File đóng băng về đo lường bác tự khai phút người cuối game làm số đo chính thức.
- File MausBot planning-only ghi tick hiện gửi hành động build và review cho Builder và Reviewer.
- File MausBot planning-only ghi đầu ra next vẫn in chỉ dẫn gọi coordinate_bots dù công cụ đó đã bị deny ở tầng cấu hình.

## Bảng đề xuất giữ đổi bỏ

| Lệnh | Đề xuất | Phần mất lý do sau chốt | Điều kiện trước khi bỏ hoặc thu hẹp |
| --- | --- | --- | --- |
| tick | Bỏ vai điều phối MausBot | Toàn bộ giao việc build, review, chẩn đoán và dedup gửi tin bot | Blueprint trên Actions phải xử lý trọn vòng build, verify, PR, sửa CI, sửa review và đường ship hoặc leo thang |
| next | Đổi thành tra cứu trạng thái chỉ đọc hoặc bỏ hẳn sau thay thế | Toàn bộ chỉ dẫn coordinate_bots, chờ CI dài và tác dụng phụ đóng issue | Chief và người vận hành đọc được trạng thái từ GitHub hoặc blueprint mà không cần dispatch của next |
| report | Giữ lệnh và đổi hợp đồng đo | Vai trò đầu vào chính từ log MausBot | Phải có phút người theo gate, thời gian chờ gate và phút Actions tính tiền tách nguồn trước khi tính là đo đủ cho MVP |
| export-log | Đổi thành công cụ lưu trữ cũ và planning | Vai trò nguồn đo chính cho MVP | Blueprint phải có đường xuất bằng chứng bền trên GitHub thay cho artifact ngắn hạn và log MausBot |
| docs-check | Giữ lõi kiểm link và tên lệnh | Không mất lý do vì blueprint | Phần luật vòng R&D phải chờ ticket máy kiểm vòng R&D phân xử riêng nếu muốn bỏ |

## tick

### Ai gọi và khi nào

- systemd timer gọi tick mỗi 60 giây từ ngoài shell của bot theo skill wait-ci.
- Lệnh tick mặc định cho mọi game đang hoạt động dùng dạng tick --all trong hướng dẫn vận hành VPS.
- Builder nhận đầu vào từ tick trong skill build-issue.
- Reviewer nhận đầu vào từ tick trong skill review-pr.
- Chief không chạy tick từ shell của bot theo charter của Chief.
- tick chỉ gửi SHIP_GAME và ESCALATE_HUMAN cho Chief trong các hành động hiện tại.

### Đầu vào và đầu ra

- Đầu vào của tick gồm slug, threadId tùy chọn, cờ dry-run, cờ json và biến môi trường endpoint MausBot.
- Đầu vào của tick còn gồm trạng thái GitHub do inspectTickGithub tải và lịch sử giao trước đó.
- Đầu ra của tick là một TickResult với trạng thái dispatched, dry_run hoặc một trạng thái noop.
- TickResult mang action, bot đích, dedupKey, sendId, channelId, threadId và danh sách issue đã đóng bù.
- Khi gửi thật thì tick gọi POST tới MausBot và ghi trạng thái nguyên tử xuống thư mục tick trong repo.
- Khi dry-run thì tick trả payload dự kiến mà không gửi tin thật.

### Giá trị đã có trong archive

- Archive v0.1 ghi đội đứng im vì không bot nào theo dõi CI sau khi Builder mở PR.
- Archive v0.1 ghi người phải báo CI đã xanh và giao Reviewer thay bot.
- Archive v0.1 ghi người gộp năm PR vào nhánh game thay Chief.
- Archive v0.2 ghi mention chain dừng vì vượt quá ba hop nên group im 76,8 phút.
- Archive v0.2 ghi PR được gộp trong lúc group im và usage trống giữa hai lượt bot.
- Kế hoạch v0.3 ghi hạng mục xây tick và khóa chống giao trùng đã xong kèm timer bật.
- Spike MausBot v0.3 chốt tick gửi trực tiếp qua HTTP loopback mà không đánh thức Chief ở bước Builder và Reviewer.
- Archive đã đọc không có số đếm riêng cho số lượt tick cứu được hoặc số lỗi tick chặn được.

### Dedup và lock giữ ra sao

- Lock của tick là file riêng theo slug do openSync với cờ wx tạo độc quyền.
- Lock mang id ngẫu nhiên, pid, slug và thời điểm bắt đầu.
- Tick thứ hai thấy pid sống thì trả noop_locked và thoát thành công.
- Lock rỗng mới tạo được giữ trong thời gian ân hạn hai giây trước khi coi là stale.
- Lock bị coi là stale khi pid chết hoặc metadata không hợp lệ rồi được thu hồi bằng một lần tạo lại.
- Release chỉ xóa lock khi id hiện tại vẫn là id của chính lượt giữ lock.
- Hàng rào bot-shell từ chối tick khi có một biến OMB trong môi trường.
- DedupKey được tạo từ action, số PR hoặc issue, headSha và lastEventId.
- Tick so dedupKey với lastDispatchedKey trước khi giải quyết thread.
- Tick so dedupKey lần hai sau khi đã gắn thread và trước khi kiểm tra thread bận.
- Thread bận thì tick hoãn mà không ghi khóa dedup.
- SendId xác định được tạo bằng sha256 của slug và dedupKey theo dạng tick cộng 32 ký tự hex.
- MausBot nhận sendId để khử trùng phía máy chủ khi tick lặp lại cùng một khóa.
- Trạng thái được ghi nguyên tử bằng file tạm rồi rename sau khi gửi thành công.
- Lịch sử giao được cắt còn tối đa 64 mục gần nhất trong file trạng thái.

### Đo sai, ma sát và rò rỉ yếu

- Lock chỉ khóa trên một máy và không khóa phân tán giữa nhiều host.
- Trạng thái dedup nằm trong thư mục local nên đổi host hoặc xóa thư mục làm mất khóa giao trước đó.
- Cửa sổ POST xong nhưng chưa ghi trạng thái vẫn dựa vào khử trùng sendId phía MausBot.
- Dedup đúng hay sai phụ thuộc hoàn toàn vào lastEventId ổn định từ tầng đọc GitHub.
- Tick gửi tin cho Builder và Reviewer nên mất đích khi planning host gỡ hai bot này.
- Tick còn gửi SHIP_GAME cho Chief nên phần ship và leo thang chưa tự mất nếu chỉ gỡ bot worker.
- Hàng rào bot-shell chỉ chặn tiến trình tick có biến OMB chứ không chặn Chief dùng shell hoặc HTTP bằng đường khác.

### Sau chốt blueprint và planning-only

- Blueprint trên Actions đã có máy trạng thái agent, verify, commit, push và mở PR theo từng issue.
- Tick điều phối bằng chat mất vai trò cốt lõi khi blueprint là điều phối build và review.
- Phần lock, dedupKey và sendId cho tin nhắn MausBot mất lý do khi không còn giao việc qua MausBot.
- Lõi decideNextStep vẫn có thể còn giá trị như bộ đọc trạng thái GitHub dùng chung.
- Lõi decideNextStep không cứu được lệnh tick vì blueprint cần vòng lặp trong Actions chứ không cần tin chat.

### Đề xuất cho tick

- Đề xuất là bỏ lệnh tick như một daemon giao việc qua MausBot khi blueprint chứng minh được vòng lặp đầy đủ trên một game MVP.
- Điều kiện bỏ thứ nhất là blueprint xử lý được BUILD_ISSUE, FIX_PR, FIX_CI, FIX_REVIEW, REVIEW_PR và DIAGNOSE hoặc các hành động thay thế tương đương trong Actions.
- Điều kiện bỏ thứ hai là đường chờ CI và chờ review không cần một timer chat 60 giây.
- Điều kiện bỏ thứ ba là SHIP_GAME và ESCALATE_HUMAN chuyển thành sự kiện GitHub hoặc gate planning rõ ràng.
- Điều kiện bỏ thứ tư là mọi skill còn nhắc tick phải được sửa cùng lúc với việc gỡ lệnh khỏi usage.
- Trước khi đủ điều kiện thì tick chỉ nên giữ cho đường cũ và không mở rộng thêm tính năng điều phối mới.

## next

### Ai gọi và khi nào

- Người vận hành hoặc Chief gọi next khi kiểm tra chẩn đoán thủ công theo skill wait-ci.
- Chief đọc tiến độ bằng next với timeout 0 khi người chủ động hỏi trong chat theo charter của Chief.
- Người vận hành gọi next khi cần chờ CI trên một PR đang mở.
- Builder và Reviewer không phải caller thường lệ của next trong skill hiện hành.

### Đầu vào và đầu ra

- Đầu vào của next gồm slug, timeout giây, interval giây và biến môi trường mention cùng reviewer login.
- Next tải nhánh game, các issue gắn nhãn game, các PR vào nhánh game và các lượt CI liên quan từ GitHub.
- Next chờ CI bằng pollCi khi có đúng một PR đang mở hợp lệ.
- Next chờ auto-merge khi PR đã được duyệt trên đúng SHA và không chạm file do maintainer sở hữu.
- Đầu ra của next gồm decision, mentions, handoff, dispatch và output chữ.
- Output chữ gồm action, khối bàn giao sáu dòng và JSON cho coordinate_bots khi bước tiếp theo thuộc worker.
- Next có tác dụng phụ đóng issue đã có PR merged mà issue vẫn mở.
- Next có tác dụng phụ đóng issue sau khi chờ auto-merge thành công.

### Giá trị đã có trong archive

- Archive v0.2 ghi Chief kiểm lại phụ thuộc issue bằng factory next sau khi ghi nhầm phụ thuộc.
- Archive v0.2 ghi next sinh JSON coordinate_bots để Chief giao lại việc sau khi mention chain bị dừng.
- Archive v0.2 ghi Chief phải gọi lại coordinate_bots với rework true sau khi MausBot từ chối rework false.
- Archive v0.2 ghi next chờ CI không tốn token làm giảm nhịp chờ của Chief so với phương án cũ.
- Archive v0.2 cũng ghi next trả thẳng ESCALATE_HUMAN khi thân PR sai mẫu mà không có đường tự sửa thân PR.
- Archive v0.2 ghi vòng kẹt sau khi người merge tay PR trước verdict khiến next đòi làm lại issue đã đóng tay.

### Đo sai, ma sát và rò rỉ yếu

- Next vẫn in chỉ dẫn gọi coordinate_bots cho Builder hoặc Reviewer ở các hành động worker.
- Coordinate_bots đã nằm trong toolScope.deny của đội bot nên chỉ dẫn in ra là đường chết ở tầng công cụ.
- File MausBot planning-only đã ghi đây là điểm rò rỉ của đầu ra đọc tiến độ.
- Chief dùng next như đọc tiến độ nhưng next có quyền đóng issue nên tên gọi tra cứu gây hiểu lầm là chỉ đọc.
- Next mặc định chờ CI tới hai mươi phút nên không hợp làm lệnh hỏi tiến độ tức thì nếu người gọi quên timeout 0.
- Next dùng chung decideNextStep với tick nên bỏ tick mà giữ next nguyên trạng vẫn giữ máy điều phối cũ.
- JSON dispatch chứa done_when với kỳ vọng verify PASS trên đúng SHA đã push nhưng chính next không tự verify.

### Sau chốt blueprint và planning-only

- Phần dispatch của next mất toàn bộ lý do khi Chief không còn giao việc build hay review.
- Phần đọc trạng thái GitHub vẫn có thể cứu một lượt planning khi người hỏi game đang ở đâu.
- Phần chờ CI dài mất giá trị khi blueprint và GitHub Actions đã là nơi giữ vòng chờ.
- Phần đóng issue sau auto-merge mất giá trị khi tick không còn là timer đối soát.
- Next nguyên trạng vì vậy đo sai vai trò hiện tại dù lõi quyết định vẫn dùng được.

### Đề xuất cho next

- Đề xuất trước mắt là đổi next thành tra cứu chỉ đọc cho planning và bỏ hẳn khối coordinate_bots khỏi output.
- Thu hẹp thứ nhất là next không còn đóng issue và không còn chờ auto-merge như một tác dụng phụ ngầm.
- Thu hẹp thứ hai là next không còn poll CI dài trong chế độ hỏi tiến độ và chỉ báo CI tại thời điểm đọc.
- Thu hẹp thứ ba là handoff của next chỉ nêu action và bằng chứng GitHub cho Chief hoặc người đọc.
- Đề xuất bỏ hẳn next khi Chief đọc được trạng thái bằng nhãn, PR và sự kiện GitHub mà không cần decideNextStep nữa.
- Điều kiện bỏ hẳn là skill wait-ci và charter Chief chỉ còn đường tra cứu thay thế đã được kiểm trên GitHub thật.

## report

### Ai gọi và khi nào

- Người vận hành hoặc lượt R&D gọi report sau khi một game chạy xong để lấy số đo từ GitHub và log.
- Vòng R&D quy định mọi con số trong thẻ thử phải do report sinh khi có thể.
- Kế hoạch archive dùng report để tính lại baseline của các game cũ sau khi xuất log.
- Không có skill của Builder hay Reviewer nào gọi report như một cổng trong lượt build thường lệ.

### Đầu vào và đầu ra

- Đầu vào của report gồm slug, đường dẫn log MausBot tùy chọn và các cửa sổ tạm dừng do người khai bằng tay.
- Report tải issue gắn nhãn game, PR vào nhánh game, PR ship vào main, comment, review, commit và lượt CI.
- Report chỉ tải workflow run của ci.yml theo từng nhánh liên quan.
- Đầu ra của report là báo cáo chữ hoặc JSON với summary, ci, issues, prs, diagnoses, idleGaps và cost.
- Summary hiện có gồm thời gian đồng hồ, phút chủ động sau tạm dừng, phút bot hoạt động, độ trễ bàn giao và khoảng đứng im.
- Cost hiện có gồm token theo bot và theo giai đoạn cùng USD tách theo nguồn reported, estimated và fallback.
- Khi không truyền log MausBot thì cost bị đặt null và báo cáo mất toàn bộ phần token.
- Khi có log MausBot thì report đọc startedAt, endedAt hoặc durationMs để dựng cửa sổ lượt bot.

### Giá trị đã có trong archive

- Archive v0.3 dùng report trên snapshot GitHub và usage đã xuất để dựng timeline của paper-kite.
- Báo cáo v0.3 cho thấy khoảng đứng im dài nhất 41,3 phút trong lúc sửa công cụ chọn CI.
- Báo cáo v0.3 ghi mười lượt Builder thiếu costUsd nên USD phải quy đổi ước tính.
- Phân tích v0.2 ghi các số sửa tay không do report sinh ra đã vi phạm luật đo của vòng R&D.
- Phân tích v0.2 ghi report từng thiếu cachedInput nên token và khoảng đứng im bị tính sai trước khi sửa.
- Archive cho thấy report là đường duy nhất đã tái lập được số lượt, token và khoảng đứng im từ dữ liệu thô.
- Archive không cho thấy report chặn trực tiếp một lỗi game vì report là lệnh đo sau chạy.

### Đo sai hiện tại

- Tổng phút CI hiện là thời gian tường từ run_started_at tới updated_at của cả workflow run.
- Tổng phút CI hiện tại gồm khoảng chờ runner và khoảng chờ giữa các job nối tiếp.
- Tổng phút CI hiện chưa làm tròn theo từng job và chưa quy ra tiền Actions.
- ReportSummary hiện không có trường phút người theo gate.
- ReportSummary hiện không có thời gian chờ gate tách khỏi thời gian chạm của người.
- ReportSummary hiện không có số lượt chạm của người theo từng PR hoặc từng gate.
- ReportSummary hiện không có sổ lỗi lọt theo mức chặn chơi và cổng phát hiện.
- Report hiện chỉ nối log MausBot nên không đọc usage đã chuẩn hóa của blueprint.
- Blueprint hiện chỉ giữ usages nguyên văn và tổng thời gian agent tự báo.
- Blueprint hiện không giữ mốc bắt đầu hay kết thúc của từng pha agent, verify, commit, push và mở PR.
- Artifact của blueprint chỉ giữ bảy ngày trong workflow hiện tại nên báo cáo muộn sẽ mất đầu vào token.
- Chi phí token thiếu costUsd được quy bằng bảng giá cứng và mang nhãn estimated hoặc fallback.
- Giai đoạn của lượt thiếu phase rõ ràng bị suy từ timestamp so với cửa sổ issue và có thể rơi về chưa phân loại.
- Độ trễ bàn giao rơi xuống ước lượng giữa các sự kiện GitHub khi không có cửa sổ lượt bot.
- Cửa sổ tạm dừng do người truyền tay làm activeMinutes phụ thuộc vào khai báo sau của người.
- Issue metric dùng effectiveStart bằng mốc lớn nhất của mở issue, đóng phụ thuộc và mốc tuần tự rồi lấy nhỏ hơn với commit hoặc PR sớm nhất.
- Report giữ login của tác giả và người merge nhưng không tổng hợp lượt chạm theo người vận hành.

### Thiếu gì theo findings đo lường đã đóng băng

- Report cần thêm phút người chạm thật theo từng gate duyệt BRIEF, leo thang planning, duyệt PR ship, chơi thử và nộp Portal.
- Report cần in lead time, tổng thời gian chờ gate và tổng phút người khai cạnh nhau thay vì một con số thời gian duy nhất.
- Report cần đếm lượt chạm ngoài gate từ sự kiện GitHub của người vận hành và buộc gắn với incidents.
- Report cần sổ lỗi lọt theo ba mức chặn chơi với cổng sâu nhất lỗi đã lọt qua và cổng phát hiện lỗi.
- Report cần phút Actions tính tiền theo từng job với làm tròn lên phút nguyên gần nhất.
- Report cần ngoại trừ khoảng chờ giữa các job nối tiếp khỏi phút tính tiền.
- Report cần in khẩu hình runner và giả định công khai hay riêng tư của kho.
- Report cần tách USD token và USD Actions thành hai nguồn không gộp chung âm thầm.
- Report cần nhận usage đã chuẩn hóa từ blueprint và khử trùng theo mã run Actions cùng mã lượt agent.
- Report cần một bản ghi usage bền trên GitHub để không phụ thuộc artifact bảy ngày.
- Lượt người khai một dòng tại lúc đóng gate được giữ cùng thời gian chờ để công bố độ lệch.

### Sau chốt blueprint và planning-only

- Log MausBot từ planning không còn là nguồn token và thời gian bot chính cho build hay review.
- Job build, verify và mở PR trên Actions trở thành nguồn thời gian và token chính phải đọc.
- Report vẫn giữ lý do tồn tại vì GitHub vẫn là xương sống của lead time, gate wait và lỗi lọt.

### Đề xuất cho report

- Đề xuất là giữ report như lệnh đo duy nhất của factory và đổi hợp đồng đầu vào từ log MausBot sang blueprint cộng GitHub.
- Điều kiện giữ thứ nhất là parser log MausBot cũ chỉ còn phục vụ tái lập archive và không còn là đường đo của MVP.
- Điều kiện giữ thứ hai là executor blueprint phải chuẩn hóa usage ngay tại lúc chạy và ghi bền lên GitHub.
- Điều kiện giữ thứ ba là các trường phút người, gate wait, lỗi lọt và Actions phải có mặt trước khi công bố đạt điều kiện lặp lại.
- Điều kiện giữ thứ tư là tổng phút CI cũ phải được đổi tên rõ thành thời gian tường hoặc thay bằng phút tính tiền theo job.
- Report không nên bị bỏ vì không có lệnh nào khác trong repo tổng hợp GitHub, token và thời gian thành một báo cáo tái lập được.

## export-log

### Ai gọi và khi nào

- Người vận hành hoặc lượt R&D gọi export-log sau một lần chạy để giữ gói log trong thư mục logs của phiên bản.
- Vòng R&D quy định mỗi lượt chạy giữ log trong versions và xuất bằng export-log.
- Archive v0.3 gọi export-log sau một script chuẩn hóa riêng để dựng lại gói log của paper-kite.

### Đầu vào và đầu ra

- Đầu vào của export-log gồm slug, threadId tùy chọn, thư mục MausBot, các đường dẫn usage và spans tường minh, messages.db, file chat và tên người vận hành.
- Export-log đọc usage jsonl, spans jsonl và bảng messages trong SQLite ở chế độ chỉ đọc.
- Export-log lọc theo threadId và slug rồi suy role từ bot, botName hoặc agent.
- Đầu ra mặc định ghi usage.jsonl, spans.jsonl và chat.md xuống thư mục logs của game.
- Usage đầu ra giữ nguyên trường thời gian gốc và chỉ che thông tin nhạy cảm.
- Span đầu ra cắt detail tối đa 240 ký tự và giữ mốc bắt đầu cùng kết thúc.
- Chat đầu ra chỉ giữ giờ dạng HH:MM:SS cho từng mục.
- Export-log trả số lượt, số span, số mục chat, số phép thay thế và danh sách file đã ghi.

### Giá trị đã có trong archive

- Archive v0.2 dựng lại incidents từ chat, usage, spans và GitHub đã xuất.
- Archive v0.3 giữ 24 tin user, 331 tin bot và 680 hoạt động công cụ sau khi xuất và chuẩn hóa.
- Archive v0.3 ghi ba file MausBot có 1342 phép thay thế khi che dữ liệu.
- Gói log v0.3 cho phép đo timeline paper-kite và đối chiếu report với snapshot GitHub.
- Export-log có assertNoRedactionLeaks ném lỗi nếu mẫu token, IP, email hoặc đường dẫn còn sót sau khi che.
- Archive v0.3 cho thấy export-log trực tiếp từng làm trống hoạt động công cụ và gán nhãn Người cho tin bot.

### Đo sai, ma sát và rò rỉ yếu

- Trực tiếp gọi export-log trên messages.db thật từng bỏ qua trường lồng nhau trong json của bản ghi.
- Script ngoài export-log phải chuẩn hóa tên bot, lệnh và lỗi trước khi gọi lại lệnh xuất sẵn có.
- Code hiện tại vẫn suy sender từ các trường phẳng như sender, author_name, botName và role.
- Code hiện tại vẫn lấy lệnh từ command, detail hoặc content ở tầng phẳng.
- Chat mất mốc ngày tuyệt đối cho từng tin nên timeline nhiều ngày phải dựa vào usage hoặc GitHub.
- Span cắt detail ở 240 ký tự nên bằng chứng lỗi dài có thể bị mất phần sau.
- Che dữ liệu chỉ nhận diện token theo tiền tố quen thuộc, Bearer, gán secret theo tên quen thuộc, IP, email và mẫu đường dẫn quen thuộc.
- Tên người vận hành chỉ được che khi người gọi truyền tường minh danh sách operator.
- Kiểm tra rò rỉ cuối dùng cùng họ mẫu với bộ che nên cùng một điểm mù có thể lọt cả hai tầng.
- RedactJsonValue đệ quy giá trị của object nhưng khóa của object được giữ nguyên trước khi kiểm tra cuối trên văn bản đã nối chuỗi.

### Sau chốt blueprint và planning-only

- Export-log mất vai trò nguồn đo chính của MVP vì token và thời gian build chuyển sang blueprint trên Actions.
- Chat planning của MausBot vẫn cần được lưu nếu vòng R&D muốn kiểm lại quyết định BRIEF và chia issue.
- Log verify, ảnh E2E và usage của blueprint phải có đường xuất riêng thay vì đi qua messages.db của MausBot.
- Export-log vì vậy mất lý do nguồn chính nhưng chưa mất toàn bộ lý do cho archive cũ và planning.

### Đề xuất cho export-log

- Đề xuất là đổi export-log thành công cụ đóng băng log cũ và planning với phạm vi ghi rõ trong usage.
- Điều kiện đổi thứ nhất là lệnh phải đọc đúng cấu trúc messages.db thật hoặc tài liệu phải ghi rõ cần script chuẩn hóa trước.
- Điều kiện đổi thứ hai là chat xuất ra phải giữ mốc tuyệt đối cho từng tin khi xuất nhiều ngày.
- Điều kiện đổi thứ ba là blueprint phải có exporter riêng cho artifact, usage đã chuẩn hóa và ảnh bằng chứng bền trên GitHub.
- Đề xuất bỏ hẳn export-log khỏi đường MVP khi đường xuất blueprint thay thế được cả tái lập report.
- Trước khi bỏ hẳn thì parser log cũ vẫn cần cho việc tái lập ba game archive.

## docs-check

### Ai gọi và khi nào

- pnpm test gọi docs-check trên toàn repo qua test repository docs trong bộ test của factory.
- pnpm check chạy pnpm test nên CI bắt docs-check như một phần của cổng check hiện hành.
- Người vận hành gọi docs-check trực tiếp bằng CLI khi muốn kiểm tài liệu trước khi push.
- Không có skill bot nào gọi docs-check trong lượt build hoặc review thường lệ.

### Đầu vào và đầu ra

- Đầu vào của docs-check là cây thư mục repo và tập lệnh hợp lệ suy từ usage text của CLI.
- Docs-check bỏ qua node_modules, dist, test-results, playwright-report, .factory, .git và mọi thư mục logs.
- Docs-check bỏ qua raw capture ở ngoài factory/raw nhưng vẫn kiểm các file trong factory/raw.
- Docs-check kiểm link Markdown tương đối có trỏ tới file tồn tại hay không.
- Docs-check kiểm lệnh pnpm factory được nêu trong tài liệu sống có nằm trong usage hay không.
- Docs-check kiểm luật vòng R&D cho các file trong factory trừ archive và runbooks.
- Đầu ra của docs-check là danh sách issue kèm đường dẫn file và thông điệp rồi mã thoát một khi có lỗi.

### Giá trị đã có trong archive và test

- Test của docs-check chứng minh một link thiếu file bị bắt thành lỗi.
- Test của docs-check chứng minh link trỏ ra ngoài gốc repo bị bắt thành lỗi.
- Test của docs-check chứng minh lệnh lạ merge-pr trong AGENTS bị bắt thành lỗi.
- Test của docs-check chứng minh lệnh lạ next-ci trong bots bị bắt thành lỗi.
- Test của docs-check chứng minh lệnh cũ trong runbooks bị bắt thành lỗi.
- Lượt rà soát verify-gate đã ghi docs-check PASS trên 97 file Markdown.
- Archive đã đọc không có bằng chứng docs-check chặn một link hỏng thật trên repo ngoài các fixture test.
- Giá trị thực tế đã thấy là giữ tài liệu sống khớp lệnh CLI hiện có trong lúc lệnh thay đổi liên tục.

### Đo sai, ma sát và rò rỉ yếu

- Kiểm link chính chỉ xác nhận file đích tồn tại và không kiểm anchor cho mọi file ngoài vòng R&D.
- Kiểm lệnh chỉ áp cho AGENTS ở gốc, bots, skills, AGENTS của template và một phần factory nên docs và BRIEF có thể nêu lệnh cũ mà không bị bắt.
- Kiểm vòng R&D chiếm phần lớn bề mặt của docs-check và thuộc tranh luận riêng của ticket máy kiểm vòng R&D.
- Giới hạn 150 dòng cho file lối vào là luật hình thức của vòng R&D chứ không phải kiểm tra link hay lệnh.
- Docs-check không kiểm link ngoài và không chạy trình render Markdown thật.
- Docs-check không phát hiện một lệnh còn tồn tại trong usage nhưng đã mất caller trong skill.

### Sau chốt blueprint và planning-only

- Docs-check không mất lý do vì tài liệu, skill và usage vẫn là bề mặt vận hành của factory.
- Khi tick và next bị gỡ khỏi usage thì docs-check là lưới bắt các skill còn nhắc lệnh đã chết.
- Khi report đổi đầu vào thì docs-check bắt các tài liệu sống còn mô tả log MausBot như đường đo chính.
- Phần luật vòng R&D có thể chồng với ticket riêng và không nên bị cuốn vào quyết định của ticket này.

### Đề xuất cho docs-check

- Đề xuất là giữ lõi kiểm link tương đối và tên lệnh trong docs-check.
- Điều kiện giữ là command registry trong usage tiếp tục là nguồn duy nhất cho tên lệnh hợp lệ.
- Điều kiện giữ thứ hai là phạm vi tài liệu sống phải mở rộng hoặc ghi rõ các vùng cố ý không kiểm.
- Phần luật vòng R&D nên chờ ticket máy kiểm vòng R&D phân xử trước khi quyết định giữ hay bỏ.
- Đề xuất chỉ bỏ docs-check khi có một cổng CI thay thế kiểm link, anchor và tên lệnh với phạm vi tương đương.
- Trước khi bỏ thì phải giữ một test kho chạy checkDocs trên toàn repo như hiện nay.

## Lệnh mất toàn bộ lý do sau các chốt

- Tick mất toàn bộ lý do điều phối chat khi blueprint thay vòng build và review trên Actions.
- Phần coordinate_bots của next mất toàn bộ lý do khi MausBot deny công cụ và Chief chỉ còn planning.
- Phần gửi tin bot, lock theo tin nhắn và sendId của tick mất lý do khi không còn đích Builder và Reviewer trong planning host.
- Vai trò nguồn log chính của export-log mất lý do khi usage của blueprint trở thành nguồn đo.
- Vai trò đầu vào chính từ log MausBot của report mất lý do nhưng bản thân report vẫn còn lý do đo từ GitHub và blueprint.

## Điều kiện dừng của grilling

- Người vận hành cần chốt tick bỏ hẳn hay giữ lõi decideNextStep dưới dạng tra cứu chỉ đọc.
- Người vận hành cần chốt next đổi thành chỉ đọc hay bỏ hẳn sau khi blueprint có đường đọc trạng thái thay thế.
- Người vận hành cần chốt report nhận usage blueprint qua comment bền trên GitHub hay qua một trường PR máy đọc được.
- Người vận hành cần chốt export-log chỉ còn cho archive và planning hay bị thay hẳn bởi exporter của blueprint.
- Người vận hành cần chốt docs-check giữ nguyên phạm vi hiện tại hay tách lõi link và lệnh khỏi luật vòng R&D.
