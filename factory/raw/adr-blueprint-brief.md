# Brief chuẩn bị ADR cho điều phối blueprint và vòng đời runner

Ngày: 2026-12-12. Trạng thái: hồ sơ chuẩn bị cho lượt grill, chưa chốt quyết định và chưa tạo ADR.

Câu hỏi: Thứ tự sửa workflow từ lỗi contract đầu ra number tới checkout theo SHA, khẳng định HEAD, đối chiếu ba chiều trước tạo PR, ghim definition snapshot, manifest bền trên issue, checkpoint và retry, đối soát PR đang mở, kiểm tĩnh job outputs, token mint lười, artifact gắn manifest SHA, trạng thái bỏ qua khi build hủy và điều kiện chạy lượt thử đầu thật trên GitHub được chốt ra sao?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) yêu cầu mỗi thành phần trên đường MVP có một ADR riêng sau spike và brief này chỉ chuẩn bị hồ sơ để grill phần điều phối blueprint qua các job và vòng đời runner.
Hạn giờ: 2 giờ.
Điều kiện dừng: người vận hành chốt từng câu hỏi dưới đây thành giữ, đổi hay bỏ kèm cơ chế được chọn và bằng chứng còn thiếu được chấp nhận hoặc phải thu trước lượt thử đầu thật.

## Đọc nhanh

- Lệch lớn nhất nằm giữa tên nhánh di động và SHA đã ghim vì verify và open-pr checkout theo tên nhánh còn đầu ra của build vẫn giữ SHA cũ.
- Build hủy sau checkpoint push để lại đầu nhánh trên remote mà không có báo cáo cuối và không có nơi bền ghi SHA đã push.
- Definition do tools/factory nạp lại theo từng job thay vì theo một snapshot duy nhất cho cả run.
- Token mint lười là phần đã chặt và đã chạy thật cục bộ nên hướng của brief là giữ nguyên thay vì sửa theo cảm giác.
- Brief này không tự chốt thay người vận hành, không tạo ADR và không đề xuất chạy workflow thật trong lượt grill.

## Căn cứ đã đọc

- Ticket gốc được đọc ở [ticket 26](../../.scratch/fanplay-factory-mvp/issues/26-adr-blueprint-coordination.md) và ticket này thuộc loại grilling có chặn bởi ticket 04.
- Findings prototype được đọc ở [blueprint-runner-lifecycle.md](blueprint-runner-lifecycle.md) và file này ghi rõ prototype đã chạy cục bộ ngày 2026-12-12 mà chưa chạy GitHub Actions thật.
- Workflow được đọc ở [blueprint.yml](../../.github/workflows/blueprint.yml) và file này là vỏ kích hoạt mỏng quanh máy trạng thái trong tools/factory.
- Máy trạng thái được đọc ở [blueprint.ts](../../tools/factory/src/blueprint.ts) và executor thật được đọc ở [blueprint-executor.ts](../../tools/factory/src/blueprint-executor.ts).
- Cổng verify đã chứng thực được đọc ở [verified-build.ts](../../tools/factory/src/verified-build.ts) và trường commit trong report được đọc ở [verify.ts](../../tools/factory/src/verify.ts).
- Quy ước lưu brief được đọc ở [README.md](README.md) và brief mẫu được đọc ở [adr-readiness-brief.md](adr-readiness-brief.md) để theo đúng định dạng bốn dòng dưới tiêu đề.

## Cách thu và mức bằng chứng dùng chung cho mười hai quyết định

- Prototype cục bộ dùng test vitest tạm import trực tiếp runBlueprint, RealBlueprintExecutor và assertVerifiedBuild từ code thật rồi xóa file tạm sau khi chạy.
- Phần git của prototype dùng bare remote và các clone tạm để mô phỏng cơ chế checkout theo tên nhánh của workflow mà không gọi GitHub.
- Phần token của prototype dùng fetch giả, collect giả và đồng hồ giả có thể dịch chuyển nên mốc mint và remint là kết quả chạy thật của code executor nhưng chưa phải lần mint thật trên GitHub.
- Ngữ nghĩa GitHub Actions như job bị bỏ qua khi needs thất bại, concurrency hủy lượt cũ và lệnh gh từ chối match-head-commit là suy luận từ cấu hình cùng thứ tự lệnh trong code chứ không phải kết quả của lượt chạy thật.
- Kết quả mô phỏng đã ghi là 4 test đạt trong 4 test và bộ kiểm hồi quy blueprint hiện có là 16 test đạt trong 16 test.
- Mọi quyết định dưới đây tách riêng phần prototype đã chạy thật khỏi phần suy luận từ cấu hình để người vận hành không chốt cứng trên bằng chứng suy luận.

## Q1 - Thứ tự sửa workflow từ lỗi contract đầu ra number tới checkout theo SHA như thế nào?

