# Brief chuẩn bị ADR cho gate người và trạng thái chờ

Ngày: 2026-12-12. Trạng thái: hồ sơ chuẩn bị cho lượt grill, chưa chốt quyết định và chưa mở ADR.

Câu hỏi: Từng quyết định về cú pháp comment cho gate plan và leo thang, ngưỡng nhắc và leo thang hiển thị, nạp manifest để resume sau parked, report phút chạm, nhiều gate mở cùng lúc và phạm vi gate phát hành được chốt ra sao để ghi thành ADR?
Quyết định mở khóa: một ADR riêng cho gate người và trạng thái chờ theo [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) phần hệ quả rằng mỗi thành phần cần ADR riêng sau spike; brief này chỉ chuẩn bị hồ sơ để grill và không tự chốt thay người vận hành.
Hạn giờ: 2 giờ.
Điều kiện dừng: người vận hành chốt từng câu hỏi dưới đây thành quyết định kèm ngưỡng và cú pháp cụ thể, đồng thời đánh dấu mọi số đo vận hành chưa có bằng chứng là rủi ro chấp nhận tạm thời thay vì ghi thành sự thật đã đo.

## Đọc nhanh

- Ticket 05 đã chốt hướng comment có cấu trúc trên issue và run kết thúc ở trạng thái parked nên brief này chỉ chuẩn bị phần cú pháp chi tiết và ngưỡng số mà ticket 05 đã hoãn sang ADR.
- Blueprint hiện tại chưa có phase chờ người và chưa có manifest của run nên resume sau gate hiện vẫn là khoảng trống cần thiết kế khi chốt ADR.
- Ngưỡng ngày nhắc và leo thang hiển thị trong brief này đều là suy luận vận hành chưa đo trên lượt chờ thật.
- Brief này không tạo ADR, không sửa code và không chốt thay người vận hành.

## Căn cứ đã đọc

- Findings đóng băng ở [human-gates-waiting-states.md](human-gates-waiting-states.md) là căn cứ chứa bằng chứng Warp và GitHub cấp B đã đọc toàn văn cho brief này.
- Ticket đã đóng ở [05-human-gates-waiting-states.md](../../.scratch/fanplay-factory-mvp/issues/05-human-gates-waiting-states.md) là căn cứ cho hướng comment trên issue và trạng thái parked.
- Ticket gốc của lượt này ở [27-adr-human-gates.md](../../.scratch/fanplay-factory-mvp/issues/27-adr-human-gates.md) đặt câu hỏi grill mà brief này chuẩn bị hồ sơ.
- Code blueprint hiện tại được đọc ở [blueprint.ts](../../tools/factory/src/blueprint.ts) và vỏ trigger được đọc ở [blueprint.yml](../../.github/workflows/blueprint.yml).
- Quy ước thư mục được đọc ở [README.md](README.md) và mẫu brief cùng loại được đọc ở [adr-readiness-brief.md](adr-readiness-brief.md).
- Quyết định mở khóa được đọc ở [adr-002-rebuild-factory-for-mvp.md](../decisions/adr-002-rebuild-factory-for-mvp.md).

## Q1 - Cú pháp comment máy đọc được cho gate plan gồm những trường nào và tập quyết định nào đóng gate?

