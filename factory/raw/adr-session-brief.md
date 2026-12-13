# Brief chuẩn bị ADR cho session và ngữ cảnh

Ngày: 2026-12-12. Trạng thái: brief chuẩn bị grill; chưa chốt quyết định nào và chưa tạo ADR.

Câu hỏi: ADR cho session và ngữ cảnh phải chốt giữ gọi một lần kèm prompt sửa cho MVP ở mức nào kèm điều kiện kích hoạt đo nối session thật, nới bộ lọc nén tóm tắt verify ra sao, lưu và dùng sessionId ra sao nếu sau này nối lại, và thiết kế thí nghiệm 12 lượt gọi tối thiểu gồm mẫu lỗi nào cùng chỉ số phân xử nào?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) phần dựng lại factory cho MVP và rà soát từng cổng bằng spike trước khi dựa vào.
Hạn giờ: 2 giờ.
Điều kiện dừng: Người vận hành chốt hoặc hoãn tường minh từng quyết định theo thứ tự đề xuất dưới đây, và phần chờ chạy thật được ghi thành điều kiện mở lại thay vì ngầm coi là đã chứng minh.

## Đọc nhanh

- Brief này chỉ chuẩn bị hồ sơ quyết định cho lượt grill và không tự chốt thay người vận hành.
- Brief này không tạo ADR và không đề xuất sửa production code trong lượt grill.
- Căn cứ chính là file findings session-context-model.md cùng lượt đọc code blueprint đã ghi trong findings đó.
- Mọi số đo mất mát dưới đây đều là đo cục bộ trên mẫu đã mô tả trong findings chứ không phải đo trên log verify thật đóng băng.
- Chưa có lượt gọi agent thật tốn phí nào được chạy cho câu hỏi nối session.

## Danh sách quyết định và đề xuất một dòng

1. Giữ gọi một lần cho MVP là câu hỏi nền vì nó chốt phạm vi mặc định trước khi xét nối session, và brief đề xuất giữ gọi một lần kèm buildFixPrompt cho MVP với điều kiện kích hoạt đo nối session thật được ghi tường minh trong ADR.
2. Nới bộ lọc nén là câu hỏi sửa mất mát rẻ nhất trước khi xét nối session, và brief đề xuất giữ thêm Received cùng locator cùng vị trí file cùng ngữ cảnh quanh dòng lỗi kèm test hồi quy cho bộ nén.
3. Lưu và dùng sessionId là câu hỏi plumbing cần chốt trước khi thí nghiệm nối session thành khả thi, và brief đề xuất lưu sessionId vào kết quả và artifact rồi chỉ nối lại bằng id tường minh kèm rơi về prompt mới khi vắng mặt.
4. Thiết kế thí nghiệm 12 lượt gọi tối thiểu là câu hỏi bằng chứng phân xử cuối cùng, và brief đề xuất ba mẫu lỗi đóng băng trên hai nhánh đối chứng với tổng token cùng số vòng sửa tới PASS làm chỉ số chính.

## Quyết định 1: Giữ gọi một lần cho MVP ở mức nào và điều kiện kích hoạt đo nối session thật là gì?

