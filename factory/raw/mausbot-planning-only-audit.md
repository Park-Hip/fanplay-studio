# Kiểm kê MausBot và VPS cho planning-only

Ngày: 2026-12-12. Trạng thái: kiểm kê chỉ trong repo cho ticket wayfinder số 11, chưa đăng nhập VPS thật và chưa kiểm tra cấu hình sống trên VPS.

Câu hỏi: Kiểm tra trực tiếp cấu hình MausBot trên VPS hiện cho Chief công cụ nào, có cơ chế nào chặn nó giao việc build và review thay vì lời nhắc, và host tối thiểu cho planning-only là gì?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) về việc giữ MausBot chỉ làm mặt planning và thu hẹp chat thành không giữ trạng thái và không giao việc build hay review.
Hạn giờ: 1 giờ.
Điều kiện dừng: dừng khi bảng công cụ của Chief, phân loại từng hàng rào theo bằng chứng trong repo và mục host tối thiểu đã đủ để trả lời câu hỏi, và mọi điểm thiếu dữ liệu trong repo đều được ghi rõ thay vì suy đoán.

## Phạm vi và cách đọc bằng chứng

- Lượt này chỉ đọc repo Fanplay Studio và không đăng nhập VPS thật, không dùng credential nào và không chạy lệnh trên VPS.
- Các đường dẫn và số dòng trong file này là bằng chứng trong repo tại thời điểm kiểm kê.
- Mục tổng hợp và đề xuất ở cuối file không phải bằng chứng mới.
- Planning-only trong file này nghĩa là Chief chỉ lập BRIEF, chia issue và trao đổi chờ người duyệt, còn việc build, review, chẩn đoán và điều phối thuộc blueprint trên GitHub Actions theo [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) tại `factory/decisions/adr-002-rebuild-factory-for-mvp.md:6`.
- Nếu giữ `SHIP_GAME` và `ESCALATE_HUMAN` cho Chief như charter hiện tại thì phạm vi quyền của Chief rộng hơn planning-only thuần túy ở trên.

## Công cụ Chief chạm tới theo tài liệu

| Nhóm | Chief chạm tới | Giới hạn ghi trong tài liệu | Bằng chứng |
| --- | --- | --- | --- |
| Chat | Trả lời và gửi bàn giao trong luồng `[<slug>] <Tên game>` của group `Factory` | `tick` chỉ gọi Chief cho `SHIP_GAME` và `ESCALATE_HUMAN` trong luồng điều phối hiện tại | `bots/chief.md:17-22`; `skills/wait-ci.md:19-25` |
| Đọc file | `AGENTS.md` khi đầu phiên chưa có trong ngữ cảnh | Chỉ mở đọc khi đầu phiên chưa có trong ngữ cảnh | `bots/chief.md:13` |
| Đọc file | `skills/new-game.md`, `skills/plan-issues.md`, `skills/ship-game.md` và mẫu `BRIEF.md` | Đọc theo đúng điểm chạm lập BRIEF, chia issue và phát hành trong charter | `bots/chief.md:17-20`; `skills/new-game.md:22-26` |
| Ghi file | `games/<slug>/BRIEF.md` trong worktree `chief` | Tạo từ `templates/game-shell/` rồi điền bảng 5 cột trước khi chờ người duyệt | `bots/chief.md:8`; `skills/new-game.md:11-26` |
| Ghi file | Các file dưới `games/<slug>` được format bằng prettier | Format trước khi commit bản BRIEF vào nhánh game | `skills/new-game.md:30-35` |
| Shell git | `git fetch`, tạo nhánh `game/<slug>`, `git add`, `git commit`, `git push` và `git switch --detach` | Chỉ dùng cho bản BRIEF và việc nhận đúng SHA ở bước ship | `skills/new-game.md:13-18`; `skills/new-game.md:30-36`; `skills/ship-game.md:11-15` |
| Shell pnpm | `pnpm install`, `pnpm factory new`, `pnpm factory next` và `pnpm factory preview` | `next` chỉ để đọc tiến độ khi người hỏi, còn `preview` chỉ chạy khi có cấu hình preview và bản build khớp | `skills/new-game.md:16-18`; `bots/chief.md:22`; `skills/ship-game.md:17-28` |
| Shell gh | `gh label create`, `gh issue create`, `gh issue list`, `gh pr create` và `gh pr checks` | Tạo nhãn và issue sau khi người duyệt BRIEF, mở PR phát hành vào `main` ở bước ship | `skills/plan-issues.md:15-42`; `skills/ship-game.md:32-40` |
| Shell và file tổng quát | Shell và file đầy đủ trong worktree của bot | `computer: off` chỉ tắt điều khiển màn hình desktop và không tắt shell hay file | `deploy/vps/README.md:111` |
| HTTP gọi tick | Không có đường Chief tự gọi tick trong luồng tài liệu hiện tại | Chief được dặn không chạy `pnpm factory tick` từ shell của bot | `bots/chief.md:22`; `skills/wait-ci.md:14` |
| HTTP nhận tick | Nhận tin qua `POST /api/groups/<channelId>/messages` khi tick gửi cho `SHIP_GAME` hoặc `ESCALATE_HUMAN` | Tin tick mang `mentions` của đúng bot nhận và mở đầu bằng mention của bot đó | `tools/factory/src/tick.ts:86-99`; `tools/factory/src/tick.ts:113-127`; `tools/factory/src/tick-mausbot.ts:406-415` |
| MCP bị deny cứng | `mcp:agents:close_thread` và `mcp:agents:coordinate_bots` | Khóa cho cả Chief, Builder và Reviewer ở tầng máy chủ | `factory/runbooks/mausbot-setup.md:59`; `deploy/vps/README.md:119-130` |

