# Hồ sơ chuẩn bị ADR cho máy kiểm vòng R&D và nguồn luật duy nhất

Ngày: 2026-12-12. Trạng thái: hồ sơ chuẩn bị cho ticket grilling 37, chưa chốt quyết định và chưa tạo ADR.

Câu hỏi: Tập luật docs-check nào còn lại ở mức cổng cứng và khuyến cáo sau slim, ba chỗ chữ và máy lệch nhau sửa một chiều ở từng chỗ ra sao, charter từ AGENTS.md đồng bộ xuống DB của MausBot mỗi khi luật nguồn thay đổi bằng cơ chế nào, và số luật nhân bản ở bots và skills được rút về trỏ mục của AGENTS.md theo lộ trình nào?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) yêu cầu mọi cổng trên đường MVP phải qua spike rà soát riêng trước khi được tin nên hồ sơ này chỉ chuẩn bị để người vận hành chốt từng quyết định trong ADR riêng.
Hạn giờ: 2 giờ.
Điều kiện dừng: Sáu quyết định dưới đây đều có hiện trạng kèm dòng chữ hoặc dòng code, bằng chứng bắt lỗi thật hoặc khẳng định không có dữ liệu, đề xuất của brief, phương án thay thế và rủi ro khi bỏ một luật.

## Cách đọc hồ sơ này

- Hồ sơ này không tự chốt thay người vận hành và không tạo ADR.
- Mỗi quyết định là một câu hỏi riêng để người vận hành chốt một chiều sửa chữ hoặc sửa máy.
- Đề xuất của brief là căn cứ từ audit và code hiện tại chứ không phải quyết định đã chấp nhận.
- Nguồn chính của hồ sơ là audit vòng R&D ngày 2026-12-12 cùng bản worktree của máy kiểm tại thời điểm audit.
- Các khẳng định không có dữ liệu có nghĩa là audit không tìm thấy incident hoặc nhật ký lượt máy thất bại ghi nhận lỗi đó trong repo.

## Quyết định 1: Giới hạn 150 dòng áp dụng cho file nào?

Câu hỏi cụ thể: Giới hạn 150 dòng cho file lối vào giữ nguyên diện file trong máy rồi sửa chữ cho khớp, hay mở rộng diện file trong máy cho khớp chữ hiện tại?

- Hiện trạng:
  - Chữ ở factory/README.md nói mỗi file lối vào dài không quá 150 dòng và lặp lại ý này ở mục Máy kiểm.
  - Máy ở `tools/factory/src/rd-loop-check.ts` chỉ áp giới hạn cho factory.md và questions.md và decisions/README.md và plan.md của từng phiên bản.
  - Hằng số giới hạn trong máy là 150 và phép kiểm chỉ chạy khi đường dẫn khớp mẫu trên.
  - Test khóa việc factory.md dài 154 dòng bị lỗi trong khi factory/README.md dài 154 dòng lại qua.
  - Factory/README.md bản thân dài 223 dòng tại snapshot của audit và nằm ngoài diện kiểm.
- Bằng chứng bắt lỗi thật:
  - Audit ghi không có file thật nào bị bắt bởi luật 150 dòng.
  - Audit ghi factory/README.md dài 223 dòng được miễn vì nằm ngoài mẫu đường dẫn trong máy.
- Đề xuất của brief: Sửa chữ cho khớp một chiều theo mẫu ENTRY_FILE trong máy và bỏ giới hạn 150 dòng với plan.md.
- Phương án thay thế: Thêm factory/README.md vào mẫu ENTRY_FILE trong máy để máy khớp chữ cũ.
- Rủi ro khi bỏ luật: Bỏ giới hạn với plan.md có thể để plan phình dài khó đọc nhưng audit chưa ghi bằng chứng plan dài gây lỗi thật.

## Quyết định 2: Thẻ học bắt buộc hay mẫu khuyến nghị?

Câu hỏi cụ thể: Thẻ học là bắt buộc ngay trong mọi file thí nghiệm, bắt buộc khi rút ra sau khi chạy xong, hay chỉ là mẫu khuyến nghị không có máy kiểm?

