# Brief chuẩn bị ADR hạ tầng MausBot planning-only

Ngày: 2026-12-12. Trạng thái: hồ sơ chuẩn bị cho lượt grill ticket 31, chưa chốt quyết định thay người vận hành, chưa tạo ADR và chưa kiểm chứng cấu hình sống trên VPS thật.

Câu hỏi: Host planning ở máy vận hành cục bộ hay VPS nhỏ và điều kiện chuyển đổi là gì, tắt timer fanplay-tick và gỡ Builder cùng Reviewer khỏi group planning bằng bước nào, deny đầy đủ MCP tool giao việc còn lại ngoài close_thread và coordinate_bots ra sao, thu hẹp shell và credential của Chief bằng cơ chế MausBot nào nếu có tài liệu, sửa factory next còn in chỉ dẫn cũ thế nào, kiểm chứng trực tiếp cấu hình sống trên VPS không lộ credential bằng cách nào, và mốc đo nào đủ để chốt host tối thiểu?
Quyết định mở khóa: một ADR riêng cho hạ tầng MausBot planning-only theo [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) phần hệ quả rằng mỗi thành phần trên đường MVP cần ADR riêng sau spike, và ADR-002 đã thu hẹp chat thành không giữ trạng thái việc và không giao việc build hay review.
Hạn giờ: 2 giờ.
Điều kiện dừng: người vận hành chốt từng câu hỏi dưới đây thành quyết định kèm bằng chứng đã thu trên máy thật hoặc rủi ro chấp nhận tạm thời có ghi rõ, và không quyết định cứng nào được chốt khi thiếu bằng chứng phân xử bắt buộc.

## Phạm vi lượt này

- Brief này chỉ tổng hợp hiện trạng trong repo và kiểm kê đã có để chuẩn bị hồ sơ grill.
- Brief này không tự chốt thay người vận hành, không tạo ADR, không đăng nhập VPS thật và không sửa cấu hình sống.
- Mọi đề xuất dưới đây là phương án để người vận hành chấp nhận, bác bỏ hoặc đổi trong lượt grill.
- Phần chưa kiểm chứng trên máy thật ở từng câu hỏi là việc phải làm trước khi ADR được ghi thành quyết định cứng.

## Căn cứ đã đọc

- Ticket gốc được đọc ở `.scratch/fanplay-factory-mvp/issues/31-adr-mausbot-planning-infra.md:1`.
- Kiểm kê planning-only được đọc ở `factory/raw/mausbot-planning-only-audit.md:1`.
- Runbook dựng đội bot được đọc ở `factory/runbooks/mausbot-setup.md:1`.
- Tài liệu VPS và setup script được đọc ở `deploy/vps/README.md:1` và `deploy/vps/setup.sh:1`.
- Charter của Chief được đọc ở `bots/chief.md:1`.
- Quyết định nền được đọc ở `factory/decisions/adr-002-rebuild-factory-for-mvp.md:6`.

## Q1 - Host planning ở máy vận hành cục bộ hay VPS nhỏ và điều kiện chuyển đổi là gì?