- Hiện trạng: job build chỉ khai slug, branch, sha và summary trong outputs ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 36 đến 40.
- Hiện trạng: job verify đọc needs.build.outputs.number ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 204 đến 208.
- Hiện trạng: job open-pr đọc needs.build.outputs.number ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 260 đến 267.
- Hiện trạng: trong nội bộ job build thì steps.issue.outputs.number hợp lệ vì bước issue tự ghi number vào GITHUB_OUTPUT ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 42 đến 74.
- Hiện trạng: verify checkout theo ref tên nhánh ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 184 đến 189 và open-pr cũng checkout theo ref tên nhánh ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 237 đến 242.
- Prototype đã chạy thật: kịch bản ở [blueprint-runner-lifecycle.md](blueprint-runner-lifecycle.md) dòng 40 ghi CLI cục bộ với dạng --issue rỗng thoát mã 2 và thông điệp số issue phải là số nguyên dương.
- Suy luận từ cấu hình: GitHub trả rỗng cho output chưa khai nên verify và open-pr sẽ chạm đúng cổng từ chối issue rỗng trong CLI ở [cli.ts](../../tools/factory/src/cli.ts) dòng 118 đến 121.
- Đề xuất của brief: thứ tự sửa là thêm number vào outputs của build trước rồi thêm kiểm tĩnh job outputs cùng đợt rồi mới đổi checkout của verify và open-pr sang SHA rồi mới khẳng định HEAD và đối chiếu ba chiều.
- Đề xuất của brief: không merge từng phần lên nhánh mặc định khi workflow đã kích hoạt bằng nhãn vì lượt thật có thể chạm đúng phần chưa sửa ở giữa đợt.
- Phương án thay thế mạnh nhất: gộp mọi sửa đổi workflow vào một commit duy nhất để nhánh mặc định chỉ bao giờ thấy trạng thái cuối đã đủ.
- Bằng chứng còn thiếu: cần một lượt chạy thật trên GitHub cho thấy output chưa khai trả rỗng hay báo lỗi ở tầng job thay vì suy luận từ cấu hình.
- Bằng chứng còn thiếu: cần chốt đợt sửa được land trên nhánh mặc định trong một lần hay qua workflow_dispatch thử trên ref riêng theo Q12.

## Q2 - Khẳng định HEAD sau checkout bằng SHA nào và ở tầng nào?

- Hiện trạng: verify truyền SHA của build vào qua biến môi trường SHA ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 204 đến 212.
- Hiện trạng: pha verify trong [blueprint.ts](../../tools/factory/src/blueprint.ts) dòng 173 đến 193 không so HEAD với đầu vào và chép thẳng đầu vào thành kết quả ở dòng 192.
- Hiện trạng: pha open-pr trong [blueprint.ts](../../tools/factory/src/blueprint.ts) dòng 196 đến 206 cũng không so HEAD và truyền sha đầu vào thẳng xuống executor ở dòng 204.
- Prototype đã chạy thật: kịch bản a ở [blueprint-runner-lifecycle.md](blueprint-runner-lifecycle.md) dòng 34 cho thấy build ghi SHA-A rồi nhánh nhận thêm commit B mà verify checkout theo tên nhánh được HEAD-B nhưng pha verify vẫn passed và result.sha vẫn là SHA-A.
- Suy luận từ cấu hình: checkout theo SHA sẽ để máy ở trạng thái detached HEAD nên bước khẳng định HEAD phải chạy ngay sau checkout và trước cài đặt hay kiểm chứng để fail sớm.
- Đề xuất của brief: verify và open-pr checkout đúng SHA 40 ký tự của build rồi khẳng định HEAD bằng đúng SHA đó ngay sau checkout ở cả tầng workflow và tầng blueprint để local full cũng được bảo vệ.
- Đề xuất của brief: khẳng định HEAD dùng ở cả pha verify và pha open-pr vì open-pr hiện tại chỉ dựa vào cổng sourceHash của cây tự checkout.
- Phương án thay thế mạnh nhất: chỉ khẳng định HEAD bằng một bước shell trong workflow và giữ máy trạng thái TypeScript không đổi vì checkout là việc của vỏ workflow.
- Bằng chứng còn thiếu: cần prototype cho thấy actions/checkout với ref là SHA để lại detached HEAD đúng SHA và mọi bước git status hay verify phía sau vẫn chạy được trên trạng thái đó.
- Bằng chứng còn thiếu: cần chốt lỗi khẳng định HEAD rơi vào stage nào trong BlueprintResult để manifest ở Q5 ghi nhận đúng thay vì rơi vào verify chung chung.

## Q3 - Đối chiếu ba chiều trước khi tạo PR gồm những chiều nào và đặt ở đâu?

