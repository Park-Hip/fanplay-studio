# Hiệu lực pr-policy trên PR thật trong archive

Ngày: 2026-12-12. Trạng thái: đóng băng; đếm bắt đúng và báo sai từ archive v0.1 đến v0.3 rồi đối chiếu code hiện hành.

Câu hỏi: Trên các PR thật trong archive, các luật khóa file, chống yếu test và chống bỏ kiểm bắt đúng vi phạm bao nhiêu lần, báo sai bao nhiêu lần, và trùng lặp check với policy bỏ được phần nào?
Quyết định mở khóa: ADR về pr-policy sẽ lập sau lượt này theo bản đồ `.scratch/fanplay-factory-mvp/issues/15-pr-policy-hard-rules.md`.
Hạn giờ: 2 giờ.
Điều kiện dừng: Bảng từng luật đã điền đủ cột giữ, đổi hoặc bỏ kèm số lần bắt đúng và báo sai đếm được từ archive hoặc khẳng định không có dữ liệu.

## Đọc nhanh

- Archive có 14 PR issue gồm 6 PR `tap-dot`, 4 PR `color-slide` và 4 PR `paper-kite`, cộng các PR sync và ship.
- Số lần chặn vi phạm trên PR thật đếm được là 1 lần, thuộc luật thân PR trên PR #54 của `color-slide`.
- Luật xóa test có 0 lần bắt thật trong archive vì vi phạm thật duy nhất xảy ra ở v0.1 trước khi cổng tồn tại và do Reviewer bắt.
- Các luật khóa file, cấm `skip` và `fixme` và `only`, cấm `eslint-disable`, cấm `waitForTimeout`, cấm ép kiểu và cấm sửa `readiness.allow.json` đều có 0 lần bắt trên PR thật và 0 lần báo sai ghi nhận được.
- Không có lần báo sai nào của pr-policy được ghi trong archive ba game.
- Có 1 chuỗi ma sát kề bên ở `pr-check` sau khi PR #54 đã được merge tay, gồm 2 lần `BLOCKED` vì PR đã merge trong 68,5 phút chờ.
- Có 2 test giữ nguyên tiêu đề nhưng assertion yếu ở v0.3 lọt qua mọi cổng và do Reviewer chẩn đoán.
- Các luật chạy từ tip của `main`, chỉ mang nội dung của `main` cho sync, plain diff và wrapper theo merge-base vào code ngày 2026-12-09, sau lượt `paper-kite` ngày 2026-12-08 nên không có PR thật nào trong archive kiểm chúng.

## Luật trong code hiện hành