- Hiện trạng: cấu hình full factory hiện hành đòi VPS Ubuntu 24.04 tối thiểu 2 vCPU, 8 GB RAM, 20 GB đĩa trở lên và có IP công khai tại `deploy/vps/README.md:10`.
- Hiện trạng: cấu hình đã kiểm chứng cho full factory là AWS Lightsail Ubuntu 24.04 với 2 vCPU, 8 GB RAM cộng 4 GB swap và 160 GB SSD tại `deploy/vps/README.md:6`.
- Hiện trạng: runbook ghi hướng dẫn dựng đội bot dùng được cho cả máy cá nhân chạy thử và VPS tại `factory/runbooks/mausbot-setup.md:3`.
- Hiện trạng: charter hiện tại còn giao cho Chief vai SHIP_GAME và ESCALATE_HUMAN ngoài lập BRIEF và chia issue tại `bots/chief.md:3`.
- Bằng chứng kiểm kê đã có: kiểm kê kết luận đường ngắn nhất là chạy Chief planning cục bộ trên máy vận hành khi người duyệt BRIEF đang trao đổi trực tiếp tại `factory/raw/mausbot-planning-only-audit.md:114`.
- Bằng chứng kiểm kê đã có: kiểm kê ghi rủi ro máy cá nhân là người tắt máy khiến lượt bot bị cắt giữa chừng tại `factory/raw/mausbot-planning-only-audit.md:100`.
- Bằng chứng kiểm kê đã có: kiểm kê ghi mentor chỉ vào được chat khi MausBot đang chạy và tunnel từ xa đang hoạt động trên máy chủ đó tại `factory/raw/mausbot-planning-only-audit.md:101`.
- Đề xuất của brief: mặc định host planning là máy vận hành cục bộ trong giai đoạn lập và duyệt BRIEF vì blueprint trên GitHub Actions giữ vai trò điều phối build và review.
- Đề xuất của brief: chỉ giữ VPS nhỏ khi người vận hành cần mentor vào mặt planning lúc máy vận hành tắt hoặc cần mặt planning sẵn sàng ngoài giờ làm việc của người vận hành.
- Đề xuất của brief: điều kiện chuyển từ cục bộ sang VPS nhỏ là nhu cầu sẵn sàng ngoài giờ được người vận hành xác nhận trước, kèm mốc đo đạt ở Q7.
- Đề xuất của brief: điều kiện chuyển từ VPS nhỏ về cục bộ là không còn nhu cầu mentor truy cập lúc máy vận hành tắt và số đo cho thấy chi phí vận hành VPS không còn tương xứng.
- Đề xuất của brief: ADR phải ghi rõ một trong hai lựa chọn host này là mặc định và ghi điều kiện kích hoạt lựa chọn còn lại, thay vì giữ VPS 8 GB mặc định theo quán tính full factory.
- Chưa kiểm chứng trên máy thật: lượt này chưa đo CPU, RAM hay độ trễ chat của Chief planning-only trên máy vận hành và trên VPS nhỏ.
- Chưa kiểm chứng trên máy thật: repo không có dữ liệu để khẳng định gói nhỏ hơn mốc MausBot tối thiểu đã ghi là đủ cho MausBot 0.1.195 cộng Claude Code tại `factory/raw/mausbot-planning-only-audit.md:110`.
- Chưa kiểm chứng trên máy thật: giá và dung lượng gói VPS nhỏ hiện tại chưa có trong repo nên chưa chốt được chi phí của lựa chọn VPS nhỏ.

## Q2 - Tắt timer fanplay-tick và gỡ Builder cùng Reviewer khỏi group planning bằng bước cấu hình nào?

- Hiện trạng: setup script chép bốn unit fanplay-tick vào thư mục systemd của VPS tại `deploy/vps/setup.sh:197`.
- Hiện trạng: timer toàn cục fanplay-tick đặt nhịp OnUnitActiveSec 60 giây tại `deploy/vps/fanplay-tick.timer:6`.
- Hiện trạng: service fanplay-tick chạy tick với cờ --all tại `deploy/vps/fanplay-tick.service:24`.
- Hiện trạng: tài liệu VPS hướng dẫn bật timer bằng lệnh enable --now fanplay-tick.timer tại `deploy/vps/README.md:149`.
- Hiện trạng: runbook mô tả group Factory gồm Chief, Builder và Reviewer với Chief làm Chief of Staff tại `factory/runbooks/mausbot-setup.md:63`.
- Hiện trạng: bảng đội bot ghi cả ba bot trên cùng một đội hình tại `factory/runbooks/mausbot-setup.md:51`.
- Bằng chứng kiểm kê đã có: kiểm kê yêu cầu tắt timer fanplay-tick trên host planning để host này không còn giao BUILD_ISSUE, FIX_PR, FIX_CI, FIX_REVIEW, REVIEW_PR hay DIAGNOSE tại `factory/raw/mausbot-planning-only-audit.md:59`.
- Bằng chứng kiểm kê đã có: kiểm kê yêu cầu chỉ giữ bot Chief trên host planning và gỡ Builder cùng Reviewer khỏi group Factory của host đó tại `factory/raw/mausbot-planning-only-audit.md:60`.
- Đề xuất của brief: tắt cả timer toàn cục và timer theo từng game bằng disable --now cho fanplay-tick.timer và mọi fanplay-tick@.timer đang bật trên host planning.
- Đề xuất của brief: giữ nguyên file unit đã cài trên đĩa để rollback được bằng enable --now khi người vận hành quyết định quay lại full factory.
- Đề xuất của brief: gỡ Builder và Reviewer khỏi thành viên group planning, và ADR phải chốt rõ gỡ khỏi group là đủ hay phải xóa luôn định nghĩa hai bot khỏi host planning.
- Đề xuất của brief: sau khi tắt timer và gỡ thành viên, kiểm lại bằng list-timers trống và nhật ký tick không còn nhịp mới trong một khoảng quan sát do người vận hành chốt.
- Chưa kiểm chứng trên máy thật: repo chưa ghi đường API hay lệnh team apply nào để gỡ thành viên khỏi group, nên bước gỡ Builder và Reviewer hiện chỉ có ở mức thao tác nhóm chat trong runbook.
- Chưa kiểm chứng trên máy thật: lượt này chưa xác minh trên VPS thật rằng tắt timer xong thì không còn tiến trình tick nào chạy nền hay còn timer theo game sót lại.
- Chưa kiểm chứng trên máy thật: lượt này chưa xác minh resolver của MausBot ngừng phân giải mention tới Builder và Reviewer sau khi hai bot bị gỡ khỏi group planning.

