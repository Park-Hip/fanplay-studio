# Study: thực tiễn software factory

- **Ngày:** 2026-12-09.
- **Câu hỏi:** Q-001 đến Q-008 trong [questions.md](../../questions.md); câu hỏi gốc là "các nhóm đã chạy software factory thật xây nền tảng thế nào, và Fanplay nên xây lại nền tảng ra sao".
- **Phạm vi:** hệ thống có công bố cách làm (Stripe, Vercel, Anthropic, OpenAI, Clipboard, Upsun, Tencent GCA); StrongDM, Augment, SLSA chỉ ghi nhận qua bản tổng hợp.
- **Kết quả:** [findings.md](findings.md) (F-001 đến F-039).

## Cách làm

1. Chạy TinyFish deep research với câu hỏi về thực tiễn software factory cho game Phaser; bản trả về giữ nguyên ở [raw/tinyfish-deep-research.md](raw/tinyfish-deep-research.md) (62 nguồn, cấp C theo quy ước).
2. Đọc lại bản gốc của các nguồn chính (S-001 đến S-003, S-005 đến S-012) để đối chiếu từng con số và trích dẫn; chỉ các phát hiện đã đối chiếu mới lên cấp A hoặc B.
3. Nguồn chưa đọc lại (S-004, S-013 đến S-017) giữ cấp C và có câu hỏi kiểm lại ([Q-010](../../questions.md)).

## Kết luận ngắn

- Các nhóm chạy thật đều xen bước tất định với bước agent và để code, không để model, quyết định chuyển trạng thái (F-001, F-013, F-033, F-038).
- Vòng sửa luôn có trần, thường là 2 (F-002, F-011, F-034).
- Bộ kiểm chứng phải gần như hoàn hảo và độc lập với người viết code; model tự chấm bài của mình kém (F-018, F-022, F-030).
- Credential ghi và cổng tin cậy nằm ngoài tầm của agent; tin cậy được quyết ở lúc giao việc, không ở prompt (F-009, F-010, F-013).
- Hướng dẫn cho agent là bản đồ ngắn, còn luật thật được đưa vào công cụ có thông báo lỗi dạy cách sửa (F-025, F-026, F-027).
- Mỗi thành phần của harness là một giả định về điều model chưa làm được, nên phải ghi lại để gỡ khi model tốt lên (F-021).

## Giới hạn

- Số liệu năng suất (F-003, F-015, F-028) là do chính tổ chức tự báo, không có nhóm đối chứng.
- Chưa có nguồn nào chạy factory cho game ngắn kiểu Playables ngoài Tencent GCA, và GCA dùng giám khảo VLM thay vì người.