## Hàng rào chặn Chief giao việc build và review

| Hàng rào | Phân loại | Chặn được | Không chặn được | Bằng chứng |
| --- | --- | --- | --- | --- |
| `toolScope.deny` cho `close_thread` và `coordinate_bots` | Cứng bằng cấu hình MausBot khi đã áp đúng lên bot | Hai MCP tool bị nêu tên trong cấu hình deny | Mention bằng chữ trong chat, shell, `gh`, `git`, HTTP trực tiếp và ghi file | `deploy/vps/README.md:119-130`; `factory/archive/versions/v0.3/spike-mausbot.md:202-203` |
| Hàng rào bot-shell của tick | Cứng bằng mã trong lệnh tick | Chạy `pnpm factory tick` khi tiến trình đang có biến `OMB_*` trong môi trường | Các đường shell, HTTP, `gh` và mention nằm ngoài lệnh tick | `tools/factory/src/tick-lock.ts:16-23`; `tools/factory/src/tick-lock.ts:48-58`; `skills/wait-ci.md:14` |
| Ánh xạ đích của tick | Cứng bằng mã trong tick | Tick gửi các hành động build cho Builder, các hành động review cho Reviewer và chỉ gửi `SHIP_GAME` cùng `ESCALATE_HUMAN` cho Chief | Chief tự gửi tin hay tự chạy lệnh bằng đường khác ngoài tick | `tools/factory/src/tick.ts:86-99`; `skills/wait-ci.md:19-22` |
| Cấu hình `computer: off` | Cứng bằng cấu hình MausBot trong phạm vi hẹp | Điều khiển màn hình desktop | Shell và file vẫn chạy đầy đủ trong worktree | `deploy/vps/README.md:111` |
| Cấu hình `approval: full` | Cấu hình MausBot nhưng không phải hàng rào chặn giao việc | Không tạo bước duyệt tay trước hành động của bot | Mọi hành động trong shell vẫn chạy tự động dưới quyền bot | `deploy/vps/README.md:112`; `factory/runbooks/mausbot-setup.md:57` |
| User Linux không có `sudo` và cổng `8799` chỉ ở loopback | Cứng bằng cấu hình máy chủ ở ranh giới máy | Leo quyền quản trị máy chủ bằng `sudo` và mở cổng MausBot ra internet | Gửi tin trong group và chạy lệnh dưới user `factory` | `deploy/vps/README.md:95`; `deploy/vps/README.md:112`; `factory/archive/versions/v0.3/spike-mausbot.md:20-21` |
| Tài khoản GitHub quyền Write không Admin và Ruleset trên `main` | Cứng bằng cấu hình GitHub ở ranh giới repo | Quyền quản trị repo và đường merge vào `main` ngoài cổng đã khóa | Tạo issue, mở PR, push nhánh và các lệnh Write khác trong repo | `factory/runbooks/mausbot-setup.md:13-15`; `deploy/vps/README.md:12-14`; `deploy/vps/README.md:112` |
| Charter của Chief và hướng dẫn group `Factory` | Chỉ là lời nhắc trong prompt | Không có cổng kỹ thuật riêng cho lệnh cấm gắn thẻ Builder và Reviewer | Mention bằng chữ trong chat khi MausBot phân giải mention để chọn bot nhận lượt | `bots/chief.md:29-31`; `bots/README.md:27-31`; `factory/archive/versions/v0.3/spike-mausbot.md:45-48` |
| Các skill `new-game`, `plan-issues` và `ship-game` | Chỉ là lời nhắc trong quy trình | Không có cổng kỹ thuật riêng cho điểm dừng chờ duyệt, kết thúc lượt sau khi báo danh sách issue hay dừng khi CI đỏ lúc ship | Chief vẫn có thể tiếp tục bằng lệnh khác nếu bỏ qua skill | `skills/new-game.md:50`; `skills/plan-issues.md:42`; `skills/ship-game.md:42` |
| Đầu ra của `factory next` khi đọc thủ công | Mã vẫn sinh chỉ dẫn giao việc và chỉ bị chặn ở tầng toolScope | Không chặn việc in chỉ dẫn gọi `coordinate_bots` cho Builder hay Reviewer trong đầu ra đọc tiến độ | Chief vẫn nhận được chỉ dẫn giao việc bằng chữ dù MCP tool đã bị deny | `tools/factory/src/next-dispatch.ts:68-99`; `bots/chief.md:22` |