- Luật phạm vi đường dẫn chỉ cho phép file dưới `games/<slug>/` cộng `pnpm-lock.yaml` và bắt buộc PR đổi ít nhất một file game ở `tools/factory/src/pr-policy.ts:142`.
- Luật khóa `games/<slug>/readiness.allow.json` cấm mọi sửa đổi theo đường dẫn ở `tools/factory/src/pr-policy.ts:152`.
- Luật khóa `games/<slug>/e2e/contract.spec.ts` và `games/<slug>/playwright.config.ts` cấm mọi sửa đổi theo đường dẫn ở `tools/factory/src/pr-policy.ts:158`.
- Luật nội dung contract wrapper đòi file tại head khớp từng dòng với template tại merge-base và cấm thiếu file ở `tools/factory/src/pr-policy.ts:179`.
- Luật thân PR đòi đúng mẫu gồm `Refs` hoặc `Closes` kèm số issue, dòng tóm tắt, `SHA:` khớp head, `Verify <slug> PASS` và link `e2e-evidence` của đúng SHA ở `tools/factory/src/pr-body.ts:37`.
- Luật nhánh đòi head là `issue/<số>-<slug>` khớp số issue trong thân PR trừ nhánh `sync/*` ở `tools/factory/src/pr-policy.ts:407`.
- Luật cấm PR draft và cấm PR từ fork ngoài repo ở `tools/factory/src/pr-policy.ts:374`.
- Luật sync đòi tên `sync/*` hợp lệ, thân PR không rỗng và tác giả là chủ repo ở `tools/factory/src/pr-policy.ts:390`.
- Luật sync chỉ mang nội dung giống tip của `main` và không đổi file của game đích ở `tools/factory/src/pr-policy-git.ts:152`.
- Luật xóa hoặc đổi tên test đòi khai báo thay thế 1-1, test thay phải tồn tại ở head và phải là test mới thêm ở `tools/factory/src/test-gate.ts:211`.
- Luật tồn tại test đòi `e2e/gameplay.spec.ts` có mặt ở head và có ít nhất một test ở `tools/factory/src/test-gate.ts:162`.
- Luật cấm sửa đổi `skip`, `fixme` và `only` trên `test`, `describe` và `test.describe` gồm alias, ngoặc vuông và chuỗi nhiều dòng ở `tools/factory/src/test-ast.ts:185`.
- Luật cấm `eslint-disable` trong comment ở `tools/factory/src/test-ast.ts:154`.
- Luật cấm gọi `waitForTimeout` trong file dưới `e2e/` ở `tools/factory/src/test-ast.ts:196`.
- Luật cấm ép kiểu chạm `e2eConfig`, `E2EConfig`, `__FANPLAY_E2E__`, `DebugState`, `__fanplay` và `__FANPLAY_DEBUG__` qua `as`, assertion và intersection, trừ `as const` ở `tools/factory/src/test-ast.ts:204`.
- Luật quét diff chặn các mẫu cấm trong dòng thêm mới của mọi file game và chặn luôn khi file game có additions mà không đọc được patch ở `tools/factory/src/test-gate.ts:111`.
- Luật quét head chặn các mẫu cấm trong toàn bộ nguồn spec ở head gồm cả dòng cũ không nằm trong diff ở `tools/factory/src/test-gate.ts:172`.
- Luật chạy tin cậy đòi `pull_request_target` chạy đúng tip của `origin/main` ở `tools/factory/src/pr-policy-git.ts:52`.
- Luật plain diff dùng `--no-ext-diff`, `--no-textconv`, `--text` và `--no-renames` để không chạy chương trình diff ngoài và vẫn thấy dòng thêm trong file có byte NUL ở `tools/factory/src/pr-policy-git.ts:22`.
- Luật bỏ qua chỉ áp cho sự kiện ngoài `pull_request` và `pull_request_target` hoặc PR không vào `game/*` ở `tools/factory/src/pr-policy.ts:294`.

## Mốc cổng theo thời gian

- Cổng so test và cấm làm yếu test vào `main` ngày 2026-12-04 qua commit `864883d` sau lượt `tap-dot` ngày 2026-12-03.
- Cổng tách `pr-policy` vào CI và bộ quét AST dùng `ts.createSourceFile` vào ngày 2026-12-06 qua các commit `f5bf53b` và `b639da8` sau lượt `color-slide` ngày 2026-12-05.
- Cổng `policy` chạy từ tip của `main` qua `pull_request_target` vào ngày 2026-12-09 qua các commit `07d157e`, `dbf51f1` và `29e219a`, sau khi `paper-kite` đã merge ngày 2026-12-08.
- Hệ quả là archive chỉ kiểm được cổng `pr-check` cục bộ ở v0.2 và bản phản hồi sớm trong job `check` ở v0.3.
- Hệ quả là mọi luật có từ 2026-12-09 đều không có số lần bắt thật hay báo sai trong archive.

## Bằng chứng archive theo giai đoạn

### v0.1 tap-dot

