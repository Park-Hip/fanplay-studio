# Brief chuẩn bị ADR cho readiness-check

Ngày: 2026-12-12. Trạng thái: hồ sơ chuẩn bị cho lượt grill, chưa chốt quyết định và chưa mở ADR.

Câu hỏi: Từng tiêu chí readiness-check gồm initial-bundle, URL SDK, thuộc tính thẻ SDK, ngoại lệ tài nguyên ngoài, nhóm heuristic, allowlist và strict được chốt giữ, đổi hay bỏ ra sao, và bằng chứng Test Suite hay Portal nào phải thu trước khi chốt cứng từng dòng còn tranh?
Quyết định mở khóa: một ADR riêng cho readiness-check theo [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) phần hệ quả rằng mỗi thành phần cần ADR riêng sau spike; brief này chỉ chuẩn bị hồ sơ để grill và không tự chốt thay người vận hành.
Hạn giờ: 2 giờ.
Điều kiện dừng: người vận hành chốt từng câu hỏi dưới đây thành giữ, đổi hay bỏ kèm mức nghiêm và loại bằng chứng đã thu hoặc rủi ro chấp nhận tạm thời, và không còn quyết định nào được ghi cứng khi thiếu bằng chứng phân xử bắt buộc.

## Đọc nhanh

- Điểm lệch phương pháp lớn nhất là `initial-bundle` vì code dùng tổng bundle thô làm proxy thay vì byte tải tới lúc gọi `gameReady()`.
- Ba chỗ chưa có căn cứ ngoài trực tiếp là URL SDK `v0`, thuộc tính trên thẻ SDK và cơ chế allowlist cùng strict.
- Nhóm cảnh báo tĩnh khớp nội dung với yêu cầu Portal nhưng đang ở mức warning trong code và bị nâng thành lỗi ở factory khi chạy strict.
- Mọi dòng còn tranh về hành vi thi hành thật đều cần biến thể tối thiểu qua Test Suite hoặc Developer Portal thay vì suy luận thêm từ tài liệu.
- Brief này không chốt thay người vận hành, không tạo ADR và không đề xuất sửa code trong lượt grill.

## Căn cứ đã đọc

- Findings đóng băng ở [readiness-portal-criteria.md](readiness-portal-criteria.md) là căn cứ chứa bằng chứng ngoài cấp B đã đọc toàn văn cho brief này.
- Code hiện tại được đọc ở [rules.ts](../../packages/readiness-check/src/rules.ts), [check.ts](../../packages/readiness-check/src/check.ts), [allow.ts](../../packages/readiness-check/src/allow.ts) và [cli.ts](../../packages/readiness-check/src/cli.ts).
- Test hiện tại được đọc ở [check.test.ts](../../packages/readiness-check/src/check.test.ts) và [allow.test.ts](../../packages/readiness-check/src/allow.test.ts).
- Nơi gọi trong factory được đọc ở [package.json của game-shell](../../templates/game-shell/package.json) và [verify.ts](../../tools/factory/src/verify.ts).
- File allowlist mẫu được đọc ở [readiness.allow.json của game-shell](../../templates/game-shell/readiness.allow.json).
- Ticket gốc được đọc ở [21-adr-readiness-check.md](../../.scratch/fanplay-factory-mvp/issues/21-adr-readiness-check.md).

## Q1 - Đo initial-bundle bằng proxy tổng bundle thô hay bằng byte tải tới gameReady và ngưỡng nào chặn?