- Hiện trạng: Giao diện BlueprintExecutor.runAgent chỉ nhận prompt cùng maxTurns cùng timeoutMs tại blueprint.ts:33-37.
- Hiện trạng: Giao diện runAgent không có trường sessionId đầu vào và không có cờ resume nào tại blueprint.ts:33-37.
- Hiện trạng: Giá trị mặc định DEFAULT_MAX_AGENT_CALLS bằng 2 tại blueprint.ts:83 nên pha build hiện chỉ có tối đa một vòng sửa sau lần gọi đầu.
- Hiện trạng: Vòng lặp chính gọi runAgent ở blueprint.ts:219-222 rồi tích lũy usage tại blueprint.ts:227-228.
- Hiện trạng: Khi verify hỏng và còn lượt gọi thì blueprint.ts:288 đặt prompt bằng buildFixPrompt rồi continue sang vòng lặp kế tiếp.
- Hiện trạng: buildFixPrompt tại blueprint.ts:112-119 gồm nguyên văn input.prompt cùng phần verify đã nén cùng lệnh cấm sửa ba file được bảo vệ.
- Hiện trạng: Mỗi vòng sửa là một lần gọi agent mới hoàn toàn vì prompt kế tiếp thay thế prompt trước tại blueprint.ts:288-289.
- Số đo mất mát đã có: Nhiệm vụ gốc không bị mất trong nhánh gọi một lần vì buildFixPrompt chép nguyên văn input.prompt tại blueprint.ts:115.
- Số đo mất mát đã có: Lịch sử khám phá của lần gọi trước bị mất vì vòng sửa không truyền transcript hay sessionId sang lần gọi sau.
- Số đo mất mát đã có: Phần mất mát định lượng được nằm ở bộ nén đầu vào của vòng sửa chứ không nằm ở prompt gốc.
- Đề xuất của brief: ADR nên giữ gọi một lần kèm buildFixPrompt làm hành vi mặc định cho MVP.
- Đề xuất của brief: Lý do giữ là trần hiện tại chỉ cho tối đa một vòng sửa nên nối session cùng lắm giúp lần sửa duy nhất khỏi phải khám phá lại.
- Đề xuất của brief: Điều kiện kích hoạt thứ nhất là blueprint được nâng lên nhiều hơn một vòng sửa trong vận hành thật.
- Đề xuất của brief: Điều kiện kích hoạt thứ hai là tỉ lệ sửa đúng ngay vòng đầu trên lượt blueprint thật thấp hơn ngưỡng do người vận hành chốt trước khi xem kết quả.
- Đề xuất của brief: Điều kiện kích hoạt thứ ba là lần sửa trượt lặp lại đúng các loại thông tin mà bảng mất mát đã đo gồm Received cùng locator cùng tiêu đề test.
- Đề xuất của brief: Điều kiện kích hoạt thứ tư là lần gọi đầu thường xuyên chạm gần trần 100 turn.
- Đề xuất của brief: Khi một điều kiện kích hoạt xảy ra thì chỉ mở thí nghiệm đối chứng ở Quyết định 4 thay vì bật nối lại session toàn cục.
- Phương án thay thế: Phương án ngược lại là bật nối session ngay cho MVP khi chưa có điều kiện kích hoạt nào xảy ra.
- Phương án thay thế: Phương án thay thế khác là giữ gọi một lần vô điều kiện và không bao giờ đo nối session.
- Phương án thay thế: Phương án thay thế khác là nâng số vòng sửa lên trước rồi mới xét nối session như một quyết định tách riêng.
- Bằng chứng còn thiếu: Chưa có tỉ lệ sửa đúng ngay vòng đầu trên factory thật để ghim ngưỡng kích hoạt thứ hai.
- Bằng chứng còn thiếu: Chưa có đếm lượt blueprint thật chạm gần trần 100 turn để ghim ngưỡng kích hoạt thứ tư.
- Bằng chứng còn thiếu: Chưa có bằng chứng prompt sửa đã lưu cho thấy lỗi trượt lặp lại đúng Received hay locator hay tiêu đề test.
- Bằng chứng còn thiếu: Chưa có số đo token của lần nối lại vì chi phí đó phụ thuộc transcript và cơ chế nén của nhà cung cấp.

## Quyết định 2: Nới bộ lọc nén giữ Received và locator và vị trí file và ngữ cảnh quanh dòng lỗi ra sao kèm test hồi quy cho bộ nén?

