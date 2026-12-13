# Bản nghiên cứu thô

Ngày: 2026-12-12. Trạng thái: hai lượt đã đóng băng, spike dựng vòng và một lượt quét rộng tìm đầu mối cho v0.4; một báo cáo Warp Factories gắn Q-003 đang mở.

## Đọc nhanh

Mỗi file giữ toàn bộ nội dung của một lượt nghiên cứu, và mỗi mục nguồn trong đó là một phát hiện.
Một lượt là một spike: mở khóa một quyết định trong [decisions/](../decisions/README.md) và có hạn giờ, theo [luật spike](../README.md#lượt-nghiên-cứu-là-một-spike).
Người đọc không cần mở thư mục này: câu trả lời nằm trong [answers.md](../answers.md), còn factory hiện hành nằm trong [factory.md](../factory.md).
Nghiên cứu theo ngày của giai đoạn trước vòng đã bị xóa và chỉ còn trong lịch sử git.
Bước tiếp theo là chỉ mở lượt mới khi một quyết định thiếu căn cứ.

## Quy tắc lưu

- Một lượt nghiên cứu là một file, tên tiếng Anh dạng kebab-case, không có ngày hay số phiên bản.
- Dưới tiêu đề có đúng một dòng `Ngày: YYYY-MM-DD. Trạng thái: ...`; lượt đóng băng có trạng thái bắt đầu bằng "đóng băng".
- Phần câu hỏi của lượt có bốn dòng: câu hỏi, quyết định mở khóa (link tới ADR), hạn giờ, điều kiện dừng.
- Mỗi nguồn đã đọc là một mục `###` mở đầu bằng dòng `Nguồn:` có link và cấp bằng chứng, rồi vị trí trích, tóm tắt và trích nguyên văn ngắn.
- Mục tổng hợp hay đề xuất của ta, như bảng đối chiếu, không có dòng `Nguồn:` và không được dùng làm bằng chứng.
- Ghi công cụ đã dùng, truy vấn và cách phân biệt nguồn đã đọc toàn văn với đầu mối chỉ thấy trong kết quả tìm kiếm.
- Trích ngắn phần cần đối chiếu, không chép nguyên trang có bản quyền.
- Kết quả công cụ để nguyên và tệp tạm không vào repo.
- Không lưu dữ liệu thật, thông tin đăng nhập hay token.

Khi nghiên cứu tiếp cùng câu hỏi trong hạn giờ, cập nhật file hiện có; một lượt mới có câu hỏi hoặc quyết định riêng được lưu thành file khác.

## Mục lục

| Lượt nghiên cứu                                                                          | Loại                                                                  | Nội dung lưu                                                                                                                                                                                                   |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Các đội dựng hệ thống agent viết code thế nào](how-teams-build-coding-agent-systems.md) | Quét rộng đã đóng băng; đầu mối cho kế hoạch v0.4                     | Stripe, Spotify, Ramp, Factory, Microsoft, Cognition, Anthropic, OpenAI về điều phối, kiểm chứng, đánh giá và ngữ cảnh; người thực hành trên blog và X; mẫu lặp lại, bất đồng, đối chiếu với log v0.1 đến v0.3 |
| [Dựng vòng R&D cho factory](rd-loop-for-agent-factory.md)                                | Spike đã đóng băng; đề xuất vào thẳng [README của vòng](../README.md) | Vòng của `intern/rd`, hiện trạng tri thức của factory, Anthropic evals và harness, OpenAI harness engineering, Google SRE postmortem, bảng đối chiếu và đề xuất                                                |
| [Đánh giá Warp Factories](warp-factories.md)                                              | Báo cáo tài liệu, gắn Q-003 và chờ quyết định xem lại ADR-001          | Warp Factories từ tổng quan tới blueprint, worker, định nghĩa như code, đầu vào, đo lường, bảo mật và gói cước; đối chiếu với factory hiện hành và đề xuất mượn từng phần |
