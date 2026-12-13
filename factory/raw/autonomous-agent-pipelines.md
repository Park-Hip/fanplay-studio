# Lượt B: hệ thống agent tự chạy từ yêu cầu tới sản phẩm, không cần người điều phối

Ngày: 2026-12-13. Trạng thái: Lượt nghiên cứu cho lượt grill v0.4 ngày 2026-12-13.

Câu hỏi: Q-001 (factory tự chạy) Các hệ thống agent code chạy tự động từ một yêu cầu cấp cao tới kết quả xong (không có người chia việc từng bước) tự lập kế hoạch, chia việc, tự review, đặt trần chi phí, và gọi người khi kẹt như thế nào?
Quyết định mở khóa: [ADR-008](../decisions/adr-008-two-touches-ai-reviewer.md).
Hạn giờ: 1,5 giờ.
Điều kiện dừng: Đủ bằng chứng để người vận hành chọn giữa các phương án của lượt grill v0.4 ngày 2026-12-13.

## Tóm tắt cho người không làm game (5-10 câu)

- Các hệ thống thương mại được đọc trong lượt này đều bàn giao một bản đề xuất thay đổi code để người duyệt, thay vì tự ý đưa thay đổi vào bản chính thức [nguồn](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/kick-off-a-task).
- Điểm chung là agent tự đọc kho code, tự thử sửa, tự chạy kiểm tra rồi mới xin người xem kết quả [nguồn](https://openai.com/index/introducing-codex/).
- Khác biệt lớn nhất nằm ở chốt duyệt kế hoạch trước khi sửa code, vì có hệ thống bắt duyệt trước còn có hệ thống chạy luôn rồi mới đưa ra PR [nguồn](https://developers.google.com/jules/api/reference/rest/v1alpha/sessions).
- Khi yêu cầu mơ hồ, hệ thống tốt thường hỏi lại hoặc báo mức tự tin thấp thay vì âm thầm đoán [nguồn](https://www.cognition.ai/blog/devin-2-1).
- Việc kiểm tra thường có ba lớp gồm agent tự chạy thử, agent khác đọc bản thay đổi và người duyệt cuối cùng [nguồn](https://developers.openai.com/codex/cloud/code-review).
- Trần dừng thường là giới hạn thời gian phiên làm việc, số lượt làm việc, số lần thử lại hoặc hạn mức dùng theo tháng [nguồn](https://code.claude.com/docs/en/github-actions).
- Chạy song song được dùng chủ yếu cho các việc nhỏ tách biệt nhau chứ chưa phải mặc định cho toàn bộ sản phẩm [nguồn](https://www.cognition.ai/blog/sept-24-product-update).
- Số đo thành công công bố rất khó so sánh trực tiếp vì mỗi hãng đo trên bài riêng, thời điểm riêng và cách tính riêng [nguồn](https://www.cognition.ai/blog/swe-bench-technical-report).
- Riêng GameGPT có thiết kế chia vai trò làm game khá gần với Fanplay nhưng bản bài báo đã đọc không có số đo định lượng để chứng minh hiệu quả [nguồn](https://arxiv.org/html/2310.08067v2).

## Từng sản phẩm hoặc nguồn

### Devin (Cognition)

- Đầu vào cao nhất là mô tả công việc bằng ngôn ngữ thường gửi qua chat, Slack, Linear hoặc Jira [nguồn](https://www.cognition.ai/blog/how-cognition-uses-devin-to-build-devin).
- Devin tự tìm trong kho code và tự lên cách làm rồi tự sinh câu lệnh khởi đầu chi tiết hơn từ vé công việc [nguồn](https://www.cognition.ai/blog/how-cognition-uses-devin-to-build-devin).
- Từ năm 2025 Devin chấm mức tự tin xanh, vàng hoặc đỏ ở lúc bắt đầu phiên, sau khi lập kế hoạch và khi trả lời câu hỏi về code [nguồn](https://www.cognition.ai/blog/devin-2-1).
- Devin chỉ chờ người duyệt kế hoạch khi nó chưa tự tin, còn lại nó chạy luôn và nhận góp ý không đồng bộ [nguồn](https://www.cognition.ai/blog/devin-2-1).
- Khi mức tự tin chưa xanh, Devin hỏi câu làm rõ và người dùng có thể nâng mức tự tin bằng cách trả lời hoặc hướng dẫn thêm [nguồn](https://www.cognition.ai/blog/devin-2-1).
- Cognition nói mức tự tin xanh làm khả năng có PR được gộp cao gấp hai lần mức đỏ theo dữ liệu của họ [nguồn](https://www.cognition.ai/blog/devin-2-1).
- MultiDevin dùng một Devin điều phối và tối đa mười Devin thợ làm song song rồi gộp các phần thành công vào một nhánh hoặc một PR [nguồn](https://www.cognition.ai/blog/sept-24-product-update).
- MultiDevin được nêu là hợp với việc lặp lại và tách biệt được như sửa lỗi cú pháp, dọn code, di chuyển và tái cấu trúc [nguồn](https://www.cognition.ai/blog/sept-24-product-update).
- Devin Review tự chạy khi PR mở ra, khi có commit mới hoặc khi có người được thêm làm người duyệt [nguồn](https://www.cognition.ai/blog/how-cognition-uses-devin-to-build-devin).
- Devin Review sắp xếp lại diff cho dễ đọc và gắn nhãn nghi vấn lỗi theo mức tự tin [nguồn](https://www.cognition.ai/blog/how-cognition-uses-devin-to-build-devin).
- Nếu Devin Review hoặc bot khác báo lỗi thì Devin tự sửa PR và tự xử lý lỗi CI hoặc lint cho tới khi các kiểm tra đạt [nguồn](https://www.cognition.ai/blog/how-cognition-uses-devin-to-build-devin).
- Người vẫn là người duyệt PR cuối cùng và Cognition nói họ gộp 659 PR do Devin làm trong một tuần gần nhất tính tới bài viết ngày 2026-02-27 [nguồn](https://www.cognition.ai/blog/how-cognition-uses-devin-to-build-devin).
- Devin tự trả lời bình luận trên PR của mình chừng nào phiên làm việc chưa kết thúc và chưa ngủ [nguồn](https://www.cognition.ai/blog/sept-24-product-update).
- Cognition khuyên chia việc lớn thành các việc nhỏ tách biệt trong các phiên riêng và nói thành công tăng theo độ cụ thể của yêu cầu [nguồn](https://www.cognition.ai/blog/how-cognition-uses-devin-to-build-devin).
- Không tìm thấy trần tiền hoặc trần thời gian sản phẩm cụ thể trong các trang Devin đã đọc, ngoài việc bài báo cáo SWE-bench giới hạn thời gian chạy thử là 45 phút cho mục đích đo [nguồn](https://www.cognition.ai/blog/swe-bench-technical-report).
- Số đo SWE-bench ngày 2024-03-15 là 79 trên 570 việc giải quyết thành công tức 13,86 phần trăm trên mẫu ngẫu nhiên 25 phần trăm của bộ 2.294 việc [nguồn](https://www.cognition.ai/blog/swe-bench-technical-report).
- Cách đo SWE-bench đó chỉ đưa mô tả lỗi và kho code cho agent trong lúc chạy và không cho người dùng can thiệp thêm [nguồn](https://www.cognition.ai/blog/swe-bench-technical-report).
- Một thí nghiệm phụ của Cognition cho thấy tỉ lệ đạt tăng lên 23 phần trăm trên 100 việc mẫu khi đưa thêm bài kiểm tra cuối cùng vào đề [nguồn](https://www.cognition.ai/blog/swe-bench-technical-report).
- Đầu ra người nhận là một PR kèm liên kết Devin Review để xem diff đã được sắp xếp [nguồn](https://www.cognition.ai/blog/how-cognition-uses-devin-to-build-devin).

### OpenAI Codex (cloud tasks)

- Đầu vào cao nhất là một câu mô tả việc cần làm trên một kho code được chọn sẵn khi tạo việc [nguồn](https://developers.openai.com/codex/environments/cloud-environments).
- Bài ra mắt ngày 2025-05-16 tự ghi là đã lỗi thời nên các chi tiết dưới đây chỉ dùng để hiểu thiết kế ban đầu [nguồn](https://openai.com/index/introducing-codex/).
- Thiết kế ban đầu cho nhiều việc chạy song song và mỗi việc chạy trong một môi trường đám mây riêng đã nạp sẵn kho code [nguồn](https://openai.com/index/introducing-codex/).
- Codex tự đọc và sửa tệp, tự chạy lệnh kiểm tra, bộ lint và bộ kiểm tra kiểu trong lúc làm việc [nguồn](https://openai.com/index/introducing-codex/).
- Các trang hiện hành đã đọc không có bước người duyệt kế hoạch trước khi Codex bắt đầu sửa code [nguồn](https://developers.openai.com/codex/environments/cloud-environments).
- Người dùng theo dõi tiến độ theo thời gian thật rồi xem kết quả, yêu cầu sửa tiếp, mở PR trên GitHub hoặc tích hợp thay đổi vào môi trường của mình [nguồn](https://openai.com/index/introducing-codex/).
- Bằng chứng bàn giao gồm trích dẫn tới tệp đã sửa, nhật ký terminal và kết quả kiểm tra để người dùng truy lại từng bước [nguồn](https://openai.com/index/introducing-codex/).
- Khi không chắc chắn hoặc gặp kiểm tra thất bại, Codex ở thiết kế ban đầu nói rõ vấn đề thay vì tự giấu [nguồn](https://openai.com/index/introducing-codex/).
- Tài liệu đám mây hiện hành nói Codex tự nhận diện cấu hình thiếu và hỏi giá trị mà nó không tự suy ra được trong lúc dựng môi trường [nguồn](https://developers.openai.com/codex/environments/cloud-environments).
- Tính năng Auto-review dùng một bộ kiểm tra riêng để duyệt các hành động lẽ ra phải chờ người cho phép, nếu bị từ chối thì Codex thử cách an toàn hơn hoặc hỏi người [nguồn](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan).
- Code Review là một tính năng riêng giúp Codex đọc diff của PR và đăng nhận xét như một đồng đội trên GitHub [nguồn](https://developers.openai.com/codex/cloud/code-review).
- Code Review trên GitHub chỉ gắn cờ vấn đề mức P0 và P1 để giữ nhận xét tập trung vào rủi ro cao [nguồn](https://developers.openai.com/codex/cloud/code-review).
- Người dùng có thể bật duyệt tự động cho mọi PR hoặc gắn thẻ trực tiếp bằng lệnh @codex review [nguồn](https://developers.openai.com/codex/cloud/code-review).
- Quy tắc duyệt riêng của kho code được ghi trong tệp AGENTS.md và Codex làm theo quy tắc gần nhất với tệp bị thay đổi [nguồn](https://developers.openai.com/codex/cloud/code-review).
- Bài ra mắt cũ nói thời lượng hoàn thành một việc thường từ 1 tới 30 phút tùy độ phức tạp nhưng trang đó đã tự ghi lỗi thời [nguồn](https://openai.com/index/introducing-codex/).
- Tài liệu hiện hành nói trạng thái máy ảo đã lưu của một việc có thể khôi phục tối đa bảy ngày sau lần bắt đầu hoặc tiếp tục lượt gần nhất [nguồn](https://developers.openai.com/codex/environments/cloud-environments).
- Trang trợ giúp hiện hành nói hạn mức dùng thay đổi theo gói và người dùng phải xem trang giá để biết hạn mức hiện tại [nguồn](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan).
- Khi chạm hạn mức giữa một lượt đang chạy, Codex có thể tiếp tục lượt đó trong giới hạn công bằng rồi sau lượt mới hiện lựa chọn mua thêm tín dụng, dùng lần hoàn hạn hoặc chờ đặt lại [nguồn](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan).
- Trang trợ giúp cũng nói một việc vẫn tốn hạn mức hoặc tín dụng kể cả khi Codex mắc lỗi hoặc làm không xong [nguồn](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan).
- Không tìm thấy con số phần trăm SWE-bench trong phần văn bản đọc được của bài ra mắt vì số liệu nằm trong biểu đồ hình ảnh [nguồn](https://openai.com/index/introducing-codex/).

### GitHub Copilot coding agent

- Đầu vào cao nhất có ba dạng là gán một issue cho Copilot, gửi một prompt mô tả việc hoặc nhờ tạo mới một kho code [nguồn](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/kick-off-a-task).
- Gán issue luôn tạo PR và Copilot xin người duyệt khi làm xong [nguồn](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/kick-off-a-task).
- Copilot chỉ nhận tiêu đề, mô tả và bình luận sẵn có tại thời điểm được gán issue chứ không thấy bình luận thêm vào sau đó [nguồn](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/kick-off-a-task).
- Người dùng có thể thêm prompt tùy chọn khi gán issue để nêu mẫu code, tệp cần sửa hoặc yêu cầu kiểm tra [nguồn](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/kick-off-a-task).
- Khi bắt đầu bằng prompt, phiên làm việc không tự tạo PR trừ khi prompt yêu cầu hoặc người dùng bấm tạo PR khi sẵn sàng [nguồn](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/research-plan-iterate).
- Luồng nghiên cứu, lập kế hoạch và lặp sửa là luồng tùy chọn vì người dùng phải tự yêu cầu lập kế hoạch và duyệt lại kế hoạch cho tới khi vừa ý [nguồn](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/research-plan-iterate).
- Sau khi sửa code trên nhánh, người dùng bấm Diff để xem thay đổi, gửi yêu cầu sửa tiếp hoặc bấm tạo PR khi hoàn tất [nguồn](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/research-plan-iterate).
- Copilot tự chạy kiểm tra tự động và bộ lint trong môi trường phát triển tạm thời của nó để tự kiểm trước khi đẩy thay đổi [nguồn](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/manage-and-track-agents).
- Nhật ký phiên cho thấy suy luận và công cụ Copilot đã dùng để hiểu kho code, sửa đổi và tự kiểm chứng công việc [nguồn](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/manage-and-track-agents).
- Người dùng lái lại phiên bằng prompt tiếp theo mà không cần dừng phiên khi Copilot đi sai hướng hoặc prompt ban đầu cần chỉnh [nguồn](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/manage-and-track-agents).
- Mỗi tin nhắn lái phiên trong lúc đang chạy tốn tín dụng AI theo tài liệu quản lý phiên [nguồn](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/manage-and-track-agents).
- Copilot chỉ làm trên một nhánh tại một thời điểm và mở một PR cho mỗi việc trong phiên chạy trên GitHub Actions hoặc hộp cát đám mây [nguồn](https://docs.github.com/en/copilot/concepts/copilot-surfaces/copilot-on-github).
- Mỗi phiên chạy trên GitHub Actions có thời gian tối đa 59 phút không gia hạn được và phiên dừng nếu vượt quá giới hạn đó [nguồn](https://docs.github.com/en/copilot/concepts/copilot-surfaces/copilot-on-github).
- Trang tính phí legacy cho một nhóm người dùng Pro và Pro+ annual còn dùng cách cũ từ ngày 2026-06-01 nói mỗi phiên cloud agent tốn một premium request nhân hệ số của mô hình [nguồn](https://docs.github.com/en/copilot/reference/copilot-billing/request-based-billing-legacy/copilot-requests).
- Cùng trang legacy đó nói mỗi tin nhắn lái phiên theo thời gian thật cũng tốn một premium request nhân hệ số của mô hình [nguồn](https://docs.github.com/en/copilot/reference/copilot-billing/request-based-billing-legacy/copilot-requests).
- Người dùng hết premium request thì vẫn dùng được các mô hình kèm theo trong tháng với lưu ý có thể bị giới hạn tốc độ [nguồn](https://docs.github.com/en/copilot/reference/copilot-billing/request-based-billing-legacy/copilot-requests).
- Tính năng Agent Merge cho Copilot canh các điểm nghẽn đã chọn trên PR như workflow thất bại hoặc xung đột gộp [nguồn](https://docs.github.com/en/copilot/concepts/copilot-surfaces/copilot-on-github).
- Copilot code review có thể đọc thay đổi của PR, tìm vấn đề tiềm ẩn và đề xuất cách sửa [nguồn](https://docs.github.com/en/copilot/concepts/copilot-surfaces/copilot-on-github).
- Tài liệu nói phép đo nội bộ ban đầu của GitHub cho thấy phiên trong hộp cát đám mây chạy nhanh hơn trung bình so với phiên trên GitHub Actions nhưng không công bố con số [nguồn](https://docs.github.com/en/copilot/concepts/copilot-surfaces/copilot-on-github).
- Không tìm thấy tỉ lệ thành công của Copilot coding agent trong các trang đã đọc [nguồn](https://docs.github.com/en/copilot/concepts/copilot-surfaces/copilot-on-github).

### Google Jules

- Đầu vào cao nhất là một prompt mô tả việc gửi vào một kho GitHub đã kết nối [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-labs/jules/).
- Jules sao chép kho code vào một máy ảo đám mây an toàn và hiểu toàn bộ bối cảnh dự án trước khi làm việc [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-labs/jules/).
- Jules chạy không đồng bộ và có thể xử lý nhiều yêu cầu cùng lúc trong các máy ảo đám mây [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-labs/jules/).
- Jules hiển thị kế hoạch và suy luận trước khi thay đổi code [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-labs/jules/).
- Người dùng duyệt kế hoạch của Jules trong luồng chuẩn và có thể sửa kế hoạch trước, trong và sau khi chạy [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-labs/jules/).
- API của Jules có cờ requirePlanApproval để bắt buộc duyệt kế hoạch rõ ràng trước khi agent bắt đầu làm việc [nguồn](https://developers.google.com/jules/api/reference/rest/v1alpha/sessions).
- Cùng API đó nói nếu không đặt cờ thì kế hoạch sẽ được tự động phê duyệt [nguồn](https://developers.google.com/jules/api/reference/rest/v1alpha/sessions).
- Trạng thái phiên của Jules gồm đang chờ duyệt kế hoạch, đang chờ phản hồi người dùng, đang tạm dừng, thất bại và hoàn thành [nguồn](https://developers.google.com/jules/api/reference/rest/v1alpha/sessions).
- API có chế độ tự động tạo PR mỗi khi một bản vá code cuối cùng được sinh ra trong phiên [nguồn](https://developers.google.com/jules/api/reference/rest/v1alpha/sessions).
- Khi hoàn thành Jules trình bày kế hoạch, suy luận và diff của thay đổi đã làm [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-labs/jules/).
- Không tìm thấy agent review riêng trong các trang Jules đã đọc nên vai trò kiểm tra cuối vẫn thuộc về người dùng xem kế hoạch và diff [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-labs/jules/).
- Bài ra mắt beta ngày 2025-05-20 nói có giới hạn dùng dù truy cập miễn phí trong giai đoạn beta [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-labs/jules/).
- Bài ra mắt chính thức ngày 2025-08-06 nói gói Pro có hạn mức cao gấp năm lần và gói Ultra cao gấp hai mươi lần mức khởi đầu [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-labs/jules-now-available/).
- Hai bài trên không ghi con số hạn mức cụ thể mà trỏ người đọc sang trang jules.google để xem chi tiết [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-labs/jules-now-available/).
- Google nói trong giai đoạn beta có hàng chục nghìn việc được giao và hơn 140.000 cải tiến code được chia sẻ công khai [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-labs/jules-now-available/).
- Con số 140.000 cải tiến là khối lượng được chia sẻ chứ không phải tỉ lệ thành công nên không dùng nó làm bằng chứng hiệu quả [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-labs/jules-now-available/).
- Đầu ra chính thức của một phiên là liên kết phiên và khi có thì một PR gồm URL, tiêu đề và mô tả [nguồn](https://developers.google.com/jules/api/reference/rest/v1alpha/sessions).

### Factory.ai Droids

- Đầu vào cao nhất là một việc mô tả bằng ngôn ngữ thường và khẩu hiệu của sản phẩm là một prompt tới PR [nguồn](https://factory.ai/product/droids).
- Droids tuyên bố tự lo lập kế hoạch, viết code, kiểm tra và tạo PR từ đầu tới cuối [nguồn](https://factory.ai/product/droids).
- Factory tách riêng chế độ lập kế hoạch khỏi mức tự chủ thực thi được phép [nguồn](https://docs.factory.ai/autonomy-and-safety/specification-mode).
- Spec Mode cho Droid nghiên cứu kho code và đề xuất kế hoạch cụ thể trong trạng thái chỉ đọc trước khi sửa code [nguồn](https://docs.factory.ai/autonomy-and-safety/specification-mode).
- Trong Spec Mode Droid không được sửa tệp, đổi cấu hình, tạo commit, khởi động dịch vụ hoặc ghi ra hệ thống ngoài [nguồn](https://docs.factory.ai/autonomy-and-safety/specification-mode).
- Spec Mode vẫn có thể đọc tệp, tìm kiếm kho code, xem tài liệu liên kết và hỏi câu làm rõ [nguồn](https://docs.factory.ai/autonomy-and-safety/specification-mode).
- Sau khi có kế hoạch, người dùng duyệt để chuyển sang làm code hoặc tiếp tục bàn lại kế hoạch [nguồn](https://docs.factory.ai/autonomy-and-safety/specification-mode).
- Mức tự chủ gồm tắt, thấp, vừa và cao quyết định hành động nào chạy không cần hỏi thêm [nguồn](https://docs.factory.ai/autonomy-and-safety/specification-mode).
- Tổ chức có thể đặt trần mức tự chủ cao nhất để người dùng không tự nâng quá giới hạn đó [nguồn](https://docs.factory.ai/autonomy-and-safety/specification-mode).
- Mission Mode dùng cho việc lớn cần một bộ điều phối quản lý nhiều thợ và các mốc kiểm chứng [nguồn](https://docs.factory.ai/autonomy-and-safety/specification-mode).
- Factory Missions bắt đầu bằng việc bàn với Droid để định nghĩa tính năng, mốc và tiêu chí thành công trước khi viết code [nguồn](https://docs.factory.ai/missions/overview).
- Trong lúc lập nhiệm vụ Droid hỏi câu làm rõ và dò các ràng buộc cùng người dùng thay vì nhận một prompt một lần rồi chạy luôn [nguồn](https://docs.factory.ai/missions/overview).
- Sau khi kế hoạch được duyệt, Mission Control quản lý việc thực thi và người dùng can thiệp được khi cần [nguồn](https://docs.factory.ai/missions/overview).
- Đội kiểm chứng chạy ở cuối mỗi mốc để xác minh công việc của mốc đó [nguồn](https://docs.factory.ai/missions/planning).
- Factory nói nhiệm vụ tự kiểm bằng cách chạy ứng dụng như người dùng thật và tự sửa trong lúc làm [nguồn](https://docs.factory.ai/missions/overview).
- Factory khuyến nghị kho code đạt mức sẵn sàng agent tối ưu trở lên và có cách tự động khởi động cùng lái ứng dụng để việc kiểm chứng đáng tin [nguồn](https://docs.factory.ai/missions/overview).
- Factory ước lượng chi phí theo số lượt chạy thợ với công thức xấp xỉ là số tính năng cộng hai lần số mốc [nguồn](https://docs.factory.ai/missions/planning).
- Factory nói công thức trên là sàn chứ không phải trần vì kiểm chứng có thể phát sinh việc sửa thêm và bộ điều phối có thể tạo thêm tính năng sửa lỗi [nguồn](https://docs.factory.ai/missions/planning).
- Factory nêu khoảng 1 tới 500 tính năng là vùng hợp lý cho một Mission và nói đây là kinh nghiệm lập kế hoạch chứ không phải giới hạn cứng [nguồn](https://docs.factory.ai/missions/overview).
- Tài liệu Mission liệt kê một cảnh báo giới hạn thử lại tính năng trong phần xử lý sự cố mà không ghi con số giới hạn trong phần đã đọc [nguồn](https://docs.factory.ai/missions/overview).
- Factory tự đặt câu hỏi mở là chạy song song nhiều agent có thật sự tốt hơn chạy lần lượt hay không [nguồn](https://docs.factory.ai/missions/overview).
- Factory cũng nêu câu hỏi mở về cách tối đa hóa tính đúng đắn và điểm cân bằng giữa chi phí với chất lượng [nguồn](https://docs.factory.ai/missions/overview).
- Không tìm thấy tỉ lệ thành công hay benchmark độc lập của Droids trong các trang Factory đã đọc [nguồn](https://factory.ai/product/droids).

### Claude Code chạy headless và trên GitHub Actions

- Đầu vào cao nhất ở chế độ headless là một prompt duy nhất truyền vào lệnh claude -p [nguồn](https://code.claude.com/docs/en/headless).
- Đầu vào trên GitHub Actions có thể là thẻ @claude trong comment issue hoặc PR [nguồn](https://code.claude.com/docs/en/github-actions).
- Đầu vào tự động trên GitHub Actions có thể là một prompt chạy theo sự kiện GitHub hoặc theo lịch cron [nguồn](https://code.claude.com/docs/en/github-actions).
- Claude Code ở mode tương tác có chế độ plan để nghiên cứu và đề xuất thay đổi trước khi bắt đầu làm việc [nguồn](https://code.claude.com/docs/en/permission-modes).
- Khi kế hoạch xong Claude trình kế hoạch và hỏi người dùng chọn chạy tự động, duyệt từng sửa đổi tay hoặc tiếp tục lập kế hoạch [nguồn](https://code.claude.com/docs/en/permission-modes).
- Người dùng mở kế hoạch trong trình soạn thảo mặc định bằng Ctrl+G để sửa trực tiếp trước khi Claude tiến hành [nguồn](https://code.claude.com/docs/en/permission-modes).
- Chế độ headless không có người ngồi duyệt kế hoạch trừ khi workflow tự thiết kế bước đó bằng prompt hoặc skill riêng [nguồn](https://code.claude.com/docs/en/headless).
- Ở chế độ headless, công cụ nào cần xin phép mà không có luật cho phép trước sẽ bị từ chối trong mode Manual mặc định mới [nguồn](https://code.claude.com/docs/en/headless).
- Người vận hành có thể dùng --allowedTools để cho phép trước công cụ cụ thể hoặc dùng --permission-mode auto để một mô hình phân loại duyệt hành động thay người [nguồn](https://code.claude.com/docs/en/headless).
- Chế độ dontAsk từ chối mọi lời gọi lẽ ra cần hỏi và tài liệu nêu chế độ này hữu ích cho CI khóa chặt [nguồn](https://code.claude.com/docs/en/headless).
- Cờ --permission-prompts none dành cho lượt chạy không ai trả lời xin phép và nó gỡ công cụ hỏi người như AskUserQuestion khỏi phiên [nguồn](https://code.claude.com/docs/en/headless).
- Mode auto còn được mô tả là khuyến khích Claude làm tiếp mà không dừng hỏi câu làm rõ trừ khi prompt hoặc skill dựa vào việc hỏi đó [nguồn](https://code.claude.com/docs/en/permission-modes).
- Claude Code trên GitHub Actions có thể đọc kết quả CI trên PR để phân tích lỗi và hỗ trợ gỡ lỗi [nguồn](https://code.claude.com/docs/en/github-actions).
- Ví dụ workflow review dùng plugin code-review để đăng nhận xét inline trên PR hoặc một nhận xét tổng khi không tìm thấy vấn đề [nguồn](https://code.claude.com/docs/en/github-actions).
- Tài liệu khuyên xem lại thay đổi của Claude trước khi gộp và đặt quyền workflow ở mức tối thiểu cần thiết [nguồn](https://code.claude.com/docs/en/github-actions).
- Chi phí mỗi lượt gồm phút GitHub Actions và token API hoặc hạn mức thuê bao tùy cách xác thực [nguồn](https://code.claude.com/docs/en/github-actions).
- Tài liệu khuyên đặt --max-turns để giới hạn số lượt làm việc và đặt timeout cho workflow để tránh việc chạy quá xa [nguồn](https://code.claude.com/docs/en/github-actions).
- Tài liệu cũng khuyên dùng điều khiển song song của GitHub để giới hạn số lượt chạy cùng lúc [nguồn](https://code.claude.com/docs/en/github-actions).
- Trang headless nêu cờ --max-budget-usd và nói khi chạm ngân sách thì việc nền còn lại bị dừng thay vì chờ tiếp [nguồn](https://code.claude.com/docs/en/headless).
- Lệnh headless trả mã thoát 0 khi thành công và mã khác không khi thất bại để script rẽ nhánh xử lý [nguồn](https://code.claude.com/docs/en/headless).
- GitHub Actions kiểm tra quyền ghi của người kích hoạt và từ chối actor bot trừ khi bot nằm trong danh sách cho phép để tránh vòng lặp tự kích hoạt [nguồn](https://code.claude.com/docs/en/github-actions).
- Tiến độ và kết quả ở mode tương tác hiện thành comment trên issue hoặc PR được kích hoạt còn mode tự động mặc định hiện trong nhật ký workflow [nguồn](https://code.claude.com/docs/en/github-actions).
- Không tìm thấy tỉ lệ thành công của Claude Code trong các trang đã đọc [nguồn](https://code.claude.com/docs/en/github-actions).

### ChatDev (bài báo arXiv 2307.07924)

- Đầu vào cao nhất là một việc sơ khởi do người dùng là khách hàng cung cấp như yêu cầu làm một trò gomoku [nguồn](https://arxiv.org/html/2307.07924v4).
- ChatDev mô phỏng một công ty phần mềm ảo theo mô hình thác nước gồm thiết kế, viết code, kiểm tra và viết tài liệu [nguồn](https://arxiv.org/html/2307.07924v4).
- Mỗi giai đoạn được chia thành chuỗi chat nguyên tử với hai vai trò đối thoại để đề xuất và kiểm chứng lẫn nhau [nguồn](https://arxiv.org/html/2307.07924v4).
- Giai đoạn thiết kế do CEO, CPO và CTO quyết định hình thức phần mềm và ngôn ngữ lập trình [nguồn](https://arxiv.org/html/2307.07924v4).
- Giai đoạn viết code có CTO, lập trình viên và nhà thiết kế đồ họa phối hợp sinh code cùng giao diện và hình ảnh [nguồn](https://arxiv.org/html/2307.07924v4).
- Giai đoạn kiểm tra có lập trình viên, người review và người kiểm tra thử thực thi phần mềm bằng bộ thông dịch [nguồn](https://arxiv.org/html/2307.07924v4).
- Review trong ChatDev là peer review tĩnh trên mã nguồn và hệ thống kiểm tra chạy thật được nối với nhau bằng thảo luận về lỗi [nguồn](https://arxiv.org/html/2307.07924v4).
- Người dùng không có cổng duyệt kế hoạch bắt buộc trong thiết kế đã đọc nhưng chuỗi chat để lộ đầu ra trung gian để người dùng kiểm tra và can thiệp suy luận [nguồn](https://arxiv.org/html/2307.07924v4).
- Phản hồi của người trong lúc kiểm tra là tùy chọn và được xử lý như một tester hoặc reviewer khác [nguồn](https://arxiv.org/html/2307.07924v4).
- Thiết lập thí nghiệm cho phép tối đa năm lần hoàn thiện code, reviewer tối đa năm lượt chat gợi ý sửa và tối đa năm lượt kiểm tra hệ thống [nguồn](https://arxiv.org/html/2307.07924v4).
- Nếu phần mềm không qua số lượt kiểm tra tối đa thì ChatDev làm lại toàn bộ từ đầu thay vì tiếp tục vá [nguồn](https://arxiv.org/html/2307.07924v4).
- Các agent hội ý nhiều lượt cho tới khi đạt đồng thuận theo giao thức kết thúc đã định trước cho từng việc con [nguồn](https://arxiv.org/html/2307.07924v4).
- Đầu ra gồm hệ thống chạy được cùng đặc tả môi trường phụ thuộc và tài liệu hướng dẫn người dùng [nguồn](https://arxiv.org/html/2307.07924v4).
- Tác giả đo trên 70 yêu cầu lấy mẫu từ bộ dữ liệu Camel với nhiệt độ mô hình 0,2 [nguồn](https://arxiv.org/html/2307.07924v4).
- Trong 70 phần mềm đó khoảng 86,66 phần trăm chạy hoàn hảo còn 13,33 phần trăm gặp lỗi chạy thực thi [nguồn](https://arxiv.org/html/2307.07924v4).
- Thời gian sản xuất trung bình là 409,84 giây và chi phí trung bình ghi trong bài là 0,2967 đô la theo giá API tháng 7 năm 2023 [nguồn](https://arxiv.org/html/2307.07924v4).
- Phần mềm tạo ra có trung bình 4,26 tệp code và 131,61 dòng code có nghĩa tức là quy mô nhỏ [nguồn](https://arxiv.org/html/2307.07924v4).
- Với yêu cầu kém cụ thể hơn thì code trung bình ngắn hơn khoảng 110,97 dòng và bài báo khuyến nghị cung cấp tính năng, luật chơi, giao diện và đặc tả chi tiết [nguồn](https://arxiv.org/html/2307.07924v4).
- Trong các ca thất bại tác giả phân loại một nửa do giới hạn độ dài token và một nửa do vấn đề phụ thuộc bên ngoài [nguồn](https://arxiv.org/html/2307.07924v4).
- Bài báo là bản v4 ngày 2023-12-19 nên số đo phản ánh mô hình của năm 2023 chứ không phải hệ thống thương mại năm 2026 [nguồn](https://arxiv.org/html/2307.07924v4).

### MetaGPT (bài báo arXiv 2308.00352)

- Đầu vào là yêu cầu của người dùng rồi Product Manager phân tích và viết tài liệu yêu cầu sản phẩm có cấu trúc tên là PRD [nguồn](https://arxiv.org/html/2308.00352v7).
- MetaGPT dùng năm vai trò gồm Product Manager, Architect, Project Manager, Engineer và QA Engineer [nguồn](https://arxiv.org/html/2308.00352v7).
- Kiến trúc sư dịch PRD thành danh sách tệp, cấu trúc dữ liệu và định nghĩa giao diện [nguồn](https://arxiv.org/html/2308.00352v7).
- Quản lý dự án phân việc từ thiết kế hệ thống rồi kỹ sư thi hành các lớp và hàm đã giao [nguồn](https://arxiv.org/html/2308.00352v7).
- Các vai trò làm việc lần lượt theo quy trình chuẩn hóa giống dây chuyền lắp ráp chứ không chạy song song tự do [nguồn](https://arxiv.org/html/2308.00352v7).
- Các agent trao đổi bằng tài liệu và sơ đồ có cấu trúc qua một kho thông điệp chung thay vì chỉ trò chuyện tự do [nguồn](https://arxiv.org/html/2308.00352v7).
- Bài báo không mô tả bước người dùng duyệt PRD hay thiết kế trước khi chạy trong luồng đã đọc [nguồn](https://arxiv.org/html/2308.00352v7).
- Engineer viết code rồi tự viết và chạy kiểm thử đơn vị để nhận phản hồi thực thi thật [nguồn](https://arxiv.org/html/2308.00352v7).
- Vòng lặp sửa bằng kiểm thử chạy tiếp cho tới khi đạt hoặc chạm tối đa ba lần thử lại [nguồn](https://arxiv.org/html/2308.00352v7).
- QA Engineer lập các trường hợp kiểm thử để ép chất lượng code ở giai đoạn sau thi hành [nguồn](https://arxiv.org/html/2308.00352v7).
- Đầu ra cuối là một giải pháp phần mềm hoàn chỉnh kèm các tài liệu trung gian có cấu trúc của từng vai trò [nguồn](https://arxiv.org/html/2308.00352v7).
- Tác giả báo MetaGPT đạt 85,9 phần trăm trên HumanEval và 87,7 phần trăm trên MBPP ở lượt thử đầu tiên khi dùng GPT-4 [nguồn](https://arxiv.org/html/2308.00352v7).
- Cơ chế phản hồi thực thi làm tăng 4,2 điểm phần trăm trên HumanEval và 5,4 điểm phần trăm trên MBPP theo phép đo của tác giả [nguồn](https://arxiv.org/html/2308.00352v7).
- Bộ SoftwareDev có 70 việc nhưng phần so sánh chính chỉ chọn ngẫu nhiên bảy việc đại diện để đánh giá [nguồn](https://arxiv.org/html/2308.00352v7).
- Trên bảy việc đó điểm chạy được của MetaGPT là 3,75 trên thang 4 so với 2,25 của ChatDev và số lần người phải sửa tay là 0,83 so với 2,5 [nguồn](https://arxiv.org/html/2308.00352v7).
- MetaGPT tốn nhiều token hơn ChatDev trên bảy việc đó nhưng tốn ít token hơn trên mỗi dòng code theo bảng của tác giả [nguồn](https://arxiv.org/html/2308.00352v7).
- Bài báo là bản v7 ngày 2024-11-01 và là khung nghiên cứu chứ không phải dịch vụ thương mại có trần chi phí sản phẩm [nguồn](https://arxiv.org/html/2308.00352v7).

### GameGPT (bài báo arXiv 2310.08067)

- Đầu vào là yêu cầu làm game của khách hàng gửi tới bộ điều phối phát triển game [nguồn](https://arxiv.org/html/2310.08067v2).
- GameGPT chia làm năm giai đoạn gồm lập kế hoạch, phân loại việc, sinh code, thực thi việc và tóm tắt kết quả [nguồn](https://arxiv.org/html/2310.08067v2).
- Bộ điều phối trước hết phân loại thể loại game trong năm nhóm gồm hành động, chiến lược, nhập vai, mô phỏng và phiêu lưu rồi điền vào mẫu kế hoạch của thể loại đó [nguồn](https://arxiv.org/html/2310.08067v2).
- Mẫu kế hoạch theo thể loại được dùng để giảm việc thừa và giảm khả năng bịa nội dung sai [nguồn](https://arxiv.org/html/2310.08067v2).
- Một agent reviewer riêng đọc kế hoạch và góp ý để bộ điều phối sửa kế hoạch cho chính xác và gọn hơn [nguồn](https://arxiv.org/html/2310.08067v2).
- Người dùng xem kết quả trung gian trên giao diện và sửa trực tiếp kế hoạch trong lúc lập kế hoạch [nguồn](https://arxiv.org/html/2310.08067v2).
- Sau kế hoạch, một mô hình BERT phân loại từng việc và một mô hình ngôn ngữ điền tham số theo mẫu của loại việc [nguồn](https://arxiv.org/html/2310.08067v2).
- Reviewer của việc kiểm tra loại việc và tham số có hợp lý và đúng phạm vi đã định trước hay không [nguồn](https://arxiv.org/html/2310.08067v2).
- Khi không suy ra được tham số cần thiết, reviewer chủ động hỏi người dùng qua giao diện để bổ sung thông tin [nguồn](https://arxiv.org/html/2310.08067v2).
- Reviewer của việc cũng dựng đồ thị phụ thuộc giữa các việc và duyệt theo chiều rộng để ra thứ tự thực thi [nguồn](https://arxiv.org/html/2310.08067v2).
- Code được tách thành nhiều đoạn ngắn có độ dài quản lý được thay vì sinh một script dài một lần [nguồn](https://arxiv.org/html/2310.08067v2).
- Bài báo mô tả việc tách script Lua thành các đoạn nhỏ dù bối cảnh được nêu là rộng hơn về phát triển game [nguồn](https://arxiv.org/html/2310.08067v2).
- Hệ thống sinh nhiều ứng viên code cho mỗi việc rồi kiểm thử trong môi trường ảo và trình cho người dùng xem để loại ứng viên lỗi [nguồn](https://arxiv.org/html/2310.08067v2).
- Một code reviewer đọc code, tìm chỗ lệch yêu cầu ban đầu rồi đề xuất bản sửa và gửi phản hồi cho kỹ sư lẫn người dùng [nguồn](https://arxiv.org/html/2310.08067v2).
- Người dùng có thể gửi góp ý trực tiếp và góp ý đó được chuyển cho code reviewer để xem xét và tích hợp [nguồn](https://arxiv.org/html/2310.08067v2).
- Kỹ sư kiểm thử thực thi các việc theo thứ tự đã định, giữ nhật ký và báo cáo mọi traceback gặp phải [nguồn](https://arxiv.org/html/2310.08067v2).
- Đầu ra cho người dùng là bản tóm tắt kết quả thực thi tổng hợp từ nhật ký của toàn bộ quá trình [nguồn](https://arxiv.org/html/2310.08067v2).
- Không tìm thấy trần thời gian, trần tiền hay số vòng thử tối đa trong bài GameGPT đã đọc [nguồn](https://arxiv.org/html/2310.08067v2).
- Mục lục của bản v2 ngày 2025-09-07 đi thẳng từ phần thiết kế khung ở mục 2 tới tài liệu tham khảo mà không có mục thí nghiệm hay bảng số đo định lượng [nguồn](https://arxiv.org/html/2310.08067v2).
- Phần mở đầu của GameGPT khẳng định chung là có kết quả thực nghiệm nhưng khẳng định đó không kèm số đo kiểm chứng được trong các mục đã đọc [nguồn](https://arxiv.org/html/2310.08067v2).

## Bảng so sánh

| Hệ thống                            | Đầu vào                                 | Ai chia việc                                               | Người duyệt kế hoạch?                                                | Lần lượt/song song                                        | Ai review                                                             | Trần và hành động khi chạm                                              | Khi mơ hồ                                                    | Đầu ra                                             | Số đo công bố                                                              |
| ----------------------------------- | --------------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------- | -------------------------------------------------------------------------- |
| Devin                               | Chat/ticket/vé                          | Devin tự lập kế hoạch; MultiDevin chia cho thợ             | Có khi tự tin thấp; không thì chạy luôn                              | Song song thợ MultiDevin; còn lại theo phiên              | Devin Review/diff/CI rồi người duyệt PR                               | Không tìm thấy trần sản phẩm; rollback được                             | Hỏi làm rõ khi chưa xanh                                     | PR kèm Devin Review                                | SWE-bench 13,86% năm 2024 trên 570 việc                                    |
| OpenAI Codex cloud                  | Prompt trên repo đã chọn                | Một agent tự làm trong môi trường riêng                    | Không thấy chốt duyệt kế hoạch                                       | Nhiều việc song song; trong việc thì lặp đọc-sửa-chạy thử | Người xem bằng chứng; Code Review @codex riêng                        | Hạn mức gói; chạm giữa lượt thì tiếp tục lượt đó rồi chờ/mua thêm       | Nói rõ khi không chắc; hỏi giá trị thiếu lúc dựng môi trường | Commit trong môi trường; PR tùy chọn               | Không tìm thấy % trong văn bản bài ra mắt đã đọc                           |
| GitHub Copilot coding agent         | Issue/prompt/repo mới                   | Copilot tự làm trong một phiên                             | Tùy chọn khi dùng luồng plan; gán issue thì không                    | Một nhánh/một PR mỗi việc; nhiều phiên riêng              | Người xem diff; Copilot tự chạy test/lint; Copilot review/Agent Merge | Phiên Actions tối đa 59 phút; premium request theo phiên ở trang legacy | Lái lại bằng prompt tiếp theo trong phiên                    | PR khi gán issue; nhánh/diff khi dùng prompt       | Không tìm thấy tỉ lệ thành công                                            |
| Google Jules                        | Prompt trên repo GitHub                 | Jules tự lập kế hoạch trong máy ảo                         | Mặc định trình kế hoạch để duyệt; API cho đặt bắt buộc hoặc tự duyệt | Nhiều yêu cầu cùng lúc                                    | Người xem kế hoạch/diff; không thấy reviewer agent riêng              | Gói Pro 5x/Ultra 20x; số cụ thể không có trong bài đã đọc               | Trạng thái chờ phản hồi kèm gửi tin nhắn tiếp                | Phiên; PR khi bật AUTO_CREATE_PR                   | Hơn 140.000 cải tiến chia sẻ công khai là khối lượng; không phải tỉ lệ đạt |
| Factory.ai Droids                   | Việc ngôn ngữ thường                    | Droid/Spec; Mission orchestrator chia theo tính năng/mốc   | Spec và Mission đều duyệt kế hoạch trước khi chạy                    | Mission có thợ và mốc kiểm chứng; song song còn để ngỏ    | Validator chạy app như người dùng; người duyệt sửa đổi                | Ước lượng lượt chạy là sàn; không thấy trần tiền cứng                   | Hỏi làm rõ và dò ràng buộc lúc lập kế hoạch                  | PR; Mission Control; spec Markdown tùy chọn        | Không tìm thấy số đo thành công                                            |
| Claude Code headless/GitHub Actions | Prompt -p; @claude; prompt tự động/cron | Agent chính tự làm; workflow quyết định bước               | Plan mode có duyệt; headless mặc định không                          | Song song do workflow điều phối; có cờ giới hạn           | Người duyệt; classifier duyệt quyền; review skill đọc PR              | --max-turns/--max-budget-usd/timeout workflow/concurrency               | dontAsk từ chối việc cần hỏi; auto giảm hỏi làm rõ           | Comment/log; commit lên nhánh workflow cấu hình    | Không tìm thấy tỉ lệ thành công                                            |
| ChatDev                             | Việc sơ khởi của khách                  | Khung cố định CEO/CTO/lập trình/review/test theo thác nước | Không có cổng duyệt kế hoạch bắt buộc                                | Lần lượt theo pha và chuỗi chat nguyên tử                 | Reviewer đọc code; tester chạy interpreter                            | Tối đa 5 lần code/chat/test; quá hạn thì làm lại toàn bộ                | Hội ý tới đồng thuận; phản hồi người là tùy chọn             | Phần mềm chạy được; phụ thuộc; tài liệu            | 86,66% chạy hoàn hảo trên 70 việc năm 2023                                 |
| MetaGPT                             | Yêu cầu người dùng                      | Năm vai trò theo SOP; Project Manager phân việc            | Không mô tả duyệt của người                                          | Lần lượt theo dây chuyền                                  | QA; Engineer chạy unit test thật và sửa                               | Tối đa 3 lần thử vòng executable feedback                               | Đầu ra cấu trúc để giảm mơ hồ                                | Phần mềm; PRD/thiết kế trung gian                  | HumanEval 85,9%; MBPP 87,7%; SoftwareDev chỉ 7 việc so sánh                |
| GameGPT                             | Yêu cầu làm game                        | Manager phân loại thể loại; BERT phân việc; DAG thứ tự     | Có plan reviewer và người dùng sửa kế hoạch                          | Theo thứ tự BFS trên đồ thị phụ thuộc                     | Ba critic ở plan/task/code; testing engineer chạy và log              | Không tìm thấy trần vòng/tiền/thời gian                                 | Hỏi người dùng khi thiếu tham số không suy ra được           | Tóm tắt thực thi; traceback; code ứng viên đã chọn | Không có bảng số trong bản v2 đã đọc                                       |

## Bài học cho luồng của Fanplay (3-8 ý, mỗi ý nói rõ dựa trên nguồn nào)

- Dừng ở bản xem và duyệt thay vì tự phát hành, tức agent bàn giao PR kèm bằng chứng chạy kiểm tra và người mới quyết định gộp [nguồn](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/kick-off-a-task).
  Bài học này dựa trên Copilot luôn tạo PR và xin duyệt, Codex để người mở PR hoặc tích hợp, và Devin để người gộp PR [nguồn](https://openai.com/index/introducing-codex/).
- Duyệt kế hoạch nên có điều kiện theo độ mơ hồ thay vì bắt duyệt mọi lần hoặc không bao giờ duyệt [nguồn](https://www.cognition.ai/blog/devin-2-1).
  Devin chờ duyệt khi tự tin thấp còn Jules và Factory cho đặt mức duyệt cứng hơn nên Fanplay có thể chọn ngưỡng mơ hồ để mới gọi người [nguồn](https://developers.google.com/jules/api/reference/rest/v1alpha/sessions).
- Ý tưởng vài câu nên được hệ thống tự mở rộng thành đặc tả cụ thể và cho người duyệt bản mở rộng đó trước khi code [nguồn](https://docs.factory.ai/autonomy-and-safety/specification-mode).
  Factory yêu cầu việc nêu kết quả, ràng buộc và cách kiểm chứng còn ChatDev ghi nhận yêu cầu kém cụ thể tạo code ngắn và sơ sài hơn [nguồn](https://arxiv.org/html/2307.07924v4).
- Chia việc bằng vai trò cố định và đầu ra có cấu trúc giữa các bước sẽ đỡ lạc đề hơn cho nhiều agent tự do trò chuyện [nguồn](https://arxiv.org/html/2308.00352v7).
  MetaGPT bàn giao PRD rồi thiết kế rồi danh sách việc còn GameGPT dùng mẫu theo thể loại, bộ phân loại việc và đồ thị phụ thuộc để giữ thứ tự [nguồn](https://arxiv.org/html/2310.08067v2).
- Trần dừng cần tách theo loại việc hỏng thay vì một nút tắt chung cho mọi trường hợp [nguồn](https://docs.github.com/en/copilot/concepts/copilot-surfaces/copilot-on-github).
  Copilot có trần 59 phút cứng cho phiên Actions còn Claude có trần lượt, ngân sách và timeout còn ChatDev và MetaGPT đặt trần số lần thử theo bước [nguồn](https://code.claude.com/docs/en/github-actions).
- Review nên có ba lớp gồm agent tự chạy sản phẩm thật, agent khác đọc diff và người duyệt cuối bằng mắt [nguồn](https://developers.openai.com/codex/cloud/code-review).
  MetaGPT cho Engineer chạy unit test thật còn Codex chỉ gắn cờ P0/P1 trên PR và Factory cho validator lái ứng dụng như người dùng khiến Fanplay nên giữ E2E và ảnh ba khung làm lớp bằng chứng thật [nguồn](https://docs.factory.ai/missions/planning).
- Song song chỉ nên dùng cho phần việc nhỏ tách biệt và gộp được ngay chứ không mặc định cho toàn bộ lõi game [nguồn](https://www.cognition.ai/blog/sept-24-product-update).
  MultiDevin nhắm việc lặp lại tách biệt như lint và dọn code trong khi Factory còn để ngỏ việc song song có tốt hơn lần lượt hay không [nguồn](https://docs.factory.ai/missions/overview).
- Đo đạt nên tính theo việc người duyệt gộp được hoặc kiểm tra tự động đạt chứ không tính theo số tệp, số dòng hay số cải tiến đã tạo ra [nguồn](https://www.cognition.ai/blog/devin-2-1).
  Devin đo mức tự tin theo khả năng PR được gộp còn con số 140.000 cải tiến của Jules chỉ là khối lượng chia sẻ nên Fanplay cần một thước riêng gắn với bản chơi thử được duyệt [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-labs/jules-now-available/).

## Câu hỏi người vận hành cần tự quyết (mỗi câu kèm các lựa chọn và ví dụ sản phẩm nào chọn gì)

- 1. Hệ thống dừng ở đâu trước khi người chạm tay vào?
     Lựa chọn A là dừng ở PR chờ duyệt như Copilot khi gán issue và Codex khi mở PR [nguồn](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/kick-off-a-task).
     Lựa chọn B là dừng ở bản chạy thử kèm báo cáo diff và kiểm tra như Jules khi hoàn thành [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-labs/jules/).
     Lựa chọn C là tự gộp khi kiểm tra xanh thì không tìm thấy hệ thống nào trong lượt này tuyên bố làm vậy trong các trang đã đọc [nguồn](https://www.cognition.ai/blog/how-cognition-uses-devin-to-build-devin).
- 2. Người vận hành duyệt kế hoạch mấy lần trong một lượt từ ý tưởng tới game?
     Lựa chọn duyệt mọi lần giống Jules khi đặt requirePlanApproval hoặc Factory Spec Mode và Claude plan mode [nguồn](https://code.claude.com/docs/en/permission-modes).
     Lựa chọn chỉ duyệt khi mơ hồ giống Devin 2.1 chờ duyệt lúc tự tin thấp [nguồn](https://www.cognition.ai/blog/devin-2-1).
     Lựa chọn không duyệt kế hoạch mà duyệt PR cuối giống Copilot gán issue và Codex cloud task [nguồn](https://openai.com/index/introducing-codex/).
- 3. Ý tưởng đầu vào nên ở dạng nào?
     Lựa chọn một câu sơ khởi giống ChatDev nhận việc sơ khởi và MetaGPT nhận yêu cầu người dùng [nguồn](https://arxiv.org/html/2307.07924v4).
     Lựa chọn một issue có sẵn giống Copilot nhận issue kèm mô tả và bình luận lúc gán [nguồn](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/kick-off-a-task).
     Lựa chọn hệ thống tự mở rộng ý tưởng thành đặc tả rồi người duyệt giống Factory Missions bàn kế hoạch trước khi code [nguồn](https://docs.factory.ai/missions/overview).
- 4. Cỡ game nên nhắm trong một lượt tự chạy là cỡ nào?
     Lựa chọn cỡ nhỏ một phiên gần với ChatDev trung bình khoảng 132 dòng code trên 70 phần mềm mẫu [nguồn](https://arxiv.org/html/2307.07924v4).
     Lựa chọn một việc hẹp rõ tiêu chí rồi chia việc lớn ra nhiều phiên như lời khuyên của Cognition cho Devin [nguồn](https://www.cognition.ai/blog/how-cognition-uses-devin-to-build-devin).
     Lựa chọn nhiều tính năng theo mốc như Factory Missions nêu vùng 1 tới 500 tính năng là kinh nghiệm lập kế hoạch chứ không phải giới hạn cứng [nguồn](https://docs.factory.ai/missions/overview).
- 5. Khi ý tưởng mơ hồ thì hệ thống nên làm gì?
     Lựa chọn hỏi người làm rõ như Devin khi chưa xanh, Factory khi lập Mission và GameGPT khi thiếu tham số [nguồn](https://arxiv.org/html/2310.08067v2).
     Lựa chọn chạy luôn và nhận góp ý sau như Devin khi tự tin và Copilot cho lái lại phiên giữa chừng [nguồn](https://www.cognition.ai/blog/devin-2-1).
     Lựa chọn từ chối phần việc cần hỏi trong lượt không người như Claude dontAsk hoặc --permission-prompts none [nguồn](https://code.claude.com/docs/en/headless).
- 6. Trần dừng nên đặt theo đơn vị nào và chạm trần thì làm gì?
     Lựa chọn trần thời gian cứng như phiên GitHub Actions của Copilot tối đa 59 phút rồi dừng [nguồn](https://docs.github.com/en/copilot/concepts/copilot-surfaces/copilot-on-github).
     Lựa chọn trần lượt và ngân sách như Claude --max-turns, --max-budget-usd và timeout workflow [nguồn](https://code.claude.com/docs/en/github-actions).
     Lựa chọn trần lần thử theo bước như MetaGPT tối đa ba lần sửa bằng kiểm thử và ChatDev tối đa năm lần thử rồi làm lại toàn bộ [nguồn](https://arxiv.org/html/2308.00352v7).
- 7. Chính xác thì đo một lượt là đạt bằng thước nào?
     Lựa chọn mọi kiểm tra tự động phải đạt như định nghĩa thành công của một việc SWE-bench là mọi unit test đạt sau khi áp bản vá [nguồn](https://www.cognition.ai/blog/swe-bench-technical-report).
     Lựa chọn phần mềm chạy được không lỗi như thước 86,66 phần trăm chạy hoàn hảo của ChatDev trên 70 việc mẫu [nguồn](https://arxiv.org/html/2307.07924v4).
     Lựa chọn người phải sửa tay ít như thước chi phí sửa tay 0,83 của MetaGPT so với 2,5 của ChatDev trên bảy việc đã chọn [nguồn](https://arxiv.org/html/2308.00352v7).
     Lựa chọn người duyệt gộp PR như tương quan mức tự tin xanh với PR được gộp cao gấp hai lần mức đỏ của Devin [nguồn](https://www.cognition.ai/blog/devin-2-1).
- 8. Có nên cho nhiều agent làm song song trong một game không?
     Lựa chọn một điều phối viên cộng tối đa mười thợ song song chỉ cho việc tách biệt rồi gộp phần thành công như MultiDevin [nguồn](https://www.cognition.ai/blog/sept-24-product-update).
     Lựa chọn nhiều việc độc lập chạy song song ở cấp phiên như Codex cloud và Jules [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-labs/jules/).
     Lựa chọn lần lượt theo chuỗi cố định như MetaGPT và ChatDev cho phần lõi của sản phẩm [nguồn](https://arxiv.org/html/2308.00352v7).

## Điều chưa tìm được

- Không tìm thấy trần ACU hoặc trần tiền theo phiên của Devin trong các trang đã đọc và con số 13,86 phần trăm là phép đo năm 2024 trên mẫu 570 việc chứ không phải tỉ lệ hiện hành [nguồn](https://www.cognition.ai/blog/swe-bench-technical-report).
- Không tìm thấy con số phần trăm SWE-bench đọc được bằng văn bản trong bài ra mắt Codex năm 2025 và trang đó tự ghi đã lỗi thời nên không dùng nó để xếp hạng Codex hiện nay [nguồn](https://openai.com/index/introducing-codex/).
- Không tìm thấy tỉ lệ thành công hoặc benchmark độc lập của Copilot cloud agent, Jules, Factory Droids và Claude Code trong các trang đã đọc [nguồn](https://docs.github.com/en/copilot/concepts/copilot-surfaces/copilot-on-github).
- Không tìm thấy con số hạn mức dùng cụ thể theo gói của Jules trong hai bài Google đã đọc vì bài viết chỉ nêu hệ số 5 lần và 20 lần rồi trỏ sang jules.google [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-labs/jules-now-available/).
- Không tìm thấy trần tiền cứng, trần thời gian cứng hay con số lần thử lại tối đa của Factory Missions trong các trang đã đọc ngoài cảnh báo giới hạn thử lại tính năng được liệt kê trong phần xử lý sự cố [nguồn](https://docs.factory.ai/missions/overview).
- Không tìm thấy giá trị mặc định của --max-turns hay --max-budget-usd cho Claude Code trong các trang đã đọc mà chỉ tìm thấy khuyến nghị tự đặt khi vận hành không người [nguồn](https://code.claude.com/docs/en/github-actions).
- Không tìm thấy số đo định lượng, trần chi phí hay tỉ lệ game chơi được trong bản GameGPT v2 đã đọc nên GameGPT chỉ dùng làm nguồn thiết kế vai trò chứ không dùng làm bằng chứng hiệu quả [nguồn](https://arxiv.org/html/2310.08067v2).
- Các đầu mối năm 2026 về agent làm game end-to-end xuất hiện trong kết quả tìm kiếm nhưng lượt này chưa đọc được nguồn gốc nên không dùng làm khẳng định trong báo cáo [nguồn](https://arxiv.org/html/2310.08067v2).
- Không thể xếp hạng các hệ thống bằng một bảng điểm duy nhất vì Devin đo bằng SWE-bench năm 2024, ChatDev đo bằng chạy hoàn hảo trên 70 việc năm 2023, MetaGPT đo bằng HumanEval và MBPP còn các hãng còn lại không công bố tỉ lệ đạt tương đương trong trang đã đọc [nguồn](https://www.cognition.ai/blog/swe-bench-technical-report).
