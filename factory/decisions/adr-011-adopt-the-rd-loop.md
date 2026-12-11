# ADR-011: Áp dụng nguyên vòng R&D của intern/rd cho factory, thêm bốn điểm cho hệ thống agent chạy thật

Ngày: 2026-12-11. Trạng thái: đề xuất; người vận hành duyệt khi gộp PR dựng vòng, bốn điểm thêm chưa đo.

## Đọc nhanh

- Vấn đề: sau ba phiên bản, factory không có chỗ nào cho biết nó đang tin gì, ADR không truy được về bằng chứng, và nghiên cứu không gắn với quyết định.
- Quyết định: lấy nguyên vòng R&D của dự án `intern/rd`, chỉ đổi tên theo miền, và thêm bốn điểm cho một hệ thống agent chạy thật.
- Hệ quả: giai đoạn v0.1 đến v0.3 cùng ADR-001 đến ADR-010 vào `archive/` và không còn hiệu lực; refactor factory là v0.4, vòng đầu tiên chạy theo vòng mới.
- Căn cứ: hai ràng buộc từ người vận hành; các lý do còn lại là phát hiện đơn lẻ từ nguồn cấp A và B, nên độ tin thấp.

## 1. Bối cảnh

Quyết định này đổi cách factory làm R&D cho mọi câu hỏi, bắt đầu từ Q-012 (hệ thống tham chiếu).
Ngày 2026-12-10, người vận hành quyết định làm lại factory bằng một hệ thống đã kiểm chứng thay vì vá từng chỗ, và gỡ lớp tri thức tổng hợp cũ.
Ngày 2026-12-11, người vận hành chọn vòng R&D của `intern/rd` làm hệ thống đó cho phần R&D, và xác nhận ADR-001 đến ADR-010 không còn áp dụng.
Lượt nghiên cứu cho quyết định này là [spike dựng vòng](../raw/rd-loop-for-agent-factory.md).

## 2. Căn cứ