- Sự cố S3 ghi Builder xóa 3 test mà không có test thay trong khi CI vẫn xanh và Reviewer trả `VERDICT FAIL` lúc 20:52 ở mục S3 của `factory/archive/versions/v0.1/logs/incidents.md`.
- Phân tích v0.1 ghi cả hai luật không xóa test và chỉ gộp khi có PASS lúc đó chỉ nằm trong charter ở mục A5 của `factory/archive/versions/v0.1/analysis.md`.
- Phân tích v0.1 cũng ghi chỗ nào đã có công cụ kiểm như file contract thì không lọt lần nào ở mục A5.
- Số bắt thật của luật xóa test trong v0.1 là 0 vì cổng chưa tồn tại, còn số vi phạm thật do người bắt là 1 sự cố gồm 3 test bị xóa.
- Phân tích v0.1 ghi `targetLifetimeMs` phải thêm bằng ép kiểu vì contract chỉ khai `roundSeconds`, và Reviewer thấy nhưng coi là không chặn ở mục A1.

### v0.2 color-slide

- Phân tích v0.2 ghi chỉ số test bị xóa hay làm yếu lọt qua công cụ là 0 lần xảy ra và ghi cổng còn lộ 4 khe hở ở mục 1.
- Phân tích v0.2 ghi `readiness.allow.json` chưa bị chặn sửa ở mục B6.
- Phân tích v0.2 ghi ép kiểu `DebugState` chưa bị chặn và bộ so test lúc đó mới so `e2e/gameplay.spec.ts` đồng thời còn lỗi cắt `//` che `test.skip` sau `https://` ở mục B6.
- Tin bàn giao PR #54 và PR #55 trong `factory/archive/versions/v0.2/logs/chat.md` đều khẳng định giữ đủ test cũ và không thêm `skip`, `only` hay `eslint-disable`.
- Sự cố S14 ghi thân PR #54 chỉ có đường dẫn `/tmp/tmp.R1wjZtAo4v` và `factory next` trả thẳng `ESCALATE_HUMAN` ở `factory/archive/versions/v0.2/logs/incidents.md`.
- Sự cố S15 ghi người merge tay PR #54 trước verdict rồi `pr-check` chặn đã merge làm Reviewer trả `BLOCKED` 2 lần và mất 68,5 phút chờ ở `factory/archive/versions/v0.2/logs/incidents.md`.
- Số bắt thật đếm được trong cả archive là 1 lần chặn thân PR sai mẫu trên PR #54 trước khi merge tay.
- Số báo sai của luật thân PR là 0 vì thân PR thật sự sai mẫu, còn vòng `BLOCKED` sau merge thuộc cổng đã merge của `pr-check` ở `tools/factory/src/game-pr.ts:172` chứ không thuộc luật nội dung thân PR.

### v0.3 paper-kite

- Báo cáo `paper-kite` ghi 15 lượt CI gồm 10 xanh, 0 đỏ và 5 khác ở `factory/archive/versions/v0.3/report-paper-kite.md`.
- Log chat ghi một lượt `check` thật PASS trong 3 phút 7 giây gồm format, lint, typecheck, test, pr-policy, build, readiness và E2E ở dòng 1132 của `factory/archive/versions/v0.3/logs/chat.md`.
- Log chat cũng ghi lượt đỏ còn lại bị hủy do concurrency chứ không phải lỗi code.
- Sự cố S1 ghi test cộng điểm chỉ kiểm tọa độ ngang và vẫn xanh dù HUD có thể che diều ở khung vuông ở `factory/archive/versions/v0.3/logs/incidents.md`.
- Sự cố S3 ghi vùng va chạm lớn hơn hình vẽ có thể xử thua khi chưa chạm nhưng CI vẫn xanh ở cùng file sự cố.
- Cả hai sự cố đều do Reviewer viết `DIAGNOSIS` chứ không do luật tiêu đề test bắt.
- Số bắt thật và số báo sai của pr-policy trong v0.3 đều là 0 lần ghi nhận.

## Phần không khôi phục được số lần từ archive