- Hiện trạng: cổng assertVerifiedBuild nhận thư mục game và slug chứ không nhận SHA kỳ vọng ở [verified-build.ts](../../tools/factory/src/verified-build.ts) dòng 12.
- Hiện trạng: cổng này so sourceHash ở dòng 37 đến 40 và so distHash ở dòng 42 đến 45 của cây hiện tại với report nhưng không so commit.
- Hiện trạng: report có trường commit có thể null ở [verify.ts](../../tools/factory/src/verify.ts) dòng 29 và commit được chụp bằng rev-parse HEAD ở dòng 232.
- Hiện trạng: executor lấy headSha từ request.sha ở [blueprint-executor.ts](../../tools/factory/src/blueprint-executor.ts) dòng 348 rồi tạo PR ở dòng 349 đến 364 trước khi bật auto-merge kèm match-head-commit ở dòng 372 đến 375.
- Prototype đã chạy thật: kịch bản a tiếp ở [blueprint-runner-lifecycle.md](blueprint-runner-lifecycle.md) dòng 35 cho thấy khi report của B được đặt lên cây C thì assertVerifiedBuild từ chối trước khi tạo PR.
- Prototype đã chạy thật: cùng kịch bản đó cho thấy khi đầu nhánh vẫn là B thì cổng sourceHash đạt và SHA-A chỉ được dùng làm match-head-commit sau bước tạo PR ở tầng blueprint.
- Suy luận từ cấu hình: PR đã tạo với đầu là B trong khi chốt là A sẽ lộ lệch ở chốt match-head-commit sau khi PR đã tồn tại và không có code nào gỡ PR đó khi tiến trình dừng.
- Đề xuất của brief: open-pr chỉ được tạo PR khi HEAD cục bộ bằng SHA của build và bằng trường commit trong verify report và sourceHash cùng distHash vẫn khớp như cổng hiện tại.
- Đề xuất của brief: ba chiều khớp phải đạt trước lệnh gh pr create và match-head-commit chỉ còn là chốt chặn cuối cùng chứ không phải lần kiểm tra đầu tiên phát hiện lệch.
- Phương án thay thế mạnh nhất: giữ nguyên cổng sourceHash hiện tại và chỉ thêm so HEAD với SHA của build rồi bỏ so với report.commit vì trường commit có thể null ở các luồng local không sạch.
- Bằng chứng còn thiếu: cần chốt hành vi khi report.commit null trong run thật của blueprint vì verify trong job pristine luôn chạy trên cây đã commit nên kỳ vọng commit luôn có mặt.
- Bằng chứng còn thiếu: cần prototype thay đổi assertVerifiedBuild để nhận SHA kỳ vọng và chạy lại cả biến thể lệch B lẫn biến thể lệch C đã chạy ở prototype trước.

## Q4 - Ghim definition snapshot theo cơ chế nào giữa workflow trên nhánh mặc định và code tools/factory trên nhánh issue?

- Hiện trạng: build checkout game theo slug ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 76 đến 81 rồi chuyển sang nhánh issue nếu đã tồn tại hoặc tạo mới từ game theo slug ở dòng 83 đến 95.
- Hiện trạng: verify checkout nhánh issue ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 184 đến 189 và open-pr checkout nhánh issue ở dòng 237 đến 242 nên tools/factory được nạp lại theo nhánh di động ở từng job.
- Hiện trạng: outputs của build không có trường definition SHA nào ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 36 đến 40 và cả ba job đều không ghim snapshot tools/factory cho cả run.
- Hiện trạng: ROOT của factory suy từ vị trí của tools/factory/src ở [workspace.ts](../../tools/factory/src/workspace.ts) dòng 6 nên một checkout tools tách riêng sẽ kéo theo games đi kèm trong chính checkout đó.
- Prototype đã chạy thật: kịch bản e ở [blueprint-runner-lifecycle.md](blueprint-runner-lifecycle.md) dòng 39 cho thấy marker definition ở build là DEF-v1 ở verify là DEF-v2 và ở open-pr là DEF-v3 khi definition lan truyền lên nhánh issue giữa các job.
- Suy luận từ cấu hình: workflow file chạy từ nhánh mặc định với sự kiện nhãn trên issue nên workflow và code tools/factory có thể lệch phiên bản khi nhánh issue tách ra từ game branch cũ hơn.
- Đề xuất của brief: definition snapshot của một run là cây tools/factory trong đúng SHA của build và verify cùng open-pr nạp code từ SHA đó nhờ checkout theo SHA ở Q2 thay vì resolve lại theo tên nhánh.
- Đề xuất của brief: manifest ở Q5 ghi thêm SHA của workflow đã kích hoạt run để truy vết phiên bản workflow trên nhánh mặc định tách bạch khỏi snapshot tools/factory trong SHA của build.
- Phương án thay thế mạnh nhất: checkout tools/factory tách riêng từ SHA của nhánh mặc định tại thời điểm kích hoạt rồi chạy code đó trên cây game của nhánh issue để workflow và tools luôn cùng phiên bản mới nhất.
- Bằng chứng còn thiếu: cần prototype cho cơ chế checkout tách riêng hoặc cơ chế ghi đè tools/factory từ snapshot vì ROOT suy theo vị trí code nên phương án thay thế có thể kéo lệch đường dẫn games.
- Bằng chứng còn thiếu: cần chốt SHA của workflow khi kích hoạt bằng nhãn issue được lấy từ nguồn nào trong ngữ cảnh GitHub Actions vì brief chưa có bằng chứng chạy thật cho trường này.
- Bằng chứng còn thiếu: cần rà soát xem nhánh issue cũ có thể mang tools/factory cũ hơn workflow trên nhánh mặc định tới mức lệch contract CLI như thêm pha hay thêm cờ bắt buộc hay không.