- Hiện trạng: luồng lập BRIEF hiện tại chờ người trả lời một chữ ngắn trong chat mà chưa có gate name hay SHA trong [human-gates-waiting-states.md](human-gates-waiting-states.md).
- Hiện trạng: ticket 05 đã chốt comment trên issue phải chứa gate name, SHA của đối tượng được duyệt và kết quả duyệt hoặc yêu cầu sửa.
- Bằng chứng Warp đã thu: Warp đặt gate `plan-review` ngay dưới stage sinh plan và bắt gate có `prompt` cùng `outputs` có tên riêng.
- Bằng chứng Warp đã thu: Warp tách đường quay lại stage plan khi yêu cầu sửa khỏi đường sang implement khi duyệt plan hiện tại.
- Bằng chứng Warp đã thu: Warp nói trả lời không liên quan hoặc hỏi ngược lại không tính là duyệt plan.
- Bằng chứng GitHub đã thu: GitHub cho job trong trạng thái Waiting được duyệt bởi required reviewer theo đúng đối tượng deployment rồi mới chạy tiếp.
- Đề xuất của brief: chốt mẫu một comment đóng gate plan gồm dòng `gate: plan-review`, dòng `sha: <đối tượng được duyệt>` và dòng `decision: approved|changes-requested` đặt ngay đầu comment.
- Đề xuất của brief: chốt `approved` là quyết định đóng gate theo hướng đi tiếp còn `changes-requested` là quyết định thỏa gate theo hướng sửa plan chứ không phải duyệt plan.
- Đề xuất của brief: chốt phần thân dưới hai dòng máy đọc được là nơi duy nhất chứa yêu cầu sửa khi `decision` là `changes-requested`.
- Đề xuất của brief: chốt comment chỉ được tính khi người viết thuộc danh sách người vận hành được ADR chỉ định và khi comment còn đọc lại được trên GitHub tại lúc lượt mới chạy.
- Đề xuất của brief: chốt SHA trong comment là SHA của commit chứa plan hoặc BRIEF được duyệt chứ không phải SHA ngắn và không phải SHA của conversation hay của manifest.
- Phương án thay thế mạnh nhất: giữ hội thoại gốc kiểu Warp và để worker đọc văn xuôi để phân loại duyệt hay yêu cầu sửa thay vì bắt buộc marker máy đọc được.
- Lý do phương án thay thế yếu hơn: cách đọc văn xuôi khó khóa theo SHA và danh tính người duyệt nếu thiếu gate name và trường quyết định tường minh.
- Bằng chứng còn thiếu: cần chốt danh sách tài khoản được coi là người vận hành cho từng loại gate vì findings mới nêu điều kiện đúng người có quyền chứ chưa khóa danh sách cụ thể.
- Bằng chứng còn thiếu: cần chốt xử lý comment bị sửa sau khi đóng gate và comment bị xóa vì GitHub chỉ cho lượt mới đọc lại bản hiện tại trên issue.
- Bằng chứng còn thiếu: cần thử một vòng plan-review thật trên issue để đo việc người vận hành có điền đúng mẫu sau một lần nhắc hay không.

## Q2 - Cú pháp comment máy đọc được cho gate leo thang khác gate plan ở trường nào?

- Hiện trạng: repo hiện phát tín hiệu leo thang bằng chat và bằng trạng thái suy ra ở tầng điều phối chứ chưa có comment mở gate leo thang trên issue.
- Hiện trạng: ticket 05 đã chốt gate leo thang dùng cùng bề mặt comment trên issue và cùng cặp kết quả duyệt hoặc yêu cầu sửa như gate plan.
- Bằng chứng Warp đã thu: Warp nói gate chỉ bao quyết định duyệt spec và trả lời câu hỏi còn merge bị tách sang quyền repo riêng.
- Bằng chứng Warp đã thu: Warp nói mọi câu hỏi đang mở phải được trả lời trước khi stage kết thúc và câu hỏi phải chứa đủ ngữ cảnh trong prompt của gate.
- Bằng chứng GitHub đã thu: GitHub nói reject một job chờ duyệt làm workflow fail thay vì âm thầm đi tiếp.
- Đề xuất của brief: chốt comment mở gate leo thang do hệ thống viết gồm dòng `gate: escalation`, dòng `sha: <đối tượng bị khóa>` và dòng `reason: <mã lý do>` đặt ngay đầu comment.
- Đề xuất của brief: chốt mã lý do leo thang thuộc tập đóng gồm vướng phụ thuộc, `BLOCKED:`, lặp lỗi không tiến triển, chờ phê duyệt do người sở hữu file và chạm ngoài gate.
- Đề xuất của brief: chốt comment trả lời gate leo thang dùng lại đúng mẫu của Q1 với `decision: approved` nghĩa là xử lý theo hướng đã nêu trong prompt leo thang.
- Đề xuất của brief: chốt `decision: changes-requested` trên gate leo thang nghĩa là đổi hướng xử lý theo yêu cầu sửa trong thân comment chứ không tự quay lại stage cũ.
- Đề xuất của brief: chốt thân comment mở gate leo thang phải nêu người cần quyết định, đối tượng bị khóa và việc sẽ chạy tiếp khi được duyệt.
- Phương án thay thế mạnh nhất: tách hẳn cú pháp leo thang thành một marker riêng không dùng chung trường `decision` với gate plan.
- Lý do phương án thay thế yếu hơn: hai cú pháp song song làm người vận hành phải học hai mẫu cho cùng một hành động trả lời trên cùng một issue.
- Bằng chứng còn thiếu: cần chốt tập mã lý do leo thang cuối cùng từ các ca hệ thống đang phát hiện thay vì suy ra chỉ từ danh sách trong findings.
- Bằng chứng còn thiếu: cần chốt người nhận leo thang mặc định khi người vận hành chính không có mặt trong nhiều ngày.