```sh
sudo systemctl disable --now fanplay-tick.timer
sudo systemctl disable --now 'fanplay-tick@*.timer'
systemctl list-timers 'fanplay-tick*'
journalctl -u 'fanplay-tick*' -n 20 --no-pager
```

## Q3 - Deny đầy đủ MCP tool giao việc còn lại ngoài close_thread và coordinate_bots ra sao?

- Hiện trạng: runbook chỉ khóa cứng hai tool mcp:agents:close_thread và mcp:agents:coordinate_bots cho cả ba bot tại `factory/runbooks/mausbot-setup.md:59`.
- Hiện trạng: tài liệu VPS hướng dẫn PATCH toolScope.deny với đúng hai tool đó qua loopback API tại `deploy/vps/README.md:119`.
- Hiện trạng: setup script chỉ in nhắc khóa toolScope.deny cho close_thread và coordinate_bots ở bước cuối mà không tự áp cấu hình tại `deploy/vps/setup.sh:225`.
- Hiện trạng: spike ghi nhận cả ba driver đều hỗ trợ chặn công cụ MCP ở tầng máy chủ qua toolScope.deny tại `factory/archive/versions/v0.3/spike-mausbot.md:202`.
- Bằng chứng kiểm kê đã có: kiểm kê ghi lượt rà soát không tìm thấy cấu hình deny cho mention bằng chữ, lệnh shell, lệnh gh, lệnh git, ghi file hoặc HTTP POST tới group từ shell của Chief tại `factory/raw/mausbot-planning-only-audit.md:50`.
- Bằng chứng kiểm kê đã có: kiểm kê khuyến nghị rà danh mục MCP tool thật của Chief trên VPS trước khi bổ sung deny cho mọi tool gửi tin hay giao việc còn lại tại `factory/raw/mausbot-planning-only-audit.md:61`.
- Đề xuất của brief: ADR chỉ chốt danh sách deny sau khi có danh mục MCP tool thật của Chief trên bản MausBot đang chạy, gồm tên chính xác từng tool trong namespace agents và các namespace gửi tin hay quản trị bot khác nếu có.
- Đề xuất của brief: nguyên tắc deny là chặn mọi MCP tool có thể gửi tin cho bot khác, giao việc, đóng luồng, ngắt lượt của bot khác hoặc quản trị thành viên group, và chỉ giữ lại tool nào mà một lượt BRIEF thật chứng minh là bắt buộc.
- Đề xuất của brief: giữ nguyên deny cho close_thread và coordinate_bots như nền hiện có, rồi bổ sung các tool cùng nhóm đã liệt kê trên VPS thật vào cùng một toolScope.deny cho riêng Chief trên host planning.
- Đề xuất của brief: ADR phải ghi rõ deny MCP chỉ chặn đường tool chứ không chặn mention bằng chữ hay shell, nên Q3 phải đi cùng Q2 và Q4 thay vì đứng một mình.
- Chưa kiểm chứng trên máy thật: danh mục MCP tool đầy đủ của Chief trên VPS thật chưa được đọc trong lượt này.
- Chưa kiểm chứng trên máy thật: cú pháp deny có hỗ trợ tiền tố dạng mcp:agents:* hay không chưa có bằng chứng trong repo.
- Chưa kiểm chứng trên máy thật: lượt này chưa thử gọi từng tool sau khi deny để xác minh máy chủ từ chối thật chứ không chỉ ghi cấu hình.

