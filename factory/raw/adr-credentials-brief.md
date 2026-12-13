# Brief chuẩn bị ADR cho credential, quyền và mạng trong blueprint

Ngày: 2026-12-12. Trạng thái: brief chuẩn bị grill; chưa chốt quyết định nào, chưa tạo ADR và chưa sửa code.

Câu hỏi: Topology credential theo job của blueprint phải chốt ra sao gồm vị trí khóa riêng của GitHub App so với bước agent, chặn agent tự commit trước capture, cách đưa token vào lệnh ghi, độ tin cậy của cache và artifact giữa các job, ranh giới prompt injection, chính sách mạng ra lúc agent chạy, ghim action và CLI, cùng vòng đời secret?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) phần hệ quả rằng mỗi thành phần trên đường MVP cần một ADR riêng sau spike.
Hạn giờ: 2 giờ.
Điều kiện dừng: Người vận hành chốt hoặc hoãn tường minh từng quyết định theo thứ tự đề xuất dưới đây, và phần chờ chạy thật được ghi thành điều kiện mở lại thay vì ngầm coi là đã chứng minh.

## Cách đọc brief này

- Brief này chỉ chuẩn bị hồ sơ quyết định cho lượt grill và không tự chốt thay người vận hành.
- Mỗi quyết định dưới đây gồm hiện trạng kèm dòng code, đường chạm đã chứng minh từ findings, đề xuất của brief, phương án thay thế mạnh nhất và bằng chứng còn thiếu.
- Đề xuất của brief là phương án khởi điểm để tranh luận chứ không phải nội dung đã chấp nhận cho ADR.
- Dòng có nhãn đường chạm đã chứng minh chỉ tham chiếu bảng trong findings đã đóng băng chứ không khẳng định đã chạy lại trên GitHub Actions thật trong lượt này.
- Brief này không in giá trị secret nào và chỉ nêu tên biến cùng vị trí code tham chiếu tới chúng.

## Danh sách quyết định và đề xuất một dòng

1. Vị trí khóa riêng so với bước agent là câu hỏi nền về topology, và brief đề xuất mint token chỉ ở bước ghi sau khi agent đã dừng với code của bước ghi lấy từ nhánh mặc định sạch.
2. Chặn agent tự commit trước capture là câu hỏi đóng đường chạm đã chứng minh nguy hiểm nhất, và brief đề xuất đòi HEAD không đổi so với trước agent cộng diff và status chỉ nằm trong thư mục game.
3. Cách đưa token vào lệnh ghi là câu hỏi thay thế URL argv, và brief đề xuất dùng credential helper hoặc header đọc từ env kèm mask cho token và JWT.
4. Độ tin cậy của cache và artifact là câu hỏi quyết định dữ liệu giữa job nào được tin, và brief đề xuất tắt cache ở job ghi đặc quyền, coi artifact là không tin cậy và gắn manifest với SHA rồi tính lại ở job ghi.
5. Ranh giới prompt injection là câu hỏi quyết định phần nào của issue được thành chỉ dẫn, và brief đề xuất tách chỉ dẫn tin cậy khỏi dữ liệu không tin cậy đồng thời chỉ nạp comment của tác giả tin cậy.
6. Chính sách mạng ra lúc agent chạy là câu hỏi quyết định agent được gọi ra ngoài tới đâu, và brief đề xuất mặc định deny với allowlist hẹp cho bước agent tách khỏi bước ghi.
7. Ghim action và CLI là câu hỏi quyết định bản mutable nào được phép vào chuỗi tin cậy, và brief đề xuất ghim action theo full SHA và ghim CLI agent theo phiên bản chính xác.
8. Vòng đời secret là câu hỏi quyết định xoay khóa khi nào, và brief đề xuất chốt lịch xoay định kỳ cùng xoay khẩn khi nghi lộ với bước tạo mới, thu hồi cũ và kiểm chứng sau xoay.

## Quyết định 1: Khóa riêng của GitHub App nằm ở đâu so với bước agent và mint token ở bước nào?