- Hiện trạng: Tập giữ SUMMARY_KEEP tại blueprint.ts:102 khớp các từ fail cùng error cùng expect cùng timeout cùng các ký hiệu lỗi.
- Hiện trạng: compressVerifySummary tại blueprint.ts:105-110 giữ dòng khớp tập giữ rồi cắt còn tối đa 60 dòng và 4000 ký tự.
- Hiện trạng: compressVerifySummary cắt bằng slice ở blueprint.ts:109 nên có thể cắt giữa một dòng lỗi tại biên 4000 ký tự.
- Hiện trạng: compressVerifySummary không giữ ngữ cảnh kề dòng khớp và không ghi số dòng đã bỏ.
- Hiện trạng: compressVerifySummary lấy 10 dòng đầu khi không còn dòng khớp nào tại blueprint.ts:108.
- Hiện trạng: buildFixPrompt chèn đầu ra của compressVerifySummary tại blueprint.ts:116 nên mọi mất mát của bộ nén đều vào thẳng prompt sửa.
- Số đo mất mát đã có: Mẫu đuôi Playwright 44 dòng giữ 10 dòng và cắt 34 dòng tức mất 77,3% dòng và giữ 27,1% số ký tự.
- Số đo mất mát đã có: Hai dòng Received trong mẫu 44 dòng bị cắt 2 trên 2 tức mất 100% dòng Received.
- Số đo mất mát đã có: Hai dòng Expected được giữ vì chứa chuỗi expect chứ không phải vì tập giữ nêu tên Expected.
- Số đo mất mát đã có: Tám dòng tiêu đề test không chứa từ khóa bị cắt 8 trên 8 tức mất 100% dòng định danh test.
- Số đo mất mát đã có: Mười một dòng vị trí file dạng cột độc lập bị cắt 11 trên 11 tức mất 100% dòng vị trí độc lập.
- Số đo mất mát đã có: Bảy dòng call log và locator bị cắt 5 trên 7 tức mất 71,4% dòng nhóm này.
- Số đo mất mát đã có: Mẫu sức chứa 103 dòng bị cắt giữa dòng tại biên 4000 ký tự trước khi chạm giới hạn 60 dòng.
- Số đo mất mát đã có: Mẫu chỉ chứa dòng thông tin không từ khóa giữ 2 trên 6 dòng và 16,4% số ký tự.
- Đề xuất của brief: ADR nên nới bộ lọc trước mọi xét nối session vì sửa này tất định và đo được bằng test đơn vị.
- Đề xuất của brief: Tập giữ nên thêm Received cùng Expected cùng locator resolved cùng vị trí file dạng spec và dạng cột dòng.
- Đề xuất của brief: Mỗi dòng khớp nên giữ thêm hai dòng ngữ cảnh quanh dòng lỗi theo cả hai chiều trên và dưới.
- Đề xuất của brief: Đầu ra đã nới nên khử trùng dòng ngữ cảnh chồng lấn và giữ nguyên thứ tự gốc.
- Đề xuất của brief: Cắt tại biên 60 dòng và 4000 ký tự nên dừng ở biên dòng và ghi số dòng đã bỏ thay vì cắt giữa dòng.
- Đề xuất của brief: ADR nên chốt có giữ thêm tiêu đề test làm dòng định danh lỗi hay không như một phần riêng trong tập giữ mở rộng.
- Đề xuất của brief: Test hồi quy nên khẳng định Received được giữ trong prompt sửa gửi qua FakeExecutor.
- Đề xuất của brief: Test hồi quy nên khẳng định locator resolved được giữ trong prompt sửa gửi qua FakeExecutor.
- Đề xuất của brief: Test hồi quy nên khẳng định vị trí file được giữ trong prompt sửa gửi qua FakeExecutor.
- Đề xuất của brief: Test hồi quy nên khẳng định hai dòng ngữ cảnh quanh dòng lỗi được giữ và dòng nhiễu xa vẫn bị cắt.
- Đề xuất của brief: Test hồi quy nên khẳng định đầu ra dài không bị cắt giữa dòng và có dấu ghi số dòng đã bỏ.
- Đề xuất của brief: Test hồi quy nên giữ nguyên kỳ vọng hiện có rằng dòng nhiễu không chứa thông tin lỗi vẫn bị loại.
- Phương án thay thế: Phương án hẹp hơn là chỉ thêm Received cùng locator vào tập từ khóa mà không giữ ngữ cảnh kề dòng.
- Phương án thay thế: Phương án rộng hơn là nâng trần 60 dòng và 4000 ký tự thay vì giữ ngữ cảnh có chọn lọc.
- Phương án thay thế: Phương án khác là thay regex bằng tóm tắt ngữ nghĩa tốn phí và mất tính tất định.
- Phương án thay thế: Phương án khác là giữ nguyên bộ lọc hiện tại và chỉ dựa vào agent tự chạy lại verify trong lần gọi mới.
- Bằng chứng còn thiếu: Mẫu 44 dòng là mẫu dựng từ dòng lỗi trong archive chứ không phải log verify thật đóng băng.
- Bằng chứng còn thiếu: Chưa có đo chứng minh bộ lọc đã nới làm tăng tỉ lệ sửa đúng trên mẫu thật.
- Bằng chứng còn thiếu: Chưa có phân xử một dòng hay hai dòng hay ba dòng ngữ cảnh là đủ quanh dòng lỗi.
- Bằng chứng còn thiếu: Chưa có rà soát log thật để biết tỉ lệ dòng Received và locator và vị trí file trong đầu ra verify đầy đủ.

