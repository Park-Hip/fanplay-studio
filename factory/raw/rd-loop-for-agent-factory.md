# Dựng vòng R&D cho factory

Ngày: 2026-12-11. Trạng thái: đóng băng; đã đọc đủ nguồn trong hạn giờ, và đề xuất đã vào thẳng [README của vòng](../README.md).

## Đọc nhanh

- Lượt này hỏi: khi đem vòng R&D của dự án `intern/rd` sang factory, cái gì giữ nguyên và cái gì phải đổi.
- Vòng của `rd` sinh ra để nghiên cứu một khung kiến thức, còn factory là một hệ thống agent đang chạy thật, nên cần thêm bốn thứ.
- Bốn thứ đó là: ghi giả định của từng thành phần, hai loại thí nghiệm, sự cố là phát hiện, và bước đọc bản ghi của bot trước khi rút ra.
- Phần còn lại của vòng `rd` dùng được nguyên vẹn, chỉ đổi tên theo miền.
- Người vận hành áp dụng đề xuất ở cuối file thẳng vào vòng, rồi bỏ mọi ADR và câu hỏi cũ để nghiên cứu lại từ đầu; bước tiếp theo là lập kế hoạch v0.4.

## Câu hỏi của lượt

Câu hỏi: dựng vòng R&D cho factory thế nào, khi vòng gốc của `intern/rd` sinh ra cho nghiên cứu kiến thức chứ không cho một hệ thống agent đang vận hành?
Quyết định mở khóa: áp dụng vòng R&D của `intern/rd` cho factory; người vận hành chọn thẳng trong lượt này, nên không còn ADR riêng.
Hạn giờ: 2 giờ.
Điều kiện dừng: biết phần nào của vòng `rd` dùng nguyên được, và mỗi phần phải đổi có ít nhất một nguồn cấp B trở lên đứng sau.

## Cách thu

Đọc toàn bộ `rd/` của repo `intern` tại commit `269db42`: README của vòng, `framework.md`, `questions.md`, `answers.md`, danh mục quyết định, ADR-0025, tổng kết v0.1, kế hoạch v0.2, một thí nghiệm và máy kiểm `tools/check-docs.py`.
Đọc `factory/` của repo này tại commit `d6f6889`, cùng lớp tổng hợp đã gỡ ở commit `071feff` qua `git show`.
Dùng WebSearch chế độ standard cho bốn truy vấn để tìm nguồn gốc, rồi đọc toàn văn sáu trang bằng WebFetch.
Chỉ dùng câu trích từ trang đã đọc toàn văn; đoạn trích của kết quả tìm kiếm chỉ dùng để tìm đầu mối.
Không quét thị trường thêm, vì lượt [`2026-12-09-software-factory-practices`](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/research/2026-12-09-software-factory-practices/raw/tinyfish-deep-research.md) đã có.

## Nguồn đã đọc

### Vòng R&D của intern/rd

Nguồn: repo `intern` tại commit `269db42`, các file `rd/README.md`, `rd/versions/v0.1/review.md` và `rd/decisions/adr-0025-answers-before-process.md`, hồ sơ nội bộ của người vận hành, cấp bằng chứng A cho điều tổng kết v0.1 ghi nhận, các luật còn lại là thiết kế chưa đo.
Vị trí trích: mục "Một vòng phiên bản", "Lượt nghiên cứu là một spike", "Từ bằng chứng tới khung" của README; mục "Sửa vòng R&D" của tổng kết v0.1.

Vòng có năm bước: hỏi, quyết, dựng và đo, rút ra, học; mỗi vòng khoảng một tuần, thời gian cố định và phạm vi co giãn.
Bốn lối vào, mỗi file không quá 150 dòng, cho biết ta đang tin gì mà không cần đọc nghiên cứu: khung hiện hành, bản demo, kế hoạch vòng, danh mục câu hỏi.
Tri thức đi qua bốn tầng, mỗi điều viết một lần: phát hiện, câu trả lời (mỗi ý từ hai phát hiện trở lên), quyết định (ADR có bảng căn cứ), khung.
Nghiên cứu chỉ mở như spike, có bốn dòng viết trước: câu hỏi, quyết định mở khóa, hạn giờ, điều kiện dừng.
Thí nghiệm có thẻ thử viết trước khi chạy và thẻ học viết sau.
Máy kiểm bắt các luật trên, và luật mới chỉ thêm khi nó bắt một lỗi đã thật sự xảy ra.
Tổng kết v0.1 ghi rằng khi đóng vòng, chỉ khoảng một phần mười nguồn của các lượt quét rộng được quyết định nào dùng tới, còn lượt theo câu hỏi dùng gần hết.

