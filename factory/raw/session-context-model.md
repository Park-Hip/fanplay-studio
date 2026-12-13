# Session và ngữ cảnh: nối lại session so với gọi một lần

Ngày: 2026-12-12. Trạng thái: prototype mô phỏng cục bộ đã chạy ngày 2026-12-12; không chạy agent thật tốn phí và không dùng API key có sẵn để gọi model thật; chưa đo trên factory.

Câu hỏi: Prototype so lần gọi một lần không nhớ hội thoại với vòng sửa nối lại session trên cùng lỗi verify cho thấy chất lượng và chi phí khác nhau ra sao, và prompt sửa nén mất thông tin gì?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) phần dựng lại factory cho MVP và rà soát từng cổng bằng spike trước khi dựa vào.
Hạn giờ: 2 giờ.
Điều kiện dừng: Đo được tỉ lệ mất mát của compressVerifySummary trên mẫu thật, chứng minh bằng dòng code trường sessionId có được dùng để nối lại hay không, có bằng chứng toàn văn ngoài về resume và nén ngữ cảnh, và có thiết kế thí nghiệm đối chứng ghi rõ số lượt gọi tốn phí tối thiểu.

## Đọc nhanh

- Code hiện tại gọi agent một lần rồi quên, vì mỗi vòng sửa spawn một tiến trình Command Code mới bằng prompt mới và không truyền sessionId sang lần gọi sau.
- Trường sessionId được parse ra ở blueprint-executor.ts:152 nhưng bị bỏ ở mọi tầng trên, nên nối lại session hiện là không thể bằng cấu hình mà cần sửa code.
- buildFixPrompt giữ lại nguyên văn prompt gốc của issue nên nhiệm vụ không bị mất, phần bị mất là lịch sử khám phá của lần gọi trước và các dòng verify không chứa từ khóa giữ lại.
- Trên mẫu đuôi Playwright 44 dòng, compressVerifySummary giữ 10 dòng và cắt 34 dòng, tức mất 77,3% dòng và giữ lại 27,1% số ký tự.
- Thông tin bị mất nặng nhất là dòng Received bị cắt 2 trên 2, dòng tiêu đề test không có từ khóa bị cắt 8 trên 8, và dòng vị trí file dạng cột độc lập bị cắt 11 trên 11.
- Nối lại session là có thật trong Command Code headless qua cmd -p --resume theo sessionId, nhưng chi phí token của lần nối lại không đo được cục bộ vì phụ thuộc transcript và cơ chế nén của nhà cung cấp.
- MVP nên giữ gọi một lần kèm prompt sửa như hiện tại, với một sửa rẻ là nới bộ lọc nén theo ngữ cảnh quanh dòng lỗi, và chỉ đo thật nối session khi một điều kiện kích hoạt dưới đây xảy ra.

## Cách thu và mức bằng chứng

- Phần code đọc toàn văn blueprint.ts, blueprint-executor.ts, blueprint.test.ts, blueprint-executor.test.ts, verify.ts, run.ts, verify.test.ts và workflow blueprint.yml.
- Phần đo mất mát chạy một script Node tạm ngoài repo, chép nguyên logic của compressVerifySummary gồm regex SUMMARY_KEEP ở blueprint.ts:102 và ba giới hạn ở blueprint.ts:105-110.
- Mẫu A lấy nguyên văn fixture ở blueprint.test.ts:123.
- Mẫu B lấy nguyên văn chuỗi kỳ vọng của formatVerifySummary ở verify.test.ts:66-75.
- Mẫu C là đuôi lỗi Playwright 44 dòng dựng lại từ các dòng lỗi có trong archive gồm Error: expect(received).toBe(expected), Expected, Received, locator resolved và các tên test plays a round, scores a hit, speeds up over the round.
- Mẫu C không phải một file log verify còn lưu trong repo, vì repo không lưu verify-runs làm bằng chứng trong cây hiện tại, nên tỉ lệ của mẫu C được tính là đo trên mẫu dựng có căn cứ chứ không phải đo trên log thật đóng băng.
- Mẫu D là mẫu sức chứa gồm 100 dòng lỗi để kiểm giới hạn 60 dòng và 4000 ký tự.
- Mẫu E tách riêng các dòng thông tin không chứa từ khóa giữ lại gồm Received, vị trí file và locator resolved.
- Script tạm đã bị xóa sau khi chạy và findings này là file duy nhất được ghi mới trong phiên prototype.
- Phần ngoài dùng TinyFish search bốn truy vấn rồi fetch toàn văn sáu trang chính thống, và chỉ trang đã fetch toàn văn mới được tính là bằng chứng trong bảng dưới.
- Không có lượt gọi agent thật nào trong phiên này nên mọi phát biểu về chất lượng sửa và token của lần nối lại đều là suy luận có ghi rõ, không phải số đo.

