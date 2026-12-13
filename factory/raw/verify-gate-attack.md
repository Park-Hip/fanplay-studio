# Prototype tấn công cổng verify

Ngày: 2026-12-12. Trạng thái: đóng băng; kết quả tám kịch bản tấn công trên cổng thật assertVerifiedBuild.

Câu hỏi: Cổng verify chặn được những sửa đổi nào sau một lượt PASS hợp lệ và cổng lọt những giả mạo nào khi kẻ tấn công chỉ sửa file trong thư mục game?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) về yêu cầu từng cổng phải qua rà soát riêng trước khi được tin là đủ mạnh.
Hạn giờ: 1 giờ.
Điều kiện dừng: Tám kịch bản bắt buộc đã chạy trên assertVerifiedBuild và bảng kết quả đã điền đầy đủ vào file này.

## Đọc nhanh

- Cổng bắt được năm kịch bản gồm sửa source, sửa dist, report fast, khóa hoặc trạng thái chưa PASS, và thiếu report.
- Cổng lọt ba kịch bản gồm giả mạo toàn bộ report PASS, commit trong report không khớp HEAD, và sửa file ngoài phạm vi thư mục game.
- Lỗ lọt lớn nhất là report tự ghi trong thư mục game vì mọi hash đều là hàm công khai tất định mà không cần khóa hay chữ ký.
- Cổng hiện là bằng chứng chống sửa đổi tình cờ sau PASS chứ chưa phải bằng chứng chống kẻ tấn công có quyền ghi cùng thư mục.

## Phương pháp

Fixture game tối thiểu được tạo trong thư mục tạm ngoài repo bằng `mkdtemp` với các file `package.json`, `index.html` và `src/main.ts`.
Một lượt PASS hợp lệ được dựng bằng `markVerified` trong test-fixtures để tạo dist và report khớp hash như verify thật sẽ ghi.
Mọi kịch bản đều gọi cổng thật `assertVerifiedBuild` trong verified-build.ts chứ không mô phỏng lại logic cổng trong test.
File test tạm dùng tại `tools/factory/src/verify-attack.prototype.test.ts` đã bị xóa sau khi chạy xong.
Lệnh đã chạy là `.\node_modules\.bin\vitest.cmd run tools/factory/src/verify-attack.prototype.test.ts`.
Kết quả chạy ghi Test Files 1 passed và Tests 9 passed trong 775ms.
Số test là chín vì kịch bản sáu được tách thành 6a cho verify.lock và 6b cho status BLOCKED.
Test xanh ở kịch bản lọt có nghĩa là assertVerifiedBuild đã resolves đúng như test kỳ vọng khi viết để ghi lại lỗ hổng hiện tại.
Thử nghiệm không chạy verify full trên game thật và không sửa file production nào.

## Bảng kịch bản

| # | Kịch bản | Kỳ vọng chặn | Kết quả thực tế | Bằng chứng là thông điệp lỗi hoặc dòng code |
| --- | --- | --- | --- | --- |
| 1 | Sửa source sau verify hợp lệ | Chặn vì sourceHash phải khớp report | Bắt được | verified-build.ts:37-41 ném `game changed after it was verified` khi hashSources khác report.sourceHash |
| 2 | Sửa file trong dist sau verify hợp lệ | Chặn vì distHash phải khớp report | Bắt được | verified-build.ts:42-46 ném `game/dist differs from the verified build` khi hashDirectory của dist khác report.distHash |
| 3 | Tự viết report PASS mode full với sourceHash và distHash tính lại đúng hiện trạng mà không chạy verify thật | Chặn nếu cổng đòi bằng chứng đã chạy verify thật | Lọt | Cổng resolves vì verified-build.ts:27-46 chỉ kiểm verdict PASS, mode full và hai hash, còn verified-build.ts:18-23 bỏ qua khi không có status file |
| 4 | Report ghi commit `1111111111111111111111111111111111111111` trong khi thư mục tạm không có HEAD và source cùng dist giữ nguyên | Chặn nếu cổng đối chiếu commit với HEAD | Lọt | Cổng resolves và trả report.commit giả mạo vì toàn bộ verified-build.ts:12-48 không đọc git hay HEAD, còn commit chỉ được dùng đặt tên bản build ở verified-build.ts:51-55 |
| 5 | Report PASS nhưng mode fast | Chặn vì bản ship cần verify full | Bắt được | verified-build.ts:32-36 ném thông điệp `ran in --fast mode (1 viewport only)` |
| 6a | Còn file verify.lock cạnh report PASS hợp lệ | Chặn vì lượt verify đang chạy hoặc chưa hoàn tất có thể đè lên PASS cũ | Bắt được | verified-build.ts:13-17 ném `has an active or incomplete verify run` |
| 6b | Status ghi BLOCKED cạnh report PASS hợp lệ | Chặn vì lượt mới nhất chưa PASS không được dùng lại PASS cũ | Bắt được | verified-build.ts:18-23 ném `Latest verify of game is BLOCKED` |
| 7 | Không có report trong thư mục game | Chặn vì chưa từng có lượt PASS để đối chiếu | Bắt được | verified-build.ts:24-26 ném `No verification for game` |
| 8 | Sửa file outside.txt ở thư mục cha của game và sửa file trong node_modules của game | Phát hiện nếu phạm vi hash bao quát mọi đầu vào ảnh hưởng bản build | Lọt | hashSources giữ nguyên và cổng resolves vì hash.ts:6 cùng hash.ts:20 bỏ qua mọi segment bị ignore, còn hash.ts:41-43 chỉ băm đệ quy dưới thư mục game được truyền vào |