## Q5 - Manifest bền dạng comment máy đọc được trên issue gồm nhịp ghi và định dạng trường nào?

- Hiện trạng: build chỉ ghi SHA vào GITHUB_OUTPUT sau khi pipeline blueprint trả về ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 155 đến 163.
- Hiện trạng: artifact của build phụ thuộc file được chép sau pipeline ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 160 đến 174 và mọi artifact chỉ giữ bảy ngày.
- Hiện trạng: permissions của job build chỉ có contents read và issues read ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 33 đến 35 nên chưa có quyền ghi comment trên issue.
- Hiện trạng: token của executor chỉ xin quyền contents write và pull-requests write ở [blueprint-executor.ts](../../tools/factory/src/blueprint-executor.ts) dòng 229 đến 232.
- Prototype đã chạy thật: kịch bản b ở [blueprint-runner-lifecycle.md](blueprint-runner-lifecycle.md) dòng 36 cho thấy commit đã push lên bare remote rồi hủy trước báo cáo cuối để lại đầu nhánh từ xa ở checkpoint trong khi kết quả trong bộ nhớ vẫn mang SHA checkpoint.
- Suy luận từ cấu hình: lệnh bị hủy trước mốc ghi GITHUB_OUTPUT sẽ không phát đầu ra cho job sau nên trạng thái chỉ sống trong runner tạm thời và biến mất cùng runner.
- Đề xuất của brief: manifest bền là comment trên issue mang một khối JSON trong HTML comment có marker máy đọc được và mỗi mốc ghi một snapshot đầy đủ để comment mới nhất thắng.
- Đề xuất của brief: trường tối thiểu của manifest gồm version, slug, issue, branch, base, source_sha, definition_sha, workflow_sha, attempt, run_url, phase, status, checkpoint_at, pr_number và match_head_sha.
- Đề xuất của brief: nhịp ghi gồm lúc tạo attempt ở đầu job build rồi sau push checkpoint rồi sau verify rồi sau tạo PR và bật auto-merge.
- Đề xuất của brief: attempt mới phải đọc manifest mới nhất trước khi làm việc để biết checkpoint trước đó có chủ hay bị bỏ rơi tường minh.
- Phương án thay thế mạnh nhất: sửa một comment duy nhất có marker cố định tại chỗ thay vì thêm comment mới ở mỗi mốc để issue gọn và chỉ có một nơi đọc trạng thái.
- Bằng chứng còn thiếu: cần prototype parser đọc khối JSON trong HTML comment và chọn snapshot mới nhất khi issue có comment của người và của nhiều attempt đan xen.
- Bằng chứng còn thiếu: cần chốt quyền ghi comment đến từ job permission issues write hay từ GitHub App token vì token hiện tại của executor không có quyền issues.
- Bằng chứng còn thiếu: cần xử lý đua ghi khi hai lượt cùng issue chồng nhau vì concurrency hủy runner cũ nhưng lệnh ghi comment đã gửi đi thì không hủy được.

## Q6 - Checkpoint và retry xử lý ra sao để không nhân đôi commit?

- Hiện trạng: pha build commit từ changedPaths ở [blueprint.ts](../../tools/factory/src/blueprint.ts) dòng 262 đến 268 rồi push checkpoint trước verifyQuick ở dòng 270 đến 281.
- Hiện trạng: vòng lặp agent cho tối đa hai lần gọi ở [blueprint.ts](../../tools/factory/src/blueprint.ts) dòng 83 và dòng 219 nên verifyQuick thất bại sẽ quay lại gọi agent trên cây đã commit.
- Hiện trạng: capture thất bại khi agent không tạo thay đổi ở [blueprint.ts](../../tools/factory/src/blueprint.ts) dòng 260 nên lượt chạy lại trên checkpoint cũ có thể chết đúng ở stage capture.
- Hiện trạng: build bám theo nhánh issue nếu đã tồn tại ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 90 đến 95 nên checkpoint của lượt trước là nền của lượt sau.
- Prototype đã chạy thật: kịch bản b ở [blueprint-runner-lifecycle.md](blueprint-runner-lifecycle.md) dòng 36 cho thấy sau push checkpoint thì đầu nhánh từ xa vẫn ở checkpoint dù verifyQuick chết theo mô phỏng hủy.
- Suy luận từ cấu hình: lượt mới chạy agent trên checkpoint cũ nếu agent không sửa gì thêm sẽ rơi vào lỗi không có thay đổi thay vì dùng lại checkpoint đã có.
- Đề xuất của brief: đầu job build ghi remote_head_sha_before vào manifest rồi capture đối chiếu cả với nền gốc lẫn với checkpoint trước để phân biệt chưa có thay đổi với thay đổi đã nằm ở checkpoint.
- Đề xuất của brief: khi không có thay đổi mới nhưng manifest có checkpoint thuộc cùng chuỗi attempt chưa bị bỏ rơi thì lượt chạy lại dùng lại SHA checkpoint và đi thẳng verifyQuick thay vì commit mới.
- Đề xuất của brief: khi có thay đổi mới thì chỉ commit một lần trên checkpoint và push thường không force như hiện tại ở [blueprint.ts](../../tools/factory/src/blueprint.ts) dòng 270 đến 276.
- Phương án thay thế mạnh nhất: mỗi lượt chạy lại luôn bắt đầu từ game branch mới nhất và bỏ checkpoint cũ để không bao giờ kế thừa việc dở dang của lượt trước.
- Bằng chứng còn thiếu: cần prototype biến thể chạy lại trên checkpoint đã push sẵn với agent không tạo thay đổi để chứng minh nhánh dùng lại checkpoint đạt thay vì chết ở capture.
- Bằng chứng còn thiếu: cần chốt prompt cho agent khi làm việc trên checkpoint cũ vì prompt hiện tại không nói cho agent biết đầu nhánh đã chứa thay đổi gì.