## Q4 - Thu hẹp shell và credential của Chief bằng cơ chế MausBot nào nếu có tài liệu?

- Hiện trạng: tài liệu VPS ghi computer off chỉ tắt điều khiển màn hình desktop và bot vẫn chạy đầy đủ shell cùng file trong worktree tại `deploy/vps/README.md:111`.
- Hiện trạng: tài liệu VPS ghi approval full cho cả ba bot tại `deploy/vps/README.md:112`.
- Hiện trạng: runbook ghi computer off và approval full là thiết lập bắt buộc cho cả ba bot tại `factory/runbooks/mausbot-setup.md:57`.
- Hiện trạng: runbook ghi Chief và Builder dùng chung tài khoản GitHub parkhip-bot quyền Write tại `factory/runbooks/mausbot-setup.md:14`.
- Hiện trạng: charter của Chief cũng ghi tài khoản GitHub là parkhip-bot quyền Write không Admin tại `bots/chief.md:7`.
- Hiện trạng: setup script tạo cả ba worktree chief, builder và review dưới cùng user factory tại `deploy/vps/setup.sh:93`.
- Hiện trạng: setup script chỉ tách credential gh cho Reviewer bằng wrapper theo thư mục worktree tại `deploy/vps/setup.sh:112`.
- Bằng chứng kiểm kê đã có: kiểm kê ghi repo không có dữ liệu về cơ chế MausBot để tắt shell riêng cho từng bot, để allowlist lệnh shell hay để chặn mention bằng chữ tại `factory/raw/mausbot-planning-only-audit.md:122`.
- Bằng chứng kiểm kê đã có: kiểm kê ghi Chief vẫn chạy với shell và file đầy đủ nên charter một mình không ngăn được lệnh git, gh, pnpm hay curl tại `factory/raw/mausbot-planning-only-audit.md:76`.
- Bằng chứng kiểm kê đã có: kiểm kê ghi cả ba worktree đều thuộc user factory nên tách worktree hiện là quy ước thao tác hơn là ranh giới quyền hệ điều hành tại `factory/raw/mausbot-planning-only-audit.md:78`.
- Đề xuất của brief: ADR không được ghi là shell của Chief đã bị thu hẹp bằng MausBot khi chưa có spike trên máy thật chứng minh cơ chế tắt shell theo từng bot hoặc allowlist lệnh theo từng bot.
- Đề xuất của brief: thứ tự phương án để người vận hành chốt là spike cơ chế MausBot nếu tài liệu chính thức của bản đang chạy có mục đó, rồi mới xét tách user Linux và credential GitHub riêng cho Chief theo mẫu tách gh của Reviewer tại `deploy/vps/setup.sh:112`.
- Đề xuất của brief: credential của Chief nếu được tách phải ghi rõ quyền tối thiểu còn cần cho lập BRIEF, tạo nhánh game, push BRIEF và tạo issue, và ghi rõ phần quyền nào bị bỏ khỏi credential planning.
- Đề xuất của brief: nếu không tách được shell hay credential ở mức kỹ thuật, ADR phải ghi rõ rủi ro còn lại là Chief có shell đầy đủ và charter chỉ là lời nhắc, kèm bù trừ là gỡ bot khỏi group ở Q2 và deny MCP ở Q3.
- Chưa kiểm chứng trên máy thật: tài liệu chính thức của MausBot 0.1.195 về tắt shell theo từng bot hay allowlist lệnh chưa được đối chiếu trong lượt này.
- Chưa kiểm chứng trên máy thật: mức quyền GitHub tối thiểu để Chief tạo nhánh, push BRIEF và tạo issue mà không push code game chưa có bằng chứng trong repo.
- Chưa kiểm chứng trên máy thật: hành vi HTTP loopback xuất phát từ bot shell khi botShell bằng true chưa có dữ liệu, vì bằng chứng spike hiện có là tiến trình dưới user dịch vụ với botShell bằng false tại `factory/raw/mausbot-planning-only-audit.md:81`.