## Code hiện tại làm gì

- BlueprintExecutor.runAgent chỉ nhận prompt, maxTurns và timeoutMs, và không có trường sessionId hay resume nào ở blueprint.ts:33-37.
- RealBlueprintExecutor.runAgent luôn spawn tiến trình mới qua collect ở blueprint-executor.ts:251-277.
- Lệnh spawn là cmdc trên Windows hoặc cmd ở nơi khác, kèm -p, --yolo, -m model, --max-turns, --output-format json, và prompt truyền qua stdin ở blueprint-executor.ts:256-274.
- Lệnh spawn không có --resume, -r, --session hay --continue ở bất kỳ nhánh nào.
- parseAgentResult đọc sessionId từ dòng result JSON ở blueprint-executor.ts:152 và trả về trong AgentCallResult ở blueprint.ts:9.
- runBlueprint không bao giờ đọc agent.sessionId khi xử lý kết quả, và BlueprintResult ở blueprint.ts:62-79 không có trường để lưu sessionId.
- usages và totalDurationMs được tích lũy ở blueprint.ts:227-228 nhưng sessionId thì không.
- FakeExecutor trong blueprint.test.ts trả sessionId s1 ở dòng 16 và test executor giả trả sessionId sess-1 ở blueprint-executor.test.ts:82, nhưng không test nào khẳng định lần gọi sau dùng lại giá trị đó.
- Vòng lặp chính ở blueprint.ts:219-328 chạy tối đa maxAgentCalls lần gọi, với mặc định 2 ở blueprint.ts:83.
- Khi verify hỏng và còn lượt gọi, blueprint.ts:288 đặt prompt bằng buildFixPrompt rồi continue sang vòng lặp kế tiếp, tức là một lần gọi agent mới hoàn toàn.
- buildFixPrompt ở blueprint.ts:112-119 gồm việc cần sửa, nguyên văn input.prompt, phần verify đã nén, và cấm sửa ba file được bảo vệ.
- Luồng GitHub Actions chạy pha build trong một job ở .github/workflows/blueprint.yml:146-162, nên hai lần gọi trong một lượt build cùng ở trên một runner.
- artifact blueprint-build.json chỉ mang kết quả của BlueprintResult nên không mang sessionId sang job khác được.
- Chuỗi cắt thông tin trước compress gồm runStep giữ tối đa 40 dòng cuối của bước lỗi ở run.ts:25 và run.ts:113, formatVerifySummary chỉ đưa đuôi của bước lỗi đầu tiên ở verify.ts:409-410, và executor giữ 200 dòng cuối của toàn bộ stdout lẫn stderr ở blueprint-executor.ts:318.
- compressVerifySummary ở blueprint.ts:105-110 giữ dòng khớp /fail|error|expect|timeout|✗|×|FAIL|ERROR/i, nếu không còn dòng nào thì lấy 10 dòng đầu, rồi cắt còn tối đa 60 dòng và 4000 ký tự.

## Bảng mất mát nén tóm tắt