- Hiện trạng: Bước chạy agent build đặt `COMMAND_CODE_API_KEY`, `APP_CLIENT_ID` và `APP_PRIVATE_KEY` vào cùng một env của bước theo `.github/workflows/blueprint.yml:149-151`.
- Hiện trạng: Hàm `agentEnv` chỉ truyền `COMMAND_CODE_API_KEY` và danh sách biến hệ thống hẹp vào tiến trình con của agent theo `tools/factory/src/blueprint-executor.ts:99-128`.
- Hiện trạng: Hàm mint token đọc `APP_CLIENT_ID` và `APP_PRIVATE_KEY` từ env của tiến trình executor theo `tools/factory/src/blueprint-executor.ts:194-197`.
- Hiện trạng: Token mint được cache trong bộ nhớ của executor và được dùng lại cho tới khi hạn còn ít hơn 60 giây theo `tools/factory/src/blueprint-executor.ts:163` và `tools/factory/src/blueprint-executor.ts:198-199`.
- Hiện trạng: Token được xin cho đúng một repo với quyền `contents: write` và `pull-requests: write` theo `tools/factory/src/blueprint-executor.ts:229-232`.
- Hiện trạng: Bước chạy open-pr cũng đặt `APP_CLIENT_ID` và `APP_PRIVATE_KEY` vào env của bước theo `.github/workflows/blueprint.yml:261-263`.
- Hiện trạng: Bước chạy verify không đặt `APP_PRIVATE_KEY` trong env theo `.github/workflows/blueprint.yml:205-208`.
- Hiện trạng: Runbook nêu đầu vào dự định cho GitHub App là action mint token theo `factory/runbooks/blueprint-secrets.md:20-23`.
- Đường chạm đã chứng minh: Findings xếp khóa riêng nằm trong env của tiến trình cha bao quanh agent ở mức cao vì agent chạy shell cùng job và cùng bước với executor có khóa riêng theo `factory/raw/credentials-permissions-network.md:233`.
- Đường chạm đã chứng minh: Findings ghi nhận `agentEnv` chặn kế thừa trực tiếp vào env của `cmd` nhưng không có bằng chứng trong code về cách ly tiến trình cha khỏi tiến trình con cùng máy theo `factory/raw/credentials-permissions-network.md:207-209`.
- Đề xuất của brief: ADR nên tách bước agent khỏi bước ghi để mint token chỉ xảy ra ở bước ghi sau khi agent đã dừng hẳn.
- Đề xuất của brief: ADR nên giữ khóa riêng ngoài env của mọi bước chứa agent và chỉ đưa khóa riêng vào bước ghi không chứa agent.
- Đề xuất của brief: ADR nên yêu cầu code dùng để mint và ghi trong bước ghi được lấy từ nhánh mặc định sạch thay vì từ checkout nhánh issue.
- Phương án thay thế mạnh nhất: Tách hẳn job ghi sang runner riêng với executor checkout từ nhánh mặc định và chỉ nhận SHA cùng danh sách đường dẫn đã capture, vì tách bước trong cùng job vẫn không loại được tiến trình nền hay file bị sửa sẵn của agent.
- Bằng chứng còn thiếu: Chưa có lượt chạy thật trên GitHub-hosted runner chứng minh agent có đọc được env của tiến trình cha hay có chừa được tiến trình nền qua bước hay không.
- Bằng chứng còn thiếu: Chưa có số đo độ trễ và độ tin cậy của việc tách job ghi so với tách bước trong cùng job build hiện tại.

## Quyết định 2: Chặn agent tự commit vào executor hoặc workflow trước capture bằng cách nào?