## Q5 - Sửa factory next còn in chỉ dẫn giao việc cũ thế nào?

- Hiện trạng: mã next-dispatch sinh đối tượng dispatch coordinate_bots cho bước của đồng đội tại `tools/factory/src/next-dispatch.ts:80`.
- Hiện trạng: formatNextOutput nối khối dispatch vào đầu ra đọc tiến độ tại `tools/factory/src/next-dispatch.ts:90`.
- Hiện trạng: đầu ra in dòng Giao việc gọi coordinate_bots kèm JSON tham số tại `tools/factory/src/next-dispatch.ts:98`.
- Hiện trạng: test hiện tại khẳng định đầu ra append dòng coordinate_bots sau khối group tại `tools/factory/src/next-dispatch.test.ts:108`.
- Hiện trạng: Chief được hướng dẫn đọc tiến độ bằng factory next khi người chủ động hỏi tại `bots/chief.md:22`.
- Bằng chứng kiểm kê đã có: kiểm kê ghi đầu ra của factory next vẫn sinh chỉ dẫn giao việc và chỉ bị chặn ở tầng toolScope tại `factory/raw/mausbot-planning-only-audit.md:48`.
- Bằng chứng kiểm kê đã có: kiểm kê khuyến nghị sửa mã factory next để đầu ra đọc tiến độ không còn in chỉ dẫn gọi coordinate_bots cho Builder hay Reviewer tại `factory/raw/mausbot-planning-only-audit.md:64`.
- Đề xuất của brief: bỏ khối dispatch khỏi đầu ra văn bản mặc định của factory next để lượt đọc tiến độ chỉ còn Action, khối bàn giao và link GitHub liên quan.
- Đề xuất của brief: giữ dữ liệu quyết định dạng cấu trúc cho công cụ đọc máy nếu cần, nhưng không in chỉ dẫn gọi coordinate_bots trong đầu ra mà Chief hay người đọc trong chat.
- Đề xuất của brief: cập nhật test tương ứng trong next-dispatch.test.ts để khẳng định đầu ra mặc định không chứa coordinate_bots cho mọi Action của đồng đội, thay vì khẳng định đầu ra chứa dòng giao việc như hiện tại tại `tools/factory/src/next-dispatch.test.ts:112`.
- Chưa kiểm chứng trên máy thật: lượt này chưa rà hết nơi tiêu thụ đầu ra văn bản của factory next ngoài test và charter.
- Chưa kiểm chứng trên máy thật: chưa xác minh trên VPS thật bản factory next đang chạy có khớp mã trong repo hay đã lệch khỏi HEAD của nhánh được chốt.

## Q6 - Kiểm chứng trực tiếp cấu hình sống trên VPS không lộ credential bằng cách nào?