| Mẫu | Đầu vào | Đầu ra | Dòng bị cắt | Ký tự giữ lại | Bằng chứng |
| --- | --- | --- | --- | --- | --- |
| A - Fixture blueprint.test.ts:123 gồm ok line, FAIL hud overlaps kite, other noise, Error: expect hud visible | 4 dòng, 68 ký tự | 2 dòng, 48 ký tự | 50,0% | 70,6% | Chạy thật script tạm chép logic blueprint.ts:102-110 |
| B - Tóm tắt verify theo verify.test.ts:66-75 | 6 dòng, 183 ký tự | 3 dòng, 66 ký tự | 50,0% | 36,1% | Chạy thật script tạm; bị cắt gồm dòng Commit, dòng Output of e2e và dòng Evidence |
| C - Đuôi Playwright 44 dòng gồm 3 lỗi trên 3 khung nhìn | 44 dòng, 1774 ký tự | 10 dòng, 481 ký tự | 77,3% | 27,1% | Chạy thật script tạm trên mẫu dựng từ dòng lỗi trong archive |
| C tiếp - Riêng dòng Received | 2 dòng Received trong mẫu C | 0 dòng giữ lại | 100% | 0% | Từ Received không khớp regex SUMMARY_KEEP |
| C tiếp - Riêng dòng Expected | 2 dòng Expected trong mẫu C | 2 dòng giữ lại | 0% | theo dòng 100% | Expected chứa chuỗi expect nên khớp regex |
| C tiếp - Riêng dòng tiêu đề test không chứa từ khóa | 8 dòng | 0 dòng giữ lại | 100% | 0% | Các dòng dạng tên project, file, suite và test bị cắt dù là định danh lỗi |
| C tiếp - Riêng dòng vị trí file dạng cột độc lập | 11 dòng | 0 dòng giữ lại độc lập | 100% | 0% | Một số vị trí chỉ sống sót tình cờ khi cùng dòng với source line có expect |
| C tiếp - Riêng dòng call log và locator | 7 dòng | 2 dòng giữ lại | 71,4% | theo dòng 28,6% | Hai dòng sống sót là một dòng có timeout và một dòng unexpected value chứa chuỗi expect |
| C tiếp - Riêng dòng assertion và source line | 5 dòng assertion và 2 dòng source line | 5 trên 5 và 2 trên 2 giữ lại | 0% | theo dòng 100% | Các dòng này chứa expect nên khớp regex |
| D - Mẫu sức chứa 100 dòng lỗi | 103 dòng, 11285 ký tự | Cắt ở 4000 ký tự ngay giữa dòng, khoảng 37 dòng nguyên vẹn cộng một dòng bị cắt nửa | khoảng 64% | 35,4% | Giới hạn 4000 ký tự chạm trước giới hạn 60 dòng và cắt giữa dòng không có dấu cắt |
| E - Mẫu chỉ chứa dòng thông tin không từ khóa | 6 dòng, 226 ký tự | 2 dòng, 37 ký tự | 66,7% | 16,4% | Received, vị trí file và locator resolved đều bị cắt |

- Giới hạn 60 dòng không phải điểm nghẽn trong mẫu C vì đầu ra chỉ có 10 dòng.
- Giới hạn 4000 ký tự là điểm nghẽn trong mẫu D và cắt giữa một dòng lỗi mà không ghi số dòng đã bỏ.
- Dòng Evidence bị cắt ở mẫu B làm prompt sửa không biết có ảnh chụp trong test-results, dù agent ở lần gọi mới vẫn tự đọc được thư mục đó trên đĩa.
- Dòng Commit bị cắt ở mẫu B không gây mất mát lớn cho việc sửa vì cây làm việc đã ở commit của lần gọi trước, khác với việc mất mát khi chuyển job.
- Mất mát nguy hiểm nhất là Received và locator resolved, vì đó là giá trị thật và đối tượng thật để đối chiếu kỳ vọng, trong khi Expected được giữ tình cờ nhờ chứa chuỗi expect.
- Mất mát định danh thứ hai là tiêu đề test và vị trí file, nên agent nhận prompt sửa biết có lỗi nhưng không biết lỗi thuộc test nào và dòng nào, và phải tự chạy lại hoặc đọc spec để tìm.
- Mất mát của compress xảy ra sau ba tầng cắt trước đó gồm 40 dòng của runStep, chỉ bước lỗi đầu tiên của formatVerifySummary và 200 dòng cuối của executor.
- Prompt sửa mới, không tính prompt gốc của issue, bị chặn cứng ở khoảng 4208 ký tự gồm khung mẫu khoảng 208 ký tự cộng tối đa 4000 ký tự đã nén, và mẫu C cho tổng khoảng 689 ký tự trước khi cộng prompt gốc.
- Chi phí của nhánh mới được chặn cứng theo cách trên, còn chi phí của nhánh nối lại không có chặn cứng cục bộ tương đương vì phụ thuộc transcript của lần gọi đầu.