- Hiện trạng: `rules.ts` dòng 17-20 ghi rõ tổng bundle được dùng làm proxy vì initial bundle chỉ đo được lúc chạy.
- Hiện trạng: `check.ts` dòng 209 cộng toàn bộ byte của mọi file trong thư mục build để lấy tổng bundle đó.
- Hiện trạng: `check.ts` dòng 78-90 phát warning `initial-bundle` khi tổng bundle thô đạt ngưỡng 30 MiB hoặc 15 MiB.
- Hiện trạng: warning proxy này làm verify fail trên thực tế vì template chạy readiness bằng strict.
- Hiện trạng: `check.test.ts` dòng 90-100 chỉ khẳng định một file đạt ngưỡng mềm 512 KiB cũng làm xuất hiện warning initial-bundle.
- Bằng chứng ngoài đã có: Stability định nghĩa initial bundle là dữ liệu cần tải từ lúc bắt đầu tải trang tới lúc game gọi `gameReady()` và đặt ngưỡng MUST dưới 30 MiB cùng SHOULD dưới 15 MiB.
- Bằng chứng ngoài đã có: FAQ nói phép đo là tổng byte đã tải tới lúc gọi `gameReady` và nén HTTP có thể làm số đo runtime nhỏ hơn dung lượng thô của asset.
- Bằng chứng ngoài đã có: FAQ hướng dẫn dùng Test Suite trỏ vào `index.html` của bản đã tải lên Portal để thấy dung lượng ban đầu thật.
- Đề xuất của brief: bỏ tổng bundle thô làm proxy chặn trong readiness tĩnh và giữ `max-total-size` ở 250 MiB làm luật tĩnh riêng.
- Đề xuất của brief: chốt phép đo chính thức là byte tải xuống từ lúc bắt đầu tải trang tới lúc gọi `gameReady()` trên bản tải lên qua Test Suite.
- Đề xuất của brief: chốt ngưỡng 30 MiB là ranh giới MUST để chặn khi đã có số đo runtime và ngưỡng 15 MiB chỉ là SHOULD không làm strict fail.
- Đề xuất của brief: ghi rõ readiness tĩnh PASS không chứng minh initial bundle PASS cho tới khi factory có bước đo runtime trong verify.
- Bằng chứng còn thiếu: cần fixture có tổng bundle trên 30 MiB nhưng phần tải trước `gameReady()` dưới 15 MiB để phân xử trực tiếp việc proxy chặn oan asset lazy load.
- Bằng chứng còn thiếu: cần chốt cách tính cho cache lạnh, byte truyền qua mạng hay byte tài nguyên đã giải nén và số lần chạy lặp lại của phép đo runtime.
- Bằng chứng còn thiếu: cần kết quả Test Suite và Portal Changes needed trên biến thể vượt 30 MiB tới `gameReady()` để chốt đúng biên chặn.

## Q2 - URL SDK v0 giữ chặn hay nhận trở lại cho game mới?

- Hiện trạng: `rules.ts` dòng 31 dùng mẫu `v[01]` và cho phép dấu slash cuối nên cả `v0` lẫn `v1` đều qua được.
- Hiện trạng: `check.ts` dòng 157-159 dùng đúng mẫu đó để tìm thẻ SDK trong entry.
- Hiện trạng: `check.ts` dòng 165 chỉ nêu thẻ `v1` trong thông điệp khi thiếu SDK.
- Hiện trạng: cả hai file test hiện có đều dùng thẻ `v1` và không có test nào khóa việc chấp nhận hay từ chối `v0`.
- Bằng chứng ngoài đã có: Getting started chỉ đưa thẻ script `v1` không dấu slash và nói SDK MUST tải trước mọi mã game.
- Bằng chứng ngoài đã có: trang Test Suite liệt kê cả `game_api/v0` và `game_api/v1` trong chuỗi CSP cho phép về nguồn script.
- Bằng chứng ngoài đã có: việc `v0` xuất hiện trong CSP chỉ chứng minh nguồn được phép ở tầng CSP chứ không chứng minh tích hợp `v0` còn được hỗ trợ để phát hành.
- Đề xuất của brief: chỉ nhận đúng URL `https://www.youtube.com/game_api/v1` cho game mới tạo từ template của factory.
- Đề xuất của brief: giữ `v0` ở mức error `sdk-script` cho tới khi có bằng chứng Portal chấp nhận lại.
- Đề xuất của brief: chốt dấu slash cuối theo đúng thẻ mẫu thay vì tiếp tục mở rộng ngầm bằng regex hiện tại.
- Bằng chứng còn thiếu: cần biến thể chỉ đổi thẻ sang `v0` qua Test Suite trên bản tải lên Portal và giữ nguyên văn kết quả publishing validation hoặc Changes needed.
- Bằng chứng còn thiếu: cần biến thể chỉ thêm dấu slash cuối vào `v1` để phân xử riêng phần mở rộng hiện tại của regex.
- Bằng chứng còn thiếu: cần ghi nhận kết quả mà không đưa thông tin đăng nhập hay token của kênh được mời vào repo.

## Q3 - Mức nghiêm cho async và defer và module trên thẻ SDK là gì?