- Hiện trạng:
  - Chữ ở factory/README.md nói thẻ học được viết sau khi chạy và mục Máy kiểm nói thí nghiệm có thẻ thử và thẻ học trỏ tới một ADR.
  - Máy ở `tools/factory/src/rd-loop-check.ts` trả lại các lỗi thẻ thử khi không có mục Thẻ học.
  - Máy chỉ kiểm ba dòng của Thẻ học và link ADR ở dòng Vì vậy ta sẽ khi mục Thẻ học đã tồn tại.
  - Test cho file chỉ có Thẻ thử đạt yêu cầu là qua máy.
  - Thí nghiệm thật duy nhất tại snapshot của audit có đủ Thẻ thử và chưa có Thẻ học.
- Bằng chứng bắt lỗi thật:
  - Audit ghi chưa có Thẻ học thật nào nên chưa có bằng chứng máy bắt lỗi Thẻ học.
  - Audit ghi thí nghiệm thật chưa có Thẻ học vẫn qua docs-check vì lượt chạy chưa xảy ra.
- Đề xuất của brief: Giữ Thẻ thử bắt buộc trong máy và sửa chữ thành Thẻ học bắt buộc khi rút ra sau khi chạy xong kèm link ADR như một mốc ở bước tổng kết vòng.
- Phương án thay thế: Siết máy để file thí nghiệm nào thiếu Thẻ học cũng lỗi ngay từ đầu.
- Phương án thay thế khác: Hạ Thẻ học xuống mẫu khuyến nghị trên chữ và bỏ kiểm ba dòng cùng link ADR khi Thẻ học xuất hiện.
- Rủi ro khi bỏ luật: Bỏ hẳn Thẻ học làm mất phát hiện cấp A để answers.md link tới bằng neo thẻ-học và mất cầu nối có máy kiểm từ thí nghiệm tới ADR.

## Quyết định 3: Mục lục raw và dòng Nguồn có máy kiểm hay là quy ước biên tập?

Câu hỏi cụ thể: Mỗi mục nguồn trong raw phải có dòng Nguồn và mục lục raw phải đủ mọi file bằng máy kiểm, hay cả hai chỉ là quy ước biên tập trên chữ?

- Hiện trạng:
  - Chữ ở factory/raw/README.md yêu cầu mỗi nguồn đã đọc là một mục mới mở đầu bằng dòng Nguồn có link và cấp bằng chứng.
  - Chữ ở factory/raw/README.md còn giữ mục lục ba lượt nghiên cứu.
  - Máy kiểm không hề kiểm dòng Nguồn trong rd-loop-check.ts hay docs-check.ts.
  - Máy kiểm không kiểm tính đầy đủ của mục lục raw.
  - Chữ ở factory/raw/README.md nói người đọc không cần mở raw vì câu trả lời nằm trong answers.md.
  - Máy kiểm lại bắt mỗi claim trong answers.md có ít nhất hai link phát hiện phân biệt.
- Bằng chứng bắt lỗi thật:
  - Đo bổ sung trong audit trên 24 spike cho thấy 258 mục nguồn và 183 dòng Nguồn nên luật chữ và thực tế đã lệch số lượng lớn.
  - Audit ghi thư mục raw chứa hơn hai mươi spike tại snapshot trong khi mục lục chỉ có ba lượt.
  - Audit ghi không có dữ liệu lần bắt thật cho dòng Nguồn hay mục lục raw.
  - Audit ghi lượt docs-check vẫn PASS khi mục lục thiếu phần lớn file.
- Đề xuất của brief: Bỏ mục lục liệt kê trong factory/raw/README.md và hạ dòng Nguồn thành quy ước biên tập không có máy kiểm.
- Phương án thay thế: Thêm máy kiểm bắt mỗi mục nguồn có dòng Nguồn và bắt mục lục raw đủ mọi file spike.
- Rủi ro khi bỏ luật: Bỏ máy kiểm dòng Nguồn có thể làm spike thiếu nguồn gốc rõ ràng nhưng cổng hai findings ở answers.md vẫn giữ chất lượng bằng chứng ở tầng câu trả lời.

## Quyết định 4: Tập luật docs-check còn lại ở mức cổng cứng và khuyến cáo sau slim gồm những nhóm nào?

Câu hỏi cụ thể: Sau slim thì những nhóm máy kiểm nào ở lại mức cổng cứng trong docs-check, những nhóm nào hạ xuống khuyến cáo trên chữ, và những nhóm nào bỏ hẳn khỏi máy?

