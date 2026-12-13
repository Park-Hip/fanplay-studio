# So sánh luồng Fanplay Studio đề xuất với các software factory

Ngày: 2026-12-13. Trạng thái: đóng băng; lượt nghiên cứu ngày 2026-12-13 cho việc cập nhật kế hoạch v0.4.

Câu hỏi: Q-001 (factory tự chạy) Luồng factory đề xuất so với các software factory khác đứng ở đâu, và cần bổ sung gì để các bước chuyển trên GitHub chạy bền mà không cần người điều phối?
Quyết định mở khóa: [kế hoạch v0.4](../versions/v0.4/plan.md).
Hạn giờ: 1 giờ.
Điều kiện dừng: Đủ bằng chứng để quyết định cần bổ sung gì vào kế hoạch v0.4.

Ngày nghiên cứu: 2026-12-13.
Chỉ so sánh luồng người vận hành nêu trong chat, không đánh giá implementation hay luồng hiện hành trong repo.
Đã giám sát ba phiên OpenCode dùng đúng `opencode/muse-ember-1.1-free`, nghiên cứu bằng TinyFish Search và Fetch.
Người tổng hợp đọc lại trực tiếp 22 trang để kiểm chứng các kết luận chính.

## Kết luận

Nên giữ kiến trúc đề xuất: Chief of Staff giao tiếp, GitHub giữ trạng thái và điều phối, Planner lập kế hoạch, Builder thực thi tuần tự, Reviewer độc lập, người đánh giá bản chơi thử và quyết định phát hành.
Warp Factories gần nhất về tổ chức vai trò; Stripe Minions gần nhất về cách kết hợp bước agent với bước tất định; StrongDM cung cấp bài học rõ nhất về kiểm chứng độc lập.
Đây là một kiến trúc hợp lý để thử nghiệm, chưa phải bằng chứng rằng tổ hợp model hoặc quy trình này tạo ra game tốt một cách đáng tin cậy.

Điểm đáng đầu tư nhất là chuyển yêu cầu game thành tiêu chí nghiệm thu có thể chứng minh, giữ bằng chứng đúng phiên bản và làm vòng góp ý trở lại cùng game đáng tin cậy.
Nhận định này là suy luận từ các nguồn dưới đây, không phải kết quả benchmark các hệ thống.

## Đường chuẩn được so sánh

1. Chief of Staff trên MausBot/VPS bàn ý tưởng với người vận hành, chỉ mở issue `idea` khi nhận lệnh làm rõ ràng; token chỉ đọc code và đọc ghi issue.
2. Planner Opus 5.5 trên GitHub Actions viết BRIEF, ghi rõ mặc định, chia việc, tạo game từ template và dừng ý tưởng ngoài phạm vi.
3. Builder Command Code với DeepSeek làm từng việc; việc tiếp theo chỉ bắt đầu sau khi PR trước merge.
4. Reviewer Sonnet 5.5 đọc BRIEF, diff và ảnh ba khung, approve qua tài khoản bot; CI là cổng cứng.
5. Sự kiện GitHub đẩy bước tiếp; không cần tiến trình điều phối thường trực trên VPS.
6. Khi xong, có bản GitHub Pages, PR phát hành vào main và thông báo qua Chief.
7. Góp ý trong chat thành comment và nhãn `revise`; Planner cập nhật BRIEF và thêm việc trên cùng game.

Không coi ngân sách sửa, giới hạn số task, thể loại game, bộ test cụ thể hoặc cách triển khai hiện tại là những gì người dùng đã chốt trong luồng này.
Các đề xuất ở phần sau là phần cần cân nhắc bổ sung.

## Đối chiếu sản phẩm và hệ thống

