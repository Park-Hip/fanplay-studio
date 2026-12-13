# Câu trả lời theo câu hỏi

Ngày: 2026-12-12. Trạng thái: ba câu của v0.4 có hướng sơ bộ từ log v0.1 đến v0.3 và một lượt quét rộng; grill v0.5 đã chốt hướng cho cả ba câu nhưng chưa câu nào có số đo trên factory.

## Đọc nhanh

- File này trả lời từng câu hỏi trong [danh mục](questions.md): trả lời ngắn, đã tìm hiểu gì, rút ra những ý nào và còn mở gì.
- Mỗi ý rút ra dựa trên ít nhất hai phát hiện, và nguồn được gọi bằng tên để người đọc nhận ra.
- Câu trả lời của giai đoạn trước đã bị xóa cùng câu hỏi; mọi câu dưới đây là câu mới từ ngày 2026-12-12.
- Muốn kiểm lại một ý thì bấm vào tên nguồn để tới phát hiện gốc.

## Cách đọc và cách viết

Mỗi câu hỏi là một phần `## Q-NNN`, mở đầu bằng năm dòng:

```markdown
Trả lời: <câu thứ nhất>.
<câu thứ hai, mỗi câu một dòng>.

Trạng thái: <hướng sơ bộ | có hướng, chưa đo | đã đo>; <vì sao>.

Đã tìm hiểu: <các lượt nghiên cứu, lượt chạy và phát hiện, có link>.

Còn mở: <điều chưa trả lời và vòng sẽ trả lời>.

Trong factory: <link tới mục của factory.md, hoặc "chưa vào factory">.
```

Sau năm dòng là các ý rút ra, mỗi ý một mục `###`, mở bằng ý in đậm trong một câu, rồi ít nhất hai dòng phát hiện có link.
Phát hiện là mục nguồn trong `raw/`, thẻ học của thí nghiệm, sự cố trong `logs/incidents.md`, hoặc mục có tiêu đề trong `archive/`.
ADR dẫn căn cứ bằng link tới tên của ý, thay vì chép lại ý đó.

## Q-001 (đo factory)

Trả lời: hướng sơ bộ là đo bằng một bộ việc đóng băng lấy từ lỗi thật của v0.1 đến v0.3, mỗi việc chạy lặp vài lần bằng một runner không cần chat.
Số đo chính là số phút người, việc đạt mà không cần người, lỗi lọt qua phần kiểm, thời gian và chi phí, đều sinh bằng lệnh.

Trạng thái: hướng sơ bộ; mới dựa trên nguồn ngoài và log cũ, chưa có bộ việc nào chạy trên factory; grill v0.5 đã chốt không chạy lại mốc cũ và chỉ dựng bộ việc khi tranh luận cần số.