## Quyết định 3: Lưu và dùng sessionId ra sao nếu sau này nối lại?

- Hiện trạng: AgentCallResult khai trường sessionId tùy chọn tại blueprint.ts:9.
- Hiện trạng: parseAgentResult đọc sessionId từ dòng result JSON tại blueprint-executor.ts:152.
- Hiện trạng: runBlueprint tích lũy usage tại blueprint.ts:227 và totalDurationMs tại blueprint.ts:228.
- Hiện trạng: runBlueprint không đọc agent.sessionId ở bất kỳ nhánh xử lý kết quả nào.
- Hiện trạng: BlueprintResult tại blueprint.ts:62-79 không có trường để lưu sessionId.
- Hiện trạng: FakeExecutor trả sessionId s1 tại blueprint.test.ts:16 nhưng không test nào khẳng định lần gọi sau dùng lại giá trị đó.
- Hiện trạng: Lệnh spawn tại blueprint-executor.ts:256-274 gồm cmdc hoặc cmd cùng -p cùng --yolo cùng -m cùng --max-turns cùng --output-format json.
- Hiện trạng: Lệnh spawn không có --resume hay -r hay --session hay --continue ở bất kỳ nhánh nào.
- Số đo mất mát đã có: Trường sessionId được parse ra rồi bị bỏ ở mọi tầng trên theo findings đã đọc code.
- Số đo mất mát đã có: usage và durationMs được giữ nên chi phí của nhánh gọi một lần đo được còn chi phí nối lại chưa được tích lũy để so.
- Số đo mất mát đã có: Lịch sử khám phá của lần gọi đầu là phần bị mất khi vòng sửa spawn tiến trình mới bằng prompt mới.
- Đề xuất của brief: ADR nên yêu cầu lưu sessionId của từng lần gọi vào BlueprintResult khi sau này nối lại được chấp thuận.
- Đề xuất của brief: ADR nên yêu cầu artifact của lượt build mang sessionId để job sau truy vết được lần gọi đã tạo ra cây hỏng.
- Đề xuất của brief: ADR nên yêu cầu nối lại bằng --resume kèm đúng sessionId tường minh chứ không dùng --resume trần.
- Đề xuất của brief: ADR nên cấm dùng --continue theo lần gần nhất cho blueprint vì hai lượt cùng issue có thể chồng nhau trên một runner.
- Đề xuất của brief: ADR nên yêu cầu rơi về prompt mới bằng buildFixPrompt khi sessionId vắng mặt.
- Đề xuất của brief: ADR nên giữ cờ -m tường minh cho model trên lần nối lại để lần sửa không đổi model ngầm.
- Đề xuất của brief: ADR nên ghi sessionId tường minh của từng lần gọi vào nhật ký thí nghiệm để hai nhánh đối chứng không lẫn nhau.
- Phương án thay thế: Phương án tối thiểu là không lưu sessionId ở đâu cả và coi nối session là không làm cho MVP.
- Phương án thay thế: Phương án khác là chỉ ghi sessionId vào log đọc được thay vì vào BlueprintResult có cấu trúc.
- Phương án thay thế: Phương án khác là lưu đường dẫn transcript thay vì lưu sessionId.
- Phương án thay thế: Phương án khác là dùng --continue để nối lần gần nhất mà không cần lưu id.
- Bằng chứng còn thiếu: Chưa chạy --resume trên chính alias cmdc của executor nên hành vi Windows chưa có bằng chứng trực tiếp.
- Bằng chứng còn thiếu: Chưa xác minh transcript của hai lần gọi trong cùng job build có còn thấy nhau trên cùng runner và cùng cwd hay không.
- Bằng chứng còn thiếu: Chưa đo việc session đã nén có làm lần nối lại đọc bản nén thay vì toàn bộ lần khám phá đầu hay không.
- Bằng chứng còn thiếu: Chưa có quy tắc chốt cho việc artifact mang sessionId khi transcript không đi qua job khác được.

