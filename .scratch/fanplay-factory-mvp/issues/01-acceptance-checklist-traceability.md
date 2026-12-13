# Checklist nghiệm thu và truy vết

Type: grilling
Status: resolved

## Question

Tiêu chí nghiệm thu do ai soạn theo mẫu nào, khóa sửa sau duyệt bằng cổng gì, và Builder viết test truy vết thế nào để test yếu và tiêu chí mơ hồ không qua được Reviewer?

## Answer

Chief soạn ACCEPTANCE.md từ BRIEF thành tiêu chí có mã AC theo khung mẫu, người vận hành duyệt cùng BRIEF và file bị khóa sửa bằng cổng như contract.
Checklist chỉ đổi bằng cách mở lại gate duyệt thành phiên bản mới, sửa không qua gate bị cổng chặn.
Builder viết gameplay.spec.ts dẫn mã AC trong tên hoặc comment của test, mỗi assertion là hành vi quan sát được theo mẫu Given-When-Then.
Tiêu chí không tự động hóa được ghi MANUAL và dẫn bằng chứng ảnh ba khung hoặc ghi chú chơi thử trong PR.
Reviewer đối chiếu đủ mã, sức mạnh assertion và bằng chứng MANUAL, thiếu một tiêu chí là yêu cầu sửa.
Khung mẫu cố định gồm bắt đầu, chạm và chuột, vòng chơi cốt lõi, thắng thua và chơi lại, tạm dừng và tiếp tục, en/vi vừa khung, và mục MANUAL bằng mắt ở ba khung hình.
Vòng cốt lõi và thắng thua tùy biến theo game, invariant thuộc contract thì dẫn chiếu thay vì lặp lại trong checklist.
Bằng chứng gồm Warp stages yêu cầu outputs là PR, head commit, file đổi và kết quả check để review đối chiếu với plan đã duyệt.
Warp benchmarks giữ Correctness criteria đóng băng trong suite nên sửa tiêu chí sau này không đổi kết quả quá khứ.
Anthropic khuyến nghị grader tất định khi có thể, grader LLM khi cần và human grader một cách thận trọng, đồng thời chấm kết quả cuối cùng của môi trường.
Cucumber ánh xạ mỗi bước Given-When-Then tới một step definition trong code.
Nguồn: https://docs.warp.dev/factories/blueprints/stages
Nguồn: https://docs.warp.dev/factories/benchmarks/
Nguồn: https://docs.warp.dev/factories/measure-and-improve/scorers/
Nguồn: https://www.anthropic.com/research/demystifying-evals-for-ai-agents
Nguồn: https://cucumber.io/docs/gherkin/reference/