## Q7 - Đối soát PR và auto-merge đang mở khi lượt mới bắt đầu như thế nào thay vì giả định hủy là rollback?

- Hiện trạng: concurrency theo số issue và hủy lượt cũ ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 21 đến 23 chỉ hủy tiến trình runner chứ không có bước gỡ hiệu ứng phía GitHub trong code hiện tại.
- Hiện trạng: push là push thường không force ở [blueprint-executor.ts](../../tools/factory/src/blueprint-executor.ts) dòng 334 đến 341 nên lượt thua lộ rõ ở stage push thay vì ghi đè lượt thắng.
- Hiện trạng: openPr tạo PR ở dòng 349 đến 364 rồi mới bật auto-merge ở dòng 372 đến 375 nên hủy giữa hai lệnh để lại PR mồ côi theo thứ tự lệnh.
- Hiện tại chưa có bước tra PR đang mở cho cùng head và base ở cuối lượt trước hay đầu lượt mới trong cả workflow lẫn executor.
- Prototype đã chạy thật: kịch bản c ở [blueprint-runner-lifecycle.md](blueprint-runner-lifecycle.md) dòng 37 cho thấy hai commit phân kỳ cùng dựa trên nền thì push đầu thắng và push của lượt thua bị từ chối non-fast-forward.
- Suy luận từ cấu hình: push đã xong hay PR đã tạo hay auto-merge đã bật sẽ sống sót qua hủy lượt vì không có lệnh gỡ nào trong code và match-head-commit chỉ chặn việc gộp sai SHA chứ không đóng PR sai.
- Đề xuất của brief: đầu lượt mới đối soát đầu nhánh từ xa và PR đang mở cho cùng head issue và base game cùng trạng thái auto-merge trước khi tạo bất kỳ thứ gì mới.
- Đề xuất của brief: khi PR đang mở có đầu bằng checkpoint trong manifest thì lượt mới nhận nuôi PR đó và đi tiếp ở pha còn thiếu thay vì tạo PR thứ hai.
- Đề xuất của brief: khi PR đang mở có đầu khác checkpoint hay auto-merge đang bật trên SHA cũ thì lượt dừng ở trạng thái tường minh chờ người xử lý thay vì tự đóng hay tự gỡ auto-merge.
- Phương án thay thế mạnh nhất: dựa vào việc GitHub tự từ chối PR trùng head và base cùng chốt match-head-commit rồi chỉ ghi cảnh báo mà không thêm bước nhận nuôi.
- Bằng chứng còn thiếu: cần bằng chứng chạy thật cho lệnh gh pr list theo head và base bằng token của GitHub App trong quyền hạn hiện tại.
- Bằng chứng còn thiếu: cần chốt lệnh gỡ auto-merge hay đóng PR mồ côi thuộc quyền của người vận hành hay của bot vì code hiện tại không có lệnh nào như vậy.

## Q8 - Kiểm tĩnh job outputs đặt ở đâu và so tập trường nào?

- Hiện trạng: build khai outputs ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 36 đến 40 trong khi verify và open-pr đọc thêm number chưa khai ở dòng 207 và dòng 265.
- Hiện trạng: number là output của bước issue trong nội bộ job build ở dòng 69 đến 74 chứ chưa phải job output cho job khác đọc qua needs.
- Hiện trạng: repo chưa có kiểm tĩnh nào trong các file đã đọc so tập trường needs.build.outputs được đọc với tập trường job build khai.
- Prototype đã chạy thật: kịch bản phụ ở [blueprint-runner-lifecycle.md](blueprint-runner-lifecycle.md) dòng 40 ghi việc đọc cấu hình trực tiếp cho thấy outputs thiếu number trong khi hai job sau đều đọc number.
- Suy luận từ cấu hình: output chưa khai ở tầng job sẽ tới job sau dưới dạng rỗng nên lỗi chỉ lộ ở CLI của job sau thay vì lộ ngay khi sửa workflow.
- Đề xuất của brief: thêm test cục bộ đọc blueprint.yml rồi khẳng định mọi needs.build.outputs được đọc thuộc tập đã khai và chạy test này cùng đợt sửa number trước mọi lượt thật.
- Đề xuất của brief: kiểm tĩnh mở rộng theo cùng phép so cho outputs của mọi job còn lại và cho các trường sha, slug, branch và summary đã khai.
- Phương án thay thế mạnh nhất: dùng actionlint bên ngoài để lint cả workflow lẫn expression thay vì tự viết phép so tập trường hẹp cho job outputs.
- Bằng chứng còn thiếu: cần chốt parser YAML dùng trong test vì tools/factory hiện chưa có parser YAML trong package.json và trong src theo lượt đọc của brief này.
- Bằng chứng còn thiếu: cần chốt test này chạy trong pnpm check hiện hành hay chỉ trong verify của factory để tránh thêm cổng mới không nằm trong required check.