- Hiện trạng: `check.ts` dòng 174-181 phát error khi thẻ SDK đầu tiên có `async` hoặc `defer` hoặc `type="module"`.
- Hiện trạng: kiểm tra thuộc tính chỉ chạy tới khi SDK đã đứng đầu danh sách script nhờ chuỗi else if ở dòng 167-182.
- Hiện trạng: `check.test.ts` dòng 57-67 chỉ có biến thể `defer` trong ba ca thiếu SDK, SDK sai thứ tự và SDK deferred.
- Hiện trạng: không có test riêng cho `async` trên thẻ SDK và không có test riêng cho `module` trên thẻ SDK.
- Bằng chứng ngoài đã có: Integration và Getting started chỉ yêu cầu SDK MUST tải trước mọi mã game và đưa thẻ script thường làm mẫu.
- Bằng chứng ngoài đã có: cả hai nguồn đều nói thứ tự tải SDK được kiểm chứng lúc publishing.
- Bằng chứng ngoài đã có: lượt findings không thấy câu cấm trực tiếp nào đối với `async`, `defer` hay `module` trên thẻ SDK.
- Đề xuất của brief: giữ error cho cả ba thuộc tính trong factory nhưng ghi rõ đây là luật chặt hơn Portal chứ không phải MUST chứng nhận.
- Đề xuất của brief: chỉ mở lại từng thuộc tính riêng lẻ khi bằng chứng runtime và Portal cho thấy SDK vẫn chạy trước mọi mã game.
- Đề xuất của brief: lý do giữ error là template của factory tự sinh thẻ thường nên chi phí tuân thủ ở hiện tại gần bằng không.
- Bằng chứng còn thiếu: cần ba biến thể tối thiểu tách riêng cho `async`, `defer` và `module` qua Test Suite để quan sát thứ tự thực thi thật.
- Bằng chứng còn thiếu: cần kết quả publishing validation hoặc Changes needed của Portal cho từng biến thể đã qua Test Suite.
- Bằng chứng còn thiếu: cần ghi rõ cơ chế của bundler sinh ra thuộc tính nếu một engine thật buộc phải dùng một trong ba thuộc tính đó.

## Q4 - Xử lý ngoại lệ Google Fonts trong no-external-resource thế nào?

- Hiện trạng: `check.ts` dòng 137 chỉ miễn trừ đúng mẫu SDK trước khi xét reference ngoài.
- Hiện trạng: `check.ts` dòng 139-144 phát error `no-external-resource` cho mọi reference ngoài còn lại.
- Hiện trạng: `check.ts` dòng 129-130 quét cả `src`, `href`, `poster`, `data` và `url()` trong CSS nên link font trong HTML và CSS đều chạm luật này.
- Hiện trạng: `check.test.ts` dòng 69-79 đang khóa ca font từ một host ngoài mẫu làm ví dụ của error.
- Bằng chứng ngoài đã có: Privacy cấm gọi ra URL hoặc dịch vụ bên ngoài trừ API của Google hoặc YouTube được yêu cầu rõ để tuân thủ yêu cầu kỹ thuật khác.
- Bằng chứng ngoài đã có: FAQ nói mọi dữ liệu game phải nằm trong bundle và không miễn trừ analytics nội bộ khỏi lệnh cấm gọi ngoài.
- Bằng chứng ngoài đã có: CSP của Test Suite cho phép style từ `fonts.googleapis.com` và font từ `fonts.gstatic.com` trong môi trường YouTube.
- Đề xuất của brief: không mở ngoại lệ mặc định cho Google Fonts trong `no-external-resource` ở đợt ADR này.
- Đề xuất của brief: ưu tiên đóng gói file font vào bundle để game không phụ thuộc vào một lượt tải ngoài lúc chạy.
- Đề xuất của brief: chỉ mở ngoại lệ đúng hai host `fonts.googleapis.com` và `fonts.gstatic.com` khi Test Suite với CSP và Portal đều xanh trên biến thể thật.
- Bằng chứng còn thiếu: cần biến thể chỉ dùng stylesheet và font của Google Fonts qua Test Suite với header CSP rồi đọc Changes needed có nêu mục font hay không.
- Bằng chứng còn thiếu: cần kiểm tra hành vi khi không có mạng và khi font lỗi tải để chốt rủi ro hiển thị thay thế.
- Bằng chứng còn thiếu: cần phân biệt font tải ngoài với dữ liệu game từ xa đã bị FAQ bác bỏ ở thời điểm đọc findings.

## Q5 - Xử lý ngoại lệ link kênh trong no-external-resource thế nào?