## Phạm vi hashSources

hashSources băm mọi file đệ quy nằm dưới thư mục game được truyền vào, trừ các đường dẫn chứa segment node_modules, dist, test-results, playwright-report hoặc .factory ở bất kỳ độ sâu nào.
Quy tắc loại trừ nằm ở hash.ts:6 và phép lọc theo từng segment nằm ở hash.ts:20.
Thuật toán ở hash.ts:25-38 băm sha256 lần lượt theo đường dẫn tương đối đã sắp xếp, nội dung file và dấu phân cách NUL nên việc thêm, xóa, đổi tên hoặc sửa nội dung đều đổi hash.
hashSources ở hash.ts:41-43 chính là hashDirectory của thư mục game với tập ignore trên.
dist không nằm trong sourceHash nhưng được băm riêng ở verified-build.ts:42 bằng hashDirectory không truyền ignore nên mọi file trong dist đều vào distHash.
File ngoài thư mục game không được phát hiện vì listFiles trong hash.ts:9-22 chỉ liệt kê đệ quy dưới thư mục gốc được truyền vào.
Hệ quả là sửa gói workspace dùng chung, template, cấu hình ở gốc repo hoặc lockfile ở ngoài thư mục game đều không làm sourceHash đổi.
Hệ quả thứ hai là sửa file dưới node_modules trong game cũng không làm sourceHash đổi vì segment node_modules bị loại ở mọi độ sâu.
Kịch bản tám đã kiểm chứng trực tiếp cả hai hệ quả khi outside.txt ở thư mục cha và node_modules/evil/index.js trong game cùng bị sửa mà hashSources không đổi.

## Đối chiếu commit với HEAD

Cổng assertVerifiedBuild không đối chiếu trường commit trong report với HEAD thực tế.
Bằng chứng gồm toàn bộ thân hàm ở verified-build.ts:12-48 không gọi git, không đọc thư mục .git và không so sánh report.commit với bất kỳ giá trị nào từ kho.
Trường commit chỉ xuất hiện trong buildVersion ở verified-build.ts:51-55 để đặt tên ngắn cho bản build khi report sạch.
Trường dirty cũng chỉ được dùng ở buildVersion để chọn tên theo sourceHash thay vì commit.
Kịch bản bốn cho thấy report có thể mang commit giả hoàn toàn trong thư mục tạm không tồn tại HEAD mà cổng vẫn resolves khi sourceHash và distHash còn khớp.

## Khuyến nghị yêu cầu cho ADR verify

- ADR verify phải tuyên bố mô hình đe dọa của cổng cục bộ thành một câu rõ ràng về việc cổng chống sửa đổi tình cờ sau PASS hay còn chống cả kẻ tấn công có quyền ghi vào thư mục game.
- ADR verify phải quyết định cổng cục bộ có được tin một mình hay luôn cần cổng server chạy lại trên head SHA làm bằng chứng cứng khi report vẫn tự ghi được trong thư mục game.
- ADR verify phải quyết định có đối chiếu report.commit và report.dirty với HEAD tại thời điểm assert hay không và phải xử lý rõ trường hợp worktree bẩn chưa commit.
- ADR verify phải liệt kê tường minh đầu vào được băm gồm mọi file dưới thư mục game trừ năm segment bị bỏ qua và nêu các đầu vào ngoài game không được băm hiện nay.
- ADR verify phải quyết định có mở rộng phạm vi hash sang các đầu vào ngoài game như lockfile gốc, cấu hình gốc và gói dùng chung hay ghi rõ rủi ro chấp nhận khi không mở rộng.
- ADR verify phải quyết định report.steps, report.evidence, runId và log có cần được kiểm tra tối thiểu không vì cổng hiện chỉ kiểm verdict, mode và hai hash.
- ADR verify phải giữ nguyên các chặn đã chứng minh đúng gồm source đổi, dist đổi, mode fast, thiếu report, verify.lock còn tồn tại và status mới nhất chưa PASS.
- ADR verify phải yêu cầu test tấn công hồi quy cho từng đường lọt được chấp nhận vì nằm ngoài mô hình đe dọa để việc chấp nhận luôn kèm cổng bù và lý do ghi rõ.
- ADR verify không nên đòi thêm độ phức tạp ký số trước khi mô hình đe dọa được chốt vì chữ ký chỉ có ý nghĩa khi khóa nằm ngoài thư mục mà kẻ tấn công kiểm soát.

## Kết quả docs-check

Lệnh đã chạy là `node tools/factory/src/cli.ts docs-check`.
Kết quả là `docs-check PASS: 97 Markdown files`.