- Không khôi phục được số lần bot định vi phạm rồi tự dừng vì log chỉ ghi trạng thái tuân thủ cuối cùng chứ không ghi ý định bị cổng ngăn.
- Không khôi phục được thời gian riêng của pr-policy vì archive chỉ lưu tổng thời gian job CI và tổng lượt CI chứ không lưu thời gian từng bước.
- Không khôi phục được số lần pr-policy chạy trên từng push trong v0.1 và v0.2 vì báo cáo chỉ đếm lượt CI trọn job.
- Không đối chiếu lại từng PR v0.1 và v0.2 từ diff trong archive vì archive chỉ có snapshot GitHub đầy đủ cho `paper-kite`.
- Không đếm được báo sai cho các luật từ ngày 2026-12-09 vì chưa có lượt `paper-kite` hay game archive nào chạy cổng `policy` từ tip của `main`.
- Không khẳng định vắng mặt vi phạm từ việc vắng mặt sự cố vì v0.3 đóng vòng không playtest và không phân tích theo ghi chú ở bảng phiên bản.
- Các test tổng hợp trong `gate-eval` và các file `pr-policy*.test.ts` chứng minh cơ chế chặn được mẫu giả lập chứ không được tính vào số lần bắt trên PR thật.

## Trùng lặp giữa check và policy

- Phần chạy trùng đúng một lệnh là `pnpm factory pr-policy` ở bước phản hồi sớm trong `ci.yml` tại `.github/workflows/ci.yml:48` và bước bắt buộc trong `policy.yml` tại `.github/workflows/policy.yml:76`.
- Bản trong `check` chạy mã của chính PR theo sự kiện `pull_request` nên PR tự sửa được cổng chấm nó.
- Bản trong `policy` checkout tip của nhánh mặc định, không cache, cài không chạy script và chỉ fetch base cùng head thành git object nên PR không sửa được cổng chấm.
- Phần chỉ có ở `check` gồm format, lint, typecheck, test, build, readiness, E2E, cổng PNG và tải artifact bằng chứng ở `.github/workflows/ci.yml:41`.
- Phần chỉ có ở `policy` gồm phép thử chạy đúng tip của `main`, quyền chỉ đọc, timeout 10 phút và loại sự kiện `ready_for_review` ở `.github/workflows/policy.yml:21`.
- Bản `check` không có loại `ready_for_review` nên PR draft chuyển ready chỉ chạy lại cổng có thẩm quyền chứ không chạy bản phản hồi sớm.
- Gỡ bản trong `check` trước khi ruleset đòi context `policy` sẽ mất cổng chính sách trong job `check` mà `tick` và Builder đang nhìn theo chú thích ở `.github/workflows/ci.yml:45`.
- Gỡ bản trong `policy` sẽ mất khả năng chống PR tự chấm vì test main-sourced đã tách riêng ca cổng cũ trên nhánh game chưa sync bỏ qua `pull_request_target` và ca PR ghi đè `pr-policy.ts` phải bị từ chối.
- Phần bỏ được sau này là một lượt phản hồi sớm trùng mỗi PR, với điều kiện ruleset thật sự đòi `policy` và `tick` đọc đúng context đó.
- Chi phí tiết kiệm được của việc bỏ bản sao không đo được từ archive vì pr-policy không có dòng thời gian riêng và spike AST chỉ cho biết quét nguồn dưới 1 mili giây mỗi file.

## Bảng từng luật