## Q3 - Ngưỡng ngày nào thì nhắc lại trên issue và ngưỡng nào thì leo thang hiển thị trong danh sách chờ?

- Hiện trạng: ticket 05 đã chốt gate chờ vô hạn không tự hết hạn và quá ngưỡng ngày sẽ được nhắc lại trên issue rồi nổi bật trong danh sách chờ quyết định.
- Hiện trạng: blueprint hiện tại không có trạng thái chờ người nên chưa có đồng hồ nào đếm từ lúc gate mở tới lúc có trả lời hợp lệ.
- Bằng chứng Warp đã thu: Warp giữ stage mở trong lúc câu hỏi chưa có trả lời và đưa việc cần người vào bộ lọc trạng thái Waiting on you.
- Bằng chứng GitHub đã thu: GitHub cho job chờ duyệt tối đa 30 ngày rồi tự fail và cho workflow run tổng tối đa 35 ngày gồm cả thời gian chờ.
- Bằng chứng GitHub đã thu: GitHub nói thời gian wait timer không tính vào thời gian tính phí của job.
- Đề xuất của brief: chốt nhắc lại lần đầu trên issue khi gate mở quá 2 ngày theo lịch chứ không theo ngày làm việc.
- Đề xuất của brief: chốt leo thang hiển thị khi gate mở quá 5 ngày bằng cách nổi bật gate trong danh sách chờ quyết định và nhắc lại trên issue với nhãn quá hạn.
- Đề xuất của brief: chốt nhắc lặp lại mỗi 5 ngày sau mốc leo thang hiển thị cho tới khi có trả lời hợp lệ đóng gate.
- Đề xuất của brief: chốt ngưỡng đếm từ thời điểm comment mở gate được đăng lên GitHub tới thời điểm comment đóng gate thỏa Q1 hoặc Q2 được đọc lại.
- Phương án thay thế mạnh nhất: chốt một ngưỡng duy nhất là 7 ngày cho cả nhắc lại và leo thang hiển thị theo ví dụ chờ duyệt hóa đơn của Inngest trong findings.
- Lý do phương án thay thế mạnh hơn ở điểm thận trọng: ngưỡng 7 ngày tránh làm ồn kênh vận hành khi người vận hành vắng mặt ngắn ngày cuối tuần.
- Lý do đề xuất của brief vẫn chọn mốc ngắn hơn: mốc nhắc 2 ngày và mốc hiển thị 5 ngày giúp phát hiện gate bị lãng quên sớm hơn trong nhịp làm việc hiện tại.
- Bằng chứng còn thiếu: ngưỡng 2 ngày và 5 ngày trong đề xuất này là suy luận vận hành chưa đo trên bất kỳ lượt chờ gate thật nào.
- Bằng chứng còn thiếu: cần dữ liệu thời gian trả lời thật của người vận hành qua nhiều gate để biết phân phối chờ là bao nhiêu ngày ở mức thường gặp.
- Bằng chứng còn thiếu: cần chốt lịch hay ngày làm việc theo múi giờ vận hành vì hai cách đếm lệch nhau qua cuối tuần và ngày lễ.

## Q4 - Lượt mới nạp manifest ra sao để resume đúng stage sau khi run đã parked?