- Hiện trạng: Hàm capture chỉ đọc `git status --porcelain` để lấy danh sách đường đã đổi theo `tools/factory/src/blueprint-executor.ts:279-290`.
- Hiện trạng: Lệnh commit của executor chỉ `git add` các path đã capture rồi commit theo `tools/factory/src/blueprint-executor.ts:298-306`.
- Hiện trạng: Kiểm tra protected paths và outside paths chỉ áp trên danh sách đường từ status theo `tools/factory/src/blueprint.ts:245-259`.
- Hiện trạng: Lệnh push đẩy HEAD hiện tại của nhánh theo `tools/factory/src/blueprint-executor.ts:334-340`.
- Hiện trạng: Job verify checkout nhánh issue rồi chạy pha verify từ chính checkout đó theo `.github/workflows/blueprint.yml:184-189`.
- Hiện trạng: Job open-pr checkout nhánh issue rồi chạy pha open-pr từ chính checkout đó theo `.github/workflows/blueprint.yml:237-242`.
- Đường chạm đã chứng minh: Findings xếp đường agent tự commit thay đổi ngoài thư mục game hoặc vào protected paths rồi executor push cả lịch sử đó ở mức cao theo `factory/raw/credentials-permissions-network.md:232`.
- Đường chạm đã chứng minh: Findings kết luận đây là đường nguy hiểm nhất vì toàn bộ chuỗi nằm trong code repo và không cần giả định đọc hệ điều hành theo `factory/raw/credentials-permissions-network.md:244-247`.
- Đường chạm đã chứng minh: Findings nêu khi code đã bị thay chạy trong job open-pr thì tiến trình đó có khóa riêng trong env và mint được token ghi repo theo `factory/raw/credentials-permissions-network.md:247-250`.
- Đề xuất của brief: ADR nên yêu cầu capture ghi lại HEAD trước agent và từ chối chạy tiếp nếu HEAD thay đổi trong lúc agent chạy.
- Đề xuất của brief: ADR nên yêu cầu cây sạch trước agent và hợp nhất diff giữa HEAD gốc với HEAD sau agent cùng status còn mở thành một tập đường duy nhất để kiểm ngoài thư mục game và protected paths.
- Đề xuất của brief: ADR nên coi mọi commit tự tạo của agent là vi phạm capture bất kể nội dung commit nằm trong thư mục game hay ngoài thư mục game.
- Phương án thay thế mạnh nhất: Dựng lại commit trong workspace sạch lấy code executor từ nhánh mặc định rồi áp bản vá do capture tạo ra, vì cách này loại cả lịch sử tự tạo lẫn file executor bị sửa sẵn trên đĩa.
- Bằng chứng còn thiếu: Chưa có test E2E chạy thật chứng minh agent tự commit sửa executor làm job verify hoặc open-pr chạy code đó trên GitHub Actions.
- Bằng chứng còn thiếu: Chưa có test bền khóa kỳ vọng HEAD lệch bị từ chối trong `tools/factory/src/blueprint-executor.ts`.

## Quyết định 3: Đưa token vào lệnh ghi thay cho URL argv bằng cách nào?