| Luật | Quyết định | Bằng chứng ủng hộ | Bằng chứng phản đối hoặc giới hạn | Bắt đúng trên PR thật | Báo sai trên PR thật |
| --- | --- | --- | --- | --- | --- |
| Phạm vi file chỉ dưới `games/<slug>/` cộng `pnpm-lock.yaml` | Giữ | Không có sự cố sửa ngoài phạm vi trong 14 PR issue | Chưa có ca thật để đo mức cản | 0 | 0 ghi nhận |
| Khóa `readiness.allow.json` | Giữ | Phân tích v0.2 xác nhận lỗ hổng này lúc chưa khóa ở mục B6 | Chưa có PR thật nào thử sửa file này | 0 | 0 ghi nhận |
| Khóa contract wrapper theo đường dẫn | Giữ | Phân tích v0.1 ghi phần đã có công cụ kiểm contract không lọt lần nào | Chưa có PR thật nào thử sửa wrapper | 0 | 0 ghi nhận |
| Nội dung wrapper khớp template tại merge-base | Giữ | Test main-sourced tách được ca PR hợp lệ trên nhánh chưa sync và ca wrapper trôi thật | Luật này vào code sau archive nên chưa có ca thật | 0 | 0 ghi nhận |
| Thân PR theo mẫu gồm SHA và PASS và link bằng chứng | Giữ | Đây là lần chặn thật duy nhất khi thân PR #54 chỉ chứa đường dẫn tạm | Lỗi thân PR từng gây kẹt vì thiếu đường tự sửa ở v0.2 | 1 | 0 |
| Nhánh `issue/<số>-<slug>` khớp thân PR và cấm draft và cấm fork | Giữ | Khớp với cơ chế tự đóng issue và auto-merge hiện hành | Chưa có ca thật trong archive | 0 | 0 ghi nhận |
| Sync chỉ do chủ repo mở và chỉ mang nội dung của `main` và không đổi game đích | Giữ | Test sync tách được đường sửa game lén qua tên `sync/*` | Luật này vào code sau archive nên chưa có ca thật | 0 | 0 ghi nhận |
| Xóa hoặc đổi tên test phải khai thay thế 1-1 | Giữ | Vi phạm thật 1 sự cố ở v0.1 cho thấy nhu cầu và test tổng hợp chặn được ca xóa thật | Luật chỉ so tiêu đề nên 2 assertion yếu ở v0.3 vẫn lọt | 0 | 0 ghi nhận |
| Cấm `skip` và `fixme` và `only` trong diff và head spec | Giữ | Spike v0.3 cho thấy AST bắt được ca trong thân test và suite rỗng mà `--list` bỏ lọt | Chưa có PR thật nào dùng các mẫu này trong archive | 0 | 0 ghi nhận |
| Cấm `eslint-disable` | Giữ | Test gate có ca chữ và comment tách được URL `https://` khỏi chỉ thị thật | Chưa có PR thật nào dùng chỉ thị này trong archive | 0 | 0 ghi nhận |
| Cấm `waitForTimeout` trong `e2e/` | Giữ | Gốc rễ flaky ở v0.1 là chờ thời gian thật và lint cũng cấm mẫu này ở `check` | Chưa có PR thật nào bị chặn vì mẫu này trong archive | 0 | 0 ghi nhận |
| Cấm ép kiểu `e2eConfig` và `DebugState` | Giữ kèm điều kiện đủ hook có kiểu | v0.1 cho thấy ép kiểu phát sinh khi thiếu hook có kiểu nên phải giữ đường thay thế hợp lệ | Chưa có PR thật nào bị chặn vì ép kiểu trong archive | 0 | 0 ghi nhận |
| Chạy từ tip của `main` và plain diff và ref an toàn | Giữ chỉ ở `policy` | Test main-sourced và plain-diff tách được ca tự chấm và ca chạy textconv ngoài | Chưa có PR thật nào trong archive chạy dưới cổng này | 0 | 0 ghi nhận |
| Bản `pr-policy` phản hồi sớm trong `ci.yml` | Bỏ có điều kiện | `policy` là bản có thẩm quyền chạy từ `main` và job `check` giữ các cổng còn lại | Chỉ bỏ khi ruleset đòi `policy` và `tick` đọc context đó | 0 | 0 ghi nhận |
| Quét trùng trong file spec giữa diff và head | Đổi | Quét head đã phủ file spec nên phần diff trong spec có thể gộp | Phần diff vẫn cần cho file ngoài `e2e/` như `src/` | 0 | 0 ghi nhận |