- Hiện trạng: tài liệu VPS hướng dẫn đọc danh sách bot qua GET loopback /api/bots để lấy id trước khi PATCH tại `deploy/vps/README.md:123`.
- Hiện trạng: tài liệu VPS hướng dẫn PATCH toolScope.deny qua cùng loopback API đó tại `deploy/vps/README.md:128`.
- Hiện trạng: runbook ghi team apply nạp thẳng charter từ đĩa hoặc dán tay qua Bot settings vì MausBot lưu bản sao charter trong DB tại `factory/runbooks/mausbot-setup.md:47`.
- Hiện trạng: tài liệu VPS có lệnh kiểm tra nhanh openmausbot doctor tại `deploy/vps/README.md:92`.
- Hiện trạng: tài liệu VPS có lệnh kiểm danh tính GitHub bằng gh api user chỉ in login tại `deploy/vps/README.md:165`.
- Bằng chứng kiểm kê đã có: kiểm kê ghi repo không chứa export cấu hình bot sống của MausBot và không có test nào khẳng định toolScope.deny của Chief trên VPS thật đang bật tại `factory/raw/mausbot-planning-only-audit.md:52`.
- Bằng chứng kiểm kê đã có: kiểm kê ghi lượt này không đăng nhập VPS thật nên chưa xác minh toolScope.deny, danh mục MCP tool, quyền shell thật và hành vi HTTP loopback tại `factory/raw/mausbot-planning-only-audit.md:120`.
- Đề xuất của brief: lượt kiểm chứng sống chỉ dùng đường đọc GET và lệnh trạng thái, không dùng PATCH, không gọi tick thật và không chạy lệnh ghi nào trên VPS.
- Đề xuất của brief: mọi đầu ra thô phải được lọc ngay tại chỗ chỉ giữ trường id, tên bot, engine, model, thư mục làm việc, toolScope, phiên bản MausBot và trạng thái timer, và bỏ mọi trường token, khóa, mật khẩu, header xác thực và biến môi trường trước khi lưu hay dán vào ticket.
- Đề xuất của brief: bằng chứng được chấp nhận cho ADR là bản chụp đã lọc credential gồm danh sách bot và toolScope của Chief, trạng thái timer fanplay-tick, thành viên group planning, login GitHub của từng worktree in bằng jq .login, và kết quả doctor đã lọc.
- Đề xuất của brief: ADR phải trích bản chụp đã lọc kèm ngày giờ đọc và phiên bản MausBot, và ghi rõ file cấu hình thô chứa credential không được đưa vào repo hay ticket.
- Chưa kiểm chứng trên máy thật: hình dạng phản hồi GET /api/bots trên bản đang chạy chưa được đọc nên chưa biết trường nào có thể chứa dữ liệu nhạy cảm ngoài các trường đã nêu.
- Chưa kiểm chứng trên máy thật: đường đọc thành viên group bằng API chưa có trong repo nên có thể phải dùng xuất dữ liệu từ giao diện với cùng một lần lọc credential.
- Chưa kiểm chứng trên máy thật: chưa xác minh doctor và status trên máy thật có in sẵn đường dẫn hay khóa nào cần cắt trước khi lưu bằng chứng hay không.

```sh
sudo -iu factory bash -lc 'curl -fsS http://127.0.0.1:8799/api/bots?messages=0'
sudo -iu factory openmausbot doctor
systemctl is-enabled fanplay-tick.timer
systemctl list-timers fanplay-tick*
sudo -iu factory bash -lc 'cd /srv/fanplay/worktrees/chief && gh api user --jq .login'
```

## Q7 - Mốc đo nào đủ để chốt host tối thiểu cho planning-only?