- Hiện trạng: Lệnh push đưa token vào URL đối số dạng `x-access-token` theo `tools/factory/src/blueprint-executor.ts:334-338`.
- Hiện trạng: Lỗi push nối nguyên văn stderr của git vào message theo `tools/factory/src/blueprint-executor.ts:339-340`.
- Hiện trạng: Lệnh `gh` nhận token qua env `GH_TOKEN` thay vì argv theo `tools/factory/src/blueprint-executor.ts:347-363`.
- Hiện trạng: Lỗi `gh pr create` và `gh pr merge` nối nguyên văn stderr theo `tools/factory/src/blueprint-executor.ts:365-366` và `tools/factory/src/blueprint-executor.ts:376-377`.
- Hiện trạng: Không có chỗ nào trong executor hay workflow gọi mask cho App token tự mint theo tổng hợp findings tại `factory/raw/credentials-permissions-network.md:220-223`.
- Hiện trạng: Mẫu chặt hơn trong repo có đăng ký mask cho header xác thực theo `.github/workflows/policy.yml:67`.
- Đường chạm đã chứng minh: Findings xếp token trong đối số URL của `git push` ở mức trung bình có điều kiện vì push chạy sau khi agent đã dừng hoặc khi agent đã chừa tiến trình nền trong cùng job theo `factory/raw/credentials-permissions-network.md:234`.
- Đường chạm đã chứng minh: Findings ghi nhận token chỉ scoped một repo và hết hạn sau một giờ theo tài liệu ngoài nhưng token không được mask và stderr được nối vào lỗi theo `factory/raw/credentials-permissions-network.md:234`.
- Đề xuất của brief: ADR nên cấm đưa token vào argv của mọi lệnh ghi và yêu cầu truyền token qua credential helper hoặc header đọc từ env hay stdin.
- Đề xuất của brief: ADR nên yêu cầu đăng ký mask cho cả installation token và JWT đã ký trước khi token chạm vào log hay stderr.
- Đề xuất của brief: ADR nên yêu cầu lọc token và các dạng phái sinh của token khỏi mọi message lỗi trước khi in ra stdout của workflow.
- Phương án thay thế mạnh nhất: Bỏ hẳn đường push bằng token tự mint trong executor và để bước workflow dùng action ghim SHA làm nhiệm vụ push và mở PR bằng token đầu ra đã mask, vì cách này đưa đường ghi ra khỏi code nhánh issue hoàn toàn.
- Bằng chứng còn thiếu: Chưa kiểm chứng hành vi che token trong stderr của từng bản git và `gh` khi push thất bại trên runner thật theo `factory/raw/credentials-permissions-network.md:259`.
- Bằng chứng còn thiếu: Chưa thử credential helper trên cả Windows và Linux với cách executor hiện spawn tiến trình theo `tools/factory/src/blueprint-executor.ts:55-70`.

## Quyết định 4: Cache pnpm dùng chung và artifact giữa các job được tin ở mức nào?

- Hiện trạng: Cả ba job đều bật `cache: true` cho pnpm theo `.github/workflows/blueprint.yml:99-101` và `.github/workflows/blueprint.yml:191-193` và `.github/workflows/blueprint.yml:250-252`.
- Hiện trạng: Job verify tải lên artifact `verify-evidence` gồm thư mục `.factory` và `dist` và `test-results` và `playwright-report` theo `.github/workflows/blueprint.yml:216-227`.
- Hiện trạng: Job open-pr tải artifact đó xuống thư mục game theo `.github/workflows/blueprint.yml:244-248`.
- Hiện trạng: Job open-pr gọi assert verified trước khi tạo PR theo `tools/factory/src/blueprint.ts:196-198`.
- Hiện trạng: Hàm assert verified chỉ kiểm tính nhất quán giữa report và hash của source và dist hiện tại theo `tools/factory/src/verified-build.ts:37-46`.
- Hiện trạng: Mẫu chặt hơn trong repo tắt cache với lý do không đưa dữ liệu lạ vào job nhạy cảm theo `.github/workflows/policy.yml:47-49`.
- Đường chạm đã chứng minh: Findings xếp cache pnpm dùng chung giữa ba job ở mức trung bình có điều kiện vì workflow không khai báo `cache-mode` và bật cache cả ở job đặc quyền open-pr theo `factory/raw/credentials-permissions-network.md:236`.
- Đường chạm đã chứng minh: Findings xếp artifact từ job verify xuống job open-pr ở mức trung bình cho niềm tin kết quả vì report không có chữ ký và kiểm tra chỉ là nhất quán nội bộ theo `factory/raw/credentials-permissions-network.md:237`.
- Đề xuất của brief: ADR nên tắt cache pnpm ở job open-pr đặc quyền và chỉ cho phép cache ở chế độ đọc hoặc tách khóa cache theo job cho các job còn lại.
- Đề xuất của brief: ADR nên coi artifact giữa các job là dữ liệu không tin cậy và cấm job ghi thực thi trực tiếp bất kỳ file nào lấy từ artifact.
- Đề xuất của brief: ADR nên yêu cầu manifest gắn với SHA gồm SHA của commit và hash source và hash dist và mã lượt chạy, trong đó job ghi tính lại các hash từ checkout theo SHA để đối chiếu thay vì tin manifest trong artifact.
- Đề xuất của brief: ADR nên yêu cầu checkout theo SHA đã ghim ở job verify và job ghi thay vì chỉ checkout theo tên nhánh như hiện nay.
- Phương án thay thế mạnh nhất: Không tin cache và artifact ở job ghi mà cho job ghi cài đặt sạch từ lockfile đã ghim theo SHA, tính lại toàn bộ hash và dựng lại `dist` trước khi mở PR.
- Bằng chứng còn thiếu: Chưa đọc được tiền tố khóa cache chính xác của pnpm action-setup ngoài việc khóa dùng hash của lockfile mặc định theo `factory/raw/credentials-permissions-network.md:258`.
- Bằng chứng còn thiếu: Chưa kiểm chứng trigger `issues` được GitHub xếp vào nhóm cache mặc định nào trên một run thật theo `factory/raw/credentials-permissions-network.md:257`.
- Bằng chứng còn thiếu: Chưa có cơ chế ký manifest bằng khóa nằm ngoài runner trong các file đã đọc nên ADR phải chọn vị trí khóa này trước khi chốt manifest.