- Hiện trạng: blueprint hiện tại chỉ có bốn phase là `full`, `build`, `verify` và `open-pr` trong [blueprint.ts](../../tools/factory/src/blueprint.ts).
- Hiện trạng: vỏ blueprint hiện tại chia ba job nối tiếp qua branch đã push và artifact giữ 7 ngày trong [blueprint.yml](../../.github/workflows/blueprint.yml).
- Hiện trạng: vỏ blueprint hiện tại đặt concurrency hủy lần chạy trước khi có lần chạy mới nên chưa khóa được việc resume sau parked.
- Hiện trạng: ticket 05 đã chốt run kết thúc ở trạng thái parked và lượt mới nạp manifest cùng SHA đã ghim rồi chạy tiếp đúng stage thay vì lặp intake.
- Bằng chứng Warp đã thu: Warp nói work item giữ danh tính từ intake tới handoff dù bao nhiêu worker tham gia.
- Bằng chứng Warp đã thu: Warp nói work item giữ blueprint đã chọn khi run bắt đầu dù định nghĩa thay đổi về sau.
- Bằng chứng GitHub đã thu: GitHub nói job duyệt xong và đủ rule khác thì job đi tiếp trong cùng run khi dùng environment required reviewers.
- Bằng chứng GitHub đã thu: Inngest trong findings resume run kèm dữ liệu sự kiện mà không giữ function process chạy trong lúc chờ.
- Đề xuất của brief: chốt manifest của run là một comment checkpoint có marker máy đọc được trên issue của work item thay vì file artifact vì artifact hiện tại chỉ giữ 7 ngày.
- Đề xuất của brief: chốt manifest gồm slug, issue, branch, checkpoint ghi stage đích để resume, gate đang mở, SHA đã ghim của đối tượng được duyệt và mã comment đóng gate gần nhất.
- Đề xuất của brief: chốt lượt mới chỉ resume khi SHA ghim trong manifest, SHA đầu branch và SHA trong comment đóng gate khớp nhau tại thời điểm nạp.
- Đề xuất của brief: chốt lượt mới bỏ qua intake và chạy thẳng stage đích ghi trong manifest rồi ghi checkpoint mới sau mỗi lần đóng thêm một gate.
- Đề xuất của brief: chốt comment đóng gate là sự kiện khởi động lượt mới và khóa chống trùng theo issue, gate name, SHA và mã comment để lần chạy trùng không đóng gate hai lần.
- Đề xuất của brief: chốt cụm concurrency của lượt resume không hủy lượt đang resume trái quy tắc trong lúc lượt đó đang nạp manifest và kiểm tra SHA.
- Phương án thay thế mạnh nhất: lưu manifest thành file trên branch issue và commit riêng mỗi lần parked để lượt mới đọc thẳng từ cây thư mục.
- Lý do phương án thay thế yếu hơn: commit manifest làm đầu branch lệch khỏi SHA của đối tượng được duyệt và tạo self-reference khi khóa SHA ghim.
- Phương án thay thế thứ hai: giữ job ở trạng thái Waiting trên GitHub Actions environment để cùng một run chạy tiếp sau duyệt.
- Lý do phương án thay thế thứ hai yếu hơn: cách giữ run vướng trần 30 ngày của gate duyệt và 35 ngày của workflow run trong findings.
- Bằng chứng còn thiếu: cần một thử nghiệm resume thật bằng comment đóng gate trên issue để xác nhận lượt mới nạp đúng manifest mà không lặp intake.
- Bằng chứng còn thiếu: cần chốt nơi giữ prompt gốc của run khi prompt dài và khi comment intake bị sửa sau lúc parked.
- Bằng chứng còn thiếu: cần chốt hành vi khi manifest và branch lệch SHA vì branch đã có commit mới trong lúc chờ người.

## Q5 - Report phân biệt chạm hợp lệ với chạm ngoài gate và loại thời gian chờ khỏi phút chạm ra sao?

