# Fanplay factory MVP: đường tới bộ quyết định dựng lại

## Destination

Đủ quyết định để bắt tay dựng factory mới mà không còn quyết định nào chặn lại, trong đó mỗi quyết định chỉ thành ADR khi đạt cả ba điều kiện khó đảo ngược, ngạc nhiên nếu thiếu bối cảnh và có đánh đổi thật theo mục lục quyết định, còn lại ghi vào đặc tả của thành phần hoặc chỉ nằm trong answer của ticket.
Hai game mẫu trong kế hoạch v0.5 là kiểm chứng thi hành nằm ngoài map này.

## Notes

- Địa bàn là software factory của Fanplay Studio trong repo này, không phải sản phẩm game đơn lẻ.
- Đã chốt trước map qua grill ngày 2026-12-12: điều kiện hoàn thành MVP và hàng đợi spike ở `factory/versions/v0.5/plan.md`, ADR-001 về blueprint và ADR-002 đã chấp nhận về dựng lại lớp factory.
- Mọi phiên làm việc trên map này nạp thêm domain-modeling, và nạp research, prototype hoặc grilling tùy nhãn của ticket.
- Skill grilling không nạp được trong môi trường này nên phần hỏi đáp với người vận hành đi theo đúng tinh thần của nó, mỗi ticket grilling chỉ được chốt bằng lời của người vận hành.
- Điều phối đích là máy trạng thái tất định trong `tools/factory`, MausBot chỉ làm mặt giao tiếp cho planning và không giữ trạng thái việc.
- Mọi thành phần cũ là nháp, chỉ dùng làm mẫu vật để thử phá, không dùng lại khi chưa có ADR chấp nhận riêng.
- Bộ việc đóng băng chỉ dựng khi một ticket cần số để phân xử lựa chọn thay thế.
- Model từng vai là ứng viên mặc định cho tới khi có tranh luận cụ thể kèm số đo.
- Kết quả của ticket ghi vào `factory/raw/` khi là nghiên cứu, thành ADR trong `factory/decisions/` chỉ khi đạt cả ba điều kiện ở mục lục quyết định, hoặc vào đặc tả của thành phần và answer của ticket khi không đạt ngưỡng, map chỉ giữ một dòng trích yếu và link.
- Mọi ticket ADR còn claimed đều phải kiểm phép thử ba điều kiện ở đầu phiên grill và đóng ở dạng đặc tả khi không đạt ngưỡng thay vì sinh ADR mới bằng mặc định.
- Đóng băng từ ngày 2026-12-13: không sinh ticket ADR mới mặc định, các ticket hợp đồng cài đặt đóng dạng đặc tả theo brief đã có sau một lần duyệt của người vận hành, và trọng tâm chuyển sang thi công khi ba ticket chặn thi công đã chốt.
- Thư mục `.scratch/` là bản đồ làm việc cục bộ, không phải tài liệu chính thức của repo và không đưa vào PR game.

## Decisions so far