## Quyết định 5: Ranh giới prompt injection từ issue và comment lắp vào prompt nằm ở đâu?

- Hiện trạng: Bước lắp prompt đọc title và body và mọi comment của issue theo `.github/workflows/blueprint.yml:115-122`.
- Hiện trạng: Prompt được lắp từ title và body và mọi comment nguyên văn theo `.github/workflows/blueprint.yml:127-130`.
- Hiện trạng: Phần chỉ dẫn trong prompt chỉ cấm sửa ngoài game và cấm tự push hay mở PR theo `.github/workflows/blueprint.yml:135-140`.
- Hiện trạng: Prompt sửa lỗi vòng hai lặp lại prompt gốc cộng thêm verifier summary đã nén theo `tools/factory/src/blueprint.ts:112-118`.
- Hiện trạng: Agent được chạy bằng lệnh `cmd -p --yolo` theo `tools/factory/src/blueprint-executor.ts:256-268`.
- Đường chạm đã chứng minh: Findings xếp prompt injection từ body issue và mọi comment ở mức cao như ngòi kích hoạt vì không có phân loại comment theo tác giả tin cậy và không có ranh giới dữ liệu riêng trong prompt theo `factory/raw/credentials-permissions-network.md:238`.
- Đường chạm đã chứng minh: Findings kết luận prompt injection là ngòi kích hoạt các đường ghi chứ không phải đường ghi độc lập theo `factory/raw/credentials-permissions-network.md:17`.
- Đề xuất của brief: ADR nên tách phần chỉ dẫn tin cậy khỏi dữ liệu issue không tin cậy bằng khối có nhãn rõ và ghi ưu tiên chỉ dẫn tin cậy cao hơn dữ liệu.
- Đề xuất của brief: ADR nên chỉ nạp comment của tác giả nằm trong danh sách tin cậy đã chốt và bỏ qua các comment còn lại khi lắp prompt.
- Đề xuất của brief: ADR nên ghi rõ prompt không phải cổng thi hành và mọi cấm đoán trong prompt phải có kiểm soát tất định tương ứng ở capture.
- Phương án thay thế mạnh nhất: Không nạp comment vào prompt theo mặc định mà chỉ nạp tiêu đề và thân issue của tác giả mở issue cùng `BRIEF.md` lấy từ cây đã ghim, vì cách này cắt nguồn kích hoạt lớn nhất thay vì chỉ bọc nó lại.
- Bằng chứng còn thiếu: Chưa có test prompt injection chạy thật với CLI và model hiện tại để đo tỉ lệ agent làm theo chỉ dẫn độc trong comment.
- Bằng chứng còn thiếu: Chưa có danh sách tác giả tin cậy được người vận hành chốt cho từng repo game.