- Hiện trạng: blueprint hiện tại chỉ cộng thời lượng agent vào tổng thời lượng của run trong [blueprint.ts](../../tools/factory/src/blueprint.ts).
- Hiện trạng: ticket 05 đã chốt mọi chạm của người ngoài cửa sổ gate là chạm ngoài gate phải gắn incidents.
- Hiện trạng: ticket 05 đã chốt thời gian chờ được báo cáo riêng và không tính vào phút chạm.
- Bằng chứng Warp đã thu: Warp nói trả lời không liên quan hoặc hỏi ngược lại không tính là duyệt plan.
- Bằng chứng GitHub đã thu: GitHub nói thời gian chờ duyệt làm run ở trạng thái Waiting trước khi job bắt đầu.
- Bằng chứng GitHub đã thu: GitHub nói khoảng 35 ngày của workflow run gồm thời lượng thực thi và thời gian chờ cùng chờ duyệt.
- Đề xuất của brief: chốt report tách ba số riêng gồm phút chạm hợp lệ, thời gian chờ gate và số chạm ngoài gate đã gắn incidents.
- Đề xuất của brief: chốt phút chạm hợp lệ chỉ gồm thời lượng agent và verify trong các lượt đã resume đúng manifest cộng thời gian người xử lý trong cửa sổ gate mở nếu ADR quyết định tính phần đó.
- Đề xuất của brief: chốt thời gian chờ gate là khoảng từ lúc comment mở gate được đăng tới lúc comment đóng gate hợp lệ được đọc lại trên GitHub.
- Đề xuất của brief: chốt chạm hợp lệ là comment thỏa Q1 hoặc Q2 cho một gate đang mở trong manifest và còn tồn tại trên GitHub tại lúc report đọc.
- Đề xuất của brief: chốt mọi tương tác của người ngoài định nghĩa trên gồm duyệt SHA cũ, sai người có quyền, sai gate name và trả lời lạc đề đều là chạm ngoài gate.
- Đề xuất của brief: chốt comment hợp lệ thứ hai cho cùng một gate sau khi gate đã đóng được tính là chạm ngoài gate nếu phát sinh sau checkpoint đóng gate.
- Phương án thay thế mạnh nhất: tính mọi thời gian từ lúc mở issue tới lúc đóng issue vào một số phút chạm duy nhất để báo cáo đơn giản.
- Lý do phương án thay thế yếu hơn: cách tính một số duy nhất trộn thời gian người vận hành vắng mặt vào chi phí máy và che mất đường chờ trong luồng.
- Phương án thay thế thứ hai: loại luôn thời gian người xử lý trong cửa sổ gate khỏi mọi báo cáo để chỉ đo phút máy.
- Lý do phương án thay thế thứ hai yếu hơn: cách loại đó làm mất chi phí vận hành thật của người khi số gate và số lần sửa plan tăng.
- Bằng chứng còn thiếu: cần quyết định của người vận hành về việc phút chạm có tính thời gian người đọc và viết comment đóng gate hay không vì findings chưa đo phần này.
- Bằng chứng còn thiếu: cần một lượt chờ thật có cả chạm hợp lệ và chạm ngoài gate để kiểm tra phép phân loại của report trên dữ liệu thật.

## Q6 - Nhiều gate mở cùng lúc và plan đã sửa cần duyệt mới được xử lý ra sao?

- Hiện trạng: blueprint hiện tại chạy một luồng phase nối tiếp nên chưa có khái niệm tập gate đang mở trong một run.
- Hiện trạng: ticket 05 đã chốt mọi gate đang mở phải được trả lời trước khi stage kết thúc và plan đã sửa cần câu trả lời riêng.
- Bằng chứng Warp đã thu: Warp nói nhiều gate mở cùng lúc thì worker hỏi cùng lúc và mọi câu hỏi đang mở phải được trả lời trước khi stage kết thúc.
- Bằng chứng Warp đã thu: Warp nói plan đã sửa lại là một việc cần duyệt mới và cần câu trả lời riêng.
- Bằng chứng Warp đã thu: Warp nói yêu cầu sửa plan làm thỏa gate nhưng chọn transition sửa.
- Bằng chứng GitHub đã thu: GitHub cho tối đa sáu required reviewers trên một environment và chỉ cần một reviewer duyệt là đủ cho job đi tiếp.
- Đề xuất của brief: chốt manifest giữ một tập gate đang mở thay vì một gate duy nhất và mỗi comment đóng đúng một gate theo gate name của nó.
- Đề xuất của brief: chốt stage chỉ resume khi tập gate đang mở rỗng và mọi comment đóng gate đều khớp SHA ghim trong manifest.
- Đề xuất của brief: chốt một comment chứa nhiều dòng gate khác nhau không đóng được nhiều gate trong cùng một lượt đọc.
- Đề xuất của brief: chốt `changes-requested` cho gate plan đóng gate hiện tại theo hướng sửa rồi mở lại đúng gate name đó trên SHA mới của plan và chờ câu trả lời riêng.
- Đề xuất của brief: chốt duyệt một SHA cũ của plan sau khi plan đã sửa không có giá trị đóng gate đối với SHA mới.
- Phương án thay thế mạnh nhất: cho phép một comment đóng nhiều gate cùng lúc khi mọi gate cùng khóa trên một SHA đối tượng duy nhất.
- Lý do phương án thay thế yếu hơn: cách đóng gộp làm khó truy vết gate nào được duyệt ở bản đối tượng nào khi các gate khóa trên SHA khác nhau.
- Phương án thay thế thứ hai: mở gate tuần tự để gate sau chỉ xuất hiện sau khi gate trước đã đóng.
- Lý do phương án thay thế thứ hai yếu hơn: cách mở tuần tự kéo dài thời gian chờ tổng khi các câu hỏi độc lập có thể trả lời cùng lúc như Warp mô tả.
- Bằng chứng còn thiếu: cần chốt trần số gate mở cùng lúc được phép trên một work item để tránh người vận hành nhận một loạt câu hỏi khó theo dõi.
- Bằng chứng còn thiếu: cần thử một ca có hai gate song song gồm một gate plan và một gate leo thang để xác nhận resume chỉ xảy ra sau khi cả hai gate đóng.

