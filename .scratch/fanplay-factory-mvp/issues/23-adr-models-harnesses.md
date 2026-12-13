# Chốt ADR cho model và harness từng vai

Type: grilling
Status: resolved
Blocked by: 10

## Question

Dựa trên findings về model và harness, ADR chốt ứng viên mặc định từng vai ở mức nào, các điểm gãy parse và usage phải cứng hóa ra sao, và tranh luận đổi model nào mở bộ việc đóng băng đầu tiên?

## Comments

- Grill vòng 1 đã chốt ghim model tường minh ở mọi đường gọi qua MausBot và blueprint, coi lượt còn agent-default là metric hỏng.
- Grill vòng 1 đã chốt parse Command Code chỉ lấy dòng kết quả đúng trường type và subtype thuộc success, error hoặc max_turns, giữ error cùng stopReason cùng finalText cùng stderr, và tách timeout thành cờ riêng.
- Grill vòng 2 đã chốt thiếu costUsd của Builder xử lý bằng quy đổi từ token đã chuẩn hóa theo bảng giá ghi trước với nhãn estimated tách riêng reported và fallback, kèm biến thể model, mức cache read và giả định giờ chạy trong kết quả từng lượt.
- Grill vòng 2 đã chốt giữ ứng viên mặc định cả ba vai gồm Chief Claude Sonnet 5.5, Builder DeepSeek Flash và Reviewer Codex Terra cho tới khi benchmark tương ứng thắng rõ trên bộ đóng băng ghi trước.
- Còn phải chốt trần lượt và ngân sách cho Codex, xử lý total_cost_usd nối phiên của Claude, và bốn tranh luận benchmark theo thứ tự Flash so Flash Fast, Flash so model mạnh hơn cùng harness, Sonnet so Opus cho planning, rồi Codex so Claude cho review.

## Đề xuất chốt một lượt phần còn lại

- Quyết định 5 trần cho Codex: khuyến nghị code gọi tự áp timeout tường minh ngoài tiến trình làm trần thời gian duy nhất, chỉ cộng usage từ sự kiện turn.completed hoàn thành, lấy phán quyết cuối từ file ghi bằng cờ -o và ép schema khi cần máy đọc, chọn sandbox và approval tường minh ngay từ đầu thay vì kế thừa auto đã gãy trên Ubuntu 24.04. Phương án thay thế là giữ Reviewer qua MausBot và coi giới hạn chat là trần, bị phản đối vì hop limit đã làm mất lượt sau PASS ở v0.2 và không cho hợp đồng máy đọc được.
- Quyết định 6 tổng tiền nối phiên của Claude: khuyến nghị lưu cả chi phí tăng thêm của lượt tính bằng hiệu của hai tổng phiên liên tiếp và total_cost_usd nguyên văn tại lúc chạy, cấm cộng nguyên văn qua các lần gọi nối tiếp, coi structured_output vắng mặt là lỗi riêng. Phương án thay thế là luôn mở phiên mới mỗi lần gọi để kế toán đơn giản, bị phản đối vì mất ngữ cảnh lập BRIEF liên tục của Chief.
- Quyết định 7 tranh luận Flash so Flash Fast: khuyến nghị kích hoạt đầu tiên trên bộ năm việc đóng băng gồm issue 91 và 90 của paper-kite và issue 43 của color-slide và issue 17 và 4 của tap-dot, chỉ thay Flash khi Flash Fast đạt cùng tỷ lệ verify trong trần hai lần gọi và tổng thời gian tường thấp hơn có ý nghĩa sau quy giá cache read theo bảng giá ghi trước. Phương án thay thế là đổi ngay theo giá list đầu vào đầu ra, bị phản đối vì giá cache read của hai biến thể lệch nhau nhiều lần đúng thành phần token chiếm phần lớn đầu vào của Builder.
- Quyết định 8 tranh luận Flash so model mạnh hơn cùng harness: khuyến nghị kích hoạt sau Quyết định 7, chốt tên model cụ thể từ catalog thật lúc dựng bộ việc gồm bốn việc cứng là issue 91 của paper-kite và issue 43 và 44 của color-slide và issue 17 của tap-dot kèm việc dễ đối chứng issue 92, chỉ thay khi ứng viên thắng trên việc cứng về số lượt sửa và thời gian chờ. Phương án thay thế là chọn theo điểm benchmark hãng trên trang model, bị phản đối vì cùng một model bị ghi chỉ số khác nhau ở các vị trí khác nhau trên trang của hãng.
- Quyết định 9 tranh luận Chief Sonnet so Opus cho planning: khuyến nghị chỉ kích hoạt khi rubric chấm mù từng cột BRIEF và danh mục lỗi giấy phép cùng IP thứ ba đã ghi trước, bộ việc gồm ba BRIEF một câu, một việc chia issue và một tóm tắt leo thang PNG, chỉ thay Sonnet khi Opus thắng rubric và phụ thuộc issue đúng ngay lần đầu. Phương án thay thế là giữ Sonnet vĩnh viễn không đo, bị phản đối vì lỗi phụ thuộc issue đã ghi trong archive là lỗi rẻ để kiểm trên bộ đóng băng.
- Quyết định 10 tranh luận Reviewer Codex so Claude cho review: khuyến nghị kích hoạt sau cùng sau khi hợp đồng trần Codex và hợp đồng tổng tiền Claude đã chốt, bộ việc gồm PR 94 và 96 của paper-kite và PR 50 và 54 của color-slide và PR 8 của tap-dot và một chẩn đoán va chạm dây không sửa code, chỉ thay khi thắng độ bao phủ lỗi đã biết mà không tăng báo động sai trên cả PR sạch đối chứng. Phương án thay thế là chuyển Reviewer sang Claude ngay vì có trần rõ ràng, bị phản đối vì bỏ chủ ý khác họ model tránh điểm mù mà chưa có số bao phủ nào trên bộ đóng băng.

