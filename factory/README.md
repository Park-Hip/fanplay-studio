# Vòng R&D của factory

Ngày: 2026-12-14. Trạng thái: v0.4 dựng lượt một job theo lộ trình từ v0.4 tới v1.0, hạn 2026-12-16; Q-001 (factory tự chạy) mở; ADR-001, ADR-008, ADR-010 và ADR-011 đã chấp nhận, chưa đo trên factory.

## Đọc nhanh

- Factory là dự án R&D: một đội bot làm game YouTube Playables, người duyệt và phát hành.
- Câu hỏi lớn của nó là đội bot có làm ra game đạt chuẩn với ít công người, nhanh, ít lỗi lọt và chi phí rõ ràng hay không.
- Mỗi phiên bản (v0.4...) là một vòng khoảng một tuần: hỏi, quyết, dựng và đo, rút ra, học.
- [Lộ trình](roadmap.md) xếp các phiên bản từ v0.4 tới v1.0 và tầng kiến trúc mỗi phiên bản thêm vào.
- Nghiên cứu chỉ mở theo một câu hỏi, khi thiếu một câu trả lời có thể đổi quyết định, và luôn có hạn giờ.
- Đọc theo thứ tự: [factory hiện hành](factory.md), kế hoạch của vòng đang chạy, [câu hỏi](questions.md).