- Hiện trạng:
  - Audit gộp máy kiểm hiện tại thành 25 nhóm luật khi gộp mỗi bộ dòng bắt buộc thành một nhóm.
  - Docs nền gồm link tương đối phải tồn tại và không thoát khỏi repo cùng việc bỏ qua logs và raw capture trừ factory/raw.
  - Docs nền còn gồm lệnh pnpm factory lạ trong file sống gồm AGENTS.md và bots và skills và template AGENTS và factory README và factory.md và runbooks.
  - Nhóm Viết gồm cấm ký tự em dash trong mọi file vòng và tiêu đề phải theo sau bằng dòng Ngày và Trạng thái đúng định dạng YYYY-MM-DD.
  - Nhóm Neo gồm anchor của link tới tiêu đề phải tồn tại theo slug GitHub kể cả tiếng Việt và tiêu đề trùng.
  - Nhóm Mã gồm mã Q trong văn xuôi ngoài code phải có trong factory/questions.md và mã ADR trong văn xuôi ngoài code phải có file trong decisions hoặc nằm trong bảng Đã xóa.
  - Nhóm Câu hỏi gồm trạng thái Q phải thuộc năm giá trị cho phép và mỗi Q phải có mục trong answers.md đủ năm tiền tố dòng mở đầu.
  - Nhóm Câu hỏi còn gồm mỗi claim trong answers.md cần ít nhất hai link phát hiện phân biệt.
  - Nhóm Spike gồm spike chưa đóng băng phải có dòng Câu hỏi và Hạn giờ và Điều kiện dừng và phải có dòng Quyết định mở khóa link tới ADR đúng mẫu và Hạn giờ phải ghi một số kèm chữ giờ.
  - Nhóm Thí nghiệm gồm Thẻ thử đủ bốn dòng và Thẻ học khi có phải đủ ba dòng và dòng Vì vậy ta sẽ phải link ADR.
  - Nhóm Tổng kết vòng gồm review.md phải có đủ năm mục quy định.
  - Nhóm ADR gồm tên file và tiêu đề khớp số và chỉ được dùng hai mục tùy chọn Phương án đã xét và Hệ quả và phải có đoạn quyết định phi trống trước mục đầu tiên.
  - Nhóm ADR còn gồm dòng trạng thái phải ghi đề xuất hoặc đã chấp nhận và khớp cột trạng thái trong catalog và mỗi ADR phải có dòng catalog hai chiều với số đã xóa không được còn file.
  - Nhóm Hỗ trợ gồm định nghĩa link phát hiện cho raw và experiments và incidents và archive cùng các helpers Markdown xử lý slug tiếng Việt và tiêu đề trùng và fence và giải mã phần trăm.
  - Chữ ở factory/README.md nói luật mới chỉ được thêm khi nó bắt một lỗi đã thật sự xảy ra.
  - Factory/README.md nói docs-check cũng chạy trong pnpm test nên CI bắt.
- Bằng chứng bắt lỗi thật:
  - Bằng chứng bắt lỗi thật ghi được trong lịch sử HEAD rất mỏng và chủ yếu là một lượt quét gạch dài với 11 file và 23 dòng thêm cùng 23 dòng bớt ở commit b7a974b.
  - Audit ghi commit b7a974b không chạm file Markdown trong factory nên lượt quét đó không chứng minh riêng luật em dash trong vòng đã bắt lỗi trong factory.
  - Audit ghi không tìm thấy incident nào trong archive ghi lỗi do docs-check bắt và không có nhật ký lượt docs-check thất bại trong repo.
  - Audit ghi ba mươi lăm dòng sự cố trong archive không dòng nào ghi lỗi link hỏng hoặc anchor sai hoặc định dạng tài liệu hoặc docs-check thất bại.
  - Audit ghi commit 5797b9a phải xóa trích dẫn ADR cũ khỏi nhiều nơi để số mới không đụng số cũ nên luật mã ADR và catalog hai chiều tạo chi phí thật khi đánh số lại.
  - Audit ghi spike dựng vòng phải đóng băng ở commit 5797b9a vì đề xuất đi thẳng vào README thay vì qua ADR nên luật Quyết định mở khóa có một lần bắt lỗi quy trình thật.
  - Audit ghi chi phí chạy máy rất thấp với 0,853 giây cho một lượt docs-check PASS trên 123 file Markdown tại thời điểm đo.
  - Audit ghi bản worktree slim ADR chạm năm file gồm máy kiểm và test và fixture và hai README nên chi phí thật nằm ở sửa một định dạng phải chạm nhiều nơi chép cùng một luật.
  - Audit ghi cổng CI hiện tại chạy code của PR nên một PR sửa cả máy kiểm và tài liệu có thể tự cho qua nếu người duyệt không rà soát diff máy kiểm riêng.