- Trong các file đã rà soát, lượt này không tìm thấy cấu hình deny cho mention bằng chữ, lệnh shell, lệnh `gh`, lệnh `git`, ghi file hoặc HTTP POST tới group của MausBot từ shell của Chief.
- Script cài VPS chỉ in nhắc phải khóa `toolScope.deny` ở bước cuối mà không tự áp cấu hình này lên MausBot.
- Repo không chứa export cấu hình bot sống của MausBot và lượt này không tìm thấy test nào khẳng định `toolScope.deny` của Chief trên VPS thật đang bật.
- Bằng chứng của hàng rào `toolScope.deny` vì vậy là cấu hình được tài liệu hóa và cách áp bằng `team apply` hoặc PATCH qua loopback API, chưa phải bằng chứng cấu hình sống đã được kiểm chứng trong lượt này.

## Đường thu hẹp về planning-only

### Việc phải tắt hoặc thay đổi ở cấu hình và mã

- Tắt timer `fanplay-tick` trên host planning để host này không còn giao `BUILD_ISSUE`, `FIX_PR`, `FIX_CI`, `FIX_REVIEW`, `REVIEW_PR` hay `DIAGNOSE` cho Builder và Reviewer.
- Chỉ giữ bot Chief trên host planning và gỡ Builder cùng Reviewer khỏi group `Factory` của host đó để mention trong phòng chat không còn bot build hay bot review nào mà trỏ tới.
- Giữ nguyên deny cho `close_thread` và `coordinate_bots` và rà danh mục MCP tool thật của Chief trên VPS trước khi bổ sung deny cho mọi tool gửi tin hay giao việc còn lại.
- Thay shell tự do bằng quyền tối thiểu cho planning hoặc kiểm chứng trên VPS thật rằng MausBot có thể tắt shell và giới hạn lệnh cho riêng Chief vì repo không ghi cơ chế này.
- Tách credential GitHub của Chief khỏi credential Write dùng chung với Builder nếu planning không cần tự push code, và ghi rõ ngoại lệ cho việc tạo nhánh game, push BRIEF và tạo issue trong charter mới.
- Sửa mã `factory next` để đầu ra đọc tiến độ không còn in chỉ dẫn gọi `coordinate_bots` cho Builder hay Reviewer.
- Chuyển bước đăng preview và verify dự phòng của `SHIP_GAME` ra khỏi host planning nếu host planning bị thu về chat và việc lập kế hoạch.