Vòng này lấy nguyên vòng R&D của dự án `intern/rd` và thêm bốn điểm riêng cho một hệ thống agent đang chạy thật, theo [spike dựng vòng](raw/rd-loop-for-agent-factory.md#đề-xuất).
Factory độc lập với các cổng sản phẩm và với thư mục [`docs/`](../docs/README.md): tiêu chí sản phẩm không phải tiêu chí nghiệm thu của factory, và số đo của factory không phải tiến độ sản phẩm.

## Lối vào

Ba chỗ đầu tiên cho người và agent biết ta đang tin gì và vòng đang ở đâu, mà không phải đọc nghiên cứu.

| Thứ tự | File                         | Trả lời                                                                                                          |
| ------ | ---------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 1      | [factory.md](factory.md)     | Factory hiện chạy thế nào: vai trò, luồng, cổng, số đo, và giả định của từng thành phần                          |
| 2      | `versions/vX.Y/plan.md`      | Vòng hiện tại làm việc gì, việc nào còn nhiều điều chưa biết                                                     |
| 3      | [questions.md](questions.md) | Ta đang hỏi gì, câu trả lời hiện tại của từng câu, và link tới câu trả lời đầy đủ trong [answers.md](answers.md) |

Mỗi file lối vào dài không quá 150 dòng; chi tiết nằm ở file khác và được link tới.
Dòng trạng thái của file lối vào nói vòng đang ở đâu, không chép số đếm đã có trong bảng, vì số chép lại sẽ cũ khi bảng đổi.
Trạng thái của từng việc chỉ ghi trong `plan.md`; issue của vòng link tới đó thay vì chép danh sách việc.
Chỉ khi cần biết vì sao mới mở [quyết định](decisions/README.md); chỉ khi cần kiểm một câu trích mới mở [raw/](raw/README.md).

## Tìm gì ở đâu

| Nơi                                    | Giữ gì                                                                                                           |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| [factory.md](factory.md)               | Factory hiện hành; mỗi thành phần link tới ADR nói vì sao, hoặc ghi rõ chưa có quyết định                        |
| [questions.md](questions.md)           | Mỗi câu hỏi một dòng: phiên bản, trạng thái, câu trả lời hiện tại trong một câu                                  |
| [answers.md](answers.md)               | Câu trả lời đầy đủ của từng câu hỏi: đã tìm hiểu gì, các ý rút ra kèm nguồn, còn mở gì                           |
| [decisions/](decisions/README.md)      | Mỗi quyết định lớn một file ADR ngắn: một đoạn quyết định và lý do, cộng Phương án đã xét và Hệ quả khi đáng ghi |
| `versions/vX.Y/`                       | Mỗi phiên bản một thư mục: `plan.md`, `experiments/`, `logs/`, `review.md`                                       |
| [raw/](raw/README.md)                  | Mỗi lượt nghiên cứu một file; mục của từng nguồn là phát hiện; đây là hồ sơ để kiểm lại                          |
| [archive/](archive/README.md)          | Giai đoạn trước vòng: kế hoạch, log, báo cáo và sự cố của v0.1 đến v0.3; đóng băng, là bằng chứng để link tới    |
| [runbooks/](runbooks/mausbot-setup.md) | Cài và vận hành MausBot                                                                                          |
| [GLOSSARY.md](GLOSSARY.md)             | Thuật ngữ của factory; tài liệu factory dùng đúng các từ này                                                     |
| [roadmap.md](roadmap.md)               | Các phiên bản dự kiến từ v0.4 tới v1.0, mỗi phiên bản thêm gì và xong khi nào                                    |

Code và cấu hình của factory nằm ngoài thư mục này: [`bots/`](../bots/README.md), [`skills/`](../skills/README.md), `tools/factory/` (CLI `pnpm factory`) và [`deploy/`](../deploy/vps/README.md).
Luật chung cho agent nằm ở [`AGENTS.md`](../AGENTS.md).
Kết quả công cụ để nguyên, ảnh lớn và tệp tạm không vào repo; repo là bản chính thức, không có bản trên trang ngoài.

## Một vòng phiên bản

```
1. Hỏi       chọn 1-3 câu hỏi trong questions.md; đặt hạn cho vòng, mặc định một tuần
2. Quyết     viết ADR ở trạng thái đề xuất cho quyết định lớn; viết thẻ thử trước khi chạy
3. Dựng, đo  làm việc nhiều điều chưa biết nhất trước; nghiên cứu chỉ chạy như spike có hạn giờ
4. Rút ra    đọc bản ghi của bot -> phát hiện và thẻ học -> ý trong answers.md -> duyệt ADR -> sửa factory.md
5. Học       viết versions/vX.Y/review.md, cập nhật questions.md, gắn tag git factory-vX.Y
```

Thời gian của vòng cố định, phạm vi co giãn: việc chưa xong trước hạn được cắt hoặc chuyển sang vòng sau và ghi trong `review.md`.
Kế hoạch xếp việc theo mức chưa biết, mỗi việc ở một trong ba trạng thái: Lên dốc khi còn đang tìm cách làm, Xuống dốc khi chỉ còn làm theo cách đã rõ, Xong.
Phiên bản mới chỉ tốt hơn bản trước khi đo được trên cùng biến kiểm soát: cùng máy, cùng model của từng bot, cùng cỡ game.
Kết quả không đạt cũng được ghi, vì nó đổi trạng thái quyết định như kết quả đạt.
Code chỉ có một bản, luôn là bản mới nhất; bản cũ xem bằng `git show factory-vX.Y:<đường dẫn>`.
`raw/`, `answers.md`, `factory.md` và `decisions/` dùng chung cho mọi phiên bản, vì hiểu biết tích lũy qua các vòng.

## Lượt nghiên cứu là một spike

Một lượt nghiên cứu chỉ mở theo một câu hỏi, khi bước 2 hoặc bước 3 thiếu một câu trả lời có thể đổi quyết định.
Quét rộng theo thị trường chỉ dùng để tìm đầu mối; vòng `intern/rd` thấy chỉ khoảng một phần mười nguồn của lượt quét rộng được quyết định nào dùng tới ([spike dựng vòng](raw/rd-loop-for-agent-factory.md#vòng-rd-của-internrd)).
Trước khi bắt đầu, file của lượt trong `raw/` ghi bốn dòng:

```markdown
Câu hỏi: Q-NNN (tên ngắn) <câu hỏi cụ thể của lượt>.
Quyết định mở khóa: [ADR-NNN](../decisions/adr-nnn-<slug>.md).
Hạn giờ: <N> giờ.
Điều kiện dừng: <khi nào câu trả lời đủ để quyết>.
```

Đến nửa hạn giờ, xem lại điều đã biết; nếu chưa có gì dùng được thì đổi cách tìm hoặc dừng.
Hết giờ thì dừng; muốn kéo dài là một quyết định, ghi lý do và số giờ thêm vào chính file đó.
Lượt kết thúc khi câu trả lời của câu hỏi trong `answers.md` có ý mới, kể cả khi ý đó là "chưa đủ bằng chứng".

## Thí nghiệm có thẻ thử và thẻ học

Mỗi thí nghiệm là một file `versions/vX.Y/experiments/<slug>.md`.
Thẻ thử được viết trước khi chạy, để tiêu chí đúng không bị chỉnh theo kết quả; thẻ học được viết sau khi chạy.

```markdown
## Thẻ thử

Ta tin rằng: <giả thuyết>.
Ta kiểm bằng: <cách làm, biến kiểm soát, lệnh chạy lại được>.
Ta đo: <số đo cụ thể, sinh bằng pnpm factory report khi có thể>.
Đúng nếu: <ngưỡng hoặc điều kiện, đặt trước khi chạy>.

## Thẻ học

Ta đã thấy: <kết quả, kèm số đo>.
Ta học được: <điều rút ra, kể cả điều ngoài giả thuyết>.
Vì vậy ta sẽ: [ADR-NNN](../../../decisions/adr-nnn-<slug>.md) <chấp nhận, bác hoặc đo thêm>.
```

Factory có hai loại thí nghiệm:

- **Lượt chạy một game:** đội bot làm trọn một game trên VPS; nó cho thấy cả luồng chạy thật, nhưng là một mẫu, nên kết luận viết "không quan sát thấy" thay vì "đã loại bỏ".
- **Lượt chạy bộ việc đóng băng:** cùng một bộ việc lấy từ lỗi thật, chạy lặp nhiều lần trên hai phiên bản factory để so; cách dựng bộ việc còn là việc phải nghiên cứu.

Mọi con số do `pnpm factory report` sinh ra; số tính tay ghi rõ là tính tay.
Thẻ học là phát hiện cấp A; một ý trong `answers.md` link tới nó bằng `versions/vX.Y/experiments/<slug>.md#thẻ-học`.

## Sự cố là phát hiện

Mỗi lượt chạy giữ log trong `versions/vX.Y/logs/`, xuất bằng `pnpm factory export-log`.
Kế hoạch của vòng đặt trước tiêu chí ghi sự cố; mặc định là người phải gỡ kẹt, lỗi lọt sau khi Reviewer duyệt, sửa công cụ giữa lượt, hoặc một trạng thái đứng im quá hạn.
Mỗi sự cố là một mục `### S<n> <tên ngắn>` trong `logs/incidents.md`, viết không đổ lỗi:

```markdown
### S1 <tên ngắn>

Mốc: <thời điểm, PR, SHA>.
Ảnh hưởng: <phút người, phút đứng im, lỗi lọt>.
Nguyên nhân góp phần: <điều của hệ thống cho phép lỗi xảy ra, không phải bot nào sai>.

| Việc tiếp theo                            | Loại                                         | Issue |
| ----------------------------------------- | -------------------------------------------- | ----- |
| <việc cụ thể, không dùng chữ "cải thiện"> | điều tra, giảm nhẹ, sửa, phát hiện hoặc ngăn | #<n>  |
```

Sự cố lặp lại qua hai vòng mở một câu hỏi mới trong `questions.md`, thay vì thêm một luật vá.
Căn cứ: [Google SRE](raw/rd-loop-for-agent-factory.md#văn-hóa-postmortem-của-google-sre).

## Từ bằng chứng tới factory

| Tầng        | Là gì                                                                   | Nơi                                                                                                         |
| ----------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Phát hiện   | Một điều quan sát được từ một nguồn, một lần đo hoặc một sự cố, có link | Mục nguồn có dòng `Nguồn:` trong `raw/`, thẻ học, mục `### S<n>` của sự cố, mục có tiêu đề trong `archive/` |
| Câu trả lời | Trả lời một câu hỏi; mỗi ý rút ra dựa trên ít nhất hai phát hiện        | `answers.md`, một phần cho mỗi câu hỏi                                                                      |
| Quyết định  | Điều ta sẽ làm, ghi trong một đoạn ngắn kèm lý do                       | Một file ADR trong `decisions/`                                                                             |
| Factory     | Cách factory chạy hiện hành, gom từ các quyết định                      | `factory.md`                                                                                                |

Mỗi điều chỉ được viết một lần; tầng sau tóm ý và link tới tầng trước.
Bước rút ra bắt đầu bằng việc đọc bản ghi chat và span của bot quanh mỗi sự cố, vì không đọc bản ghi thì không biết số đo có đúng không ([Anthropic](raw/rd-loop-for-agent-factory.md#đánh-giá-agent-của-anthropic)).
Nguồn được gọi bằng tên dễ nhận ra, như Anthropic hay Google SRE, để người đọc không cần mở `raw/`.
Bằng chứng mới về một ý đã có thì sửa ý cũ, không thêm ý mới.

## Quyết định là ADR

Chỉ quyết định đổi cách factory chạy mà khó đảo ngược, hoặc đổi luồng, vai trò, cổng hay cách đo, mới là một file `decisions/adr-NNN-<slug>.md`, số bắt đầu từ 001.
ADR chỉ mở khi cả ba điều kiện cùng đúng: khó đảo ngược, người đọc sau này sẽ ngạc nhiên nếu thiếu bối cảnh, và là kết quả của một đánh đổi thật giữa các phương án.
Lựa chọn nhỏ hơn là một dòng trong `plan.md` hoặc README của phần code liên quan.
Thân bài của ADR theo [format của Matt Pocock](https://github.com/mattpocock/skills) đã điều chỉnh cho repo này: tiêu đề, dòng Ngày và Trạng thái của vòng, một đoạn 1 đến 3 câu nói bối cảnh, quyết định và lý do.
Mục Phương án đã xét chỉ thêm khi phương án bị loại đáng để nhớ, và mục Hệ quả chỉ thêm khi hệ quả phía sau không hiển nhiên.
Khi một quyết định bị thay, ADR mới ghi cách cũ trong mục Phương án đã xét, xóa ADR cũ và giữ số của nó trong bảng Đã xóa để không dùng lại.
Khung và trạng thái nằm trong [decisions/README.md](decisions/README.md).
PR nào đổi cách factory chạy thì sửa cả `factory.md`.
Người vận hành duyệt ADR ở bước 4.

## Tổng kết vòng

Mỗi vòng kết thúc bằng `versions/vX.Y/review.md` theo khung:

```markdown
# Tổng kết vX.Y

Ngày: YYYY-MM-DD. Trạng thái: <một câu>.

## Đọc nhanh

## Quyết định đã đổi

| ADR | Từ  | Sang | Vì sao |
| --- | --- | ---- | ------ |

## Đã làm và đã đo

## Chuyển sang vòng sau

## Sửa vòng R&D
```

"Sửa vòng R&D" ghi điều làm vòng chậm hay rối, và sửa luôn README này hoặc máy kiểm.

## Cấp bằng chứng

| Cấp | Nghĩa                                                                               |
| --- | ----------------------------------------------------------------------------------- |
| A   | Ta tự chạy và đo, có lệnh chạy lại được hoặc log trong repo                         |
| B   | Tài liệu chính thức, bài báo khoa học hoặc mã nguồn của chính bên làm ra            |
| C   | Bài viết của bên thứ ba, blog, so sánh, ý kiến, bản tổng hợp của công cụ nghiên cứu |

## Mã và trạng thái câu hỏi

Mỗi câu hỏi có mã `Q-NNN`, cấp tăng dần và không dùng lại khi bỏ.
Số bắt đầu từ 001; câu hỏi của giai đoạn trước đã bị xóa, nên mã của chúng được dùng lại.
Khi nhắc tới, mã luôn đi kèm tên ngắn, ví dụ "Q-NNN (người viết test nghiệm thu)".

| Trạng thái    | Nghĩa                                                                              |
| ------------- | ---------------------------------------------------------------------------------- |
| Mở            | Đã ghi câu hỏi, chưa có lượt nghiên cứu riêng; câu trả lời, nếu có, là hướng sơ bộ |
| Đang tìm hiểu | Có quyết định đề xuất, hoặc đang đọc nguồn hay chạy thí nghiệm                     |
| Có hướng      | Các quyết định trả lời câu hỏi đã được chấp nhận, chưa đo trên factory             |
| Đã đo         | Factory đã chạy và có số đo cho câu trả lời                                        |
| Bỏ            | Không còn đổi quyết định nào; ghi lý do                                            |

## Máy kiểm

`pnpm factory docs-check` (cũng chạy trong `pnpm test`, nên CI bắt) kiểm các luật của vòng trên mọi file trong `factory/` trừ `archive/` và `runbooks/`:

- link và tiêu đề được trỏ tới đều tồn tại, mã `Q-NNN` có trong danh mục câu hỏi, mã `ADR-NNN` có file trong `decisions/` hoặc nằm trong bảng "Đã xóa";
- mỗi file có dòng `Ngày: ... Trạng thái: ...` ngay dưới tiêu đề, không dùng gạch dài, và file lối vào dài không quá 150 dòng;
- mỗi ADR có tên và tiêu đề khớp số, trạng thái khớp danh mục, có đoạn quyết định, và chỉ dùng hai mục tùy chọn Phương án đã xét và Hệ quả;
- mỗi câu hỏi có một phần trong `answers.md` với đủ năm dòng mở đầu, và mỗi ý rút ra có ít nhất hai link tới phát hiện;
- mỗi lượt nghiên cứu chưa đóng băng có đủ bốn dòng, thí nghiệm có thẻ thử và thẻ học trỏ tới một ADR, và `review.md` có đủ các mục.

Luật mới chỉ được thêm khi nó bắt một lỗi đã thật sự xảy ra.

## Căn cứ của vòng

- Vòng gốc và các nguồn của nó (spike, ADR, thẻ thử, Shape Up, atomic research): repo `intern`, `rd/README.md`, tóm trong [spike dựng vòng](raw/rd-loop-for-agent-factory.md#vòng-rd-của-internrd).
- Giả định của từng thành phần và gỡ từng thành phần một: [Anthropic, harness design](raw/rd-loop-for-agent-factory.md#thiết-kế-harness-cho-ứng-dụng-chạy-lâu-của-anthropic).
- Chạy lặp, bộ việc từ lỗi thật, đọc bản ghi: [Anthropic, evals](raw/rd-loop-for-agent-factory.md#đánh-giá-agent-của-anthropic).
- Sự cố không đổ lỗi, việc tiếp theo có loại và issue: [Google SRE](raw/rd-loop-for-agent-factory.md#văn-hóa-postmortem-của-google-sre).
- Kho tri thức trong repo, kiểm bằng máy trong CI: [OpenAI, harness engineering](raw/rd-loop-for-agent-factory.md#harness-engineering-của-openai).
- Lựa chọn của người vận hành khi dựng vòng: [spike dựng vòng](raw/rd-loop-for-agent-factory.md#đề-xuất).