- Đề xuất của brief: Giữ ở mức cổng cứng gồm link tồn tại và anchor và lệnh factory lạ và cấm em dash và định dạng dòng Ngày và Trạng thái và mã Q và mã ADR tồn tại và trạng thái Q hợp lệ và mục Q tồn tại trong answers.md và claim hai findings và bốn dòng spike và Thẻ thử bắt buộc và tên ADR cùng tiêu đề cùng trạng thái và catalog hai chiều và đoạn quyết định của ADR.
- Đề xuất của brief về khuyến cáo: Hạ xuống khuyến cáo trên chữ gồm mẫu năm dòng mở đầu của answers.md và tính mới của ngày trạng thái và ý nghĩa ngữ nghĩa của trạng thái câu hỏi.
- Đề xuất của brief về bỏ khỏi máy: Bỏ whitelist hai mục tùy chọn của ADR và bỏ luật năm mục review.md khỏi máy cho tới khi có review.md thật đầu tiên và không khôi phục bảng căn cứ C1 C2 ở HEAD.
- Đề xuất của brief về ba quyết định trên: Áp dụng kết quả chốt ở Quyết định 1 và Quyết định 2 và Quyết định 3 cho giới hạn 150 dòng và Thẻ học và dòng Nguồn cùng mục lục raw thay vì giữ chữ và máy lệch nhau.
- Phương án thay thế: Giữ nguyên 25 nhóm hiện tại ở mức cổng cứng và chỉ sửa chữ cho khớp với máy ở ba chỗ lệch nhau.
- Phương án thay thế khác: Slim mạnh hơn chỉ giữ link và anchor và mã tồn tại và catalog ADR hai chiều và claim hai findings và bốn dòng spike trong máy.
- Rủi ro khi bỏ luật: Bỏ link và anchor làm mất khả năng bắt link hỏng sau khi dời thư mục mà audit chưa tìm được cổng khác thay thế.
- Rủi ro khi bỏ luật: Bỏ mã Q và mã ADR cùng catalog hai chiều có thể lặp lại chi phí quét xóa trích dẫn khi đánh số lại như ở commit 5797b9a.
- Rủi ro khi bỏ luật: Bỏ claim hai findings làm yếu luật chất lượng cốt lõi của vòng là mỗi ý rút ra dựa trên ít nhất hai phát hiện.
- Rủi ro khi bỏ luật: Bỏ bốn dòng spike làm mất hạn giờ và quyết định mở khóa có máy kiểm nên nghiên cứu dễ mở không có điều kiện dừng.
- Rủi ro khi bỏ luật: Bỏ kiểm lệnh factory lạ trong file sống làm chỉ dẫn sống có thể gọi lệnh cũ không còn tồn tại mà không bị máy bắt.
- Rủi ro khi bỏ luật: Bỏ cấm em dash buộc phong cách gạch dựa vào thói quen người viết vì Prettier không cấm ký tự này theo điều kiện an toàn trong audit.

## Quyết định 5: Cơ chế đồng bộ charter từ AGENTS.md xuống DB của MausBot mỗi khi luật nguồn thay đổi ra sao?

Câu hỏi cụ thể: Mỗi lần AGENTS.md hoặc bots hoặc skills đổi luật nguồn thì charter trong DB của MausBot và group instructions được nạp lại bằng kênh nào, theo điều kiện kích hoạt nào, và bằng chứng nào chứng minh bản DB đã khớp bản repo?