- Hiện trạng: `check.ts` dòng 129 gộp `href` điều hướng với các thuộc tính tải tài nguyên vào cùng một biểu thức quét.
- Hiện trạng: `check.ts` dòng 139-144 phát cùng một error `no-external-resource` cho mọi reference ngoài không khớp mẫu SDK.
- Hiện trạng: kiểm tra hiện tại không phân biệt thẻ neo dẫn tới kênh với thẻ script hay thẻ link dùng để tải asset.
- Bằng chứng ngoài đã có: Design cấm link bấm được dẫn trực tiếp tới nội dung bên ngoài như site hoặc game khác.
- Bằng chứng ngoài đã có: cùng đoạn Design dành ngoại lệ rằng nhà phát triển có thể tạo link trên kênh theo trang trợ giúp kênh.
- Bằng chứng ngoài đã có: Privacy vẫn cấm gọi ra dịch vụ bên ngoài cho dữ liệu và tài nguyên nên ngoại lệ kênh không mở rộng sang tải asset.
- Đề xuất của brief: tách `href` của thẻ neo khỏi nhóm tải asset trong quyết định mới cho `no-external-resource`.
- Đề xuất của brief: đưa link điều hướng sang một rule warning riêng được acknowledge bằng allowlist khi reviewer đã xác nhận đó là kênh của game hoặc creator.
- Đề xuất của brief: giữ error cho mọi lượt tải asset ngoài bundle gồm `src`, `poster`, `data` và `url()` trong CSS.
- Bằng chứng còn thiếu: cần biến thể chỉ có một link kênh đúng mẫu qua Test Suite và Portal để đọc Changes needed.
- Bằng chứng còn thiếu: cần chốt dạng đường dẫn kênh được phép và nguồn khai báo chủ sở hữu kênh mà reviewer đối chiếu.
- Bằng chứng còn thiếu: cần xác minh trang trợ giúp kênh hiện hành cho phép hình thức link nào từ trong game chứ không chỉ suy từ một câu ngoại lệ trong Design.

## Q6 - Ánh xạ warning heuristic sang MUST hay SHOULD hay quyền từ chối tùy quyết định thế nào?

- Hiện trạng: `rules.ts` dòng 46-77 đặt năm nhóm quét mã ở mức warning gồm eval, worker, ngôn ngữ trình duyệt, cơ chế lưu khác và Page Visibility.
- Hiện trạng: `check.ts` dòng 116-123 đặt file `.wasm` ở mức warning riêng `no-webassembly`.
- Hiện trạng: `check.ts` dòng 192-204 đặt host lạ xuất hiện dạng chuỗi trong JS ở mức warning `no-external-network`.
- Hiện trạng: `check.ts` dòng 99-106 và dòng 84-90 đặt ngưỡng mềm 512 KiB cho từng file và 15 MiB khởi đầu ở mức warning.
- Hiện trạng: thông điệp của vài warning dùng chữ tuyệt đối như MUST và never dù mức nghiêm trong code vẫn là warning.
- Hiện trạng: warning chưa acknowledge làm verify fail trên thực tế vì template chạy readiness bằng `--strict`.
- Bằng chứng ngoài đã có: i18n đặt MUST NOT dùng `navigator.language` hoặc `navigator.languages` và cho phép dùng `getLanguage` để lấy locale.
- Bằng chứng ngoài đã có: Integration đặt MUST NOT dùng cơ chế khác để lưu tiến trình trong Playables và MUST NOT dùng Page Visibility API để tạm dừng.
- Bằng chứng ngoài đã có: Privacy mô tả eval, Web Worker và WebAssembly là các tính năng khiến YouTube có toàn quyền từ chối phê duyệt khi không đánh giá được tuân thủ.
- Bằng chứng ngoài đã có: CSP của Test Suite vẫn cho phép `unsafe-eval` và worker từ self cùng blob nên ba tính năng trên không bị chặn sẵn ở tầng CSP.
- Bằng chứng ngoài đã có: FAQ phần Unity mô tả điều kiện tiền nén zip và tự giải nén thủ công cho file `.wasm` hoặc `.data` để đạt giới hạn dung lượng hoặc đạt chứng nhận.
- Bằng chứng ngoài đã có: SDK reference có ví dụ dùng `localStorage` khi game không nằm trong môi trường Playables nên ngữ cảnh kích hoạt nằm ngoài suy luận tĩnh.
- Bằng chứng ngoài đã có: Stability đặt ngưỡng từng file dưới 512 KiB ở mức SHOULD chứ không phải MUST.
- Đề xuất của brief: ADR phải tách cột mức của Portal và mức của factory cho từng rule thay vì dùng một chữ warning cho cả hai ý nghĩa.
- Đề xuất của brief: nhóm MUST ngoài gồm ngôn ngữ trình duyệt, cơ chế lưu khác và Page Visibility giữ warning tĩnh vì mã thư viện có thể chứa API mà game không kích hoạt.
- Đề xuất của brief: các warning thuộc nhóm MUST ngoài chỉ được acknowledge khi lý do nêu bằng chứng đường dẫn không chạy hoặc khóa theo `IN_PLAYABLES_ENV` đã được reviewer kiểm chứng.
- Đề xuất của brief: nhóm quyền từ chối tùy quyết định gồm eval, Web Worker và WebAssembly giữ warning và đổi thông điệp sang rủi ro bị từ chối thay vì lệnh cấm tuyệt đối.
- Đề xuất của brief: nhóm SHOULD gồm dung lượng file mềm và dung lượng khởi đầu mềm dừng ở khuyến cáo tại tầng Portal và chỉ strict fail khi factory chủ động chọn như vậy cho từng rule.
- Đề xuất của brief: host lạ trong chuỗi JS giữ warning vì chuỗi xuất hiện không chứng minh trình duyệt có tải mạng thật.
- Đề xuất của brief: `www.w3.org` trong `rules.ts` dòng 80 phải được ghi là ngoại lệ suy luận nội bộ cho chuỗi namespace thay vì ngoại lệ của Portal.
- Bằng chứng còn thiếu: cần nhật ký runtime ở Test Suite cho thấy từng API heuristic có được gọi thật trong game mẫu hay chỉ nằm trong thư viện.
- Bằng chứng còn thiếu: cần kết quả Portal trên biến thể có eval không chạy, worker thật và WASM theo đường Unity hoặc Godot để phân xử nhánh quyền từ chối.
- Bằng chứng còn thiếu: cần đếm warning thật trên các dist hiện có để chốt mức ồn của từng rule trước khi gán strict fail hàng loạt.