- [readiness-check](issues/14-readiness-check.md): ngưỡng cứng phần lớn khớp chứng nhận chính thức, `initial-bundle` sai phương pháp đo và ba chỗ gồm SDK `v0`, cấm thuộc tính thẻ SDK và allowlist cùng `--strict` chưa có căn cứ ngoài trực tiếp, điểm còn tranh phân xử bằng Test Suite và Portal thật.
- [Checklist nghiệm thu và truy vết](issues/01-acceptance-checklist-traceability.md): ACCEPTANCE.md riêng do Chief soạn và người duyệt cùng BRIEF, khóa như contract, sửa phải mở lại gate, truy vết bằng mã AC trong test với assertion quan sát được và bằng chứng MANUAL cho Reviewer đối chiếu.
- [Verify, distHash và dựng sạch](issues/02-verify-disthash-pristine.md): cổng bắt năm đường sửa đổi tình cờ và fast mode nhưng lọt report tự ghi với hash tính lại, commit giả không đối chiếu HEAD, và sửa đầu vào ngoài thư mục game.
- [Đo phút người, lỗi lọt và chi phí](issues/03-measure-human-minutes-defects-cost.md): timestamp GitHub cộng dòng phút khai ngay tại lúc đóng gate, lỗi lọt ba mức máy đọc được trong incidents.md đếm theo cổng phát hiện, chi phí chuẩn hóa usage ghi bền trên PR và tách USD token với USD Actions theo job.
- [Intake và chia issue](issues/09-intake-issue-decomposition.md): thước cỡ là lát dọc một mục tiêu với hợp đồng kiểm đóng băng và số dòng chỉ là cảnh báo mềm, issue thiếu một mục trong checklist độ rõ thì trả về planning không giao headless.
- [Model và harness từng vai](issues/10-models-harnesses-by-role.md): giữ ứng viên mặc định cả ba vai, Builder thiếu costUsd từ engine và executor bỏ trường lỗi, Codex phải tự áp trần ngoài, bốn tranh luận đổi model cần bộ việc đóng băng để phân xử.
- [Contract E2E và monkey](issues/12-e2e-contract-monkey.md): archive chưa ghi nhận lần bắt lỗi thật nào trên game thật của cả hai, 6 lỗi sản phẩm lọt CI xanh do Reviewer bắt, cơ chế mới chỉ được chứng minh trên fixture tổng hợp.
- [pr-policy và luật trong code](issues/15-pr-policy-hard-rules.md): 14 PR thật chỉ có một lần bắt đúng ở luật thân PR và không có báo sai nào ghi nhận, các luật từ 2026-12-09 chưa có dữ liệu thật, trùng lặp bỏ được là bản phản hồi sớm trong ci.yml.
- [Điều phối blueprint và vòng đời runner](issues/04-blueprint-coordination-runner-lifecycle.md): lệch ở nhánh di động so với SHA đã ghim, checkpoint với đầu ra khi hủy, và definition nạp lại theo job, chốt ép đủ mười ba bất biến và manifest bền thành comment máy đọc được trên issue.
- [Gate người và trạng thái chờ](issues/05-human-gates-waiting-states.md): gate chốt bằng comment có cấu trúc gắn gate name và SHA trên issue, run kết thúc parked rồi sự kiện GitHub khởi động lại đúng stage theo manifest, chờ vô hạn có nhắc quá hạn và không tính vào phút chạm.
- [Vai và tách nhiệm vụ](issues/06-worker-roles-separation.md): giữ đủ ba vai theo stage, Reviewer khác họ model trong ngữ cảnh sạch chỉ nhận PR và bằng chứng, cả ba vai tạm thời cho tới khi bộ lỗi đóng băng phân xử từng vai.
- [Credential, quyền và mạng](issues/07-credentials-permissions-network.md): env của agent đã sạch token nhưng agent tự commit vào executor hoặc workflow trước capture vẫn chạm được quyền ghi repo ở các job sau có khóa riêng, cộng cache, artifact, prompt injection và mạng ra.
- [Session và ngữ cảnh](issues/08-session-context-model.md): giữ gọi một lần cho MVP vì sessionId bị bỏ và trần chỉ một vòng sửa, mất mát lớn nằm ở bộ nén tóm tắt verify cắt Received và vị trí file, thí nghiệm nối session thật cần 12 lượt gọi tối thiểu.
- [MausBot và VPS cho planning-only](issues/11-mausbot-vps-planning-only.md): hàng rào giao việc cứng thật chỉ có deny hai MCP tool và tick không gửi build cho Chief, cấm mention còn là lời nhắc, cấu hình sống trên VPS chưa được xác minh trong repo.
- [game-shell và gói e2e](issues/16-game-shell-e2e-packages.md): template đứng một mình không tái lập được vì thiếu lockfile và workspace nhưng chạy đạt khi khôi phục ngữ cảnh tối thiểu, fake SDK che mất từ chối async, giới hạn save và pause ngắn của SDK thật.
- [Đóng gói và nộp Portal](issues/17-package-portal-submission.md): đóng gói khóa đúng distHash đã verify nhưng không tự kiểm entry, tên file và dung lượng, cổng cuối gồm Private Preview theo lời mời, onboard kênh, IARC và trần 10 game chờ review.
- [playables-kit](issues/13-playables-kit.md): lõi vòng đời, lưu và ngôn ngữ phủ đúng yêu cầu cứng nhưng một bề mặt dài gồm ads và nhiều getter không ai gọi, phần thiếu nằm ở bảo đảm xuyên tầng tại bridge và scene của game.
- [CLI factory còn lại](issues/18-factory-cli-remaining.md): bỏ vai điều phối chat của tick khi blueprint chứng minh trọn vòng, next chỉ còn tra cứu chỉ đọc rồi bỏ, report giữ và đổi hợp đồng sang blueprint cộng GitHub, export-log thu hẹp thành lưu trữ.
- [Máy kiểm vòng R&D và tài liệu factory](issues/19-rd-loop-doc-machinery.md): slim máy kiểm về lõi link, anchor, tên lệnh và mã tồn tại, hạ luật hình thức chưa bắt lỗi thật xuống khuyến cáo, AGENTS.md là nguồn luật duy nhất các bề mặt khác chỉ trỏ tới kèm bước đồng bộ DB MausBot.
- [Chốt ADR cho readiness-check](issues/21-adr-readiness-check.md): thành ADR-003 đã chấp nhận, bỏ proxy initial-bundle đo byte tới gameReady, tách mức Portal khỏi factory, chỉ nhận SDK v1 không slash, font tự host và link kênh tách warning acknowledge.
- [Chốt ADR cho verify và dựng sạch](issues/22-adr-verify-pristine-build.md): thành ADR-004 đã chấp nhận, cổng cục bộ chỉ chống sửa đổi tình cờ, server trên head SHA là bằng chứng cứng duy nhất, cấm report bẩn cho ship và tám kịch bản tấn công thành test hồi quy bền.
- [Luật mặc định cho code game](issues/20-game-code-default-rules.md): trần 250 dòng và cơ chế tăng SAVE_VERSION là tự đặt không có cổng quên version, tên file và cấm gọi ngoài khớp MUST chứng nhận, eval và Worker cứng hơn quyền từ chối tùy quyết định của YouTube.
- [Chốt ADR cho pr-policy và luật trong code](issues/25-adr-pr-policy.md): đóng dạng đặc tả theo brief, giữ nhóm khóa và chống yếu test, bỏ bản sớm trong check job có điều kiện ruleset thật, gộp quét spec trùng lặp.
- [Chốt ADR cho vai và tách nhiệm vụ](issues/28-adr-worker-roles.md): đóng dạng đặc tả worker theo brief, ba vai giữ nguyên như ticket vai đã chốt với Reviewer ngữ cảnh sạch và benchmark là cổng duy nhất để gộp hay bỏ vai.
- [Chốt ADR cho session và ngữ cảnh](issues/30-adr-session-context.md): đóng dạng đặc tả cài đặt, giữ gọi một lần cho MVP với điều kiện kích hoạt đo nối session và nới bộ lọc nén giữ Received, locator, vị trí file.
- [Chốt ADR hạ tầng MausBot planning-only](issues/31-adr-mausbot-planning-infra.md): đóng dạng quyết định vận hành, host cục bộ mặc định với VPS nhỏ có điều kiện, tắt timer và gỡ hai bot khỏi group planning, kiểm chứng sống chưa làm trên máy thật.
- [Chốt ADR cho game-shell và gói e2e](issues/32-adr-game-shell-e2e.md): đóng dạng đặc tả đóng gói, template chỉ tái lập trong workspace với lockfile gốc duy nhất, fake SDK bổ sung tiêm lỗi async, giới hạn save và ca pause không resume ngay đợt đầu.
- [Chốt ADR cho đóng gói và nộp Portal](issues/33-adr-package-portal.md): đóng dạng đặc tả đóng gói và checklist tay, package tự kiểm lại trên dist sẽ đóng, entry chuẩn index.html ở gốc ZIP, bằng chứng nộp là Portal tiếp nhận đúng ZIP đã khóa.
- [Chốt ADR cho intake và chia issue](issues/34-adr-intake-decomposition.md): đóng dạng đặc tả intake, thêm ba cột điều kiện đại diện, kết quả quan sát được và bất biến vào BRIEF, checklist độ rõ chia máy, Chief, Reviewer và người theo lớp.
- [Chốt ADR cho playables-kit](issues/35-adr-playables-kit.md): đóng dạng đặc tả bề mặt API, giữ lõi vòng đời lưu pause ngôn ngữ điểm số, xóa bề mặt ads và getter thừa khỏi công khai, sửa flush pause serialize hiện tại và fallback ngôn ngữ ép en.
- [Chốt ADR cho CLI factory còn lại](issues/36-adr-factory-cli.md): đóng dạng đặc tả CLI, tick chỉ bỏ vai điều phối khi blueprint chứng minh trọn vòng MVP, next chỉ đọc rồi bỏ, report đổi đầu vào sang blueprint cộng GitHub.
- [Chốt ADR cho máy kiểm vòng R&D và nguồn luật duy nhất](issues/37-adr-rd-loop-doc-machinery.md): đóng dạng đặc tả máy kiểm, giữ cứng lõi link anchor lệnh lạ và mã tồn tại, hạ luật hình thức xuống khuyến cáo, AGENTS.md là nguồn duy nhất kèm bước đồng bộ DB MausBot.
- [Chốt ADR cho model và harness từng vai](issues/23-adr-models-harnesses.md): phần cấm benchmark hãng thành ADR-007 đã chấp nhận sau khi ADR-005 bị xóa theo rà soát ngưỡng, hợp đồng cài đặt chuyển xuống tài liệu hợp đồng của tools/factory, ứng viên mặc định giữ nguyên cho tới benchmark thắng.
- [Chốt ADR cho contract E2E và monkey](issues/24-adr-contract-monkey.md): thành ADR-006 đã chấp nhận, giữ contract và monkey bắt buộc ở lượt full và CI như một giữ có điều kiện với bằng chứng lượt đầu gồm ma trận tiêm lỗi, đa seed và bảng lỗi lọt CI xanh.