## Q9 - Token mint lười giữ nguyên hay đổi sang mint mới mỗi thao tác ghi?

- Hiện trạng: cache token là trường của từng instance executor ở [blueprint-executor.ts](../../tools/factory/src/blueprint-executor.ts) dòng 163.
- Hiện trạng: executor chỉ tái dùng token khi hạn còn vượt bây giờ cộng 60000 mili giây ở dòng 198 đến 200 và lấy hạn từ expires_at hoặc mặc định một giờ ở dòng 240 đến 244.
- Hiện trạng: push gọi appToken ngay tại thời điểm push ở dòng 334 đến 335 và openPr cũng gọi appToken trong chính tiến trình đó ở dòng 343 đến 347.
- Hiện trạng: mỗi lần gọi CLI tạo executor mới ở [cli.ts](../../tools/factory/src/cli.ts) dòng 148 nên cache không sống qua job và token không được truyền sang job khác.
- Prototype đã chạy thật: kịch bản d ở [blueprint-runner-lifecycle.md](blueprint-runner-lifecycle.md) dòng 38 cho thấy push đầu mint tok1 và push sau ba mươi phút vẫn dùng tok1 rồi push ở mốc còn ba mươi giây tới hạn thì remint tok2 và executor mới vẫn mint tok mới.
- Suy luận từ cấu hình: hạn một giờ thật của token GitHub chưa được kiểm bằng API thật trong phiên prototype nên con số mặc định một giờ ở dòng 242 vẫn là suy luận từ code.
- Đề xuất của brief: giữ nguyên token mint lười kèm đệm sáu mươi giây làm bất biến đã chốt và chỉ ghi vào ADR phần này mà không sửa cache hiện tại.
- Đề xuất của brief: đưa mô phỏng đồng hồ giả của prototype thành test thường trực chạy cùng bộ test blueprint để khóa hành vi remint trước hạn.
- Phương án thay thế mạnh nhất: mint token mới cho mỗi thao tác ghi và bỏ cache để không bao giờ tái dùng token cũ dù còn hạn.
- Bằng chứng còn thiếu: cần test thường trực cho cache và remint vì file test của prototype đã bị xóa sau phiên chạy theo [blueprint-runner-lifecycle.md](blueprint-runner-lifecycle.md) dòng 28.
- Bằng chứng còn thiếu: cần một lần mint thật trên GitHub ghi lại expires_at thật của GitHub App token để chốt con số mặc định một giờ hay thay bằng hạn thật.

## Q10 - Artifact gắn manifest SHA theo cơ chế nào?

- Hiện trạng: artifact verify mang tên cố định verify-evidence ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 216 đến 227 và không ghi SHA trong tên hay đường dẫn.
- Hiện trạng: verify chép blueprint-verify.json vào thư mục .factory của game ở dòng 213 đến 214 và upload thư mục đó làm artifact ở dòng 220 đến 225.
- Hiện trạng: open-pr tải artifact theo tên cố định về thư mục game ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 244 đến 248.
- Hiện trạng: report trong artifact mang các trường commit, sourceHash và distHash ở [verify.ts](../../tools/factory/src/verify.ts) dòng 29 đến 34 vì thế artifact tự mô tả cây của nó nhưng không tự gắn với manifest của run.
- Prototype đã chạy thật: kịch bản a ở [blueprint-runner-lifecycle.md](blueprint-runner-lifecycle.md) dòng 34 cho thấy artifact tạo ở verify là của cây B nên sourceHash trong artifact khớp B chứ không khớp A.
- Suy luận từ cấu hình: tải theo tên cố định khiến artifact của một lượt khác vẫn tải được nếu cùng run hay cùng tên ở các lượt chồng nhau và chỉ cổng sourceHash mới phát hiện lệch.
- Đề xuất của brief: artifact verify mang tên gồm SHA nguồn đầy đủ hoặc ngắn ổn định và kèm file manifest của run để open-pr chỉ khôi phục khi manifest trong artifact khớp snapshot của run hiện tại.
- Đề xuất của brief: open-pr đối chiếu manifest trong artifact với source_sha và definition_sha của manifest bền ở Q5 trước khi chạy assertVerifiedBuild.
- Phương án thay thế mạnh nhất: giữ tên cố định và chỉ dựa vào ba chiều ở Q3 vì trường commit và sourceHash trong report đã gắn artifact với cây của nó.
- Bằng chứng còn thiếu: cần prototype tải artifact theo tên tham số hóa từ needs output trên runner thật vì download-artifact theo tên suy từ expression chưa được chạy trong phiên này.
- Bằng chứng còn thiếu: cần chốt độ dài SHA trong tên artifact để tránh va chạm tên khi nhiều lượt trên cùng issue giữ artifact bảy ngày theo dòng 227.