## Quyết định 6: Chính sách mạng ra lúc agent chạy là gì?

- Hiện trạng: Workflow không đặt cấu hình egress nào cho runner trong cả ba job theo `.github/workflows/blueprint.yml:28-35` và `.github/workflows/blueprint.yml:176-182` và `.github/workflows/blueprint.yml:229-235`.
- Hiện trạng: Agent chạy với cờ `--yolo` và shell mặc định của runner theo `tools/factory/src/blueprint-executor.ts:256-275`.
- Hiện trạng: Các bước cài đặt trước agent tải package và trình duyệt Playwright từ mạng theo `.github/workflows/blueprint.yml:107-113`.
- Đường chạm đã chứng minh: Findings xếp mạng đi ra của GitHub-hosted runner trong lúc agent chạy ở mức cao vì workflow không đặt egress allowlist theo `factory/raw/credentials-permissions-network.md:239`.
- Đường chạm đã chứng minh: Findings đối chiếu tài liệu ngoài cho thấy GitHub-hosted runner chỉ chặn một số host đào coin và site độc hại bằng `/etc/hosts` chứ không nêu egress allowlist mặc định cho job theo `factory/raw/credentials-permissions-network.md:104-106`.
- Đề xuất của brief: ADR nên chốt mặc định deny cho bước agent và chỉ cho phép egress tới các endpoint tối thiểu mà CLI và bước cài đặt thật sự cần.
- Đề xuất của brief: ADR nên tách allowlist mạng của bước agent khỏi allowlist của bước ghi để bước ghi chỉ ra được GitHub API và máy chủ git.
- Đề xuất của brief: ADR nên ghi rõ nếu GitHub-hosted runner không thi hành được deny mặc định thì rủi ro mạng ra là rủi ro chấp nhận tạm thời kèm điều kiện mở lại.
- Phương án thay thế mạnh nhất: Chạy bước agent trên runner tự quản cách ly mạng với proxy allowlist theo bước, vì chỉ runner tự quản mới thi hành được deny mặc định mà không dựa vào tính năng của GitHub-hosted runner.
- Bằng chứng còn thiếu: Chưa có danh sách endpoint thật mà CLI agent và model provider và registry package cần trong một lượt chạy thành công.
- Bằng chứng còn thiếu: Chưa thử proxy hay firewall nào trên runner hiện tại để chứng minh deny mặc định không làm vỡ bước cài đặt và bước chạy agent.

## Quyết định 7: Ghim action theo SHA và ghim phiên bản CLI của agent ra sao?

