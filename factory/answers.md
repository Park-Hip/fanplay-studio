# Câu trả lời theo câu hỏi

Ngày: 2026-12-11. Trạng thái: nạp từ log ba game và nguồn ngoài; mọi câu trả lời là hướng sơ bộ, chưa đo riêng trên factory.

## Đọc nhanh

- File này trả lời từng câu hỏi trong [danh mục](questions.md): trả lời ngắn, đã tìm hiểu gì, rút ra những ý nào và còn mở gì.
- Mỗi ý rút ra dựa trên ít nhất hai phát hiện, và nguồn được gọi bằng tên để người đọc nhận ra.
- Phần lớn phát hiện đến từ kiểm toán sau v0.3 và log của ba game trong [archive](archive/README.md), cùng các nguồn ngoài của [spike dựng vòng](raw/rd-loop-for-agent-factory.md).
- Chưa câu nào có quyết định được duyệt, nên chưa câu nào vào [factory hiện hành](factory.md) như một quyết định.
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

## Q-001 (tách mô phỏng khỏi phần vẽ)

Trả lời: hướng sơ bộ là tách phần mô phỏng khỏi phần vẽ, vì logic tính theo kích thước cửa sổ khiến lỗi hình học chỉ lộ qua mắt Reviewer.
Chưa thử tách trên game nào, nên chưa biết Builder có giữ được ranh giới không.

Trạng thái: hướng sơ bộ; một game cho thấy nhu cầu, chưa có thử nghiệm.

Đã tìm hiểu: [kiểm toán sau v0.3](archive/research/2026-12-09-agent-reliability-audit/README.md).

Còn mở: Builder có giữ được ranh giới mô phỏng và phần vẽ qua nhiều issue không; thử sau khi chọn hệ thống tham chiếu.

Trong factory: chưa vào factory.

### Logic gắn kích thước cửa sổ chỉ lộ lỗi qua mắt người

**Khi logic game tính theo kích thước cửa sổ ngay trong scene, lỗi hình học không kiểm được bằng unit test và chỉ lộ khi có người hoặc Reviewer nhìn.**