### Việc chỉ cần sửa charter và hướng dẫn group

- Sửa khối Instructions của Chief để chỉ còn lập BRIEF, chia issue, chờ người duyệt và trả lời câu hỏi tiến độ bằng dữ liệu GitHub.
- Sửa hướng dẫn group `Factory` để ghi rõ group planning không chứa Builder và Reviewer và chat không giữ trạng thái việc.
- Sửa `skills/new-game.md` và `skills/plan-issues.md` để bàn giao cuối lượt là link BRIEF, link nhánh và danh sách issue trên GitHub thay vì tin nhắn giao việc trong phòng chat.
- Nạp lại charter đã sửa vào MausBot vì MausBot lưu bản sao charter trong DB theo runbook.

### Rủi ro còn lại khi Chief vẫn có shell trên VPS

- Chief vẫn chạy với shell và file đầy đủ trong worktree nên charter một mình không ngăn được lệnh `git`, `gh`, `pnpm` hay `curl` do chính Chief phát động.
- Chief và Builder dùng chung tài khoản GitHub `parkhip-bot` quyền Write nên ranh giới giữa planning và build không nằm ở credential hiện tại.
- Cả ba worktree đều thuộc user `factory` và quy trình ship hiện tại còn đọc worktree `builder` nên tách worktree hiện là quy ước thao tác hơn là ranh giới quyền hệ điều hành.
- Cơ chế resolver của phòng chat chọn bot nhận lượt theo mention trong văn bản nên cấm mention hiện vẫn là lời nhắc trừ khi Builder và Reviewer bị gỡ khỏi phòng chat của host planning.
- Hàng rào bot-shell của tick chỉ kiểm tra biến môi trường `OMB_*` của tiến trình tick nên repo chưa chứng minh nó chặn được HTTP trực tiếp hay lệnh khác từ shell của Chief.
- Repo không có dữ liệu để khẳng định MausBot server có từ chối HTTP loopback xuất phát từ bot shell hay không vì bằng chứng spike chỉ kiểm tra tiến trình dưới user dịch vụ với `botShell = false`.

## Host tối thiểu cho planning-only

### Mốc có trong repo

- Cấu hình full factory hiện hành là VPS Ubuntu 24.04 tối thiểu 2 vCPU, 8 GB RAM, thêm 4 GB swap nếu chạy song song nhiều dịch vụ, từ 20 GB đĩa trở lên và có IP công khai.
- Cấu hình đã kiểm chứng cho full factory là AWS Lightsail Ubuntu 24.04 với 2 vCPU, 8 GB RAM cộng 4 GB swap và 160 GB SSD.
- Mốc MausBot tối thiểu duy nhất trong repo là 2 vCPU, 4 GB RAM và 20 GB đĩa ghi trong kế hoạch v0.1 cho riêng MausBot.
- Mốc 4 GB trên là ghi chú kế hoạch cũ và không phải số đo của Chief planning-only trên MausBot `0.1.195`.
- Repo không có dữ liệu đo CPU hay RAM cho MausBot chỉ chạy Chief planning, không có dữ liệu cho gói 1 vCPU hay 2 GB RAM và không có giá hiện tại cho gói nhỏ hơn.
- Giá VPS duy nhất trong repo là gói Lightsail 2 vCPU và 8 GB ghi ở mức 44 USD mỗi tháng trong phân tích v0.2, kèm lưu ý gói này chỉ có mức nền 30% mỗi vCPU.
- Setup full factory cài thêm Chromium cho Playwright, Caddy cho preview và ba worktree nên không thể suy trực tiếp mốc 8 GB hiện tại xuống host planning-only.