## Quyết định 4: Thiết kế thí nghiệm 12 lượt gọi tối thiểu gồm mẫu lỗi nào và chỉ số phân xử nào?

- Hiện trạng: Đường --resume chưa có trong code nên chạy thí nghiệm thật đòi sửa production vượt phạm vi findings.
- Hiện trạng: executor bắt buộc COMMAND_CODE_API_KEY theo findings đã đọc code.
- Hiện trạng: Vé tham chiếu usage được parse tại blueprint-executor.ts:150 nên tổng token của hai nhánh đo được từ cùng một trường.
- Hiện trạng: Quy tắc PASS của blueprint gồm full verify đạt và assertVerifiedBuild đạt trên đúng SHA của vòng sửa tại blueprint.ts:298-305.
- Hiện trạng: buildFixPrompt tại blueprint.ts:112-119 là hành vi nhánh đối chứng hiện tại cần giữ nguyên nội dung cho nhánh can thiệp.
- Số đo mất mát đã có: Ba mẫu nhân hai nhánh nhân hai lần gọi tối thiểu gồm một build và một sửa bằng 12 lượt gọi agent tốn phí.
- Số đo mất mát đã có: Trường hợp xấu nhất với 3 vòng sửa mỗi nhánh là 24 lượt gọi agent tốn phí.
- Số đo mất mát đã có: Mất mát nén đã đo là 77,3% dòng trên mẫu 44 dòng còn chất lượng sửa của nối session chưa có số đo nào.
- Đề xuất của brief: Mẫu lỗi thứ nhất nên là lệch bestScore dạng Expected và Received.
- Đề xuất của brief: Mẫu lỗi thứ hai nên là chồng HUD dạng FAIL hud overlaps kite của fixture hiện có.
- Đề xuất của brief: Mẫu lỗi thứ ba nên là timeout kèm locator của một lần chờ.
- Đề xuất của brief: Mỗi mẫu nên đóng băng tại đúng cây hỏng cùng SHA cùng prompt gốc cùng model mặc định của executor cùng maxTurns 100 và cùng timeout.
- Đề xuất của brief: Nhánh đối chứng nên chạy lại đúng hành vi hiện tại gồm một lần gọi build rồi một lần gọi sửa bằng tiến trình mới với buildFixPrompt đã nén.
- Đề xuất của brief: Nhánh can thiệp nên chạy một lần gọi build riêng để lấy sessionId rồi gọi sửa bằng cmdc -p --resume với đúng sessionId đó.
- Đề xuất của brief: Nội dung prompt sửa nên giống hệt ở hai nhánh để chỉ đổi một biến là còn nhớ transcript hay không.
- Đề xuất của brief: Verify sau mỗi vòng nên là cùng một lệnh full verify ở hai nhánh.
- Đề xuất của brief: Chỉ số chính thứ nhất nên là số vòng sửa tới PASS.
- Đề xuất của brief: Chỉ số chính thứ hai nên là tổng input token và output token cộng dồn từ trường usage.
- Đề xuất của brief: Chỉ số chính thứ ba nên là thời lượng durationMs cộng dồn.
- Đề xuất của brief: Chỉ số phụ nên gồm danh sách lỗi verify còn sót sau mỗi vòng và tập file thay đổi của vòng sửa.
- Đề xuất của brief: Chỉ số phụ nên gồm việc agent có phải đọc lại các file đã khám phá ở lần đầu hay không.
- Đề xuất của brief: PASS chỉ nên tính khi full verify đạt và cổng assertVerifiedBuild đạt trên đúng SHA của vòng sửa đó.
- Đề xuất của brief: Ngưỡng quyết định nên chốt trước khi chạy là chỉ đổi sang nối lại session nếu nhánh can thiệp giảm tổng token hoặc giảm ít nhất một vòng sửa ở tối thiểu hai trong ba mẫu mà không tăng lỗi còn sót.
- Đề xuất của brief: Nhật ký thí nghiệm nên ghi model cùng maxTurns cùng timeout cùng cwd và sessionId tường minh của từng lần gọi.
- Phương án thay thế: Phương án rẻ hơn là chạy một mẫu khói bốn lượt gọi trước để kiểm đường --resume có chạy được hay không.
- Phương án thay thế: Phương án rộng hơn là tăng số mẫu lỗi để ước lượng biến thiên thay vì giữ tối thiểu ba mẫu.
- Phương án thay thế: Phương án khác là chỉ đo một nhánh nối session trên một mẫu mà không có nhánh đối chứng trên cùng cây hỏng.
- Phương án thay thế: Phương án khác là đo cảm tính bằng lượt chạy thật trên factory thay vì thí nghiệm đóng băng có ngân sách riêng.
- Bằng chứng còn thiếu: Chưa thu mẫu lỗi thật đóng băng từ log verify của factory cho cả ba lớp lỗi.
- Bằng chứng còn thiếu: Chưa có ngân sách phí đã duyệt cho 12 lượt tối thiểu hay 24 lượt xấu nhất.
- Bằng chứng còn thiếu: Chưa có số đo biến thiên giữa các lần chạy lại cùng mẫu để biết một vòng sửa chênh lệch là tín hiệu hay nhiễu.
- Bằng chứng còn thiếu: Chưa có xác minh đường --resume trên cmdc nên nhánh can thiệp có thể hỏng vì plumbing chứ không phải vì ý tưởng.
- Bằng chứng còn thiếu: Chưa có ngưỡng tỉ lệ sửa đúng vòng đầu do người vận hành chốt trước khi xem kết quả.