## Q7 - Vai trò của allowlist và strict trong factory sau ADR là gì?

- Hiện trạng: `allow.ts` dòng 18-27 và dòng 34-40 bắt buộc mỗi mục acknowledge có rule và reason dài tối thiểu 10 ký tự.
- Hiện trạng: `allow.ts` dòng 61-65 chỉ đánh dấu được warning và thêm chú thích không waive được trên error.
- Hiện trạng: `allow.ts` dòng 66-74 phát warning `stale-allow-entry` cho mục không còn khớp finding nào.
- Hiện trạng: `check.ts` dòng 240-244 làm report fail khi có error hoặc khi strict bật mà vẫn còn warning chưa acknowledge.
- Hiện trạng: `cli.ts` dòng 28-29 nối danh sách allowlist và cờ strict vào `checkBuild`.
- Hiện trạng: [package.json của game-shell](../../templates/game-shell/package.json) dòng 12 chạy `playables-check dist --strict --allow readiness.allow.json`.
- Hiện trạng: `verify.ts` dòng 144 chạy `pnpm run readiness` sau bước build và trước bước e2e.
- Hiện trạng: file mẫu ở [readiness.allow.json của game-shell](../../templates/game-shell/readiness.allow.json) dòng 4-23 có bốn mục acknowledge cho Phaser.
- Bằng chứng ngoài đã có: findings không thấy cơ chế acknowledge tương đương trong tài liệu Portal hay chứng nhận.
- Bằng chứng ngoài đã có: FAQ nói giới hạn dung lượng từng file lẻ là hard limit và không miễn trừ nên hướng error không waive được là điểm khớp duy nhất với allowlist hiện tại.
- Bằng chứng ngoài đã có: FAQ mở đường thảo luận ngoại lệ tổng bundle lớn hơn qua trang liên hệ hỗ trợ chứ không qua danh sách tự duyệt trong game.
- Bằng chứng ngoài đã có: Certification overview nói quá trình review còn xét lịch sử creator và hiệu năng trước đó nên PASS tĩnh của factory không đồng nghĩa PASS chứng nhận.
- Đề xuất của brief: giữ allowlist và strict làm quản trị nội bộ của factory sau ADR và ghi rõ cả hai không phải đường miễn trừ của Portal.
- Đề xuất của brief: giữ nguyên tắc error không acknowledge được và warning acknowledge phải có lý do kiểm chứng được kèm phạm vi file hẹp nhất có thể.
- Đề xuất của brief: giữ `stale-allow-entry` ở mức warning để strict buộc xóa mục đã cũ ngay trong lượt verify.
- Đề xuất của brief: chốt template tiếp tục chạy strict mặc định và chỉ hạ riêng rule nào mà Q6 phân loại là khuyến cáo thuần túy không cần cổng chặn.
- Đề xuất của brief: cấm dùng allowlist để waive ngoại lệ tổng bundle ngoài 250 MiB vì đường ngoại lệ đó thuộc hồ sơ hỗ trợ riêng thay vì tự duyệt trong `readiness.allow.json`.
- Bằng chứng còn thiếu: cần đo số warning được acknowledge và số stale entry trên các game hiện có để chốt chi phí duy trì của strict.
- Bằng chứng còn thiếu: cần rà soát mọi mục acknowledge hiện có và gắn mỗi mục với bằng chứng runtime hoặc lý do mã nguồn tương ứng.
- Bằng chứng còn thiếu: không cần bằng chứng Portal cho phần quản trị nội bộ nhưng cần quyết định của người vận hành về rule nào dừng ở khuyến cáo.