| Hệ thống                                                                                           | Cơ chế được nguồn mô tả                                                                                                                                                               | So với luồng đề xuất                                                                                                                                        | Bài học phù hợp                                                                                                                       |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| [Warp Factories](https://docs.warp.dev/factories/how-factories-work/)                              | Foreman tiếp nhận yêu cầu, giao các stage planning/building/reviewing, trả kết quả về nơi bắt đầu; mặc định người duyệt spec và quyết định merge; review của worker mang tính tư vấn. | Gần nhất về vai trò và vòng sửa, nhưng Chief của bạn chỉ giao tiếp còn foreman điều phối; bạn chủ ý cho Planner tự quyết thay vì chờ duyệt BRIEF.           | Học hợp đồng đầu vào/đầu ra của stage và giữ nguyên danh tính work item khi sửa; không tự thêm lại cổng người duyệt BRIEF.            |
| [Factory Missions](https://docs.factory.com/missions/reference)                                    | Orchestrator lập kế hoạch, giao worker và chạy validation; cấu hình riêng model cho orchestrator, worker và validator; có thể chạy headless qua `droid exec --mission`.               | Tương đồng rõ với việc phân vai theo model; orchestration nằm trong mission session thay vì chuỗi sự kiện GitHub bên ngoài.                                 | Tách quyền kiểm chứng khỏi Builder; model theo vai trò là cơ chế có thật, nhưng hiệu quả của từng bộ model vẫn cần đo.                |
| [Devin API](https://docs.devin.ai/api-reference/overview)                                          | API quản lý session, knowledge, playbook và secrets; service user hỗ trợ RBAC và attribution.                                                                                         | Cung cấp đơn vị thực thi để tích hợp vào factory; trang API này không chứng minh sẵn toàn bộ chuỗi idea -> BRIEF -> các PR tuần tự -> game preview của bạn. | Dùng định danh lượt và đầu ra máy đọc được; không đồng nhất một session tự trị với factory hoàn chỉnh.                                |
| [Rosebud publishing](https://rosebud.ai/docs/guides/publish-a-game)                                | Publish thư mục build để nhận link chơi; tài liệu yêu cầu mở link và chơi thử, đồng thời phân biệt upload thành công với game hoạt động.                                              | Gần ở trải nghiệm nhận link chơi ngay; tài liệu hosting không chứng minh có lớp review hay nghiệm thu tương đương factory của bạn.                          | Cổng publish chỉ chứng minh triển khai được; cần bằng chứng gameplay riêng.                                                           |
| [Stripe Minions](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2) | Blueprint đan node agent với node tất định như lint/push; agent chạy trên devbox cô lập; vòng CI có giới hạn; PR vẫn được người review.                                               | Gần nhất về cách để agent xử lý phần chưa biết và code điều khiển quy trình; bạn thay người review PR trung gian bằng Reviewer AI.                          | Để code quyết định thứ tự, ngân sách, push và chuyển bước; chỉ giao cho model các quyết định cần suy luận.                            |
| [StrongDM Software Factory](https://factory.strongdm.ai)                                           | Spec và scenario dẫn agent viết code và chạy harness; scenario có thể đặt ngoài codebase như holdout; Digital Twin mô phỏng dịch vụ phụ thuộc.                                        | Cùng mục tiêu chạy không cần người xem từng dòng code; luồng của bạn nêu CI và review ảnh nhưng chưa xác định ai sở hữu bộ nghiệm thu độc lập.              | Học cách kiểm chứng theo hành vi người dùng và tách bộ chấm khỏi tác giả implementation; không cần sao chép cả Digital Twin Universe. |
| [Steve Yegge: Gas Town](https://github.com/gastownhall/gastown)                                    | Mayor điều phối; Beads và git-backed hooks giữ công việc bền; có worker, merge queue, giám sát và daemon tuần tra.                                                                    | Cùng ý tưởng chia vai và giữ việc ngoài bộ nhớ model, nhưng khác lựa chọn quan trọng của bạn: ít tác nhân, làm tuần tự và không có daemon điều phối.        | Mượn định danh công việc, checkpoint và khả năng phục hồi; mô hình nhiều supervisor thường trực chưa có lý do để đưa vào luồng này.   |
| [Geoffrey Huntley: Ralph](https://ghuntley.com/answer/)                                            | Nhấn mạnh back pressure bằng kiểm tra tất định, static analysis và property testing; quyền nguy hiểm được loại bỏ khỏi môi trường thay vì chỉ cấm bằng prompt.                        | Ủng hộ CI là cổng cứng và token Chief bị giới hạn; riêng tên gọi Ralph không cung cấp cả lớp lập kế hoạch, review và phát hành.                             | Quyền và điều kiện đi tiếp phải được thực thi bằng hệ thống; vòng lặp tự sửa cần điều kiện dừng rõ ràng.                              |

Chi tiết dễ nhầm nhất nằm ở Warp: điều kiện chuyển stage viết bằng văn xuôi được worker phán đoán theo thứ tự, không phải biểu thức Boolean do rules engine tính.
Vì vậy không nên lấy việc có `factory.yaml` làm bằng chứng rằng routing đã tất định.
Luồng của bạn có thể mạnh hơn ở điểm này nếu chuyển bước dựa trên trạng thái GitHub được code kiểm tra rõ ràng.
[Nguồn: Warp transitions](https://docs.warp.dev/factories/blueprints/routes/).

## Blog và X bổ sung điều gì?

Dan Shapiro mô tả các mức tự động hóa từ trợ giúp viết code tới factory biến spec thành phần mềm.
Khung này hữu ích để nói về tham vọng, không phải thang chứng nhận chất lượng hay độ tin cậy.
Không nên tự gắn nhãn mức cao rồi suy ra rằng hệ thống đã vận hành tốt.
[Nguồn: bài gốc của Dan Shapiro](https://www.danshapiro.com/blog/2026/01/the-five-levels-from-spicy-autocomplete-to-the-software-factory/).

Simon Willison nêu câu hỏi cốt lõi: nếu agent viết cả code lẫn test, làm sao chứng minh sản phẩm hoạt động?
Điều này làm rõ giá trị của lớp nghiệm thu độc lập hơn là chỉ thêm một vòng model tự đánh giá.
[Nguồn: bài quan sát StrongDM](https://simonwillison.net/2026/Feb/7/software-factory/).

Trong bài X ngày 2026-12-02, Steve Yegge kể rằng factory của ông càng thực thi tốt thì càng bị chặn ở những việc cần sự chú ý, gu thiết kế và quyết định của con người.
Ông cũng kể việc tốc độ đưa tính năng ra đã làm người chơi quá tải.
Đây là trải nghiệm cá nhân, không phải quy luật đã được đo độc lập.
Suy luận cho Fanplay: Chief nên gộp thông báo theo các mốc có quyết định cần người, và bản bàn giao nên giúp người chơi thử nhanh.
[Nguồn: bài X của Yegge](https://x.com/Steve_Yegge/status/2127977854944288923).

Dex Horthy mô tả trải nghiệm duy trì codebase do agent xây và cảnh báo rằng test xanh không tự chứng minh khả năng bảo trì lâu dài.
Tác giả thừa nhận giới hạn bằng chứng của luận điểm này.
Suy luận cho Fanplay: cần đánh giá cả các lượt `revise` về sau, thay vì chỉ đo tốc độ tạo game mới.
[Nguồn: bài X của Horthy](https://x.com/dexhorthy/article/2080697380379427275).

## Những điểm nên làm rõ trong chính luồng đề xuất

### 1. Chief không giữ trạng thái điều phối, nhưng phải chuyển đủ yêu cầu đã chốt

Issue `idea` nên chứa bản chốt mục tiêu, ràng buộc và những gì đã thống nhất trong chat.
Nếu chỉ chuyển một câu ngắn sau cuộc bàn dài, Planner sẽ phải tự đoán lại những quyết định đã có.
Chief không cần trở thành Planner; GitHub vẫn là bản ghi chính thức của công việc.

### 2. Sự kiện là tín hiệu đánh thức, còn GitHub phải giữ tiến độ bền

Cần định danh rõ game, lượt sửa, task, PR và SHA đang được xử lý.
Mỗi lần chạy phải đọc lại trạng thái và kiểm tra điều kiện đi tiếp trước khi tạo task hay PR mới.
Nhãn đơn lẻ không diễn đạt đủ cả thứ tự, phiên bản BRIEF và trạng thái một lượt sửa.
Đặc biệt, cần quy định cách tiếp nhận góp ý mới khi nhãn `revise` vẫn đang tồn tại.
Đây là đề xuất thiết kế, không phải kết luận rằng implementation hiện tại có lỗi.

Concurrency của Actions giúp giới hạn chạy đồng thời, nhưng mặc định có thể thay thế run đang pending bằng run mới.
Tài liệu hiện tại có `queue: max`; hàng đợi này vẫn không thay thế việc kiểm tra phụ thuộc giữa các task.
Cần một cách đối soát khi run bị hủy hoặc thất bại, có thể là workflow ngắn chạy theo lịch và đường chạy lại thủ công; không cần daemon trên VPS.
[Nguồn: GitHub concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency).

### 3. Phải chọn token theo từng bước chuyển

Theo GitHub Docs được đọc trong lượt này, phần lớn sự kiện do `GITHUB_TOKEN` tạo không sinh workflow mới.
`workflow_dispatch` và `repository_dispatch` là ngoại lệ; PR opened/synchronize/reopened do token này tạo có thể sinh run ở trạng thái cần người phê duyệt.
Vì vậy dùng cùng token mặc định cho cả chuỗi label, PR và merge có thể phá mục tiêu chạy không cần người can thiệp giữa chừng.
Nên xác định rõ bước nào dùng GitHub App installation token và bước nào dispatch tường minh.
[Nguồn: GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token).

### 4. Reviewer khác họ model là một lớp phòng vệ cần đo

Khác họ model chưa chứng minh rằng hai model sẽ không bỏ sót cùng lỗi.
Reviewer cần nhận đúng BRIEF, diff, kết quả CI và ảnh của cùng một head SHA; commit mới phải làm mất hiệu lực kết luận cũ.
Tài khoản thực hiện review phải tách khỏi danh tính tạo PR, còn quyền kiểm soát workflow và bộ nghiệm thu phải được bảo vệ.
Các job chạy code do agent tạo và job dùng credential có quyền cao nên có ranh giới thực thi riêng.
[Nguồn: GitHub required reviews](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/approving-a-pull-request-with-required-reviews), [GitHub security guidance](https://docs.github.com/en/actions/reference/security/secure-use).

Ảnh ba khung giúp xem bố cục nhưng không chứng minh hoàn thành gameplay, save/resume hoặc xử lý thao tác của người chơi.
Nên yêu cầu bằng chứng bằng thao tác thật cho những tiêu chí hành vi quan trọng của từng game, bên cạnh ảnh.
Đây là phần bổ sung được suy ra từ bài học nghiệm thu của StrongDM, không phải khẳng định rằng luồng bạn đã có bộ test cụ thể nào.

### 5. Cho Planner tự quyết là lựa chọn hợp lệ, nhưng phải giới hạn điều được đoán

Nên phân biệt yêu cầu cốt lõi của người vận hành, mặc định Planner được tự chọn và điều kiện khiến ý tưởng ngoài phạm vi phải dừng.
BRIEF cần lưu các mặc định đã dùng và tiêu chí nghiệm thu để Reviewer có cơ sở đánh giá.
Không đề xuất thêm bước bắt buộc người duyệt BRIEF giữa luồng, vì điều đó thay đổi lựa chọn bạn đã nêu.
Đổi lại, cần chấp nhận và đo khả năng game đúng BRIEF nhưng lệch ý hoặc gu người dùng ở lần chơi thử.

### 6. Kết thúc một lượt phải có bàn giao có thể truy ngược

Bản thông báo qua Chief nên dẫn tới đúng bản preview, PR phát hành và các mặc định đáng chú ý trong BRIEF.
Nên ghi kết quả bàn giao bền trên GitHub trước khi gửi chat, rồi đánh dấu thông báo đã giao để có thể thử lại an toàn.
Vòng `revise` nên có phiên bản yêu cầu rõ ràng, tiếp tục cùng game và tránh để feedback cũ ghi đè quyết định mới.
Đây là đề xuất tăng độ tin cậy giao tiếp, không chuyển quyền điều phối trở lại Chief.

## Đo gì để biết luồng này thực sự tốt?

Nên đo tỷ lệ ý tưởng đi tới bản được người vận hành chấp nhận, số lần người phải gỡ kẹt, phút người bỏ ra, số vòng revise, lỗi lọt khi chơi thử, thời gian và chi phí trên mỗi game được chấp nhận.
Số PR merge hoặc số token dùng không đủ để kết luận chất lượng factory.
Để đánh giá Reviewer, cần có một tập thay đổi chứa lỗi biết trước và xem Reviewer phát hiện được bao nhiêu lỗi, đồng thời đo số yêu cầu sửa không cần thiết.
Để đánh giá model, nên giữ cùng yêu cầu và điểm bắt đầu, thay từng vai một và lặp lại; không có nguồn nào trong lượt này chứng minh bộ Opus 5.5 / DeepSeek / Sonnet 5.5 là tối ưu.

Warp cũng khuyến nghị so sánh trên cùng starting commit và nhiệm vụ, thay một cấu hình mỗi lần, đồng thời nhấn mạnh vài thay đổi nhỏ chỉ là mẫu ban đầu.
[Nguồn: Warp testing and tuning](https://docs.warp.dev/factories/guides/testing-and-tuning-your-factory/).

## Giới hạn bằng chứng

Đây là đối chiếu kiến trúc qua tài liệu, API và bài viết, không phải chạy thử các sản phẩm hay benchmark luồng Fanplay.
Nguồn của nhà cung cấp mô tả cơ chế của họ; số liệu năng suất tự công bố không thay thế số đo chất lượng độc lập.
Các bài X của Yegge và Horthy đọc được nội dung qua TinyFish, nhưng vẫn được xử lý như trải nghiệm và lập luận cá nhân.
Playabl.ai được phiên nghiên cứu sản phẩm tìm thấy, song nội dung homepage đọc được quá ít để đối chiếu sâu; không dùng việc thiếu tài liệu làm bằng chứng rằng sản phẩm thiếu tính năng.
Chưa có đủ bằng chứng để khẳng định một hệ thống trong tập khảo sát đã giải trọn cùng bài toán game factory của bạn.

## Hồ sơ giám sát

| Nhánh                    | OpenCode session                 | Kết quả                                                                            |
| ------------------------ | -------------------------------- | ---------------------------------------------------------------------------------- |
| Factory của các engineer | `ses_d9182e35effeoGsWNNVLzQB0TZ` | Hoàn tất; đối chiếu StrongDM, Gas Town, Huntley và Stripe, bổ sung phản biện từ X. |
| Sản phẩm và API          | `ses_d9182e35dffeoyP5htkWN9XaBn` | Hoàn tất; đối chiếu Warp, Factory, Devin và công cụ publish game.                  |
| Độ tin cậy chuỗi GitHub  | `ses_d9182e35dffdx2zUsG0bDAAUHi` | Hoàn tất; đọc tài liệu token, sự kiện, concurrency, review và deployment.          |

Đã điều hướng lại các phiên khi chúng hiểu nhầm phạm vi thành chỉ nghiên cứu GitHub.
Bản tổng hợp này loại bỏ các giả định ngoài luồng người dùng nêu và không dùng hiện trạng repo làm cơ sở so sánh.
Chỉ dùng TinyFish Search và Fetch; không tạo monitor định kỳ hay chạy công cụ deep research tính phí.
Không sửa code, tạo issue, gửi tin cho người khác, commit hoặc push.