- Hiện trạng:
  - Chữ ở AGENTS.md tuyên bố nguồn một nơi với luật chung ở AGENTS.md và vai trò ở bots và quy trình ở skills.
  - Chữ ở runbook MausBot nói có thể dùng team apply để nạp thẳng charter từ đĩa hoặc dán khối Instructions tương ứng.
  - Chữ ở runbook MausBot nói mỗi khi sửa bots phải nạp lại vì MausBot lưu bản sao trong DB.
  - Chữ ở runbook MausBot nói phải dán khối luật chung trong bots/README.md vào instructions của group.
  - Chữ ở runbook MausBot chỉ nêu bước nạp lại charter khi có sửa bots trong danh sách cập nhật công cụ và luật chứ không nêu kích hoạt riêng cho sửa AGENTS.md.
  - Chữ ở bots/README.md nói charter không lặp lại luật repo hay các bước CLI của skill.
  - Chữ ở skills/README.md nói khi một bước hay bị làm sai thì sửa skill hoặc khóa thêm kiểm tra thay vì lặp lời nhắc ở nhiều file.
  - Không có máy kiểm nào trong docs-check.ts hay rd-loop-check.ts đối chiếu nội dung Instructions trong DB với file trong repo.
- Bằng chứng bắt lỗi thật:
  - Audit ghi phần nhân bản ở charter có thêm rủi ro lệch giữa file trong repo và bản đã dán vào MausBot DB khi người vận hành quên nạp lại.
  - Audit ghi điều kiện an toàn để cắt charter là phải xác nhận bot tự mở AGENTS.md và skill đầu phiên và đã nạp lại charter vào MausBot DB theo runbook.
  - Hồ sơ đã đọc không có dữ liệu xác nhận bot tự mở AGENTS.md và skill đầu phiên hay không tự mở.
  - Hồ sơ đã đọc không có nhật ký nạp lại charter thành công hay thất bại nào để tính tỷ lệ quên nạp lại.
- Đề xuất của brief: Chốt một cơ chế thủ tục có điều kiện kích hoạt gồm mọi PR đổi AGENTS.md hoặc bots hoặc skills ở phần luật thì phải nạp lại charter và group instructions theo runbook trước khi coi là xong.
- Đề xuất của brief về kênh nạp: Ưu tiên team apply nạp thẳng từ đĩa khi lệnh đó bao phủ đúng khối Instructions và group instructions cần thay rồi mới dùng dán tay cho phần team apply không bao phủ.
- Đề xuất của brief về bằng chứng: Ghi bằng chứng nạp lại ngay trong PR hoặc lượt bàn giao gồm lệnh đã chạy hoặc khối Instructions đã dán và thời điểm nạp để người kiểm đối chiếu với commit luật nguồn.
- Phương án thay thế: Bỏ bản sao trong DB và yêu cầu bot đọc AGENTS.md và skill trực tiếp từ worktree ở đầu mỗi lượt.
- Phương án thay thế khác: Giữ cơ chế dán tay như runbook hiện tại và chỉ mở rộng điều kiện kích hoạt sang sửa AGENTS.md.
- Rủi ro khi bỏ luật: Không đồng bộ charter làm bot hành động theo luật cũ trong DB trong khi repo đã đổi nên các cấm cứng như không gọi bot khác có thể bị áp dụng sai khác với chữ hiện hành.

## Quyết định 6: Số luật nhân bản ở bots và skills được rút về trỏ mục của AGENTS.md theo lộ trình nào?

Câu hỏi cụ thể: Các khối luật đang chép lặp ở bots và skills được rút về trỏ đúng mục của AGENTS.md theo thứ tự và điều kiện an toàn nào, và khối nào phải giữ nguyên văn trong charter vì bot không tự đọc AGENTS.md?