> Nghiên cứu chỉ mở theo một câu hỏi, khi thiếu một câu trả lời có thể đổi quyết định, và luôn có hạn giờ.

> Từ một câu hỏi, người đọc phải đi qua khoảng sáu file để ghép câu trả lời, và bốn câu hỏi không có đường đọc nào.

### Hiện trạng tri thức của factory

Nguồn: `factory/` tại commit `d6f6889` và lớp tổng hợp đã gỡ ở commit `071feff`, hồ sơ của repo này, cấp bằng chứng A.
Vị trí trích: `factory/README.md`, `factory/decisions/`, `factory/versions/v0.3/`, `git show 071feff^:docs/factory/research/questions.md`.

Factory có mười ADR nhưng không ADR nào có bảng căn cứ trỏ về bằng chứng; lý do viết thành đoạn văn.
Lớp tổng hợp gồm 24 practice, 11 câu hỏi, sổ luật và bảng chỉ số đã bị gỡ ngày 2026-12-10, nên hiện không có chỗ nào cho biết factory đang tin gì.
Mười một câu hỏi của lớp đó chưa câu nào có câu trả lời, và mỗi câu chờ một practice chứ không chờ một quyết định.
Nghiên cứu nằm theo ngày trong `research/`, phần lớn là quét rộng; hai lượt không gắn với quyết định nào.
Kế hoạch v0.3 có "đích" cho bốn KPI nhưng không có thẻ thử, và v0.3 được đóng mà không có phân tích.
Điểm mạnh là số đo: mọi con số KPI do `pnpm factory report` sinh ra ([ADR cũ về KPI](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-007-factory-kpis.md)), và mỗi phiên bản giữ log thật trong `versions/vX.Y/logs/`.

> v0.3 đã đóng. Factory sẽ được làm lại bằng cách áp dụng một hệ thống đã được kiểm chứng, thay vì tiếp tục vá từng chỗ.

### Đánh giá agent của Anthropic

Nguồn: [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents), Mikaela Grace và cộng sự, Anthropic, 2026-01-09, cấp bằng chứng B.
Vị trí trích: các mục "Capability vs. regression evals", "How to think about non-determinism in evaluations for agents", "Step 0. Start early", "Step 6: Check the transcripts", "How evals fit with other methods".

Bài tách bộ thử năng lực, bắt đầu ở tỷ lệ đạt thấp, khỏi bộ thử hồi quy, giữ gần 100% để phát hiện agent tệ đi.
Vì đầu ra của mô hình đổi giữa các lần chạy, bài chạy nhiều lần thử cho mỗi việc; pass^k là xác suất mọi lần đều đạt, hợp với agent cần ổn định.
Bộ thử nên bắt đầu nhỏ, từ 20 đến 50 việc lấy từ lỗi thật.
Bài nhấn mạnh phải đọc bản ghi của agent, vì không đọc thì không biết bộ chấm có đúng không.
Đánh giá tự động, theo dõi khi vận hành và người duyệt định kỳ là ba lớp bổ sung nhau.

> pass^k measures the probability that all k trials succeed.

> In reality, 20-50 simple tasks drawn from real failures is a great start.

> You won't know if your graders are working well unless you read the transcripts and grades from many trials.

> automated evals for fast iteration, production monitoring for ground truth, and periodic human review for calibration.

### Thiết kế harness cho ứng dụng chạy lâu của Anthropic