## Q7 - Gate phát hành giữ ở PR review hiện tại hay đổi sang bề mặt gate mới?

- Hiện trạng: ruleset hiện tại đòi một approving review và code owner review trên nhánh game theo findings đã thu trong [human-gates-waiting-states.md](human-gates-waiting-states.md).
- Hiện trạng: ticket 05 đã liệt kê review gốc, merge và nộp Portal là các chốt phát hành hiện hành được tính là gate hợp lệ.
- Hiện trạng: hệ thống hiện tại coi PR đã có review hợp lệ và auto-merge đang chờ gộp là trạng thái chờ gộp chứ không phải gate mới trên issue.
- Bằng chứng Warp đã thu: Warp nói gate chỉ bao duyệt spec và trả lời câu hỏi trong ba điểm dừng mặc định.
- Bằng chứng Warp đã thu: Warp nói dùng branch protection và quyền repo để ép merge chỉ dành cho người.
- Bằng chứng GitHub đã thu: GitHub nói code owner review và required status checks ép merge trên nhánh được bảo vệ.
- Bằng chứng GitHub đã thu: Stripe và Spotify trong findings đều kết thúc bằng pull request chờ người duyệt thay vì gate phát hành riêng ngoài pull request.
- Đề xuất của brief: giữ gate phát hành ở PR review và ruleset hiện tại gồm code owner review trên đúng head SHA kèm các required checks xanh.
- Đề xuất của brief: giữ merge vào nhánh game `game/<slug>` ở auto-merge sau review hợp lệ như hiện tại thay vì thêm comment đóng gate trên issue.
- Đề xuất của brief: giữ nộp Portal là hành động của người ngoài blueprint và không biến bước nộp Portal thành comment gate trên issue.
- Đề xuất của brief: ghi rõ comment trên issue không thay được code owner review khi đóng vai trò gate phát hành cho pull request.
- Phương án thay thế mạnh nhất: chuyển gate nộp Portal sang GitHub Actions environment required reviewers cho một job đóng gói và nộp trong cùng run.
- Lý do phương án thay thế mạnh ở điểm tập trung: environment reviewers cho một màn hình duyệt duy nhất và giữ secrets sau cổng duyệt.
- Lý do phương án thay thế chưa đủ thắng: cách chuyển đó chỉ hợp khi bước nộp nằm trong cùng một run và vẫn vướng trần chờ của workflow run.
- Phương án thay thế thứ hai: dùng comment đóng gate trên issue cho cả phát hành để mọi gate cùng một bề mặt vận hành.
- Lý do phương án thay thế thứ hai yếu hơn: comment trên issue không có lực ép merge bằng code owner review và ruleset sẵn có trên pull request.
- Bằng chứng còn thiếu: cần xác nhận đợt grill có muốn đổi riêng bước nộp Portal hay giữ nguyên toàn bộ chốt phát hành hiện tại trong ADR này.
- Bằng chứng còn thiếu: cần một ca phát hành thật từ PR đã duyệt tới nộp Portal để đo thời gian chờ review chiếm bao nhiêu trong tổng thời gian chờ của work item.