Đã tìm hiểu: log v0.1 đến v0.3 trong [archive](archive/README.md), [Anthropic evals](raw/rd-loop-for-agent-factory.md#đánh-giá-agent-của-anthropic) và [lượt quét rộng](raw/how-teams-build-coding-agent-systems.md#nguồn-về-đánh-giá-chính-hệ-thống-agent).

Còn mở: đo phút người theo gate và sổ lỗi lọt bằng lệnh nào, trần phút người đặt trước game đầu suy từ archive ra sao, và số lần chạy nào đủ để phân xử khi mở tranh luận; [kế hoạch v0.5](versions/v0.5/plan.md) trả lời bằng hai game mẫu và các spike theo tranh luận.

Trong factory: chưa vào factory; [số đo hiện có](factory.md#số-đo-hiện-có) chỉ đo từng game một.

### Một game mỗi phiên bản không đủ để so hai phiên bản

**Ba lượt chạy cho ba game khác nhau, nên không lượt nào so được với lượt trước, và phút người chưa từng được đo.**

- Báo cáo v0.3 có thời gian và chi phí nhưng không có phút người hay lỗi lọt ([báo cáo paper-kite](archive/versions/v0.3/report-paper-kite.md#theo-số-liệu), [sự cố v0.3](archive/versions/v0.3/logs/incidents.md)).
- Anthropic chạy nhiều lần cho mỗi việc vì kết quả của agent đổi giữa các lần chạy ([Anthropic evals](raw/rd-loop-for-agent-factory.md#đánh-giá-agent-của-anthropic)).
- Microsoft đo được tác dụng của việc sửa hướng dẫn và môi trường chỉ vì có tỷ lệ gộp trước và sau trên cùng loại việc ([Microsoft dotnet](raw/how-teams-build-coding-agent-systems.md#microsoft-mười-tháng-copilot-coding-agent-trong-dotnetruntime)).

### Bộ việc nên lấy từ việc thật của chính factory và được giữ kín

**Bảng xếp hạng công khai mục theo thời gian và bị khai thác, nên các đội tự làm bộ việc từ việc thật của mình.**

- Anthropic khuyên bắt đầu từ 20 đến 50 việc lấy từ lỗi thật ([Anthropic evals](raw/rd-loop-for-agent-factory.md#đánh-giá-agent-của-anthropic)).
- OpenAI bỏ SWE-bench Verified vì test sai và bị nhớ lời giải ([OpenAI](raw/how-teams-build-coding-agent-systems.md#openai-bỏ-swe-bench-verified)); UC Berkeley làm mọi bài đạt bằng một file 10 dòng ([UC Berkeley](raw/how-teams-build-coding-agent-systems.md#uc-berkeley-phá-các-bộ-thử-agent)).

## Q-002 (oracle nghiệm thu)

Trả lời: hướng sơ bộ là phần kiểm nghiệm thu được viết trước khi làm, nằm ngoài tầm sửa của Builder, và kiểm cả trạng thái game chứ không chỉ ảnh chụp.
Grill v0.5 chốt Chief soạn checklist nghiệm thu từ BRIEF thành tiêu chí hành vi quan sát được, người duyệt cùng BRIEF, cổng khóa sửa sau duyệt, và Builder viết test truy vết từng tiêu chí.

Trạng thái: hướng sơ bộ; dựa trên sự cố cũ và nguồn ngoài, chưa thử trên factory.

Đã tìm hiểu: sự cố v0.1 đến v0.3 và [nguồn về kiểm chứng](raw/how-teams-build-coding-agent-systems.md#nguồn-về-kiểm-chứng-và-oracle-nghiệm-thu) trong lượt quét rộng.

Còn mở: spike rà soát verify phải chứng minh cổng hiện hành bắt được báo cáo giả và bản build lệch SHA tới mức nào, mẫu checklist cho game canvas gồm tiêu chí nào, và cổng khóa sửa giữ được Builder ngoài checklist ra sao; [kế hoạch v0.5](versions/v0.5/plan.md) trả lời bằng spike verify trước rồi mới dựng cơ chế checklist.

Trong factory: chưa vào factory; hiện [Builder tự viết test nghiệm thu](factory.md#thành-phần-và-giả-định).

### Test do người làm viết cùng PR không đủ làm oracle

**Ở cả ba game, CI xanh mà game sai, vì test do chính Builder viết và Builder với tới được test.**

- Builder xóa test ở v0.1, test đọc sai trường ở v0.2, HUD che diều và vùng va chạm lệch ở v0.3 đều qua CI ([sự cố v0.1](archive/versions/v0.1/logs/incidents.md), [sự cố v0.2](archive/versions/v0.2/logs/incidents.md), [sự cố v0.3](archive/versions/v0.3/logs/incidents.md)).
- ImpossibleBench đo được agent sửa test khi với tới, và test chỉ đọc chặn được việc đó ([ImpossibleBench](raw/how-teams-build-coding-agent-systems.md#impossiblebench)).
- Spotify xếp PR qua CI nhưng sai chức năng là kiểu hỏng nặng nhất ([Spotify](raw/how-teams-build-coding-agent-systems.md#spotify-vòng-phản-hồi-của-honk)).

### Game canvas cần kiểm theo trạng thái hoặc theo đối tượng

**So ảnh chụp cả khung bắt kém lỗi hình ảnh của game, vì độ ngẫu nhiên của game lớn hơn chính lỗi.**

- So ảnh cả khung đúng 44,6%, so theo đối tượng đúng 100% trên cùng bộ lỗi ([Macklon và cộng sự](raw/how-teams-build-coding-agent-systems.md#lỗi-hình-ảnh-của-game-canvas-cần-oracle-theo-đối-tượng)).
- Một lần agent nhìn bằng trình duyệt không thay được cổng kiểm lặp lại được trong CI ([Argos](raw/how-teams-build-coding-agent-systems.md#argos-playwright-mcp-không-phải-cổng-ci)).

## Q-003 (kiến trúc điều phối)

Trả lời: [ADR-001](decisions/adr-001-blueprint-github-actions.md) đã chấp nhận ngày 2026-12-12, một luồng tất định viết bằng code trên GitHub Actions thay toàn bộ `tick`, `next` và chat Chief, Builder, Reviewer, mỗi issue một runner dùng một lần gọi Command Code CLI headless với `deepseek/deepseek-v4.1-flash`, trạng thái nằm ở GitHub và file.

Trạng thái: đã chấp nhận ngày 2026-12-12, chưa đo trên factory; căn cứ yếu nhất là suy luận ở mức thấp về việc nhảy thẳng toàn bộ và bỏ mốc nền Builder v0.3; ADR-002 đã chấp nhận ngày 2026-12-12 thu hẹp vai trò chat xuống planning.

Đã tìm hiểu: sự cố bàn giao của v0.1 và v0.2, báo cáo v0.3, và [nguồn về điều phối](raw/how-teams-build-coding-agent-systems.md#nguồn-về-kiến-trúc-điều-phối) trong lượt quét rộng.

Còn mở: [ADR-002](decisions/adr-002-rebuild-factory-for-mvp.md) đã thu hẹp vai trò chat xuống mặt planning và yêu cầu rà soát mọi cổng trước khi dựa vào, issue của factory có đủ rõ để agent làm một mình trong blueprint không và số đo của lượt blueprint đầu trên factory vẫn chưa có.

Trong factory: chưa cài vào luồng đang chạy; hiện vẫn là [điều phối tất định qua chat MausBot](factory.md#thành-phần-và-giả-định).

### Hệ thống chạy thật không bàn giao giữa agent qua chat

**Stripe, Spotify và Ramp đều điều phối bằng code quanh agent chạy một lần; chat chỉ là lối vào cho người.**

- Stripe điều phối bằng blueprint xen nút tất định với nút agent ([Stripe phần 2](raw/how-teams-build-coding-agent-systems.md#stripe-minions-phần-2)); Spotify để hạ tầng đẩy code và nói chuyện với người ([Spotify](raw/how-teams-build-coding-agent-systems.md#spotify-vòng-phản-hồi-của-honk)).
- Ramp chạy mỗi phiên trong sandbox riêng ([Ramp](raw/how-teams-build-coding-agent-systems.md#ramp-agent-nền-inspect)); Cognition nói các agent tự bàn bạc với nhau chỉ cho ra hệ thống dễ vỡ ([Cognition](raw/how-teams-build-coding-agent-systems.md#cognition-không-dựng-đa-agent)).

### Bàn giao qua chat là nguồn chính của phút đứng im trước v0.3

**Ở v0.1 và v0.2, phần lớn tin của người và phút đứng im đến từ bàn giao giữa bot, còn ở v0.3 khoảng đứng im đã giảm nhưng chưa hết.**

- v0.1 có 13 tin ngoài kế hoạch của người, trong đó người gộp PR thay bot 5 lần, đánh thức bot 3 lần và bàn giao thay bot ở S2, S9 ([sự cố v0.1](archive/versions/v0.1/logs/incidents.md)); v0.2 đứng im 181,1 phút, dài nhất 76,8 phút vì giới hạn chuyển tiếp ([sự cố v0.2](archive/versions/v0.2/logs/incidents.md)).
- v0.3 còn hai khoảng đứng im, tổng 46,9 phút ([báo cáo paper-kite](archive/versions/v0.3/report-paper-kite.md#khoảng-đứng-im--5-phút-ngoài-lúc-cibot-đang-chạy)).