## Q8 - Biên đúng ngưỡng dùng phép đạt ngưỡng trở lên hay phép lớn hơn cho các trần dung lượng?

- Hiện trạng: `check.ts` dòng 64 dùng phép lớn hơn 8000 cho `max-files` nên đúng 8000 file vẫn qua.
- Hiện trạng: `check.ts` dòng 71 và dòng 92 dùng phép đạt ngưỡng trở lên cho tổng bundle 250 MiB và từng file 30 MiB.
- Hiện trạng: `check.test.ts` dòng 90-100 dùng truncate ở đúng `LIMITS.maxFileBytes` và đúng `LIMITS.softFileBytes` rồi kỳ vọng một error và một warning cho dung lượng file.
- Bằng chứng ngoài đã có: Stability dùng chữ less than cho tổng bundle và từng file.
- Bằng chứng ngoài đã có: mã analyzer mẫu dùng các mốc 8000 file, 262144000 byte cho bundle và 31457280 byte cho từng file với phép so sánh lớn hơn trong mã mẫu theo findings.
- Bằng chứng ngoài đã có: FAQ gọi giới hạn file lẻ là hard limit nhưng không chốt ca đúng bằng ngưỡng.
- Đề xuất của brief: giữ phép đạt ngưỡng trở lên cho tổng bundle và file lẻ cho tới khi có fixture phân xử.
- Đề xuất của brief: giữ phép lớn hơn 8000 cho số file vì văn bản nói tối đa 8000.
- Đề xuất của brief: ghi ca đúng bằng ngưỡng là rủi ro biên tạm thời trong ADR thay vì khẳng định một trong hai phép so sánh đã khớp Portal.
- Bằng chứng còn thiếu: cần fixture đúng 262144000 byte và fixture đúng 31457280 byte qua analyzer chính thức.
- Bằng chứng còn thiếu: cần fixture 8000 file và 8001 file qua analyzer để khóa đúng biên số file.
- Bằng chứng còn thiếu: cần kết quả Portal trên biến thể đúng ngưỡng nếu analyzer và văn bản vẫn lệch nhau.

## Thứ tự chốt đề xuất khi grill

- Thứ tự dưới đây đi từ quyết định có rủi ro chặn oan cao nhất tới cơ chế cổng cuối cùng.
- Chốt Q1 trước vì proxy initial có thể chặn oan game lazy load và đang bị strict biến thành lỗi thật trong verify.
- Chốt Q6 tiếp theo vì bảng ánh xạ mức Portal và mức factory là nhãn dùng chung cho các quyết định mức nghiêm còn lại.
- Chốt Q4 và Q5 sau Q6 vì hai ngoại lệ tài nguyên ngoài cần nhãn error hay warning acknowledge trước khi tách rule.
- Chốt Q2 sau nhóm tài nguyên ngoài vì quyết định URL SDK độc lập và chỉ cần một câu giữ hay bỏ cho `v0`.
- Chốt Q3 sau Q2 vì mức nghiêm của thuộc tính thẻ SDK cần cùng một phép phân loại luật factory và luật Portal như Q6.
- Chốt Q8 sau các ngưỡng chính vì biên đúng ngưỡng chỉ cần fixture analyzer cho ba trần dung lượng và số file.
- Chốt Q7 sau cùng vì allowlist và strict chỉ gán được cho từng rule khi mọi mức nghiêm ở các câu trước đã chốt.