| Mã  | Điều ta dựa vào                                                                                                        | Bằng chứng                                                                                                            | Độ tin    |
| --- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------- |
| C1  | Factory được làm lại bằng một hệ thống đã kiểm chứng, không vá từng chỗ; ADR-001 đến ADR-010 không còn áp dụng         | Ràng buộc: [quyết định của người vận hành](../archive/README.md#vì-sao-đóng-giai-đoạn)                                | Ràng buộc |
| C2  | Áp dụng nguyên vòng `intern/rd`, đổi tên theo miền; repo là bản chính, không có trang ngoài                            | Ràng buộc: [lựa chọn của người vận hành](../raw/rd-loop-for-agent-factory.md#đề-xuất)                                 | Ràng buộc |
| C3  | Vòng `intern/rd` đã chạy một vòng và tự sửa các điểm làm nó chậm, như lượt quét rộng ít được dùng                      | [Vòng R&D của intern/rd](../raw/rd-loop-for-agent-factory.md#vòng-rd-của-internrd)                                    | Thấp      |
| C4  | Factory hiện không có chỗ cho biết đang tin gì, ADR không có bảng căn cứ, và 11 câu hỏi cũ chưa câu nào có câu trả lời | [Hiện trạng tri thức của factory](../raw/rd-loop-for-agent-factory.md#hiện-trạng-tri-thức-của-factory)                | Thấp      |
| C5  | Mỗi thành phần của harness là một giả định sẽ cũ đi; cải tiến bằng cách gỡ từng thành phần một                         | [Anthropic, harness design](../raw/rd-loop-for-agent-factory.md#thiết-kế-harness-cho-ứng-dụng-chạy-lâu-của-anthropic) | Thấp      |
| C6  | Đầu ra của agent đổi giữa các lần chạy, nên cần chạy lặp một bộ việc từ lỗi thật và đọc bản ghi                        | [Anthropic, evals](../raw/rd-loop-for-agent-factory.md#đánh-giá-agent-của-anthropic)                                  | Thấp      |
| C7  | Sự cố được ghi không đổ lỗi, với tiêu chí đặt trước và việc tiếp theo có loại và issue                                 | [Google SRE](../raw/rd-loop-for-agent-factory.md#văn-hóa-postmortem-của-google-sre)                                   | Thấp      |
| C8  | Kho tri thức trong repo được giữ đúng bằng linter và CI, không bằng lời dặn                                            | [OpenAI, harness engineering](../raw/rd-loop-for-agent-factory.md#harness-engineering-của-openai)                     | Thấp      |

## 3. Phương án đã xét

| Phương án                                                                                                                        | Được                                                                                                                                          | Mất                                                                                     | Kết quả  |
| -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------- |
| A. Giữ `factory/` như sau ngày 2026-12-10: ADR cũ, nghiên cứu theo ngày, không lớp tổng hợp                                      | Không phải sửa gì                                                                                                                             | Không chỗ nào cho biết factory đang tin gì (C4); trái quyết định làm lại (C1)           | Loại     |
| B. Lai: giữ cấu trúc cũ, chỉ thêm câu hỏi, câu trả lời và thẻ thử                                                                | Ít thay đổi                                                                                                                                   | Lại là vá từng phần (C1); ADR cũ vẫn không truy được về bằng chứng (C4)                 | Loại     |
| C. Tự thiết kế một vòng mới sau khi nghiên cứu thêm                                                                              | Hợp miền ngay từ đầu                                                                                                                          | Không phải hệ thống đã kiểm chứng (C1); bỏ qua bài học vòng `intern/rd` đã trả giá (C3) | Loại     |
| D. Lấy nguyên vòng `intern/rd`, thêm giả định thành phần, hai loại thí nghiệm, sự cố là phát hiện và máy kiểm trong `docs-check` | Hệ thống đã chạy và tự sửa (C3); đúng lựa chọn của người vận hành (C1, C2); hợp hệ thống chạy thật (C5, C6, C7); luật được kiểm bằng máy (C8) | Phải chuyển giai đoạn cũ vào archive và viết lại máy kiểm bằng TypeScript               | **Chọn** |

**Kết luận:** chọn D vì nó là hệ thống đã chạy và tự sửa (C3), đúng lựa chọn của người vận hành (C1, C2), và bốn điểm thêm có nguồn cho một hệ thống agent chạy thật (C5, C6, C7, C8).

## 4. Quyết định

Ta sẽ:

1. Dựng `factory/` theo vòng trong [README](../README.md): `factory.md`, `questions.md`, `answers.md`, `decisions/`, `raw/`, `versions/` (C2).
2. Chuyển v0.1 đến v0.3, ADR-001 đến ADR-010 và `research/` vào [archive/](../archive/README.md); chúng là bằng chứng để link tới, chỉ sửa đường dẫn (C1).
3. Giữ mã Q-001 đến Q-011 cho câu hỏi còn đứng, câu mới từ Q-012; ADR mới từ ADR-011 (C1, C4).
4. Ghi giả định của từng thành phần trong `factory.md`, và xét lại từng thành phần bằng cách gỡ hoặc đổi một cái mỗi lần (C5).
5. Có hai loại thí nghiệm, đều có thẻ thử viết trước: lượt chạy một game, và lượt chạy bộ việc đóng băng lặp nhiều lần (C6).
6. Ghi sự cố không đổ lỗi theo tiêu chí đặt trước, việc tiếp theo có loại và issue; sự cố lặp lại mở câu hỏi mới (C7).
7. Bắt đầu bước rút ra bằng việc đọc bản ghi của bot (C6).
8. Kiểm luật vòng trong `pnpm factory docs-check`, chạy trong `pnpm test` (C8).

## 5. Hệ quả

Factory có ba lối vào cho biết nó đang tin gì, mỗi câu trả lời truy được về phát hiện qua tối đa hai link.
Các tài liệu sống như `AGENTS.md`, `bots/` và `skills/` vẫn link tới ADR cũ trong archive như lịch sử, cho tới khi v0.4 viết lại chúng.
Máy kiểm bắt cả link tới tiêu đề, nên đổi tên một tiêu đề phải sửa mọi link tới nó.
Mọi câu trả lời hiện là hướng sơ bộ; v0.4 là vòng đầu tiên có thẻ thử và số đo theo vòng mới.

## 6. Xem lại khi

Hai vòng liên tiếp có review ghi vòng làm chậm việc dựng factory hơn là giúp, hoặc người vận hành vẫn không tìm được câu trả lời của một câu hỏi trong hai bước.