## Thứ tự chốt đề xuất khi grill

1. Chốt Quyết định 1 trước vì giữ gọi một lần cho MVP là phạm vi mặc định quyết định hai quyết định plumbing còn lại có cần làm ngay hay không.
2. Chốt Quyết định 2 ngay sau đó vì nới bộ lọc là sửa rẻ tất định và là điều kiện để prompt sửa của cả hai nhánh thí nghiệm không mất Received cùng locator.
3. Chốt Quyết định 3 tiếp theo vì lưu và dùng sessionId là plumbing bắt buộc trước khi bất kỳ thí nghiệm nối session nào chạy được.
4. Chốt Quyết định 4 sau cùng vì thiết kế thí nghiệm cần ngưỡng kích hoạt đã chốt ở Quyết định 1 cùng plumbing đã chốt ở Quyết định 3.

## Phần đủ điều kiện ghi thẳng vào ADR ngay

- Ghi thẳng runAgent hiện không nhận sessionId đầu vào tại blueprint.ts:33-37.
- Ghi thẳng sessionId được parse tại blueprint-executor.ts:152 nhưng BlueprintResult không lưu trường này tại blueprint.ts:62-79.
- Ghi thẳng buildFixPrompt giữ nguyên prompt gốc tại blueprint.ts:115.
- Ghi thẳng bộ nén hiện giữ tối đa 60 dòng và 4000 ký tự tại blueprint.ts:109.
- Ghi thẳng mẫu 44 dòng mất 77,3% dòng và mất 100% dòng Received theo số đo đã chạy trong findings.

## Phần phải chờ bằng chứng chạy thật trước khi chốt cứng

- Ghi điều kiện kích hoạt đo nối session thật kèm số liệu factory thật còn phải thu.
- Ghi hiệu quả của bộ lọc đã nới trên mẫu thật kèm test hồi quy sẽ viết.
- Ghi hành vi --resume trên cmdc kèm xử lý sessionId vắng mặt bằng chạy thật.
- Ghi kết quả 12 lượt gọi tối thiểu kèm chỉ số phân xử đã chốt trước khi chạy.