### Chạy cục bộ trên máy vận hành

- Runbook ghi hướng dẫn dựng đội bot dùng được cho cả máy cá nhân chạy thử và VPS.
- Máy cá nhân vẫn cần Node 24 trở lên, `pnpm`, Git, GitHub CLI và đăng nhập agent CLI theo runbook.
- Planning đồng bộ với người phải trả lời khi BRIEF đã sẵn sàng nên máy cá nhân chỉ cần bật trong lúc lập và duyệt kế hoạch thay vì chạy qua đêm như vòng build cũ.
- Rủi ro đã ghi của máy cá nhân là người tắt máy khiến lượt bot bị cắt giữa chừng và bot bị giữ lại tới sáng hôm sau.
- Mentor chỉ vào được chat khi MausBot đang chạy và tunnel từ xa đang hoạt động trên máy chủ đó.
- Repo không ghi chi phí cho lựa chọn máy cá nhân và lượt này không suy ra chi phí đó bằng 0 vì repo không có bảng giá hay số đo điện và mạng cho máy vận hành.

### Giữ VPS nhỏ

- VPS nhỏ giữ được lợi ích máy luôn sẵn sàng và dịch vụ MausBot tự khởi động lại bằng systemd khi tiến trình dừng.
- MausBot tunnel chạy outbound nên tài liệu VPS ghi không cần mở cổng cho tunnel, khác với preview qua TCP 80 và 443.
- Nếu bỏ preview bằng Caddy, Chromium cho verify và hai worktree build cùng review khỏi host planning thì lý do giữ 8 GB RAM và IP công khai cho preview không còn nguyên như cấu hình full factory.
- Ứng viên host tối thiểu có căn cứ trong repo là 2 vCPU, 4 GB RAM và 20 GB đĩa cho MausBot riêng, nhưng ứng viên này vẫn cần spike chạy thật Chief và đo RAM trước khi chốt.
- Repo không có dữ liệu để chốt gói nhỏ hơn ứng viên trên hay để khẳng định 4 GB là đủ cho MausBot `0.1.195` cộng Claude Code trên VPS thật.

### Kết luận host

- Đường ngắn nhất là chạy Chief planning cục bộ trên máy vận hành khi người duyệt BRIEF đang trực tiếp trao đổi và để blueprint trên GitHub Actions giữ vai trò điều phối build và review.
- Chỉ giữ VPS nhỏ khi cần mentor vào mặt planning vào lúc máy vận hành tắt hoặc cần mặt planning sẵn sàng ngoài giờ làm việc của người vận hành.
- Không nên hạ VPS xuống dưới mốc MausBot tối thiểu đã ghi trong repo cho tới khi một lượt chạy thật trên VPS nhỏ cho số đo CPU, RAM và độ trễ chat.

## Còn chưa kiểm được

- Lượt này không đăng nhập VPS thật nên chưa xác minh `toolScope.deny`, danh mục MCP tool, quyền shell thật và hành vi HTTP loopback từ bot shell trên bản MausBot đang chạy.
- Repo không chứa file cấu hình bot sống của MausBot nên mọi kết luận về khóa cứng đều là cấu hình được tài liệu hóa và hướng dẫn áp dụng, chưa phải bằng chứng cấu hình đang bật.
- Repo không có dữ liệu về cơ chế MausBot để tắt shell riêng cho từng bot, để allowlist lệnh shell hay để chặn mention bằng chữ trong chat.
- Repo không có số đo tài nguyên và giá hiện tại cho host planning-only nhỏ hơn cấu hình full factory hiện hành.