- Hiện trạng: Các bước checkout dùng tag thay đổi được theo `.github/workflows/blueprint.yml:77` và `.github/workflows/blueprint.yml:185` và `.github/workflows/blueprint.yml:238`.
- Hiện trạng: Các bước pnpm action-setup dùng tag thay đổi được theo `.github/workflows/blueprint.yml:99` và `.github/workflows/blueprint.yml:191` và `.github/workflows/blueprint.yml:250`.
- Hiện trạng: Các bước setup-node và upload-artifact và download-artifact cũng dùng tag thay đổi được theo `.github/workflows/blueprint.yml:103` và `.github/workflows/blueprint.yml:167` và `.github/workflows/blueprint.yml:218` và `.github/workflows/blueprint.yml:245` và `.github/workflows/blueprint.yml:277`.
- Hiện trạng: CLI của Command Code được cài bằng `command-code@latest` theo `.github/workflows/blueprint.yml:112-113`.
- Hiện trạng: Toàn bộ workflow lấy từ ngữ cảnh trigger mặc định nên file workflow không bị PR sửa sẵn thay trong lượt hiện tại theo tổng hợp findings tại `factory/raw/credentials-permissions-network.md:240`.
- Đường chạm đã chứng minh: Findings xếp action ghim theo tag và `latest` ở mức trung bình có điều kiện vì tag có thể bị di chuyển khi kẻ tấn công chiếm repo chứa action theo `factory/raw/credentials-permissions-network.md:240`.
- Đề xuất của brief: ADR nên yêu cầu mọi action trong `blueprint.yml` dùng full SHA kèm chú thích phiên bản để duyệt cập nhật bằng PR riêng.
- Đề xuất của brief: ADR nên yêu cầu CLI agent dùng phiên bản chính xác thay cho `latest` và ghi phiên bản đó vào bằng chứng của lượt chạy.
- Đề xuất của brief: ADR nên yêu cầu quy trình nâng cấp action và CLI đi qua PR có kiểm tra lại toàn bộ chuỗi ghi thay vì tự nâng cấp trong lượt chạy.
- Phương án thay thế mạnh nhất: Cài CLI từ artifact nội bộ đã đối chiếu toàn vẹn bằng hash thay vì cài từ registry công khai trong lúc chạy, vì cách này loại cả rủi ro registry lẫn rủi ro `latest` thay đổi âm thầm.
- Bằng chứng còn thiếu: Chưa có bảng full SHA hiện tại tương ứng từng tag trong `blueprint.yml` để ADR tham chiếu khi chốt.
- Bằng chứng còn thiếu: Chưa ghi nhận phiên bản CLI agent đang chạy thật trong các lượt blueprint gần nhất để làm mốc so sánh khi ghim.

## Quyết định 8: Vòng đời secret gồm xoay khóa khi nào và ai xoay?

- Hiện trạng: JWT được ký RS256 với hạn mười phút theo `tools/factory/src/blueprint-executor.ts:38-49`.
- Hiện trạng: Installation token được cache tới trước hạn 60 giây và hết hạn sau một giờ theo tài liệu ngoài đã tổng hợp tại `factory/raw/credentials-permissions-network.md:58-65`.
- Hiện trạng: `GITHUB_TOKEN` của từng job là token ngắn hạn do GitHub cấp và hết hạn khi job kết thúc theo tổng hợp tài liệu tại `factory/raw/credentials-permissions-network.md:84-91`.
- Hiện trạng: Runbook nêu private key của GitHub App xoay bằng cách tạo key mới rồi đặt lại secret rồi xóa key cũ theo `factory/runbooks/blueprint-secrets.md:37-40`.
- Hiện trạng: Runbook nêu API key Command Code xoay bằng cách tạo key mới trong Studio rồi đặt lại secret rồi thu hồi key cũ theo `factory/runbooks/blueprint-secrets.md:39-40`.
- Hiện trạng: Hai secret dài hạn không được ghi vào `.env` cục bộ và không được commit theo `factory/runbooks/blueprint-secrets.md:25-26`.
- Đường chạm đã chứng minh: Findings ghi khóa inference nằm trong sandbox của agent theo thiết kế hiện tại vì `agentEnv` vẫn đặt `COMMAND_CODE_API_KEY` vào env của agent theo `factory/raw/credentials-permissions-network.md:208`.
- Đề xuất của brief: ADR nên chốt lịch xoay định kỳ cho cả private key của GitHub App và API key Command Code kèm hạn tối đa giữa hai lần xoay.
- Đề xuất của brief: ADR nên chốt xoay khẩn ngay khi nghi lộ qua log hay artifact hay danh sách tiến trình và coi mọi nghi lộ là lý do thu hồi chứ không chờ tới lịch định kỳ.
- Đề xuất của brief: ADR nên yêu cầu trình tự tạo mới rồi đặt lại secret rồi thu hồi cũ rồi chạy kiểm chứng không lộ giá trị sau mỗi lần xoay theo mẫu runbook hiện có.
- Đề xuất của brief: ADR nên ghi rõ người giữ quyền tạo và thu hồi từng khóa cùng đường liên lạc khẩn khi người giữ vắng mặt.
- Phương án thay thế mạnh nhất: Chuyển secret dài hạn sang nguồn secret ngoài có tự động xoay và cấp quyền hẹp theo môi trường, vì cách này bỏ hẳn thao tác tay và lịch xoay thủ công dễ sót.
- Bằng chứng còn thiếu: Chưa biết hai khóa dài hạn hiện tại được tạo lần cuối khi nào và đã qua mấy chu kỳ vận hành kể từ lượt đặt secret đầu tiên.
- Bằng chứng còn thiếu: Chưa có diễn tập xoay khóa thật để chứng minh trình tự tạo mới và thu hồi cũ không làm gián đoạn lượt blueprint đang chạy dở.
- Bằng chứng còn thiếu: Chưa chốt hạn xoay định kỳ cụ thể cho từng khóa nên ADR không thể ghi cứng một mốc thời gian duy nhất cho cả hai khóa.