## Bảng bằng chứng ngoài

| Nguồn đã fetch toàn văn | Điều nguồn khẳng định | Đối chiếu với Fanplay Studio | Mức bằng chứng |
| --- | --- | --- | --- |
| Command Code Headless Mode | Headless chạy cmd -p, mỗi lần chạy lưu transcript xuống đĩa, và lần follow-up giữ ngữ cảnh trước qua cmd -p --continue hoặc cmd -p --resume theo session id chính xác | Executor hiện tại dùng đúng dạng cmd -p này ở blueprint-executor.ts:256-268 nên đường nối lại tồn tại ở CLI mà code chưa dùng | Toàn văn chính thống |
| Command Code Headless Mode | --resume trần không có id sẽ lỗi ở headless vì không có picker tương tác, và sessionId trong dòng result là trường tùy chọn, vắng mặt khi lần chạy hỏng trước khi phân giải session | Plumbing nối lại phải truyền id tường minh và phải xử lý trường hợp sessionId vắng mặt bằng cách rơi về prompt mới | Toàn văn chính thống |
| Command Code Sessions và Checkpoints | Session là một file JSONL append-only theo project tại ~/.commandcode/projects theo slug của thư mục làm việc, và headless session bị ẩn khỏi picker nhưng vẫn nối lại được bằng id chính xác | Hai lần gọi trong cùng job build trên cùng runner và cùng cwd sẽ thấy cùng catalog, nhưng artifact giữa các job không mang transcript | Toàn văn chính thống |
| Command Code Sessions và Checkpoints | Nén ngữ cảnh chỉ nối thêm một mục nén vào log và không bao giờ viết lại log trên đĩa, và thống kê nén được lưu vào meta để sống qua resume | Nối lại session không đồng nghĩa không mất thông tin, vì model chỉ đọc qua mục nén chứ không đọc toàn bộ lịch sử đã nén | Toàn văn chính thống |
| Command Code CLI Reference | -r và --resume nối lại session theo id hoặc tên, --session nối lại theo đường dẫn transcript hoặc tiền tố id duy nhất, và trên Windows tên lệnh là cmdc | Executor đã chọn cmdc trên Windows ở blueprint-executor.ts:256 nên dạng nối lại headless cần kiểm trên chính alias này khi thí nghiệm thật | Toàn văn chính thống |
| Claude Code Manage sessions | --continue mở lại session gần nhất trong thư mục hiện tại và --resume với session-id mở lại đúng session đó, và session đã nối lại khôi phục lịch sử hội thoại gồm message, tool call và kết quả | Cả hai CLI được xét đều biểu diễn resume như khôi phục transcript, không phải như một prompt mới tự chứa | Toàn văn chính thống |
| Claude Code Manage sessions | Nếu session đã bị nén thì khi nối lại model tiếp tục với bản tóm tắt nén gần nhất, các message nén chưa bao quát và mọi message từ đó về sau | Ngay cả khi nối lại thành công, lần sửa vẫn có thể đọc bản nén chứ không đọc toàn bộ lần khám phá đầu | Toàn văn chính thống |
| Anthropic Effective context engineering | Nén ngữ cảnh được định nghĩa là tóm tắt nội dung khi gần chạm giới hạn cửa sổ và khởi tạo lại cửa sổ mới với bản tóm tắt, với mục tiêu tiếp tục mà suy giảm hiệu năng là tối thiểu | Regex keyword của Fanplay Studio là một dạng nén rẻ và tất định nhưng không phải nén ngữ nghĩa như mô tả này | Toàn văn chính thống |
| Anthropic Effective context engineering | Ở Claude Code, bản nén giữ quyết định kiến trúc, bug chưa giải và chi tiết triển khai, bỏ output tool dư thừa, và agent tiếp tục với ngữ cảnh đã nén cộng năm file được truy cập gần nhất | Các loại bị mẫu C cho thấy regex cắt gồm Received và locator là chính output tool có giá trị chẩn đoán, nên việc bỏ không phải là bỏ nhiễu thuần túy | Toàn văn chính thống |
| Anthropic Effective context engineering | Context rot là hiện tượng khả năng hồi tưởng của model giảm khi số token trong cửa sổ tăng, và token phải được coi là tài nguyên hữu hạn có lợi ích cận biên giảm dần | Việc nối lại giữ nhiều ngữ cảnh hơn không tự động tốt hơn, vì lần gọi sửa sẽ trả token lịch sử và chịu suy giảm hồi tưởng | Toàn văn chính thống |
| Cognition Don't Build Multi-Agents | Nguyên tắc 1 là chia sẻ ngữ cảnh và chia sẻ toàn bộ trace của agent chứ không chỉ message lẻ | buildFixPrompt hiện tại chia sẻ prompt gốc và vài dòng lỗi, tức là chia sẻ message lẻ theo đúng dạng nguyên tắc này cảnh báo, dù phạm vi việc sửa hẹp hơn việc bàn giao đa agent | Toàn văn chính thống |
| Cognition Don't Build Multi-Agents | Bài viết nói nén lịch sử hành động và hội thoại thành chi tiết, sự kiện và quyết định then chốt là khó làm đúng và đòi đầu tư để tìm ra thông tin then chốt cho từng miền | Một bộ lọc regex 4000 ký tự không có đầu tư đó, nên mất mát đo ở mẫu C là có hệ thống chứ không phải ngẫu nhiên | Toàn văn chính thống |