## Not yet specified

- Tiêu chí cụ thể theo từng thể loại game, chỉ tách được sau khi ticket Intake và chia issue chốt cách chia việc của từng game.
- Bộ việc đóng băng cụ thể gồm việc nào và chấm đạt ra sao, chỉ tách được khi ticket về model hoặc điều phối phát sinh tranh luận cần số.
- Cơ chế nhắc và leo thang khi gate chờ người quá hạn, chỉ tách được sau ticket về gate người.
- Hình dạng template game sau rà soát nếu ticket về game-shell bác bỏ bản cũ, chỉ tách được sau ticket đó.
- Lớp scorer bằng LLM cho từng stage nếu ticket về đo lường và ticket về vai cho thấy cổng tất định không phủ được chất lượng cần chấm.
- Kế hoạch chuyển host của MausBot nếu ticket hạ tầng bác bỏ VPS hiện tại.
- Ngữ nghĩa GitHub Actions thật khi hủy lượt, từ chối match-head-commit và trả đầu ra chưa khai, chỉ kiểm chứng được bằng một lượt chạy thử sau khi workflow được commit lên nhánh mặc định.

## Out of scope

- Gỡ hẳn MausBot và VPS khỏi planning, vì ADR-002 đã giữ MausBot làm mặt giao tiếp cho planning.
- Thi hành hai game mẫu và nộp Portal, thuộc bước dựng và đo sau khi đường tới đích đã rõ.
- Game của creator với asset và tiến độ do creator quyết định.
- Tự động nộp Portal và tự động gộp vào `main`, các quyết định không đảo ngược vẫn chờ người.
- Đánh giá mức hay để bán hàng của game, vượt ngưỡng chơi được và hiểu cách chơi của MVP.
- Điều phối bằng foreman là LLM đọc transition văn xuôi theo mẫu Warp, đã bị ADR-001 và ADR-002 thu hẹp thành điều phối tất định.
- Tự áp dụng thay đổi factory không qua người duyệt, kể cả dạng self-improvement tự sửa definition.
