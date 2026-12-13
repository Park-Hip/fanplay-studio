# Chốt ADR cho pr-policy và luật trong code

Ngày: 2026-12-12. Trạng thái: brief chuẩn bị grill; chưa chốt quyết định nào và chưa tạo ADR.

Câu hỏi: ADR cho pr-policy giữ, đổi hay bỏ từng nhóm luật ra sao khi archive chỉ có một lần bắt đúng thật và các luật từ ngày 2026-12-09 chưa có dữ liệu PR thật, và điều kiện nào gỡ bản phản hồi sớm trong ci.yml là an toàn?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) về yêu cầu từng cổng trên đường MVP phải qua rà soát riêng rồi chốt bằng ADR giữ, đổi hay bỏ.
Hạn giờ: 2 giờ.
Điều kiện dừng: Người vận hành chốt hoặc hoãn tường minh từng quyết định theo thứ tự đề xuất dưới đây, và phần chờ PR thật được ghi thành điều kiện mở lại thay vì ngầm coi là đã chứng minh.

## Cách đọc brief này

- Brief này chỉ chuẩn bị hồ sơ cho lượt grill và không tự chốt thay người vận hành.
- Mỗi nhóm luật dưới đây là một câu hỏi riêng kèm hiện trạng, số đếm trong archive, đề xuất của brief và điều kiện an toàn trước khi bỏ.
- Đề xuất của brief là phương án khởi điểm để tranh luận chứ không phải nội dung đã chấp nhận cho ADR.
- Nguồn đếm chính là [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md) đối chiếu với code hiện hành.
- Archive gồm mười bốn PR issue cộng các PR sync và ship theo [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Số lần chặn vi phạm trên PR thật đếm được trong toàn archive là một lần ở luật thân PR theo [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Không có lần báo sai nào của pr-policy được ghi trong archive ba game ở [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Các test tổng hợp chứng minh cơ chế chặn mẫu giả lập chứ không được tính vào số lần bắt trên PR thật theo [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).

## Danh sách quyết định và đề xuất một dòng

1. Phạm vi file và lockfile là câu hỏi mở đầu vì nó đóng đường sửa cổng và sửa ngoài game, và brief đề xuất giữ nguyên ngoại lệ lockfile có kiểm soát.
2. Khóa readiness.allow.json là câu hỏi giữ lỗ hổng đã xác nhận ở v0.2 không mở lại, và brief đề xuất giữ khóa theo đường dẫn.
3. Khóa wrapper theo đường dẫn và nội dung theo merge-base là câu hỏi giữ contract không trôi trên nhánh chưa sync, và brief đề xuất giữ cả hai lớp.
4. Mẫu thân PR gồm SHA và PASS và link bằng chứng là câu hỏi nối PR với đúng head SHA đã verify, và brief đề xuất giữ mẫu hiện hành.
5. Luật nhánh và cấm draft và cấm fork là câu hỏi giữ khớp nối giữa issue, nhánh và cơ chế tự đóng issue, và brief đề xuất giữ cả ba cấm.
6. Luật sync là câu hỏi chặn đường lén đưa nội dung ngoài main qua tên sync, và brief đề xuất giữ luật chỉ mang nội dung của main và không đổi game đích.
7. Xóa và đổi tên test khai thay thế một-một và tồn tại gameplay spec là câu hỏi chặn xóa test lặng, và brief đề xuất giữ kèm tuyên bố rõ giới hạn so tiêu đề.
8. Cấm skip và fixme và only là câu hỏi chặn làm yếu test bằng cú pháp, và brief đề xuất giữ trong cả quét diff và quét head spec.
9. Cấm eslint-disable là câu hỏi chặn tắt lint cục bộ trong game, và brief đề xuất giữ vì job policy không chạy lint.
10. Cấm waitForTimeout là câu hỏi chặn chờ thời gian thật gây flaky, và brief đề xuất giữ trong phạm vi e2e.
11. Cấm ép kiểu hook là câu hỏi chặn lách kiểu của hook e2e và debug state, và brief đề xuất giữ kèm điều kiện hook có kiểu đủ dùng.
12. Chạy từ tip của main kèm plain diff là câu hỏi nền về tin cậy của cổng có thẩm quyền, và brief đề xuất giữ chỉ ở job policy và cấm gỡ bản đó.
13. Bỏ bản phản hồi sớm trong check job là câu hỏi gỡ trùng lặp đúng một lệnh, và brief đề xuất bỏ có điều kiện sau khi ruleset và tick đã đọc context policy trên GitHub thật.
14. Gộp quét trùng diff và head là câu hỏi bỏ trùng trong file spec mà không mất quét ngoài spec, và brief đề xuất đổi theo hướng gộp phần spec và giữ phần diff ngoài spec.

## Quyết định 1: Phạm vi file chỉ trong games/<slug>/ cộng pnpm-lock.yaml có giữ không?

- Hiện trạng: Hàm validateIssuePrFilePaths chỉ cho file dưới games/<slug>/ cộng đúng pnpm-lock.yaml và đòi ít nhất một file game trong [pr-policy.ts](../../tools/factory/src/pr-policy.ts).
- Hiện trạng: Đường dẫn ngoài phạm vi bị chặn kèm tên file cụ thể trong [pr-policy.ts](../../tools/factory/src/pr-policy.ts).
- Hiện trạng: Lockfile gốc được miễn phạm vi chứ bị khóa nội dung trong [pr-policy.ts](../../tools/factory/src/pr-policy.ts).
- Bắt đúng và báo sai trên PR thật trong archive: 0 lần bắt đúng và 0 lần báo sai ghi nhận được trong [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Đề xuất của brief: Giữ luật phạm vi file vì đây là lớp rẻ khép kín đường sửa tools và sửa game khác trong cùng một PR.
- Đề xuất của brief: ADR nên ghi lockfile là ngoại lệ có chủ đích chứ không phải file bị khóa, vì lockfile phải đổi khi dependency đổi.
- Điều kiện an toàn trước khi bỏ hoặc nới: Không bỏ phạm vi file trước khi có cổng thay thế chặn sửa ngoài games/<slug>/ ở job policy chạy từ main.
- Điều kiện an toàn trước khi khóa cứng lockfile: Chỉ khóa nội dung lockfile nếu có đường đổi dependency hợp lệ được ghi trong ADR kèm cách duyệt riêng.

## Quyết định 2: Khóa games/<slug>/readiness.allow.json có giữ không?

- Hiện trạng: Mọi thay đổi tới games/<slug>/readiness.allow.json bị chặn theo đúng đường dẫn trong [pr-policy.ts](../../tools/factory/src/pr-policy.ts).
- Bắt đúng và báo sai trên PR thật trong archive: 0 lần bắt đúng và 0 lần báo sai ghi nhận được trong [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Bằng chứng bối cảnh: Phân tích v0.2 xác nhận lúc chưa khóa thì readiness.allow.json chưa bị chặn sửa theo [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Đề xuất của brief: Giữ khóa theo đường dẫn vì file này là danh sách miễn trừ readiness và sửa nó trong PR game làm yếu chính cổng đánh giá game đó.
- Điều kiện an toàn trước khi bỏ: Không bỏ khóa này trừ khi ADR mở đường sửa readiness.allow qua PR riêng do người bảo trì duyệt và có bằng chứng readiness vẫn chạy phần không miễn trừ.

## Quyết định 3: Khóa wrapper theo đường dẫn và nội dung theo merge-base có giữ cả hai lớp không?

- Hiện trạng: Hai wrapper bị khóa sửa theo đường dẫn gồm e2e/contract.spec.ts và playwright.config.ts trong [pr-policy.ts](../../tools/factory/src/pr-policy.ts).
- Hiện trạng: Nội dung wrapper tại head phải khớp template tại merge-base theo từng dòng sau khi chuẩn hóa CRLF thành LF trong [pr-policy.ts](../../tools/factory/src/pr-policy.ts).
- Hiện trạng: Wrapper thiếu tại head bị chặn và merge-base không có template thì cổng quay về template của main theo kiểu đóng chặt trong [pr-policy.ts](../../tools/factory/src/pr-policy.ts).
- Hiện trạng: Lớp nội dung so với merge-base thay vì so với main hiện tại để nhánh game chưa sync không bị từ chối oan trong [pr-policy.ts](../../tools/factory/src/pr-policy.ts).
- Bắt đúng và báo sai trên PR thật trong archive: 0 lần bắt đúng và 0 lần báo sai ghi nhận được cho cả khóa đường dẫn và khóa nội dung trong [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Bằng chứng bối cảnh: Phân tích v0.1 ghi phần đã có công cụ kiểm contract không lọt lần nào theo [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Đề xuất của brief: Giữ cả hai lớp vì khóa đường dẫn ngăn PR sửa wrapper còn khóa nội dung bắt trôi lệch đã có sẵn trước PR.
- Điều kiện an toàn trước khi bỏ lớp nội dung: Chỉ bỏ khi mọi nhánh game luôn sync main trước PR và có test chứng minh so với main không từ chối PR hợp lệ trên nhánh chậm sync.

## Quyết định 4: Mẫu thân PR gồm SHA và PASS và link bằng chứng có giữ không?

- Hiện trạng: Thân PR phải theo mẫu bốn phần gồm Issue và Thay đổi và Kiểm chứng trong [pr-body.ts](../../tools/factory/src/pr-body.ts).
- Hiện trạng: Phần Kiểm chứng đòi dòng SHA khớp đúng head SHA và dòng Verify PASS đúng slug trong [pr-body.ts](../../tools/factory/src/pr-body.ts).
- Hiện trạng: Dòng bằng chứng đòi link e2e-evidence của đúng SHA đó trong [pr-body.ts](../../tools/factory/src/pr-body.ts).
- Hiện trạng: Các dòng sau phần Kiểm chứng chỉ được là khai báo thay thế test hợp lệ trong [pr-body.ts](../../tools/factory/src/pr-body.ts).
- Bắt đúng và báo sai trên PR thật trong archive: 1 lần bắt đúng và 0 lần báo sai ở PR số 54 của color-slide trong [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Đề xuất của brief: Giữ mẫu thân PR vì đây là lần chặn thật duy nhất trong archive và là khớp nối máy đọc được duy nhất giữa PR và head SHA đã verify.
- Điều kiện an toàn trước khi bỏ hoặc nới: Chỉ nới khi tick và Builder đọc được bằng chứng PASS theo SHA từ nguồn khác ngoài thân PR và nguồn đó đã chạy thật trên PR thật.

## Quyết định 5: Luật nhánh issue/<số>-<slug> và cấm draft và cấm fork có giữ không?

- Hiện trạng: PR từ fork ngoài repo bị chặn trong [pr-policy.ts](../../tools/factory/src/pr-policy.ts).
- Hiện trạng: PR draft bị chặn với thông báo phải ready for review trong [pr-policy.ts](../../tools/factory/src/pr-policy.ts).
- Hiện trạng: Head không bắt đầu bằng issue/ bị chặn trừ nhánh sync hợp lệ trong [pr-policy.ts](../../tools/factory/src/pr-policy.ts).
- Hiện trạng: Head phải bằng đúng issue/<số issue trong thân PR>-<slug> trong [pr-policy.ts](../../tools/factory/src/pr-policy.ts).
- Hiện trạng: Job policy nhận thêm loại ready_for_review trong [policy.yml](../../.github/workflows/policy.yml).
- Hiện trạng: Job check không có loại ready_for_review nên PR draft chuyển ready chỉ chạy lại cổng có thẩm quyền theo [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Bắt đúng và báo sai trên PR thật trong archive: 0 lần bắt đúng và 0 lần báo sai ghi nhận được cho nhóm nhánh và draft và fork trong [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Đề xuất của brief: Giữ cả ba luật vì chúng khớp với cơ chế tự đóng issue và auto-merge và chặn PR ngoài repo đi vào nhánh game.
- Đề xuất của brief: ADR nên chốt thêm xử lý draft ở bản phản hồi sớm để không tạo đỏ nhiễu trong check trong khi policy vẫn cấm draft ở cổng có thẩm quyền.
- Điều kiện an toàn trước khi bỏ: Không bỏ cấm fork nếu chưa có cổng khác chặn mã ngoài repo chạy trong CI của nhánh game.

## Quyết định 6: Luật sync chỉ do chủ repo mở và chỉ mang nội dung giống main có giữ không?

- Hiện trạng: Nhánh sync phải hợp lệ theo mẫu tên và thân PR không được rỗng trong [pr-policy.ts](../../tools/factory/src/pr-policy.ts).
- Hiện trạng: Tác giả PR sync phải là chủ repo trong [pr-policy.ts](../../tools/factory/src/pr-policy.ts).
- Hiện trạng: PR sync không được đổi file nào của game đích trong [pr-policy-git.ts](../../tools/factory/src/pr-policy-git.ts).
- Hiện trạng: Mọi file PR sync đổi phải giống hệt tip của main tại head và tại main trong [pr-policy-git.ts](../../tools/factory/src/pr-policy-git.ts).
- Bắt đúng và báo sai trên PR thật trong archive: 0 lần bắt đúng và 0 lần báo sai ghi nhận được vì luật này vào code sau lượt paper-kite trong [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Đề xuất của brief: Giữ luật sync vì tên sync là đường tắt bỏ qua mẫu thân PR của issue nên phải bị giới hạn chặt hơn PR thường.
- Điều kiện an toàn trước khi bỏ: Chỉ bỏ khi đường sync bị gỡ khỏi quy trình và mọi đồng bộ main vào nhánh game đi qua PR issue thường có đủ mẫu thân PR.

## Quyết định 7: Xóa và đổi tên test phải khai thay thế một-một và gameplay spec phải tồn tại có giữ không?

- Hiện trạng: Khai báo thay thế phải có test bị xóa thật và test thay phải tồn tại tại head trong [test-gate.ts](../../tools/factory/src/test-gate.ts).
- Hiện trạng: Test thay phải là test mới thêm chứ không được dùng lại test đã có ở base trong [test-gate.ts](../../tools/factory/src/test-gate.ts).
- Hiện trạng: Mỗi test bị xóa chỉ được map tới một test thay và mỗi test thay chỉ được nhận một test bị xóa trong [test-gate.ts](../../tools/factory/src/test-gate.ts).
- Hiện trạng: Thiếu e2e/gameplay.spec.ts tại head bị chặn trong [test-gate.ts](../../tools/factory/src/test-gate.ts).
- Hiện trạng: gameplay.spec.ts tại head không có test nào bị chặn trong [test-gate.ts](../../tools/factory/src/test-gate.ts).
- Bắt đúng và báo sai trên PR thật trong archive: 0 lần cổng bắt đúng trên PR thật và 0 lần báo sai ghi nhận được trong [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Bằng chứng bối cảnh: Vi phạm thật duy nhất là một sự cố xóa ba test ở v0.1 trước khi cổng tồn tại và do Reviewer bắt trong [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Giới hạn đã chứng minh: Hai test giữ nguyên tiêu đề nhưng assertion yếu ở v0.3 lọt qua mọi cổng vì luật chỉ so tiêu đề trong [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Đề xuất của brief: Giữ luật thay thế một-một và luật tồn tại gameplay spec vì chúng chặn xóa test lặng và xóa toàn bộ gameplay.
- Đề xuất của brief: ADR phải ghi rõ luật này không chứng minh assertion còn mạnh và phần đó vẫn do Reviewer đối chiếu.
- Điều kiện an toàn trước khi bỏ: Chỉ bỏ khi có cổng thay thế bắt được xóa test và test rỗng ở job policy với độ phủ tương đương trên PR thật.

## Quyết định 8: Cấm skip và fixme và only có giữ trong diff và head spec không?

- Hiện trạng: Bộ quét AST chặn skip và fixme và only trên test và describe và test.describe trong [test-ast.ts](../../tools/factory/src/test-ast.ts).
- Hiện trạng: Bộ quét nhận cả alias và ngoặc vuông và chuỗi nhiều dòng trong [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Hiện trạng: Quét diff chặn mẫu cấm trong dòng thêm mới của file game trong [test-gate.ts](../../tools/factory/src/test-gate.ts).
- Hiện trạng: Quét head chặn mẫu cấm trong toàn bộ spec tại head gồm dòng cũ ngoài diff trong [test-gate.ts](../../tools/factory/src/test-gate.ts).
- Bắt đúng và báo sai trên PR thật trong archive: 0 lần bắt đúng và 0 lần báo sai ghi nhận được trong [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Đề xuất của brief: Giữ cấm trong cả diff và head spec vì chỉ quét diff sẽ sót mẫu cấm có sẵn bị giữ nguyên qua PR còn chỉ quét head spec sẽ sót file ngoài spec.
- Điều kiện an toàn trước khi bỏ: Chỉ bỏ khỏi pr-policy khi job policy chạy lint hoặc kiểm AST tương đương và bắt được cả alias và ngoặc vuông trên PR thật.

## Quyết định 9: Cấm eslint-disable có giữ trong pr-policy không?

- Hiện trạng: Bộ quét chặn eslint-disable và eslint-disable-next-line và dạng khối trong comment trong [test-ast.ts](../../tools/factory/src/test-ast.ts).
- Hiện trạng: Bộ quét bỏ qua chữ trong literal khi tìm comment nên URL chứa // không thành chỉ thị giả trong [test-ast.ts](../../tools/factory/src/test-ast.ts).
- Hiện trạng: Quét diff áp cho dòng thêm mới và quét head áp cho toàn bộ spec trong [test-gate.ts](../../tools/factory/src/test-gate.ts).
- Bắt đúng và báo sai trên PR thật trong archive: 0 lần bắt đúng và 0 lần báo sai ghi nhận được trong [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Đề xuất của brief: Giữ trong pr-policy vì job policy không chạy lint nên bỏ khỏi pr-policy sẽ mất lớp chặn ở cổng có thẩm quyền.
- Điều kiện an toàn trước khi bỏ: Chỉ bỏ khi job policy tự chạy lint trên mã của main với luật cấm eslint-disable tương đương và test tổng hợp chứng minh đường URL không báo sai.

## Quyết định 10: Cấm waitForTimeout trong e2e có giữ không?

- Hiện trạng: Bộ quét chỉ chặn lời gọi waitForTimeout khi file đích là file e2e trong [test-ast.ts](../../tools/factory/src/test-ast.ts).
- Hiện trạng: Quét diff truyền cờ e2e theo tiền tố thư mục e2e của file được sửa trong [test-gate.ts](../../tools/factory/src/test-gate.ts).
- Hiện trạng: Quét head spec luôn coi spec là file e2e trong [test-gate.ts](../../tools/factory/src/test-gate.ts).
- Bắt đúng và báo sai trên PR thật trong archive: 0 lần bắt đúng và 0 lần báo sai ghi nhận được trong [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Đề xuất của brief: Giữ cấm waitForTimeout trong e2e vì chờ thời gian thật là gốc flaky và lint ở check không thay được cổng policy chạy từ main.
- Điều kiện an toàn trước khi bỏ: Chỉ bỏ khi job policy có kiểm tương đương cho mọi lời gọi chờ thời gian thật trong e2e và kiểm này không dính lệnh chờ hợp lệ trên điều kiện đóng gói.

## Quyết định 11: Cấm ép kiểu hook e2eConfig và DebugState có giữ không?

- Hiện trạng: Bộ quét chặn ép kiểu bằng as và assertion chạm tên e2eConfig và E2EConfig và __FANPLAY_E2E__ trong [test-ast.ts](../../tools/factory/src/test-ast.ts).
- Hiện trạng: Bộ quét chặn ép kiểu bằng as và assertion chạm tên DebugState và __fanplay và __FANPLAY_DEBUG__ trong [test-ast.ts](../../tools/factory/src/test-ast.ts).
- Hiện trạng: Bộ quét chặn intersection type tham chiếu E2EConfig hoặc DebugState trong [test-ast.ts](../../tools/factory/src/test-ast.ts).
- Hiện trạng: Ép kiểu as const được miễn trong [test-ast.ts](../../tools/factory/src/test-ast.ts).
- Bắt đúng và báo sai trên PR thật trong archive: 0 lần bắt đúng và 0 lần báo sai ghi nhận được trong [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Bằng chứng bối cảnh: Ở v0.1 ép kiểu phát sinh khi contract thiếu hook có kiểu cho nhu cầu hợp lệ trong [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Đề xuất của brief: Giữ cấm ép kiểu kèm điều kiện hook có kiểu đủ dùng cho nhu cầu hợp lệ như bài học targetLifetimeMs ở v0.1.
- Điều kiện an toàn trước khi bỏ: Chỉ nới khi hook e2e và debug state có kiểu công khai đủ cho mọi test hiện hành và không còn nhu cầu ép kiểu chính đáng bị chặn.

## Quyết định 12: Chạy từ tip của main kèm plain diff có giữ và giữ ở đâu không?

- Hiện trạng: Job policy checkout tip của nhánh mặc định và chỉ fetch base cùng head thành git object trong [policy.yml](../../.github/workflows/policy.yml).
- Hiện trạng: Job policy cài dependency từ lockfile của main với ignore-scripts và không dùng cache trong [policy.yml](../../.github/workflows/policy.yml).
- Hiện trạng: Cổng đòi HEAD đúng bằng tip của origin/main khi chạy pull_request_target trong [pr-policy-git.ts](../../tools/factory/src/pr-policy-git.ts).
- Hiện trạng: Plain diff dùng cờ tắt diff ngoài và tắt textconv và buộc text và tắt renames trong [pr-policy-git.ts](../../tools/factory/src/pr-policy-git.ts).
- Hiện trạng: Ref không an toàn chứa dấu trừ đầu hoặc khoảng trắng hoặc NUL bị chặn trước khi dùng trong [pr-policy-git.ts](../../tools/factory/src/pr-policy-git.ts).
- Bắt đúng và báo sai trên PR thật trong archive: 0 lần bắt đúng và 0 lần báo sai ghi nhận được vì luật này vào code ngày 2026-12-09 sau toàn bộ archive trong [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Đề xuất của brief: Giữ chạy từ tip của main và plain diff chỉ ở job policy vì đây là phần làm PR không sửa được cổng chấm nó.
- Đề xuất của brief: ADR nên cấm gỡ bản policy vì gỡ nó sẽ đưa cổng quay lại mã của chính PR.
- Điều kiện an toàn trước khi bỏ: Không bỏ điều kiện tip của main hoặc plain diff khi job policy còn là cổng có thẩm quyền và chưa có cơ chế tin cậy thay thế đã chạy thật trên GitHub.

## Quyết định 13: Bỏ bản phản hồi sớm trong check job khi nào an toàn?

- Hiện trạng: Job check chạy pr-policy bằng mã của chính PR theo sự kiện pull_request trong [ci.yml](../../.github/workflows/ci.yml).
- Hiện trạng: Comment trong ci.yml tự ghi bản này chỉ là phản hồi sớm và cổng bắt buộc là policy chạy từ main trong [ci.yml](../../.github/workflows/ci.yml).
- Hiện trạng: Job policy chạy cùng một lệnh pr-policy bằng mã của main theo sự kiện pull_request_target trong [policy.yml](../../.github/workflows/policy.yml).
- Hiện trạng: Payload ruleset trong repo đã chứa context policy cùng context check cho nhánh game trong [ruleset-game.json](../../deploy/github/ruleset-game.json).
- Hiện trạng: Tài liệu deploy đặt điều kiện chỉ áp ruleset chính thức sau khi kích hoạt policy cho mọi PR đang mở và kiểm trên nhánh thử trong [README.md](../../deploy/github/README.md).
- Bắt đúng và báo sai trên PR thật trong archive: 0 lần bắt đúng và 0 lần báo sai ghi nhận được riêng cho bản phản hồi sớm vì archive chỉ kiểm được cổng này ở v0.3 và không tách được số đếm trong [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Đề xuất của brief: Bỏ có điều kiện bản trong check job vì policy là bản có thẩm quyền và job check vẫn giữ format và lint và typecheck và test và build và readiness và E2E.
- Điều kiện an toàn bắt buộc trước khi bỏ: Ruleset đang áp thật trên GitHub phải đòi context policy chứ không chỉ chứa context này trong payload của repo.
- Điều kiện an toàn bắt buộc trước khi bỏ: Mọi PR đang mở vào game phải có check policy ở trạng thái hoàn thành theo đúng thứ tự trong [README.md](../../deploy/github/README.md).
- Điều kiện an toàn bắt buộc trước khi bỏ: Tick và Builder phải đọc đúng context policy thay vì chỉ nhìn context check như chú thích hiện hành trong [ci.yml](../../.github/workflows/ci.yml).
- Điều kiện an toàn bắt buộc trước khi bỏ: Actions policy phải còn cho phép pull_request_target chỉ với policy.yml và job policy trên PR thật phải xanh hoặc đỏ theo nội dung chứ không startup_failure trong [README.md](../../deploy/github/README.md).
- Điều kiện an toàn bắt buộc trước khi bỏ: Sáu kịch bản kiểm chứng trên nhánh thử phải đạt như mục mô tả trong [README.md](../../deploy/github/README.md).

## Quyết định 14: Gộp quét trùng giữa diff và head trong file spec ra sao?

- Hiện trạng: Quét diff kiểm dòng thêm mới của mọi file game và chặn khi file game có additions mà không đọc được patch trong [test-gate.ts](../../tools/factory/src/test-gate.ts).
- Hiện trạng: Quét diff ghép dòng trước với dòng thêm để bắt mẫu cấm nhiều dòng trong [test-gate.ts](../../tools/factory/src/test-gate.ts).
- Hiện trạng: Quét head kiểm toàn bộ nguồn spec tại head gồm cả dòng cũ không nằm trong diff trong [test-gate.ts](../../tools/factory/src/test-gate.ts).
- Hiện trạng: Danh sách spec tại head lấy từ cả base và head nên file spec không sửa cũng được quét tại head trong [pr-policy.ts](../../tools/factory/src/pr-policy.ts).
- Bắt đúng và báo sai trên PR thật trong archive: 0 lần bắt đúng và 0 lần báo sai ghi nhận được cho phần trùng này trong [hiệu lực pr-policy trong archive](pr-policy-effectiveness.md).
- Đề xuất của brief: Đổi theo hướng gộp phần diff trong file spec vì quét head đã phủ các dòng thêm trong spec.
- Đề xuất của brief: Giữ khuôn quét diff cho file ngoài e2e như src vì quét head hiện chỉ phủ spec.
- Điều kiện an toàn trước khi gộp: Phần gộp phải giữ nguyên bắt mẫu cấm nhiều dòng cho file ngoài spec và giữ chặn khi patch không đọc được.
- Điều kiện an toàn trước khi gộp: Phần gộp phải chứng minh bằng test tổng hợp tách riêng ca lặp một dòng trong spec với ca thêm mới ngoài spec trước khi coi là tương đương.

## Thứ tự chốt đề xuất khi grill

1. Chốt vai trò thẩm quyền của job policy và điều kiện gỡ bản phản hồi sớm trước vì quyết định này quyết định mọi luật còn lại đứng ở đâu.
2. Chốt chạy từ tip của main kèm plain diff ngay sau đó vì đây là điều kiện tin cậy của cổng có thẩm quyền.
3. Chốt phạm vi file và khóa lockfile cùng hai khóa đường dẫn vì chúng là lớp rẻ và khép kín nhất.
4. Chốt khóa wrapper theo nội dung merge-base sau khi đã chốt nhánh game chậm sync được chấp nhận ra sao.
5. Chốt mẫu thân PR vì đây là lần bắt thật duy nhất và là khớp nối SHA máy đọc được.
6. Chốt luật nhánh và draft và fork cùng luật sync vì chúng quyết định đường vào của PR.
7. Chốt nhóm test gồm thay thế một-một và tồn tại gameplay spec và các cấm cú pháp vì chúng cần ghi rõ giới hạn so tiêu đề.
8. Chốt ép kiểu hook kèm điều kiện hook có kiểu đủ dùng vì luật này chạm nhu cầu hợp lệ đã ghi ở v0.1.
9. Chốt gộp quét trùng diff và head sau cùng vì đây là tối ưu nội bộ và không đổi bề mặt bị cấm.

## Phần đủ điều kiện ghi thẳng vào ADR ngay

- Archive có đúng một lần bắt thật của pr-policy trên PR thật và lần đó thuộc luật thân PR.
- Archive không ghi nhận lần báo sai nào của pr-policy trên ba game.
- Các luật vào code từ ngày 2026-12-09 chưa có dữ liệu PR thật trong archive.
- Job policy chạy mã của main còn job check chạy mã của chính PR.
- Payload ruleset trong repo chứa context policy nhưng brief này không có bằng chứng live enforcement trên GitHub.
- Luật so tiêu đề test không bắt được assertion yếu ở v0.3.

## Phần chờ PR thật đầu trên GitHub

- Ruleset đang áp thật có đòi context policy cho mọi PR vào game hay không.
- Tick và Builder có đọc đúng context policy sau khi gỡ bản phản hồi sớm hay không.
- Job policy có phân biệt đúng PR hợp lệ và PR tấn công sửa chính pr-policy.ts hay không.
- Mỗi lượt policy chặn thật có ghi được mã luật và SHA để đếm lại sau này hay không.
- Luật sync và khóa nội dung wrapper theo merge-base có bắt đúng ca thật đầu tiên mà không báo sai trên nhánh chậm sync hay không.