### Nguồn: Command Code Headless Mode

Nguồn: [Headless Mode](https://commandcode.ai/docs/headless) - bằng chứng toàn văn chính thống.
Vị trí trích: mục Sessions và resuming cùng mục JSON output.
Trích ngắn: cmd -p --resume theo id chính xác là đường nối lại của headless, còn --resume trần lỗi ở headless.
Tóm tắt: Mỗi lần chạy headless lưu transcript xuống đĩa để nối tiếp bằng --continue hoặc --resume theo id.

### Nguồn: Command Code Sessions & Checkpoints

Nguồn: [Sessions & Checkpoints](https://commandcode.ai/docs/sessions) - bằng chứng toàn văn chính thống.
Vị trí trích: mục Where session files live, mục Resuming và mục Compaction and the session log.
Trích ngắn: Headless sessions carry no title and stay out of the picker but an exact session id still resumes them là ý được tài liệu khẳng định.
Tóm tắt: Catalog theo project và log không bị viết lại khi nén là hai ràng buộc quyết định tính khả thi giữa các runner.

### Nguồn: Command Code CLI Reference

Nguồn: [CLI Reference](https://commandcode.ai/docs/reference/cli) - bằng chứng toàn văn chính thống.
Vị trí trích: bảng CLI flags.
Trích ngắn: -r và --resume là Resume a session by id or name, và --session nhận transcript path hoặc unique session-id prefix.
Tóm tắt: CLI có sẵn cả ba đường nối lại là --resume theo id, --continue theo lần gần nhất và --session theo tiền tố hoặc file.

### Nguồn: Claude Code Manage sessions

Nguồn: [Manage sessions](https://code.claude.com/docs/en/sessions) - bằng chứng toàn văn chính thống.
Vị trí trích: mục Resume a session và What a resumed session restores.
Trích ngắn: If the session was compacted, Claude continues with the last compaction summary là ý được tài liệu khẳng định.
Tóm tắt: Resume khôi phục transcript và trạng thái đã lưu trong đó, kể cả bản nén gần nhất.

### Nguồn: Anthropic Effective context engineering for AI agents

Nguồn: [Effective context engineering for AI agents](https://anthropic.com/engineering/effective-context-engineering-for-ai-agents) - bằng chứng toàn văn chính thống.
Vị trí trích: mục Compaction và mục Why context engineering is important.
Trích ngắn: Compaction distills contents in a high-fidelity manner enabling continuation with minimal performance degradation là ý được bài viết khẳng định.
Tóm tắt: Nén ngữ nghĩa giữ quyết định và bug chưa giải, còn context rot đặt trần cho lợi ích của việc giữ càng nhiều càng tốt.

### Nguồn: Cognition Don't Build Multi-Agents

Nguồn: [Don't Build Multi-Agents](https://cognition.com/blog/dont-build-multi-agents) - bằng chứng toàn văn chính thống.
Vị trí trích: mục Principles of Context Engineering và đoạn về nén lịch sử cho tác vụ dài.
Trích ngắn: Share context, and share full agent traces, not just individual messages là Nguyên tắc 1 của bài viết.
Tóm tắt: Bàn giao bằng message lẻ làm mất quyết định ngầm trong hành động, và nén tốt là bài toán khó chứ không miễn phí.

## Thiết kế thí nghiệm đối chứng (chưa chạy)

| Hạng mục | Thiết kế đã chốt để chạy sau này |
| --- | --- |
| Mẫu lỗi đóng băng | Ba lớp lỗi verify khác nhau gồm lệch bestScore dạng Expected và Received, chồng HUD dạng FAIL hud overlaps kite của fixture, và timeout kèm locator của một lần chờ |
| Điểm bắt đầu chung | Mỗi mẫu đóng băng tại đúng cây hỏng cùng SHA, cùng prompt gốc, cùng model deepseek/deepseek-v4.1-flash mặc định của executor, cùng maxTurns 100 và cùng timeout |
| Nhánh A đối chứng | Chạy lại đúng hành vi hiện tại gồm một lần gọi build rồi một lần gọi sửa bằng process mới với buildFixPrompt chứa prompt gốc và bản đã nén |
| Nhánh B can thiệp | Chạy một lần gọi build riêng để lấy sessionId từ dòng result, rồi gọi sửa bằng cmdc -p --resume với đúng sessionId đó, cùng model, cùng maxTurns và cùng nội dung prompt sửa như nhánh A |
| Biến giữ nguyên | Nội dung prompt sửa giống hệt ở hai nhánh để chỉ đổi một biến là còn nhớ transcript hay không, và verify sau mỗi vòng là cùng một lệnh full verify |
| Số vòng sửa | Cho tối đa 3 vòng sửa mỗi nhánh trong thí nghiệm, vượt trần 2 lần gọi hiện tại của blueprint chỉ trong phạm vi thí nghiệm có ngân sách riêng |
| Số đo chính | Số vòng sửa tới PASS, tổng input token và output token cộng dồn từ trường usage đã được parse ở blueprint-executor.ts:150, và thời lượng durationMs |
| Số đo phụ | Danh sách lỗi verify còn sót sau mỗi vòng, tập file thay đổi của vòng sửa, và việc agent có phải đọc lại các file đã khám phá ở lần đầu hay không |
| Quy tắc PASS | Chỉ tính PASS khi full verify đạt và cổng assertVerifiedBuild đạt trên đúng SHA của vòng sửa đó, theo đúng hai cổng trong blueprint.ts:298-305 |
| Lượt gọi tốn phí tối thiểu | Ba mẫu nhân hai nhánh nhân hai lần gọi tối thiểu gồm một build và một sửa là 12 lượt gọi agent tốn phí, và trường hợp xấu nhất với 3 vòng sửa là 24 lượt |
| Chi phí ngoài agent | Các lượt verify là tính toán cục bộ không tốn token agent, nhưng tốn thời gian máy và có thể flaky nên phải ghi lại chữ ký lỗi trước và sau mỗi vòng |
| Vì sao lượt này không chạy trong prototype | Ticket cấm chạy agent thật tốn phí và cấm dùng API key có sẵn, executor hiện tại bắt buộc COMMAND_CODE_API_KEY ở blueprint-executor.ts:100-104, và đường --resume chưa có trong code nên chạy thật đòi sửa production vượt phạm vi findings này |
| Ngưỡng quyết định đề xuất | Chỉ đề xuất đổi sang nối lại session nếu nhánh B giảm tổng token hoặc giảm ít nhất một vòng sửa ở tối thiểu hai trong ba mẫu mà không tăng lỗi còn sót |
| Giám sát nhiễu | Ghi model, maxTurns, timeout, cwd và sessionId tường minh của từng lần gọi vì --continue theo lần gần nhất sẽ lẫn giữa hai nhánh chạy song song |

## Khuyến nghị cho MVP

- Giữ gọi một lần kèm buildFixPrompt như hiện tại cho MVP vì trần hiện tại chỉ cho tối đa một vòng sửa, nên nối lại session cùng lắm giúp một lần sửa khỏi phải khám phá lại.
- Nhiệm vụ gốc không bị mất trong nhánh hiện tại vì buildFixPrompt chép nguyên văn input.prompt, và thay đổi của lần đầu đã nằm trên đĩa và trong commit nên agent ở lần gọi mới đọc lại được.
- Nới compressVerifySummary trước khi xét nối session, bằng cách giữ thêm hai dòng ngữ cảnh quanh mỗi dòng khớp, thêm Received, locator resolved và vị trí file spec vào tập giữ, và cắt ở biên dòng kèm ghi số dòng đã bỏ thay vì cắt giữa dòng ở ký tự 4000.
- Đề xuất nới bộ lọc trên là thay đổi tất định có test được bằng FakeExecutor như blueprint.test.ts:113-136 đã làm, trong khi nối lại session đổi hành vi theo transcript trên runner và khó kiểm tại đơn vị.
- Không dùng --continue theo lần gần nhất cho blueprint vì hai lượt cùng issue có thể chồng nhau, và tài liệu Command Code đã mô tả --continue là lần headless gần nhất trong thư mục hiện tại.
- Nếu sau này nối lại session thì phải lưu sessionId vào BlueprintResult và artifact của lượt build, truyền id tường minh bằng --resume, xử lý sessionId vắng mặt bằng cách rơi về prompt mới, và giữ -m tường minh cho model.
- Điều kiện kích hoạt đo thật thứ nhất là blueprint được nâng lên nhiều hơn một vòng sửa trong vận hành thật, vì khi đó chi phí khám phá lại nhân lên theo số vòng.
- Điều kiện kích hoạt đo thật thứ hai là tỉ lệ sửa đúng ngay vòng đầu trên factory, đo bằng lượt blueprint thật, thấp hơn ngưỡng do người vận hành chốt trước khi xem kết quả.
- Điều kiện kích hoạt đo thật thứ ba là các lần sửa trượt lặp lại đúng các loại thông tin mà bảng mất mát đã đo gồm Received, locator và tiêu đề test, có bằng chứng trong prompt sửa đã lưu.
- Điều kiện kích hoạt đo thật thứ tư là lần gọi đầu thường xuyên chạm gần trần 100 turn, vì khi đó transcript dài làm việc nối lại có giá trị khác hẳn một lần gọi ngắn.
- Khi một điều kiện trên xảy ra thì chạy thí nghiệm 12 lượt tối thiểu ở trên thay vì bật nối lại session toàn cục theo cảm giác.

## Kết luận cho câu hỏi gốc

- Chất lượng của nhánh gọi một lần bị chặn chủ yếu bởi thông tin bị regex cắt, với 77,3% dòng của mẫu C bị mất và Received mất 100%, chứ không bị chặn bởi việc thiếu session theo bằng chứng hiện có.
- Chi phí của nhánh gọi một lần bị chặn cứng ở prompt gốc cộng tối đa khoảng 4208 ký tự khung và nén, còn chi phí của nhánh nối lại không có chặn cứng cục bộ và phải đo bằng usage thật.
- Nối lại session là khả thi về CLI vì Command Code headless hỗ trợ --resume theo sessionId mà executor đã parse, nhưng không cần cho MVP khi chỉ có một vòng sửa và nhiệm vụ gốc được chép lại nguyên văn.
- Việc cần làm trước cho chất lượng sửa là nới bộ lọc nén theo ngữ cảnh quanh dòng lỗi, vì sửa đó rẻ, tất định và nhắm đúng các loại thông tin đã đo là bị mất.
- Việc nối lại session chỉ đáng trả chi phí và độ phức tạp khi một điều kiện kích hoạt ở trên đã xảy ra và thí nghiệm đối chứng 12 lượt tối thiểu cho số ủng hộ.