## Q11 - Trạng thái bỏ qua tường minh khi build hủy được ghi nhận ở đâu?

- Hiện trạng: job verify khai needs build ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 176 đến 183 mà không khai điều kiện if always.
- Hiện trạng: job open-pr khai needs verify ở dòng 229 đến 235 nên build thất bại hay bị hủy sẽ kéo theo hai job sau ở trạng thái bỏ qua.
- Hiện trạng: các bước tải artifact trong từng job dùng if always ở dòng 165 đến 166, dòng 216 đến 217 và dòng 275 đến 276 nên bằng chứng trong job đã chạy vẫn được giữ khi job đó tự hủy giữa chừng.
- Prototype đã chạy thật: kịch bản b ở [blueprint-runner-lifecycle.md](blueprint-runner-lifecycle.md) dòng 36 cho thấy đầu nhánh từ xa vẫn ở checkpoint trong khi SHA chỉ được ghi vào GITHUB_OUTPUT sau khi pipeline trả về.
- Suy luận từ cấu hình: job bị bỏ qua theo needs sẽ hiện trên giao diện GitHub nhưng không có manifest nào ghi nhận attempt đã kết thúc ở trạng thái bỏ qua phía sau build hủy.
- Đề xuất của brief: giữ nguyên không thêm if always cho verify và open-pr và ghi trạng thái cuối tường minh vào manifest bền ở bước luôn chạy cuối job build khi build bị hủy hay thất bại.
- Đề xuất của brief: manifest ở mốc cuối ghi rõ build hủy hay thất bại tại stage nào và verify cùng open-pr bị bỏ qua nên attempt sau đọc được thay vì suy từ việc thiếu report.
- Phương án thay thế mạnh nhất: thêm điều kiện tường minh needs.build.result success cho verify và open-pr để trạng thái bỏ qua tự mô tả trong cấu hình mà không cần bước ghi thêm.
- Bằng chứng còn thiếu: cần bằng chứng chạy thật cho bước if always trong job bị hủy còn kịp ghi manifest hay bị GitHub cắt ngang cùng lúc hủy.
- Bằng chứng còn thiếu: cần chốt thời hạn GitHub cho phép job bị hủy hoàn tất bước luôn chạy vì ghi comment lên issue qua mạng có thể chậm hơn tải artifact.

## Q12 - Điều kiện cho phép chạy lượt thử đầu thật trên GitHub gồm commit checkpoint nào và tiêu chí dừng nào?

- Hiện trạng: workflow kích hoạt bằng nhãn blueprint trên issue và bằng workflow_dispatch ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 6 đến 19 nên file workflow trên nhánh mặc định là đường chạy thật của sự kiện nhãn.
- Hiện trạng: job build có timeout hai trăm bốn mươi phút ở dòng 32 và verify có timeout một trăm tám mươi phút ở dòng 180 nên một lượt thử lỗi có thể đốt thời gian dài trước khi dừng.
- Hiện trạng: checkpoint đầu tiên có ghi nhận máy đọc được ngoài runner là commit được push ở pha build tại [blueprint.ts](../../tools/factory/src/blueprint.ts) dòng 270 đến 276 trong khi báo cáo cuối của job chỉ tới sau pipeline ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 157 đến 163.
- Prototype đã chạy thật: [blueprint-runner-lifecycle.md](blueprint-runner-lifecycle.md) dòng 3 ghi rõ prototype đã chạy cục bộ ngày 2026-12-12 và chưa chạy GitHub Actions thật.
- Prototype đã chạy thật: [blueprint-runner-lifecycle.md](blueprint-runner-lifecycle.md) dòng 25 đến 26 ghi mô phỏng đạt bốn trên bốn và kiểm hồi quy blueprint hiện có đạt mười sáu trên mười sáu.
- Suy luận từ cấu hình: workflow_dispatch trên ref riêng chạy file workflow của ref đó nên thử được phần chưa merge nhưng không chứng minh đường nhãn trên nhánh mặc định.
- Đề xuất của brief: commit checkpoint tối thiểu trước lượt thử đầu thật là đợt sửa number và kiểm tĩnh job outputs và checkout theo SHA và khẳng định HEAD và đối chiếu ba chiều đã nằm trên nhánh mặc định.
- Đề xuất của brief: lượt thử đầu chỉ chạy trên issue dùng một lần với thay đổi tối thiểu và manifest của Q5 phải ghi được attempt và checkpoint trước khi gọi agent.
- Đề xuất của brief: tiêu chí dừng lượt thử gồm HEAD lệch SHA ở bất kỳ job nào hay PR trùng với lượt trước hay token mint lỗi hay artifact lệch manifest hay vượt ngân sách agent đã đặt trước.
- Đề xuất của brief: khi chạm tiêu chí dừng thì gỡ nhãn blueprint khỏi issue thử và đóng PR mồ côi bằng tay rồi ghi nguyên nhân vào manifest thay vì chạy lại ngay trên cùng issue.
- Phương án thay thế mạnh nhất: chạy workflow_dispatch từ ref của đợt sửa trên repo thật trước khi merge lên nhánh mặc định để thử mà không phơi đường nhãn mặc định.
- Bằng chứng còn thiếu: cần chạy lại trọn bộ mô phỏng a đến e trên code sau sửa và đạt toàn bộ thay vì chỉ dựa trên kết quả bốn trên bốn của prototype trước sửa.
- Bằng chứng còn thiếu: cần chốt ngân sách thời gian và agent cho lượt thử đầu vì timeout job hiện tại dài tới hàng trăm phút và chưa có cờ hạ timeout cho lượt thử.
- Bằng chứng còn thiếu: cần xác nhận secret và biến của GitHub App đã sẵn sàng trên repo thật cho cả push lẫn tạo PR lẫn bật auto-merge vì prototype chưa chạm API thật.