## Answer

Cả mười quyết định trong brief đều được người vận hành chốt theo đề xuất.
Phần cấm dùng điểm benchmark của hãng làm thước thắng đã thành [ADR-007](../../../factory/decisions/adr-007-vendor-benchmarks.md) đã chấp nhận ngày 2026-12-13 sau khi ADR-005 cũ bị xóa theo rà soát ngưỡng ADR.
Phần hợp đồng cài đặt gồm ghim model, parse đầu ra, quy đổi chi phí và trần harness nằm ở [MODEL-HARNESS-CONTRACTS.md](../../../tools/factory/MODEL-HARNESS-CONTRACTS.md).
Mọi đường gọi agent ghi tên model tường minh và coi lượt còn agent-default là metric hỏng, parse Command Code chỉ lấy dòng kết quả đúng trường type và giữ đủ trường lỗi cùng stderr với timeout tách thành cờ riêng.
Builder thiếu costUsd nên quy đổi từ token đã chuẩn hóa bằng bảng giá ghi trước với nhãn estimated tách riêng reported và fallback, kèm biến thể model, mức cache read và giả định giờ chạy trong kết quả từng lượt.
Ứng viên mặc định cả ba vai giữ nguyên cho tới khi benchmark tương ứng thắng rõ trên bộ đóng băng ghi trước theo thứ tự Flash so Flash Fast, Flash so model mạnh hơn cùng harness, Sonnet so Opus cho planning, rồi Codex so Claude cho review.
Codex reviewer tự áp timeout ngoài tiến trình và chỉ cộng usage từ sự kiện lượt hoàn thành, lấy phán quyết cuối từ file ghi bằng cờ -o và chọn sandbox cùng approval tường minh ngay từ đầu.
Tổng tiền nối phiên của Claude lưu cả chi phí tăng thêm của lượt và tổng phiên nguyên văn, cấm cộng nguyên văn qua các lần nối tiếp, và structured_output vắng mặt là lỗi riêng.
Điểm benchmark trên trang model của hãng không được dùng làm thước thắng hay điều kiện thay model trong bất kỳ tranh luận nào.