- Hiện trạng: mốc full factory tối thiểu là 2 vCPU, 8 GB RAM và 20 GB đĩa tại `deploy/vps/README.md:10`.
- Hiện trạng: mốc đã kiểm chứng full factory là 2 vCPU, 8 GB RAM cộng 4 GB swap và 160 GB SSD tại `deploy/vps/README.md:6`.
- Bằng chứng kiểm kê đã có: kiểm kê ghi mốc MausBot tối thiểu duy nhất trong repo là 2 vCPU, 4 GB RAM và 20 GB đĩa cho riêng MausBot tại `factory/raw/mausbot-planning-only-audit.md:89`.
- Bằng chứng kiểm kê đã có: kiểm kê ghi mốc 4 GB đó là ghi chú kế hoạch cũ và không phải số đo của Chief planning-only trên MausBot 0.1.195 tại `factory/raw/mausbot-planning-only-audit.md:90`.
- Bằng chứng kiểm kê đã có: kiểm kê ghi repo không có dữ liệu đo CPU hay RAM cho MausBot chỉ chạy Chief planning và không có dữ liệu cho gói 1 vCPU hay 2 GB RAM tại `factory/raw/mausbot-planning-only-audit.md:91`.
- Bằng chứng kiểm kê đã có: kiểm kê ghi giá VPS duy nhất trong repo là gói Lightsail 2 vCPU và 8 GB ở mức 44 USD mỗi tháng tại `factory/raw/mausbot-planning-only-audit.md:92`.
- Đề xuất của brief: ứng viên host tối thiểu đầu tiên để spike là 2 vCPU, 4 GB RAM và 20 GB đĩa cho MausBot riêng theo mốc đã ghi trong repo, và không hạ xuống dưới mốc này trước khi có số đo thật.
- Đề xuất của brief: spike phải chạy một chu trình planning thật gồm Chief tạo một BRIEF, chờ duyệt và chia issue, trên host ứng viên không cài Chromium, không cài Caddy preview và không dựng hai worktree build cùng review.
- Đề xuất của brief: số đo bắt buộc gồm RAM đỉnh và RAM nền của tiến trình MausBot cộng tiến trình agent, CPU đỉnh trong một lượt BRIEF, độ trễ trả lời chat, số lần OOM hay swap liên tục, và hành vi tự khởi động lại sau reboot bằng systemd.
- Đề xuất của brief: ngưỡng đạt phải do người vận hành chốt bằng số trước spike, tối thiểu gồm không OOM, lượt BRIEF hoàn tất không bị cắt giữa chừng và độ trễ chat nằm trong khoảng chấp nhận được khi trao đổi trực tiếp.
- Đề xuất của brief: chỉ sau khi ứng viên 2 vCPU và 4 GB đạt mới mở spike gói nhỏ hơn như 1 vCPU hay 2 GB RAM, và ADR ghi rõ gói nhỏ hơn đó là đã đo đạt hay mới là ứng viên chưa đo.
- Đề xuất của brief: nếu Q1 chọn máy vận hành cục bộ thì Q7 chuyển thành mốc đo trên chính máy đó, gồm RAM nền khi MausBot chạy và chi phí gián đoạn khi máy tắt, thay vì mốc gói VPS.
- Chưa kiểm chứng trên máy thật: mọi số đo CPU, RAM, độ trễ và OOM cho Chief planning-only đều chưa có trong lượt này.
- Chưa kiểm chứng trên máy thật: chưa có giá hiện tại cho gói VPS nhỏ hơn cấu hình full factory hiện hành.
- Chưa kiểm chứng trên máy thật: chưa xác minh MausBot 0.1.195 cộng Claude Code có vừa trong 4 GB RAM trên VPS thật khi chạy xen kẽ một lượt lập BRIEF dài.

## Thứ tự chốt đề xuất

- Chốt Q6 trước về phương án đọc cấu hình sống an toàn để các câu hỏi còn lại có bằng chứng máy thật mà không lộ credential.
- Chốt Q3 và Q4 sau khi có danh mục công cụ và cơ chế shell thật, vì hai câu này quyết định Chief còn chạm tới cửa giao việc nào.
- Chốt Q2 sau khi biết chính xác bước gỡ thành viên group trên máy thật, vì tắt timer xong mà bot vẫn còn trong phòng thì mention vẫn trỏ tới được.
- Chốt Q5 cùng lượt sửa mã vì đây là thay đổi trong repo duy nhất không cần chờ VPS, nhưng bằng chứng đầu ra đã sửa phải thu bằng test trước khi ADR viện dẫn.
- Chốt Q7 trước khi chốt cứng Q1, vì lựa chọn host và gói tối thiểu chỉ hợp lệ khi mốc đo tương ứng đã đạt ngưỡng người vận hành đặt.

## Câu hỏi mở cho lượt grill

- Người vận hành có chấp nhận rủi ro Chief còn shell đầy đủ nếu MausBot không có cơ chế tắt shell theo từng bot hay không?
- Người vận hành có cần mentor vào mặt planning lúc máy vận hành tắt hay không, vì đây là điều kiện quyết định giữa máy cục bộ và VPS nhỏ ở Q1?
- Gỡ Builder và Reviewer khỏi group planning có đủ hay phải xóa định nghĩa hai bot khỏi host planning để ADR được gọi là planning-only?
- Ngưỡng số cụ thể cho RAM đỉnh, CPU đỉnh và độ trễ chat ở Q7 là bao nhiêu để spike được coi là đạt?