## Thứ tự sửa đề xuất khi grill

- Thứ tự dưới đây đi từ lỗi chặn cứng ở tầng contract tới cơ chế bền rồi tới cổng chạy thật.
- Chốt Q1 trước với đề xuất sửa number trong outputs cùng đợt kiểm tĩnh ở Q8 rồi mới đổi checkout theo SHA.
- Chốt Q8 cùng lúc với Q1 vì kiểm tĩnh job outputs là khóa hồi quy rẻ nhất cho lỗi number.
- Chốt Q2 tiếp theo vì khẳng định HEAD là điều kiện để checkout theo SHA có tác dụng thật.
- Chốt Q3 sau Q2 vì đối chiếu ba chiều cần HEAD đã khẳng định và report.commit đã được đối chiếu.
- Chốt Q10 sau Q3 vì artifact gắn manifest SHA chỉ có nghĩa khi ba chiều đã là cổng trước tạo PR.
- Chốt Q4 sau Q2 vì definition snapshot dựa trên cơ chế checkout theo SHA đã chốt.
- Chốt Q5 sau Q4 vì định dạng trường của manifest cần definition_sha và workflow_sha đã chốt ở Q4.
- Chốt Q6 sau Q5 vì retry không nhân đôi dựa vào manifest bền để phân biệt checkpoint có chủ với thay đổi mới.
- Chốt Q7 sau Q5 và Q6 vì đối soát PR đang mở cần manifest để nhận nuôi đúng PR thuộc checkpoint nào.
- Chốt Q9 như một quyết định giữ nguyên kèm test thường trực vì phần này không cần sửa code trong đợt workflow.
- Chốt Q11 sau Q5 vì trạng thái bỏ qua tường minh được ghi vào manifest bền đã chốt định dạng.
- Chốt Q12 sau cùng vì điều kiện lượt thử đầu thật chỉ xác định được khi mọi chốt ở trên đã có dạng sửa cụ thể.

## Phần đủ điều kiện ghi thẳng vào ADR sau grill

- Ghi thẳng push thường không force ở [blueprint-executor.ts](../../tools/factory/src/blueprint-executor.ts) dòng 334 đến 341 và lượt thua trong prototype cục bộ bị từ chối non-fast-forward.
- Ghi thẳng cổng sourceHash và distHash hiện tại ở [verified-build.ts](../../tools/factory/src/verified-build.ts) dòng 37 đến 46 đã chặn được biến thể cây lệch sau verify trong prototype cục bộ.
- Ghi thẳng token mint lười kèm đệm sáu mươi giây ở [blueprint-executor.ts](../../tools/factory/src/blueprint-executor.ts) dòng 198 đến 200 đã chạy thật cục bộ qua kịch bản d.
- Ghi thẳng concurrency theo số issue hủy lượt cũ ở [blueprint.yml](../../.github/workflows/blueprint.yml) dòng 21 đến 23 không phải là rollback cho push hay PR hay auto-merge phía GitHub.

## Phần phải ghi là rủi ro chấp nhận tạm thời trong ADR

- Ghi rủi ro tạm thời rằng ngữ nghĩa output chưa khai và job bị bỏ qua và hủy lượt chưa có bằng chứng chạy thật trên GitHub.
- Ghi rủi ro tạm thời rằng definition snapshot theo SHA của build vẫn mang tools/factory của nhánh issue cũ hơn workflow trên nhánh mặc định.
- Ghi rủi ro tạm thời rằng manifest dạng comment có thể đua ghi khi hai lượt cùng issue chồng nhau và chưa có prototype parser.
- Ghi rủi ro tạm thời rằng hạn một giờ mặc định của token chưa được xác nhận bằng expires_at thật từ API GitHub.

## Kết luận chuẩn bị cho grill

- Người vận hành chốt từng câu hỏi thành giữ, đổi hay bỏ ngay trong lượt grill và đánh dấu dòng nào còn là rủi ro tạm thời.
- ADR sau grill chỉ ghi cứng phần đã có prototype chạy thật hoặc quyết định quản trị rõ ràng kèm điều kiện mở lại.
- Mọi dòng thiếu bằng chứng GitHub Actions thật phải nằm trong danh mục bằng chứng phải thu trước lượt thử đầu ở Q12 thay vì được khẳng định là đã đúng.