## Thứ tự chốt đề xuất khi grill

- Thứ tự dưới đây đi từ cú pháp đóng gate tới bề mặt phát hành để mỗi quyết định sau dùng lại trường đã chốt ở quyết định trước.
- Chốt Q1 trước vì gate name, SHA và tập quyết định của gate plan là mẫu dùng chung cho gate leo thang ở Q2.
- Chốt Q2 tiếp theo vì gate leo thang dùng lại mẫu của Q1 và chỉ thêm trường mã lý do ở comment mở gate.
- Chốt Q3 sau Q2 vì ngưỡng ngày chỉ có nghĩa khi gate đã có thời điểm mở đọc được từ comment mở gate.
- Chốt Q4 sau Q3 vì manifest resume phải mang theo thời điểm mở gate và tập gate đang mở để đếm ngưỡng ở Q3.
- Chốt Q5 sau Q4 vì report chỉ phân loại được chạm hợp lệ khi manifest ghi cửa sổ gate và comment đã tiêu thụ.
- Chốt Q6 sau Q5 vì xử lý nhiều gate cùng lúc cần định nghĩa đóng gate của Q1 và cửa sổ gate của Q4.
- Chốt Q7 sau cùng vì phạm vi gate phát hành chỉ cần phân xử sau khi bề mặt gate trên issue của Q1 tới Q6 đã chốt xong.

## Phần đủ điều kiện ghi thẳng vào ADR ngay sau grill

- Ghi thẳng việc run kết thúc ở trạng thái parked thay vì giữ runner chờ qua nhiều ngày.
- Ghi thẳng việc comment đóng gate là sự kiện GitHub khởi động lượt mới nạp manifest và SHA đã ghim.
- Ghi thẳng việc trả lời lạc đề, sai SHA và sai người có quyền không tính là duyệt.
- Ghi thẳng việc plan đã sửa cần câu trả lời riêng trên SHA mới.
- Ghi thẳng việc thời gian chờ được báo cáo riêng và không tính vào phút chạm.
- Ghi thẳng việc gate phát hành hiện tại nằm ở PR review, merge và nộp Portal cho tới khi Q7 chốt đổi.

## Phần phải ghi là rủi ro chấp nhận tạm thời trong ADR

- Ghi rủi ro tạm thời của ngưỡng 2 ngày nhắc lại và 5 ngày leo thang hiển thị vì cả hai số đều là suy luận vận hành chưa đo.
- Ghi rủi ro tạm thời khi manifest nằm trên comment checkpoint vì comment có thể bị sửa hoặc xóa sau lúc parked.
- Ghi rủi ro tạm thời khi lượt mới đọc lại comment tại thời điểm resume vì lịch sử sửa comment không nằm trong bản hiện tại.
- Ghi rủi ro tạm thời của phép tách phút chạm khi quyết định về thời gian người viết comment chưa được đo.

## Bằng chứng phải thu trước khi chốt cứng những dòng còn tranh

- Thu một vòng gate plan thật trên issue từ lúc mở gate tới lúc resume đúng stage sau duyệt.
- Thu một vòng một gate leo thang thật từ mở gate tới quyết định đổi hướng hoặc đi tiếp.
- Thu một ca hai gate mở cùng lúc để xác nhận stage chỉ resume khi tập gate rỗng.
- Thu thời gian trả lời của người vận hành trên các gate thật để thay ngưỡng suy luận bằng dữ liệu phân phối.
- Thu một report mẫu có đủ chạm hợp lệ, chạm ngoài gate và thời gian chờ để kiểm tra phép tách phút chạm.

## Kết luận chuẩn bị cho grill

- Người vận hành chốt từng câu hỏi thành quyết định ngay trong lượt grill và đánh dấu dòng nào còn là rủi ro tạm thời.
- ADR sau grill chỉ ghi cứng phần đã có hướng chốt ở ticket 05 hoặc quyết định vận hành rõ ràng trong lượt grill.
- Mọi ngưỡng ngày và định nghĩa phút chạm thiếu dữ liệu thật phải kèm điều kiện mở lại bằng số đo lượt chờ gate tiếp theo.