- `paper-kite` tính tốc độ và khe hở theo kích thước cửa sổ trong scene ([F-047](archive/research/2026-12-09-agent-reliability-audit/findings.md#f-047-logic-game-gắn-với-kích-thước-cửa-sổ)).
- Ba trong bảy lỗi Reviewer bắt ở v0.3 là lỗi hình học trên SHA đã xanh CI ([F-040](archive/research/2026-12-09-agent-reliability-audit/findings.md#f-040-cả-7-lỗi-reviewer-bắt-đều-nằm-trên-sha-đã-xanh-ci)).

## Q-002 (người viết test nghiệm thu)

Trả lời: hướng sơ bộ là không để người làm code viết test dùng làm cổng, vì test do chính Builder viết khớp code hơn khớp spec.
Nguồn ngoài cho agent chỉ được đổi trạng thái đạt của một danh sách việc cố định; ai viết danh sách đó trong factory chưa được chọn.

Trạng thái: hướng sơ bộ; có bằng chứng từ v0.3 và nguồn ngoài, chưa có quyết định.

Đã tìm hiểu: [kiểm toán sau v0.3](archive/research/2026-12-09-agent-reliability-audit/README.md), [spike dựng vòng](raw/rd-loop-for-agent-factory.md).

Còn mở: vai nào viết test nghiệm thu và đặt ở đâu; trả lời cùng Q-012 (hệ thống tham chiếu).

Trong factory: [test nghiệm thu của Builder](factory.md#thành-phần-và-giả-định), chưa có quyết định.

### Test do chính Builder viết khớp code hơn khớp spec

**Khi cùng một Builder viết code và test trong cùng PR, test qua nhưng vẫn để lọt lỗi lệch spec.**

- `gameplay.spec.ts` của `paper-kite` dài 373 dòng và do cùng Builder viết trong cùng PR với code ([F-048](archive/research/2026-12-09-agent-reliability-audit/findings.md#f-048-test-nghiệm-thu-dài-và-do-chính-builder-viết)).
- Hai lỗi "test yếu" và một lỗi "lệch spec" nằm trên SHA đã xanh CI ([F-040](archive/research/2026-12-09-agent-reliability-audit/findings.md#f-040-cả-7-lỗi-reviewer-bắt-đều-nằm-trên-sha-đã-xanh-ci)).

### Agent chỉ đổi trạng thái đạt của một danh sách cố định

**Danh sách việc dùng làm cổng nên nằm ngoài tầm sửa của agent làm việc; agent chỉ được đánh dấu việc đã đạt.**

- Anthropic để danh sách tính năng ở JSON và chỉ cho agent đổi trường đạt, vì sửa hay xóa test làm sót lỗi ([Anthropic, harness nhiều phiên](raw/rd-loop-for-agent-factory.md#harness-cho-agent-chạy-nhiều-phiên-của-anthropic)).
- Bản tổng hợp của TinyFish ghi phần còn thiếu của factory là tách bộ test dùng làm cổng khỏi tầm ghi của agent ([TinyFish](archive/research/2026-12-09-software-factory-practices/raw/tinyfish-deep-research.md#tóm-tắt-điều-hành)).

## Q-003 (Reviewer khác nhà cung cấp)

Trả lời: chưa có bằng chứng.
Ba lượt chạy đều dùng Reviewer khác họ model với Builder, nên chưa có gì để so.

Trạng thái: hướng sơ bộ; chưa có lượt nào so hai cách.

Đã tìm hiểu: [charter Reviewer](../bots/reviewer.md).

Còn mở: cần bộ việc đóng băng của Q-007 (bộ việc đóng băng) để chạy hai Reviewer trên cùng PR.

Trong factory: [Reviewer khác họ model](factory.md#thành-phần-và-giả-định), chưa có quyết định.

## Q-004 (cổng chạy từ nhánh đích)

Trả lời: hướng sơ bộ là chạy `pr-policy` từ code của `main` và coi PR chỉ là dữ liệu, như `policy.yml` đang làm.
Cách này chưa được thử trên PR thật.

Trạng thái: hướng sơ bộ; đã dựng, chưa đo.

Đã tìm hiểu: [F-045](archive/research/2026-12-09-agent-reliability-audit/findings.md#f-045-cổng-chính-sách-chạy-từ-code-của-pr), [ADR-010 cũ](archive/decisions/adr-010-base-sourced-policy-gate.md).

Còn mở: cổng có chặn đúng một PR cố sửa luật mà nó bị chấm không; thử trong lượt chạy game kế tiếp.

Trong factory: [cổng trên server](factory.md#thành-phần-và-giả-định), chưa có quyết định.

## Q-005 (hạn chót của trạng thái)

Trả lời: hướng sơ bộ là mỗi trạng thái cần hạn chót và đường leo thang, vì không có hạn chót thì một trạng thái đứng im tới 41 phút.
Chưa chọn con số hạn chót nào.

Trạng thái: hướng sơ bộ; một lượt chạy cho thấy nhu cầu.

Đã tìm hiểu: [kiểm toán sau v0.3](archive/research/2026-12-09-agent-reliability-audit/README.md), [sự cố v0.3](archive/versions/v0.3/logs/incidents.md).

Còn mở: hạn chót cho từng trạng thái và nơi chuyển việc khi hết hạn; chờ Q-012 (hệ thống tham chiếu) vì bộ điều phối có thể đổi.

Trong factory: [điều phối tất định](factory.md#thành-phần-và-giả-định), chưa có quyết định.

### Không có hạn chót thì việc đứng im lâu

**Khi bộ điều phối không có hạn chót cho từng trạng thái, một việc kẹt có thể đứng im hàng chục phút mà không ai được báo.**

- Khoảng đứng im dài nhất của v0.3 là 41,3 phút, và không cơ chế nào chuyển việc khi trạng thái kéo dài ([F-042](archive/research/2026-12-09-agent-reliability-audit/findings.md#f-042-không-có-hạn-chót-cho-trạng-thái-chờ)).
- Sự cố S2 của v0.3 ghi khoảng đứng im đó trùng lúc phải vá công cụ giữa lượt ([sự cố v0.3](archive/versions/v0.3/logs/incidents.md)).

## Q-006 (credential ghi của bot)

Trả lời: chưa có bằng chứng mới.
Bot hiện có quyền ghi GitHub trong shell để tự push và mở PR.

Trạng thái: hướng sơ bộ; phát hiện cũ của câu này đã gỡ cùng lớp tổng hợp.

Đã tìm hiểu: [charter Builder](../bots/builder.md).

Còn mở: có cần dịch vụ tất định giữ token không; trả lời sau Q-012 (hệ thống tham chiếu).

Trong factory: [credential của bot](factory.md#thành-phần-và-giả-định), chưa có quyết định.

## Q-007 (bộ việc đóng băng)

Trả lời: hướng sơ bộ là dựng một bộ việc lấy từ lỗi thật của ba game và chạy lặp, vì một game mỗi phiên bản không đủ để so hai phiên bản.
Chưa chọn việc nào, số lần chạy hay số đo.

Trạng thái: hướng sơ bộ; có nguồn ngoài và bài học từ v0.1 sang v0.2, chưa dựng.

Đã tìm hiểu: [spike dựng vòng](raw/rd-loop-for-agent-factory.md), [ADR-007 cũ](archive/decisions/adr-007-factory-kpis.md).

Còn mở: việc nào vào bộ, chạy mấy lần, đo gì và chi phí mỗi lần chạy; spike đầu của v0.4.

Trong factory: [số đo hiện có](factory.md#số-đo-hiện-có), chưa có quyết định.

### Một game mỗi phiên bản không đủ để so hai phiên bản

**Một lượt chạy game là một mẫu duy nhất trong đó nhiều biến cùng đổi, nên không cho biết phiên bản mới tốt hơn vì đâu.**

- Anthropic chạy nhiều lần thử mỗi việc vì đầu ra đổi giữa các lần, và bắt đầu bộ thử với 20 đến 50 việc lấy từ lỗi thật ([Anthropic, evals](raw/rd-loop-for-agent-factory.md#đánh-giá-agent-của-anthropic)).
- Từ v0.1 sang v0.2, thể loại game, máy và cả ba model cùng đổi, nên khó gán nguyên nhân cho thay đổi của chỉ số ([ADR-007 cũ](archive/decisions/adr-007-factory-kpis.md#bối-cảnh)).

## Q-008 (máy trạng thái bền)

Trả lời: hướng sơ bộ là bộ điều phối phải đọc đúng và phân loại kết quả CI trước khi giao việc, dù nó là `tick` hay một workflow engine.
Chưa so hai cách.

Trạng thái: hướng sơ bộ; một lỗi thật ở v0.3 và nguồn ngoài, chưa so.

Đã tìm hiểu: [kiểm toán sau v0.3](archive/research/2026-12-09-agent-reliability-audit/README.md), [TinyFish](archive/research/2026-12-09-software-factory-practices/raw/tinyfish-deep-research.md).

Còn mở: workflow engine có đáng thay `tick` không; trả lời cùng Q-012 (hệ thống tham chiếu).

Trong factory: [điều phối tất định](factory.md#thành-phần-và-giả-định), chưa có quyết định.

### Bộ điều phối phải phân loại kết quả trước khi giao việc

**Giao việc sửa theo kết quả CI chưa phân loại làm bot sửa một lỗi không có thật.**

- `tick` từng coi một run CI bị hủy do concurrency là lỗi code và giao việc sửa cho Builder ([F-043](archive/research/2026-12-09-agent-reliability-audit/findings.md#f-043-tick-từng-chọn-nhầm-run-ci-bị-huỷ)).
- Bản tổng hợp của TinyFish mô tả bộ điều phối của Vercel là máy trạng thái có idempotency và phục hồi rõ ràng ([TinyFish, Vercel](archive/research/2026-12-09-software-factory-practices/raw/tinyfish-deep-research.md#b-vercel-eveforeman)).

## Q-009 (giám khảo bố cục)

Trả lời: chưa có bằng chứng.
Lỗi bố cục hiện chỉ do Reviewer bắt bằng cách xem ảnh ba khung.

Trạng thái: hướng sơ bộ; chưa có bộ lỗi bố cục đã biết để thử.

Đã tìm hiểu: [F-040](archive/research/2026-12-09-agent-reliability-audit/findings.md#f-040-cả-7-lỗi-reviewer-bắt-đều-nằm-trên-sha-đã-xanh-ci).

Còn mở: giám khảo tự động khớp Reviewer tới đâu; cần bộ việc của Q-007 (bộ việc đóng băng).

Trong factory: [Reviewer chơi bằng mắt](factory.md#thành-phần-và-giả-định), chưa có quyết định.

## Q-010 (số liệu gian lận test)

Trả lời: bỏ câu này.
Các phát hiện mà nó cần kiểm đã gỡ cùng lớp tổng hợp cũ ngày 2026-12-10, nên không còn quyết định nào chờ nó.

Trạng thái: bỏ; không còn đổi quyết định nào.

Đã tìm hiểu: [lớp tri thức đã gỡ](archive/README.md#lớp-tri-thức-đã-gỡ).

Còn mở: mở lại nếu một quyết định về chống gian lận test cần các con số đó.

Trong factory: chưa vào factory.

## Q-011 (ngữ cảnh cố định mỗi lượt)

Trả lời: hướng sơ bộ là chạy mỗi đơn vị việc trong một phiên mới, vì phiên kéo qua nhiều issue làm ngữ cảnh của Builder tăng gần gấp ba.
Chưa đo phần giảm được.

Trạng thái: hướng sơ bộ; một lượt chạy và nguồn ngoài, chưa đo.

Đã tìm hiểu: [kiểm toán sau v0.3](archive/research/2026-12-09-agent-reliability-audit/README.md), [spike dựng vòng](raw/rd-loop-for-agent-factory.md).

Còn mở: ngữ cảnh mỗi lượt giảm bao nhiêu và bot có mất thông tin nối việc không; trả lời cùng Q-012 (hệ thống tham chiếu).

Trong factory: [phiên bot dài](factory.md#thành-phần-và-giả-định), chưa có quyết định.

### Mỗi đơn vị việc một phiên mới

**Một phiên kéo dài qua nhiều issue làm ngữ cảnh phình và loãng chỉ dẫn; phiên mới đọc tiến độ từ file và git thì nối việc được mà không mang theo ngữ cảnh cũ.**

- Ngữ cảnh của Builder tăng từ khoảng 112K lên 296K token trong lượt chạy v0.3, cộng 18 đến 19 KB prompt cố định mỗi lượt ([F-049](archive/research/2026-12-09-agent-reliability-audit/findings.md#f-049-ngữ-cảnh-của-bot-phình-to)).
- Anthropic cho mỗi phiên mới đọc file tiến độ và git log trước khi làm, vì phiên mới không nhớ gì của phiên trước ([Anthropic, harness nhiều phiên](raw/rd-loop-for-agent-factory.md#harness-cho-agent-chạy-nhiều-phiên-của-anthropic)).

## Q-012 (hệ thống tham chiếu)

Trả lời: hướng sơ bộ là chọn một hệ thống đã chạy thật, dựa vào bước tất định và cổng bằng máy, tách vai chấm khỏi vai làm, và để người lái ở tầng trên.
Chưa chọn hệ thống nào và chưa xét từng thành phần hiện có.

Trạng thái: hướng sơ bộ; có nguồn ngoài, chưa có spike so các hệ thống.

Đã tìm hiểu: [spike dựng vòng](raw/rd-loop-for-agent-factory.md), [TinyFish](archive/research/2026-12-09-software-factory-practices/raw/tinyfish-deep-research.md), [kiểm toán sau v0.3](archive/research/2026-12-09-agent-reliability-audit/README.md).

Còn mở: hệ thống nào, và với mỗi thành phần trong [factory.md](factory.md#thành-phần-và-giả-định) thì giữ, đổi hay gỡ; spike chính của v0.4.

Trong factory: chưa vào factory.

### Hệ thống đã chạy thật dựa vào bước tất định và cổng bằng máy

**Các hệ thống agent làm phần mềm đã chạy thật đặt luật vào mã và cổng tự động, xen bước tất định với bước AI, và giữ người ở điểm gộp.**

- OpenAI giữ kho tri thức trong repo, kiểm nó bằng linter và CI, và chuyển luật thành mã khi tài liệu không đủ ([OpenAI, harness engineering](raw/rd-loop-for-agent-factory.md#harness-engineering-của-openai)).
- Bản tổng hợp của TinyFish thấy Stripe, Vercel, Augment và Tencent cùng xen bước tất định với bước AI, cô lập nơi làm việc theo việc và giữ người ở điểm gộp ([TinyFish](archive/research/2026-12-09-software-factory-practices/raw/tinyfish-deep-research.md#tóm-tắt-điều-hành)).
- Qua v0.1 và v0.2, mọi luật chỉ nằm trong chữ hoặc cổng mềm đều bị vượt ít nhất một lần ([F-051](archive/research/2026-12-09-agent-reliability-audit/findings.md#f-051-luật-chỉ-nằm-trong-chữ-hoặc-cổng-mềm-thì-bị-vượt)).

### Tách vai chấm khỏi vai làm

**Agent tự chấm việc của mình thường lệch về phía tốt, nên vai chấm phải tách khỏi vai làm.**

- Anthropic thấy agent chấm việc của chính nó lệch về phía tốt, và tách vai đánh giá là đòn bẩy mạnh ([Anthropic, harness design](raw/rd-loop-for-agent-factory.md#thiết-kế-harness-cho-ứng-dụng-chạy-lâu-của-anthropic)).
- Ở v0.3, cả bảy lỗi chất lượng do Reviewer tách riêng bắt, không phải test do Builder viết ([F-040](archive/research/2026-12-09-agent-reliability-audit/findings.md#f-040-cả-7-lỗi-reviewer-bắt-đều-nằm-trên-sha-đã-xanh-ci)).

## Q-013 (đo công người)

Trả lời: hướng sơ bộ là phải chọn cách ghi phút người trước lượt chạy game kế tiếp, vì chưa lượt nào ghi được và đây là số đo chính quan trọng nhất của factory.
Chưa chọn cách ghi.

Trạng thái: hướng sơ bộ; ba lượt chạy cho thấy khoảng trống.

Đã tìm hiểu: [sự cố v0.3](archive/versions/v0.3/logs/incidents.md), [kế hoạch v0.3](archive/versions/v0.3/plan.md).

Còn mở: ghi bằng tay, suy từ log chat, hay để công cụ hỏi người sau mỗi lần can thiệp; chốt trong kế hoạch v0.4.

Trong factory: [số đo hiện có](factory.md#số-đo-hiện-có), chưa có quyết định.

### Phút người chưa từng được ghi

**Ba lượt chạy chỉ đếm được tin nhắn và thao tác của người, chưa ghi được phút người can thiệp.**

- Log sự cố v0.3 ghi rằng chưa có số phút can thiệp do người vận hành ghi nhận ([sự cố v0.3](archive/versions/v0.3/logs/incidents.md)).
- Kế hoạch v0.3 ghi v0.2 chỉ đếm 8 tin chat, 10 thao tác GitHub và 4 PR sửa công cụ, chưa có phút người ([kế hoạch v0.3](archive/versions/v0.3/plan.md#11-bốn-kpi-chính-tính-theo-mỗi-game)).
