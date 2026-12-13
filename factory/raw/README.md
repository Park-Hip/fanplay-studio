# Bản nghiên cứu thô

Ngày: 2026-12-13. Trạng thái: các lượt nghiên cứu cho bản đồ MVP đã xóa ngày 2026-12-13 trong lượt dọn dẹp, nội dung còn ở nhánh `archive/factory-mvp-research`; thư mục này giữ [spike dựng vòng](rd-loop-for-agent-factory.md), bốn file nghiên cứu blueprint còn dùng, bốn lượt nghiên cứu cho lượt grill v0.4 ngày 2026-12-13, hai lượt nghiên cứu cho việc cập nhật kế hoạch v0.4 ngày 2026-12-13 và một lượt nghiên cứu cho việc đổi chỗ chạy của Planner và Reviewer ngày 2026-12-13.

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

| Lượt nghiên cứu                                                                                          | Loại                                                                          | Nội dung lưu                                                                                                                                                    |
| -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Dựng vòng R&D cho factory](rd-loop-for-agent-factory.md)                                                | Spike đã đóng băng; đề xuất vào thẳng [README của vòng](../README.md)         | Vòng của `intern/rd`, hiện trạng tri thức của factory, Anthropic evals và harness, OpenAI harness engineering, Google SRE postmortem, bảng đối chiếu và đề xuất |
| [Sản phẩm biến ý tưởng thành game chơi được](idea-to-game-products.md)                                   | Lượt nghiên cứu cho lượt grill v0.4 ngày 2026-12-13                           | Đầu vào, số lần người dùng phải chạm, điểm dừng, cỡ game và chất lượng thật của các sản phẩm biến ý tưởng thành game                                            |
| [Hệ thống agent tự chạy từ yêu cầu tới sản phẩm](autonomous-agent-pipelines.md)                          | Lượt nghiên cứu cho lượt grill v0.4 ngày 2026-12-13                           | Cách hệ thống agent tự lập kế hoạch, chia việc, tự review, đặt trần chi phí và gọi người khi kẹt                                                                |
| [Một game nhỏ cần những quyết định thiết kế nào](small-game-design-decisions.md)                         | Lượt nghiên cứu cho lượt grill v0.4 ngày 2026-12-13                           | Quyết định thiết kế của một game casual nhỏ trên điện thoại và quyết định nào máy tự chọn mặc định được                                                         |
| [Game nào sống được trên YouTube Playables và máy chấm chơi được ra sao](playables-and-auto-playtest.md) | Lượt nghiên cứu cho lượt grill v0.4 ngày 2026-12-13                           | Thể loại và cỡ game trên YouTube Playables, và cách hệ thống tự động đánh giá một game là chơi được                                                             |
| [So sánh luồng Fanplay Studio đề xuất với các software factory](factory-flow-comparison.md)              | Lượt nghiên cứu cho việc cập nhật kế hoạch v0.4 ngày 2026-12-13               | Đối chiếu luồng đề xuất với các software factory khác, gồm token cho bước chuyển, đọc lại trạng thái mỗi lượt chạy và đối soát bằng workflow chạy theo lịch     |
| [Tự động hóa làm game: sản phẩm đang làm gì và người mới cần biết gì](game-building-guide.md)            | Lượt nghiên cứu cho việc cập nhật kế hoạch v0.4 ngày 2026-12-13               | Sản phẩm tự động hóa làm game, pipeline từ bản thô tới trình bày, cách máy tự chứng minh qua màn bằng thao tác thật và mẫu góp ý cho Chief of Staff             |
| [Agent của factory chạy ở đâu, xác thực thế nào và tốn bao nhiêu](agent-hosting-options.md)              | Lượt nghiên cứu cho việc đổi chỗ chạy của Planner và Reviewer ngày 2026-12-13 | Nơi chạy agent cho GitHub, cách xác thực trên repo public, chi phí theo API và theo lượt chạy thật, cùng lỗi vận hành hay gặp                                   |