## Thứ tự chốt đề xuất khi grill

1. Chốt vị trí khóa riêng và bước mint ở Quyết định 1 trước vì topology này quyết định mọi đường chạm quyền ghi còn lại.
2. Chốt chặn tự commit ở Quyết định 2 ngay sau đó vì đây là đường chạm đã chứng minh nguy hiểm nhất trong findings.
3. Chốt cách đưa token vào lệnh ghi ở Quyết định 3 sau khi đã biết token chỉ xuất hiện ở bước ghi.
4. Chốt prompt injection ở Quyết định 5 vì ranh giới chỉ dẫn quyết định ngòi kích hoạt của các đường ghi.
5. Chốt mạng ra ở Quyết định 6 sau khi đã biết bước agent chạy cô lập tới mức nào.
6. Chốt cache và artifact ở Quyết định 4 sau khi đã biết job ghi chạy code từ đâu và tin dữ liệu nào.
7. Chốt ghim action và CLI ở Quyết định 7 vì đây là cổng chuỗi cung ứng bảo vệ các quyết định trên trước khi chạy.
8. Chốt vòng đời secret ở Quyết định 8 sau cùng vì lịch xoay chỉ có ý nghĩa khi đã biết khóa chạm vào bước nào.

## Phần đủ điều kiện ghi thẳng vào ADR ngay

- Topology theo job đã chặn agent kế thừa trực tiếp GitHub token trong env của tiến trình con theo `factory/raw/credentials-permissions-network.md:12`.
- Đường agent tự commit thay đổi ngoài thư mục game là đường chạm đã chứng minh từ code ở mức cao.
- Khóa riêng hiện nằm trong env của tiến trình cha bao quanh agent ở bước build.
- Token hiện đi vào argv của `git push` và chưa có mask cho token tự mint trong workflow.
- Cả ba job hiện bật cache pnpm dùng chung và job ghi hiện tin artifact từ job verify ở mức nhất quán nội bộ.
- Mọi comment của issue hiện được lắp nguyên văn vào prompt mà không phân loại tác giả.
- Mọi action hiện dùng tag thay đổi được và CLI agent hiện cài theo `latest`.
- Runbook đã có trình tự xoay khóa tay cho cả hai secret dài hạn nhưng chưa có lịch xoay hay diễn tập.

## Phần chờ lượt chạy thật đầu trên GitHub

- Agent có đọc được env của tiến trình cha hoặc chừa được tiến trình nền qua bước ghi hay không.
- Agent tự commit sửa executor có làm job verify hoặc open-pr chạy code đó trên GitHub Actions thật hay không.
- Token trong argv và trong stderr của git và `gh` có bị che trên log thật khi lệnh ghi thất bại hay không.
- Cache của trigger `issues` ghi và khôi phục ở phạm vi nhánh nào và khóa cache thật của pnpm là gì.
- Danh sách endpoint egress tối thiểu cho CLI agent và model provider trong một lượt chạy thành công.
- Full SHA tương ứng từng tag action hiện dùng và phiên bản CLI agent đang chạy thật.
- Lần xoay gần nhất của từng khóa dài hạn và kết quả diễn tập xoay khóa không gián đoạn.