Nguồn: [Harness design for long-running apps](https://www.anthropic.com/engineering/harness-design-long-running-apps), Prithvi Rajasekaran, Anthropic, 2026-03-24, cấp bằng chứng B.
Vị trí trích: các mục "Why naive implementations fall short", "Iterating on the harness", "Removing the sprint construct", "What comes next".

Bài dựng harness ba vai: lập kế hoạch, làm, và đánh giá; tách vai đánh giá khỏi vai làm vì agent tự chấm việc của mình thường lệch về phía tốt.
Vai đánh giá được chỉnh bằng cách đọc log của nó và thêm ví dụ có điểm chi tiết; mỗi tiêu chí có ngưỡng cứng.
Mỗi thành phần của harness là một giả định về điều mô hình chưa tự làm được, và giả định đó cũ đi khi mô hình mạnh lên.
Cách bài cải tiến harness là gỡ từng thành phần một rồi xem kết quả cuối đổi thế nào; cắt mạnh một lần đã thất bại.
Bài không công bố bảng số cho các lần gỡ; thước đo là chất lượng ứng dụng khi người xem lại sản phẩm và log.
Một lần chạy đủ harness tốn khoảng 6 giờ và 200 USD so với 20 phút và 9 USD khi chạy một agent, nên chi phí mỗi lần thử là lớn.

> every component in a harness encodes an assumption about what the model can't do on its own.

> removing one component at a time and reviewing what impact it had on the final result.

> stripping away pieces that are no longer load-bearing to performance.

### Harness cho agent chạy nhiều phiên của Anthropic

Nguồn: [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents), Justin Young, Anthropic, 2025-11-26, cấp bằng chứng B.
Vị trí trích: các mục "The long-running agent problem", "Feature list", "Testing".

Phiên đầu tạo script khởi động, file ghi tiến độ và commit đầu; mỗi phiên sau đọc tiến độ và git log trước khi làm.
Danh sách tính năng để ở JSON vì mô hình ít sửa sai JSON hơn Markdown, và agent chỉ được đổi trường đạt hay chưa.
Agent kiểm từ đầu đến cuối tốt hơn hẳn khi được yêu cầu rõ dùng công cụ tự động trình duyệt và thử như người dùng.

> we landed on using JSON for this, as the model is less likely to inappropriately change or overwrite JSON files compared to Markdown files.

> Providing Claude with these kinds of testing tools dramatically improved performance.

### Harness engineering của OpenAI

Nguồn: [Harness engineering: leveraging Codex in an agent-first world](https://openai.com/index/harness-engineering/), Ryan Lopopolo, OpenAI, 2026-02-11, cấp bằng chứng B.
Vị trí trích: các mục "We made repository knowledge the system of record", "Enforcing architecture and taste", "Entropy and garbage collection", "What 'agent-generated' actually means".

Kho tri thức trong repo là bản chính thức; `AGENTS.md` khoảng 100 dòng chỉ là mục lục, vì file hướng dẫn lớn chiếm ngữ cảnh, cũ nhanh và khó kiểm bằng máy.
Tài liệu thiết kế có chỉ mục và trạng thái đã kiểm chứng; một tài liệu chấm chất lượng từng phần và theo dõi khoảng trống theo thời gian.
Linter và job CI riêng kiểm kho tri thức còn mới, có link chéo và đúng cấu trúc; một agent định kỳ tìm tài liệu cũ và mở PR sửa.
Khi tài liệu không đủ, luật được chuyển thành mã.
Khi agent làm hỏng, nhóm coi đó là tín hiệu thiếu công cụ, rào chắn hoặc tài liệu, không phải lý do để bảo agent cố hơn.

> give Codex a map, not a 1,000-page instruction manual.

> Dedicated linters and CI jobs validate that the knowledge base is up to date, cross-linked, and structured correctly.

> When documentation falls short, we promote the rule into code

> we treat it as a signal: identify what is missing

### Văn hóa postmortem của Google SRE

Nguồn: [Postmortem Culture: Learning from Failure, SRE Book](https://sre.google/sre-book/postmortem-culture/) và [Postmortem Culture, SRE Workbook](https://sre.google/workbook/postmortem-culture/), Google, cấp bằng chứng B.
Vị trí trích: mục "Google's Postmortem Philosophy", "Best Practice: No Postmortem Left Unreviewed", "Conclusion and Ongoing Improvements" của Book; mục "Why Is This Postmortem Bad?", "Action Items", "Postmortem analysis", "Repeating incidents" của Workbook.

Postmortem không đổ lỗi tìm các nguyên nhân góp phần, không quy cho người hay nhóm nào.
Tiêu chí khi nào phải viết postmortem được đặt trước khi có sự cố.
Mỗi việc tiếp theo có loại (điều tra, giảm nhẹ, sửa, phát hiện, ngăn), mức ưu tiên, một người chịu trách nhiệm và một issue theo dõi.
Ví dụ xấu của Workbook có việc tiếp theo chủ yếu là giảm nhẹ, mọi việc cùng ưu tiên, dùng chữ mơ hồ như "cải thiện", và chỉ một việc có issue.
Sự cố lặp lại là dấu hiệu việc tiếp theo đóng quá chậm hoặc chọn sai; gom nhiều postmortem giúp thấy chủ đề chung.

> For a postmortem to be truly blameless, it must focus on identifying the contributing causes of the incident without indicting any individual or team

> It is important to define postmortem criteria before an incident occurs

> Without a formal tracking process, action items from postmortems are often forgotten.

> An unreviewed postmortem might as well never have existed.

## Đối chiếu vòng rd với nhu cầu của factory

Bảng này là suy luận của ta, không phải bằng chứng; mỗi dòng nêu nguồn ở trên mà nó dựa vào.

| Phần của vòng `rd`                                          | Dùng cho factory                                                         | Lý do                                                                          |
| ----------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| Năm bước, vòng một tuần, thời gian cố định, phạm vi co giãn | Nguyên vẹn                                                               | Không có gì riêng của miền kiến thức                                           |
| Spike bốn dòng có hạn giờ                                   | Nguyên vẹn                                                               | Factory từng quét rộng mà không gắn quyết định, đúng lỗi `rd` đã sửa           |
| Câu hỏi, câu trả lời, ADR có bảng căn cứ                    | Nguyên vẹn                                                               | ADR của factory hiện không truy được về bằng chứng                             |
| `framework.md` là khung đánh giá                            | Đổi thành trang factory hiện hành, thêm cột giả định của từng thành phần | Anthropic: mỗi thành phần là một giả định sẽ cũ đi                             |
| Thí nghiệm một loại, tùy chọn                               | Hai loại: lượt chạy một game, và bộ việc đóng băng chạy lặp              | Một game là n = 1; Anthropic chạy nhiều lần thử và đo pass^k                   |
| Phát hiện từ nguồn, hồ sơ case, thẻ học                     | Thêm sự cố của lượt chạy, theo khung postmortem                          | Log sự cố là bằng chứng cấp A sẵn có; Google SRE                               |
| Bước rút ra                                                 | Thêm việc bắt buộc đọc bản ghi của bot                                   | Anthropic "Read the transcripts"; v0.3 đóng mà không phân tích                 |
| Máy kiểm Python                                             | Đưa vào `pnpm factory docs-check`, có test                               | Repo này dùng Node 24 và đã có `docs-check`; OpenAI kiểm kho tri thức trong CI |
| Bản chính thức trên Lark                                    | Bỏ; repo là bản chính                                                    | Quyết định của người vận hành ngày 2026-12-11                                  |

## Đề xuất

Đây là đề xuất của ta.
Ngày 2026-12-11, người vận hành chọn áp dụng nguyên vòng `intern/rd` và chỉ đổi tên theo miền, xác nhận mười ADR cũ không còn áp dụng, dựng vòng trước rồi refactor ở v0.4, và giữ repo là bản chính thức.
Cùng ngày, người vận hành quyết định bỏ hết ADR và câu hỏi, kể cả ADR ghi đề xuất này, để nghiên cứu lại từ đầu; mục 3, 4 và 8 dưới đây đã sửa theo quyết định đó.

1. Dựng `factory/` theo cấu trúc của `rd/`: `README.md` (vòng), `factory.md` (factory hiện hành), `questions.md`, `answers.md`, `decisions/`, `raw/`, `versions/vX.Y/{plan.md, experiments/, logs/, review.md}`.
2. `factory.md` dài không quá 150 dòng, gồm vai trò, luồng, cổng, KPI; mỗi thành phần có một dòng giả định và điều kiện gỡ, link tới ADR.
3. Xóa mọi ADR cũ; ADR mới đánh số lại từ 001 theo khung có bảng căn cứ.
4. Không giữ câu hỏi cũ; câu hỏi mới đánh số lại từ 001.
5. Thí nghiệm có hai loại, cả hai có thẻ thử viết trước khi chạy: lượt chạy một game với ngưỡng KPI từ `pnpm factory report`, và lượt chạy bộ việc đóng băng k lần khi cần so hai phiên bản factory.
6. Mỗi sự cố trong `logs/incidents.md` là một mục có nguyên nhân góp phần và việc tiếp theo có loại cùng issue; tiêu chí ghi sự cố đặt trước trong kế hoạch vòng.
7. Bước rút ra bắt buộc đọc bản ghi chat và span của bot trước khi viết thẻ học.
8. `research/` đổi thành `raw/`; các lượt cũ bị xóa, chỉ còn trong lịch sử git, và lượt mới là một file một spike.
9. Luật của vòng được kiểm trong `pnpm factory docs-check`, chạy trong `pnpm check`.

## Kiểm điều kiện dừng

Mỗi phần phải đổi ở bảng đối chiếu có ít nhất một nguồn cấp B: giả định thành phần (Anthropic harness design), hai loại thí nghiệm (Anthropic evals), sự cố (Google SRE), đọc bản ghi (Anthropic evals), máy kiểm (OpenAI).
Phần dùng nguyên dựa trên tổng kết v0.1 của `rd`, cấp A.
Điều kiện dừng đã đạt trong hạn giờ.

## Giới hạn

- Chưa đo vòng mới trên factory; mức hợp của nó chỉ biết sau v0.4.
- Bộ việc đóng băng cho factory chưa có; dựng nó là một câu hỏi của v0.4, không phải của lượt này.
- Nguồn của Anthropic và OpenAI mô tả hệ thống của chính họ, với ngân sách lớn hơn nhiều; con số chi phí của họ không dùng để đặt ngưỡng cho factory.