- Hiện trạng:
  - Chữ ở AGENTS.md định nghĩa khối bàn giao đúng 6 dòng và cấm gọi coordinate_bots hay close_thread và cấm Builder và Reviewer gắn thẻ bot.
  - Audit ghi khối bàn giao và cấm gọi bot khác lặp ở bots/README.md và bots/builder.md và bots/chief.md và bots/reviewer.md và skills/build-issue.md và skills/review-pr.md và skills/plan-issues.md.
  - Audit ghi tick được mô tả lặp ở AGENTS.md và bots/README.md và bots/chief.md và bots/builder.md và bots/reviewer.md và skills/README.md và skills/wait-ci.md và factory/factory.md.
  - Audit ghi bằng chứng đúng SHA và thứ tự verify lặp ở bots/builder.md và skills/build-issue.md và skills/review-pr.md và skills/ship-game.md và skills/package-game.md.
  - Audit ghi phạm vi games và lockfile lặp ở bots/builder.md và bots/reviewer.md và skills/build-issue.md và skills/review-pr.md và skills/wait-ci.md và skills/new-game.md.
  - Audit ghi khối không làm yếu kiểm tra lặp ở bots/builder.md và bots/reviewer.md và skills/review-pr.md và skills/new-game.md và skills/plan-issues.md trong khi skills/build-issue.md đã trỏ tới Luật cứng thay vì chép lại.
  - Audit ghi khối nội dung game và bản dịch lặp ở bots/reviewer.md và skills/review-pr.md và skills/new-game.md và skills/build-issue.md và bots/builder.md.
  - Audit ghi quy trình test chập chờn lặp ở bots/builder.md và skills/build-issue.md và skills/review-pr.md và skills/plan-issues.md mà không có máy kiểm thay thế.
  - Audit ghi cỡ issue lặp ở factory/factory.md và bots/chief.md và bots/builder.md và skills/README.md và skills/plan-issues.md và skills/new-game.md.
  - Audit ghi chẩn đoán sau hai lần thất bại lặp ở bots/builder.md và bots/reviewer.md và skills/build-issue.md và skills/review-pr.md và skills/wait-ci.md.
  - Audit ghi ba tuyên bố chống nhân bản ở AGENTS.md và bots/README.md và skills/README.md tự mâu thuẫn với mức lặp thật đo được.
- Bằng chứng bắt lỗi thật:
  - Audit ghi skill build-issue đã trỏ tới Luật cứng 2 đến 4 thay vì chép lại nên đây là chỗ nhân bản thấp và là mẫu cho lộ trình rút gọn.
  - Audit ghi khi blueprint thay tick thì ít nhất AGENTS.md và ba charter và group instructions và sáu skill và factory.md và runbook phải sửa hoặc nạp lại cùng lúc.
  - Audit ghi phần nhân bản ở bots và skills chỉ nên cắt sau khi chốt cơ chế nạp charter vào MausBot để bản repo và bản DB không lệch nhau.
  - Hồ sơ đã đọc không có dữ liệu đo bot làm sai vì đọc bản chép cũ hay vì không đọc AGENTS.md.
- Đề xuất của brief về giai đoạn 0: Chỉ cắt nhân bản sau khi Quyết định 5 chốt điều kiện kích hoạt và kênh nạp lại charter cùng bằng chứng nạp cho sửa AGENTS.md hoặc bots hoặc skills.
- Đề xuất của brief về giai đoạn 1: Thay đoạn chép luật cứng trong skills bằng link tới đúng mục của AGENTS.md và giữ nguyên các bước quy trình riêng của từng skill.
- Đề xuất của brief về giai đoạn 2: Rút charter xuống sở hữu hẹp và cấm cứng và trỏ AGENTS.md rồi xóa bước lệnh đã có trong skills.
- Đề xuất của brief về giai đoạn 3: Rút group instructions xuống ba dòng trỏ AGENTS.md và kỹ năng tick thay vì chép khối bàn giao rồi thu hẹp factory.md xuống bảng giả định kèm link cổng tới AGENTS.md.
- Đề xuất của brief về điều kiện cắt từng khối: Chỉ cắt một khối khi link đích trong AGENTS.md tồn tại và neo của link qua docs-check và bản charter đã nạp lại vào DB có bằng chứng theo Quyết định 5.
- Phương án thay thế: Cắt toàn bộ nhân bản ở bots và skills trong một PR lớn duy nhất rồi nạp lại charter một lần.
- Phương án thay thế khác: Giữ nguyên các bản chép trong charter và skills và chỉ dựa vào đồng bộ DB ở Quyết định 5 để chống lệch.
- Rủi ro khi bỏ luật: Cắt bản chép trong khi bot không tự mở AGENTS.md ở đầu phiên có thể làm bot thiếu luật cứng ngay trong ngữ cảnh làm việc.
- Rủi ro khi bỏ luật: Giữ nguyên nhân bản tiếp tục tốn chi phí sửa một luật ở nhiều file và làm lệch chữ giữa AGENTS.md và charter đã dán vào DB.