## Phần đủ điều kiện ghi thẳng vào ADR ngay sau grill

- Ghi thẳng `entry` là quy ước build của factory dựa trên hướng dẫn should có `index.html` ở thư mục gốc chứ không ghi thành MUST chứng nhận.
- Ghi thẳng việc giữ error cho SDK thiếu hoặc SDK sai thứ tự vì Integration và Getting started đều đặt MUST tải SDK trước mọi mã game.
- Ghi thẳng ngưỡng tĩnh đã khớp văn bản gồm tối đa 8000 file, tổng bundle dưới 250 MiB, từng file dưới 30 MiB, tên file sạch và đường dẫn tương đối trong HTML cùng CSS.
- Ghi việc áp regex tên file lên cả đoạn thư mục là mở rộng thận trọng của factory vì mã analyzer mẫu chỉ kiểm tên file.
- Ghi thẳng định nghĩa chính thức của initial bundle và hai ngưỡng 30 MiB MUST cùng 15 MiB SHOULD.
- Ghi thẳng nhãn MUST ở tầng Portal cho ngôn ngữ trình duyệt, cơ chế lưu tiến trình khác và Page Visibility.
- Ghi thẳng allowlist và strict là quản trị nội bộ của factory chứ không phải miễn trừ Portal.
- Ghi thẳng error không được waive bằng allowlist nhất quán với câu hard limit cho từng file trong FAQ.

## Phần phải ghi là rủi ro chấp nhận tạm thời trong ADR

- Ghi rủi ro tạm thời khi bỏ proxy initial bằng tổng bundle vì readiness tĩnh sẽ không còn tự bắt được ca tải ban đầu quá 30 MiB.
- Ghi rủi ro tạm thời khi giữ error cho thuộc tính thẻ SDK vì Portal có thể chấp nhận một thuộc tính nào đó mà tài liệu chưa cấm trực tiếp.
- Ghi rủi ro tạm thời rằng việc từ chối `v0` có thể chặn nhầm nếu Portal vẫn chấp nhận `v0` cho game mới.
- Ghi rủi ro sai lệch ở đúng ngưỡng đối với tổng bundle 250 MiB và từng file 30 MiB cho tới khi fixture analyzer và Portal phân xử.
- Ghi rủi ro dương tính giả và âm tính giả của quét tĩnh khi allowlist là xác nhận của người thay vì nhật ký runtime.
- Ghi rủi ro duyệt nhầm link kênh nếu mục acknowledge không đối chiếu chủ sở hữu kênh với hồ sơ game.

## Bằng chứng phải thu trước khi chốt cứng những dòng còn tranh

- Thu một biến thể lazy load có tổng trên 30 MiB nhưng tải tới `gameReady()` dưới 15 MiB qua Test Suite trên bản tải lên.
- Thu các biến thể SDK gồm `v0`, dấu slash cuối trên `v1` và từng thuộc tính `async`, `defer`, `module` qua publishing validation.
- Thu một biến thể chỉ có Google Fonts và một biến thể chỉ có link kênh qua Test Suite cùng Portal.
- Thu nhật ký runtime cho eval, Worker, WASM, API ngôn ngữ, cơ chế lưu và tín hiệu tạm dừng trên game mẫu thật.
- Thu fixture đúng ngưỡng cho tổng bundle, file lẻ và số file qua analyzer chính thức.
- Lưu nguyên văn kết quả lỗi đã che thông tin đăng nhập làm bằng chứng riêng ngoài repo và chỉ trích dẫn phần cần cho ADR.

## Kết luận chuẩn bị cho grill

- Người vận hành chốt từng câu hỏi thành giữ, đổi hay bỏ ngay trong lượt grill và đánh dấu dòng nào còn là rủi ro tạm thời.
- ADR sau grill chỉ ghi cứng phần đã có văn bản chính thức hoặc quyết định quản trị nội bộ rõ ràng.
- Mọi dòng thiếu bằng chứng Portal hay Test Suite phải kèm điều kiện mở lại và bằng chứng sẽ thu tiếp thay vì khẳng định khớp chứng nhận.