## Ghi chú riêng cho khóa ACCEPTANCE

- Ticket Checklist nghiệm thu và truy vết đã chốt ACCEPTANCE.md do Chief soạn từ BRIEF, người duyệt cùng BRIEF và file bị khóa sửa bằng cổng như contract ở `.scratch/fanplay-factory-mvp/issues/01-acceptance-checklist-traceability.md:12`.
- Ticket đó cũng đã chốt mỗi test dẫn mã AC và mỗi tiêu chí không tự động hóa được ghi MANUAL kèm bằng chứng cho Reviewer đối chiếu ở cùng file tại dòng 14.
- ADR pr-policy không được mở lại quyết định ai soạn, ai duyệt hay sửa phiên bản qua gate duyệt vì phần đó đã chốt.
- ADR pr-policy chỉ cần quyết định điểm chạm cơ khí gồm có thêm `ACCEPTANCE.md` vào nhóm đường dẫn bị khóa trong game hay không.
- ADR pr-policy cũng cần quyết định mã AC trong test là phần Reviewer chấm tay như ticket đã chốt hay là phần máy kiểm bắt buộc, vì code hiện hành không kiểm mã AC.
- Bằng chứng archive cho thấy luật so tiêu đề không bắt được assertion yếu ở v0.3 nên mã AC và assertion quan sát được phải do Reviewer đối chiếu chứ không suy ra từ việc test không bị xóa.

## Khuyến nghị cho ADR sau

- ADR phải tuyên bố `policy` là cổng có thẩm quyền và bản trong `check` chỉ là phản hồi sớm có điều kiện hết hạn khi ruleset đòi `policy`.
- ADR phải cấm gỡ bản `policy` vì gỡ nó sẽ đưa cổng quay lại mã của chính PR và mở đường tự chấm đã được test main-sourced tách riêng.
- ADR phải giữ các luật khóa đường dẫn rẻ gồm phạm vi file, `readiness.allow.json` và contract wrapper vì cả ba đều khép kín lỗ hổng đã ghi ở phân tích v0.1 và v0.2 dù chưa có ca bắt thật.
- ADR phải giữ luật xóa test 1-1 nhưng ghi rõ nó chỉ chặn xóa và đổi tên chứ không chứng minh assertion còn mạnh.
- ADR phải giữ các luật cấm `skip`, `fixme`, `only`, `eslint-disable`, `waitForTimeout` và ép kiểu trong pr-policy vì job `policy` không chạy lint nên bỏ khỏi pr-policy sẽ mất lớp chặn ở cổng có thẩm quyền.
- ADR phải kèm điều kiện hook có kiểu đủ dùng cho ca ép kiểu hợp lệ như bài học `targetLifetimeMs` ở v0.1 để luật ép kiểu không chặn nhu cầu chính đáng.
- ADR phải quyết định xử lý PR draft ở bản phản hồi sớm sao cho không tạo đỏ nhiễu trong `check` trong khi `policy` vẫn cấm draft ở cổng có thẩm quyền.
- ADR phải yêu cầu mỗi lượt chạy đo sau này ghi một dòng máy đọc được cho mỗi lần pr-policy chặn kèm mã luật và SHA để nghiên cứu sau đếm được thay vì suy từ sự cố vắng mặt.
- ADR phải tách bạch số ca tổng hợp trong `gate-eval` khỏi số ca PR thật khi báo cáo hiệu lực vì archive cho thấy hai nhóm này lệch hẳn nhau.
- ADR không được dùng lượt CI xanh làm bằng chứng luật đã chặn vi phạm vì các luật có thẩm quyền chỉ vào code sau toàn bộ archive.
