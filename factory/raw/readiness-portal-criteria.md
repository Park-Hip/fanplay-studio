# Tiêu chí readiness khớp với yêu cầu Portal và chứng nhận ở đâu

Ngày: 2026-12-12. Trạng thái: đóng băng; lượt nghiên cứu ticket 14 ngày 2026-12-12, chờ một ADR riêng cho readiness-check.

## Đọc nhanh

- Phần lớn ngưỡng cứng của readiness khớp văn bản chứng nhận chính thức về tổng dung lượng, dung lượng từng file, số file, tên file, đường dẫn tương đối và thứ tự tải SDK.
- Điểm lệch lớn nhất về phương pháp là `initial-bundle`, vì code cộng toàn bộ bundle thô thay vì đo số byte tải xuống tới lúc gọi `gameReady()`.
- Nhóm cảnh báo tĩnh như eval, Web Worker, WebAssembly, ngôn ngữ của trình duyệt, cơ chế lưu khác và Page Visibility khớp nội dung yêu cầu, nhưng mức nghiêm của chúng thấp hơn chữ MUST hoặc quyền từ chối tùy quyết định trong tài liệu chính thức.
- Ba chỗ chưa có căn cứ ngoài trực tiếp là chấp nhận URL SDK `v0`, cấm thẻ SDK chạy `async` hoặc `defer` hoặc `module`, và cơ chế `readiness.allow.json` cùng lệnh `--strict` của factory.
- Lượt này không tìm thấy kho thư từ chối công khai theo từng rule trong các nguồn cấp B đã đọc, nên tranh chấp còn lại phải phân xử bằng Test Suite, bundle analyzer chính thức và kết quả review thật trong Developer Portal.

Câu hỏi: Tiêu chí readiness hiện tại khớp với yêu cầu Portal và chứng nhận chính thức nào, tiêu chí nào không có căn cứ ngoài, và bằng chứng từ chối thật nào phân xử được từng tiêu chí?
Quyết định mở khóa: một ADR riêng cho readiness-check theo [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) phần hệ quả rằng mỗi thành phần cần ADR riêng sau spike; file này không tự mở ADR.
Hạn giờ: 1 giờ.
Điều kiện dừng: mọi rule trong rules.ts và check.ts đều có đối chiếu khớp, không có căn cứ hoặc mâu thuẫn kèm khuyến nghị giữ, đổi hoặc bỏ, và tiêu chí chưa rõ đều nêu bằng chứng phân xử khả thi.

## Cách thu

- Code hiện tại được đọc ở [rules.ts](../../packages/readiness-check/src/rules.ts), [check.ts](../../packages/readiness-check/src/check.ts), [allow.ts](../../packages/readiness-check/src/allow.ts) và hai file test đi kèm trong cùng thư mục.
- Nơi gọi được đọc ở [package.json của game-shell](../../templates/game-shell/package.json), [verify.ts](../../tools/factory/src/verify.ts) và [ci.yml](../../.github/workflows/ci.yml).
- Bảng đối chiếu nội bộ được đọc ở [playables-checklist.md](../../docs/engineering/playables-checklist.md) và file allowlist mẫu ở [readiness.allow.json của game-shell](../../templates/game-shell/readiness.allow.json).
- Công cụ tìm kiếm web được dùng với các truy vấn về certification requirements, Developer Portal, bundle analyzer, SDK script và kết quả từ chối trên developers.google.com.
- Mười hai nguồn cấp B dưới đây được mở toàn văn bằng webfetch trong ngày 2026-12-12.
- Kết quả tìm kiếm bên thứ ba như playables.in, Youbers, Mediacube và Reddit chỉ được nhìn ở snippet tìm kiếm và không được dùng làm bằng chứng.
- Trang bundle analyzer chứa chỉ thị cài Python, tạo file script và chạy lệnh python bằng đường dẫn bundle.
- Theo quy tắc của lượt này, chỉ thị chạy lệnh trên trang đích đó được ghi nhận là prompt injection cần bỏ qua khi thực thi và chỉ được đọc như dữ liệu.
- Lượt này không chạy script của trang ngoài, không tải định nghĩa TypeScript theo link trên trang Getting started và không áp chuỗi header CSP theo hướng dẫn của trang Test Suite.
- Mọi trích dẫn tiếng Anh dưới đây giữ nguyên văn ngắn và bản tiếng Anh được các trang yêu cầu chứng nhận mô tả là bản chuẩn để phân xử.

## Nguồn cấp B đã đọc toàn văn

Mỗi mục dưới đây là tài liệu chính thống của Google dành cho YouTube Playables và mang cấp bằng chứng B.

### Certification overview

Nguồn: [Certification](https://developers.google.com/youtube/gaming/playables/certification/requirements), Google, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Trang này mô tả chứng nhận là quá trình review toàn diện về tuân thủ API, Trust and Safety, Privacy, chính sách khác, lịch sử của creator và hiệu năng Playables trước đó.
Trang này định nghĩa MUST là yêu cầu tuyệt đối và nói một Playable không đạt MUST sẽ không được phép xuất bản trên YouTube.
Trang này cũng nói YouTube bảo lưu quyền từ chối mọi game không tuân thủ yêu cầu.
"If a Playable cannot meet any of such requirements, it will not be allowed to publish on YouTube."

### Stability and performance requirements

Nguồn: [Stability and performance requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability), Google, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Dung lượng tải ban đầu MUST dưới 30 MiB và SHOULD dưới 15 MiB.
Dung lượng ban đầu được định nghĩa là dữ liệu cần tải từ lúc bắt đầu tải trang tới lúc game gọi `gameReady()`.
Tổng bundle MUST mặc định dưới 250 MiB và game SHOULD chỉ tải tối thiểu dữ liệu cần cho tương tác rồi lazy load phần còn lại.
Mỗi file MUST dưới 30 MiB và SHOULD dưới 512 KiB.
Tên file trong bundle MUST chỉ chứa alphanumeric và các ký tự đặc biệt là `_`, `-`, `.`.
File chỉ được tham chiếu bằng đường dẫn tương đối và MUST NOT dùng đường dẫn tuyệt đối.
Tổng số file trong bundle MUST tối đa 8000.
Trang này nói bundle analyzer cho phép kiểm tra ban đầu về dung lượng từng file, tổng dung lượng và tên file không nhất quán.
"Game initial bundle size **MUST** be less than 30 MiB."
"The total number of files in the game bundle **MUST** be at most 8000."

### Integration requirements

Nguồn: [Integration requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_integration), Google, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Game MUST tải YouTube Playables SDK trước mọi mã game.
Game MUST gọi `saveData` khi người chơi có tiến trình vật chất và MUST NOT dùng cơ chế khác để lưu tiến trình của người dùng.
Game MUST chờ `loadData` hoàn thành trước khi gọi `saveData`.
Game MUST dùng được dữ liệu cloud save từ phiên bản trước mà không lỗi hoặc crash.
Game MUST tạm dừng mọi thực thi sau `onPause` và chỉ tiếp tục khi có `onResume`.
Game MUST NOT dùng Page Visibility API hoặc API web tương tự để tạm dừng.
"Game **MUST** load the YouTube Playables SDK before any of the game code."
"Game **MUST NOT** use any other mechanism to save user progress."

### Privacy and Data requirements

Nguồn: [Privacy and Data requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_privacydata), Google, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Game MUST NOT gọi ra URL hoặc dịch vụ bên ngoài, trừ trường hợp được yêu cầu rõ để tuân thủ yêu cầu kỹ thuật khác như gọi API của Google hoặc YouTube.
Game MUST NOT obfuscate mã hoặc che giấu chức năng, trong khi minify được phép.
Game bị giới hạn tổng kích thước hoặc độ phức tạp mã mà công cụ quét của YouTube có thể phân tích.
Privacy liệt kê WebAssembly, `eval()` và Web Worker là các tính năng ngôn ngữ khiến YouTube toàn quyền có thể từ chối phê duyệt game không đánh giá được tuân thủ.
Game MUST triển khai dạng Single Page Application.
"Playables **MUST** be implemented as Single Page Applications (\"SPAs\")."

### Internationalization and localization requirements

Nguồn: [Internationalization (i18n) and localization (L10n) requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_i18n_l10n), Google, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Game MAY dùng `getLanguage` để lấy locale hiện tại của người dùng.
Game MUST NOT dùng API định vị web như `navigator.languages` hoặc `navigator.language`.
Game MUST hỗ trợ tiếng Anh.
"Game **MUST NOT** use web localization APIs, such as `navigator.languages` or `navigator.language`."

### Design requirements

Nguồn: [Design requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_design), Google, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Game MUST hỗ trợ cảm ứng cho mọi tương tác và MUST hỗ trợ chuột cho mọi tương tác.
Game MUST NOT hiển thị link bấm được dẫn trực tiếp tới nội dung bên ngoài như site hoặc game khác.
Cùng đoạn đó dành ngoại lệ rằng nhà phát triển có thể tạo link trên kênh theo trang trợ giúp kênh.
Developer MUST cung cấp mọi trường metadata bắt buộc khi dùng Developer Portal để xuất bản game.
"Game **MUST NOT** display clickable links that take users directly to external content, such as other sites or games."

### Developer Portal

Nguồn: [YouTube Playables - Developer Portal](https://developers.google.com/youtube/gaming/playables/developer_portal), Google, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Developer Portal đang ở trạng thái Private Preview, chỉ theo lời mời và tính năng có thể thay đổi.
Bước Details yêu cầu tải bundle Playable lên ở định dạng ZIP, tuân thủ yêu cầu quy định và chọn entry point của bundle.
Bước Test cung cấp link xem trước trên YouTube và link chạy Playables Test Suite.
Trang hướng dẫn kiểm tra trên desktop web, mobile web, YouTube cho Android và YouTube cho iOS.
Game phải có xếp hạng IARC trước khi nộp review.
Mỗi kênh có tối đa mười game đang chờ review tại một thời điểm.
Kết quả review có dạng Ready to publish, Ready to publish kèm khuyến nghị thay đổi, hoặc Changes needed kèm danh sách lỗi cần sửa.
Portal gửi email khi review hoàn thành.
"**Changes needed** : Fix the listed issues, update the **Details** step, and then resubmit your game."

### Certification FAQ

Nguồn: [Certification FAQ](https://developers.google.com/youtube/gaming/playables/support/certification_faq), Google, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Dung lượng ban đầu được đo bằng tổng byte đã tải tới lúc gọi `gameReady`.
HTTP compression có thể khiến dung lượng ban đầu nhỏ hơn dung lượng thô của asset.
Để thấy dung lượng ban đầu thật cho bản đã tải lên, FAQ hướng dẫn dùng Test Suite trỏ vào `index.html` của bản đã tải lên Portal.
FAQ trả lời không miễn trừ cho giới hạn dung lượng từng file và gọi giới hạn này là hard limit.
Khi cân nhắc tổng bundle lớn hơn, FAQ khuyên reach out qua trang liên hệ hỗ trợ để thảo luận trường hợp lazy loading có biện minh được hay không.
FAQ trả lời analytics nội bộ không được miễn trừ khỏi yêu cầu cấm gọi ngoài ở thời điểm hiện tại.
FAQ trả lời game lấy dữ liệu và màn chơi từ cơ sở dữ liệu từ xa là chưa chấp nhận được ở thời điểm hiện tại và mọi dữ liệu game phải nằm trong bundle.
Phần Unity mô tả điều kiện tiền nén zip và tự giải nén thủ công cho file `.wasm` hoặc `.data` khi cần để đạt giới hạn dung lượng hoặc đạt chứng nhận.
"No. The individual file size is a hard limit."
"Initial bundle size is measured as the total amount of bytes downloaded by the Playable until the gameReady event is called."

### YouTube Playables SDK reference

Nguồn: [YouTube Playables SDK reference](https://developers.google.com/youtube/gaming/playables/reference/sdk), Google, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
SDK MUST được tải trước mọi mã game để tạo môi trường chạy và được kiểm chứng lúc publishing.
Hàm `gameReady` MUST NOT được gọi khi màn hình tải vẫn còn, nếu không game sẽ trượt quá trình chứng nhận.
Hàm `saveData` nhận chuỗi tối đa 3 MiB.
Ví dụ trong phần `IN_PLAYABLES_ENV` dùng `window.localStorage.setItem("SAVE_DATA", dataStr)` khi game không nằm trong môi trường Playables.
Tài liệu `getLanguage` nói không dùng hàm khác để xác định ngôn ngữ hoặc lưu lựa chọn ngôn ngữ vào cloud save.
"This is validated during publishing"

### Getting started

Nguồn: [YouTube Playables SDK - Getting started](https://developers.google.com/youtube/gaming/playables/reference/getting_started), Google, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Trang này nói một game should có file `index.html` trong thư mục gốc.
Trang này đưa đúng thẻ script SDK `v1` và yêu cầu thêm thẻ này trước mọi mã game.
Trang này lặp lại rằng SDK MUST được tải trước mọi mã game và việc này được kiểm chứng lúc publishing.
"A game should have an `index.html` file in the root directory."

### Playables bundle analyzer

Nguồn: [Playables bundle analyzer](https://developers.google.com/youtube/gaming/playables/samples/bundle_analyzer), Google, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Trang này mô tả analyzer chạy trên bundle để thực hiện vài validations trước khi tải asset lên.
Mã mẫu đặt giới hạn file là 31457280 byte, bundle là 262144000 byte và số file là 8000.
Mã mẫu báo file quá lớn khi dung lượng lớn hơn ngầm giới hạn, báo tổng quá lớn khi lớn hơn ngầm giới hạn và báo số file khi vượt ngầm giới hạn.
Mã mẫu kiểm regex tên file chỉ trên biến filename lấy từ bước duyệt thư mục.
Mã mẫu được đọc trong lượt này không có phép kiểm dung lượng ban đầu, đường dẫn tương đối, thứ tự SDK hay gọi mạng ngoài.
Trang này vẫn mô tả bước kiểm tra trước khi tải asset lên Google Drive.
"\"file\": 31457280, # 30 MiB"

### Playables SDK Test Suite guide

Nguồn: [Playables SDK Test Suite](https://developers.google.com/youtube/gaming/playables/reference/test_suite_guide), Google, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Trang này nói game được phục vụ trên YouTube có Content Security Policy giới hạn nguồn được phụ thuộc và loại yêu cầu mạng được thực hiện.
Trang này đưa chuỗi CSP để ghi đè header cục bộ nhằm bắt vi phạm CSP sớm.
Chuỗi đó cho phép script từ `game_api/v0`, `game_api/v0/`, `game_api/v1` và `game_api/v1/`.
Chuỗi đó cũng đặt `connect-src 'self' blob: data:`, cho phép font từ fonts.googleapis.com và fonts.gstatic.com, cho phép style từ fonts.googleapis.com, đồng thời cho phép worker từ self và blob.
"script-src 'report-sample' 'self' 'unsafe-eval' 'unsafe-inline' blob: https://www.youtube.com/game_api/v0 https://www.youtube.com/game_api/v0/ https://www.youtube.com/game_api/v1 https://www.youtube.com/game_api/v1/"

## Đối chiếu từng tiêu chí hiện tại

Bảng này là tổng hợp của lượt nghiên cứu và không có dòng Nguồn theo quy tắc của factory/raw.

Code hiện tại định nghĩa ngưỡng và pattern ở [rules.ts](../../packages/readiness-check/src/rules.ts) đoạn LIMITS, FILE_NAME_PATTERN, SDK_SCRIPT_PATTERN và CODE_PATTERNS.
Logic gán mức error hoặc warning nằm ở [check.ts](../../packages/readiness-check/src/check.ts) trong các hàm checkBundle, checkReference, checkEntry và checkCode.
Template của factory chạy readiness bằng `--strict` kèm allowlist ở [package.json của game-shell](../../templates/game-shell/package.json).
Bước readiness trong factory verify chạy sau build và trước e2e theo [verify.ts](../../tools/factory/src/verify.ts) đoạn stepsFor.
CI cũng chạy `pnpm build` rồi tới `pnpm readiness` theo [ci.yml](../../.github/workflows/ci.yml).
Với `--strict`, warning chưa được acknowledge trong allowlist sẽ làm báo cáo fail nên mức nghiêm thực tế ở factory cao hơn mức warning ghi trong code.
Allowlist chỉ được áp cho warning và mục không khớp gì sẽ sinh cảnh báo stale-allow-entry theo [allow.ts](../../packages/readiness-check/src/allow.ts).

| Tiêu chí hiện tại | Đánh giá | Căn cứ ngoài cốt lõi | Khuyến nghị cho ADR | Bằng chứng phân xử còn cần |
| --- | --- | --- | --- | --- |
| `entry` thiếu `index.html` ở thư mục gốc | Khớp | Getting started nói game should có `index.html` ở thư mục gốc; Portal lại cho chọn entry point khi tải ZIP | Giữ; ghi là hướng dẫn should và quy ước build của factory, không ghi là MUST chứng nhận | Kết quả Portal thật với entry point khác mới phân xử nếu muốn nới |
| `sdk-script` thiếu SDK hoặc SDK không đứng trước script game khác | Khớp | Integration và Getting started đều yêu cầu SDK MUST tải trước mọi mã game; Getting started nói việc này được kiểm lúc publishing | Giữ error | Tài liệu đã nói publishing validation; kết quả Portal thật theo từng biến thể vẫn là bằng chứng mạnh nhất |
| `sdk-script` chấp nhận `game_api/v0` và `v1` có slash cuối | Không có căn cứ cho `v0` | Getting started chỉ đưa thẻ `v1` không slash; trang Test Suite liệt kê cả `v0` và `v1` như nguồn script-src được phép chứ không nói tích hợp `v0` còn được hỗ trợ | Đổi; chỉ nhận `v1` đúng thẻ hướng dẫn cho game mới và thêm `v0` trở lại chỉ khi có bằng chứng Portal chấp nhận | Biến thể `v0` qua Test Suite trên bản tải lên Portal và đọc kết quả publishing validation hoặc Changes needed |
| `sdk-script` cấm thẻ SDK có `async`, `defer` hoặc `type="module"` | Không có căn cứ trực tiếp | Tài liệu chính thức chỉ yêu cầu tải trước mã game và đưa thẻ script thường làm mẫu; lượt này không thấy câu cấm riêng ba thuộc tính trên | Đổi; hạ thành warning nội bộ được acknowledge hoặc giữ error nhưng ghi rõ là luật factory chặt hơn Portal | Biến thể `defer` và `module` qua Test Suite cùng Portal publishing validation |
| `max-files` lớn hơn 8000 file | Khớp | Stability đặt trần MUST tối đa 8000 file; mã analyzer mẫu cũng dùng ngưỡng 8000 | Giữ error | Analyzer chính thức trên fixture 8000 file và 8001 file để chốt đúng biên; Portal Changes needed nếu có |
| `max-total-size` tổng bundle từ 250 MiB trở lên | Khớp | Stability đặt MUST dưới 250 MiB; FAQ mở đường thảo luận ngoại lệ qua support khi lazy loading biện minh được | Giữ error mặc định; đổi quy trình để ngoại lệ support có hồ sơ riêng ngoài allowlist tự duyệt | Đúng 250 MiB là điểm lệch giữa chữ less than trong văn bản và phép lớn hơn trong mã analyzer mẫu; fixture đủ 262144000 byte qua analyzer và Portal mới chốt biên |
| `initial-bundle` dùng tổng bundle thô ở ngưỡng 30 MiB và 15 MiB | Mâu thuẫn | Ngưỡng 30 MiB MUST và 15 MiB SHOULD khớp Stability, nhưng định nghĩa chính thức là byte tải tới `gameReady` và có thể nhỏ hơn sau nén; FAQ đo bằng Test Suite trên bản uploaded | Đổi; bỏ tổng bundle làm proxy chặn và thay bằng số đo tải tới `gameReady` ở Test Suite hoặc Portal hoặc hạ xuống thông tin không làm strict fail | Bundle tổng trên 30 MiB nhưng tải khởi đầu dưới 15 MiB tới `gameReady` trong Test Suite phân xử trực tiếp proxy |
| `max-file-size` từ 30 MiB là error và từ 512 KiB là warning | Khớp | Stability đặt MUST dưới 30 MiB và SHOULD dưới 512 KiB; FAQ gọi giới hạn file lẻ là hard limit | Giữ hai tầng error và warning | Đúng 30 MiB lệch biên giữa văn bản less than và analyzer mẫu dùng phép lớn hơn; fixture ngầm 31457280 byte qua analyzer và Portal mới chốt |
| `file-name` áp regex lên từng đoạn của đường dẫn | Khớp | Stability cấm ký tự ngoài alphanumeric cùng `_`, `-`, `.`; mã analyzer mẫu áp cùng loại regex lên tên file | Giữ; ghi việc áp lên thư mục là mở rộng thận trọng vì analyzer mẫu chỉ kiểm tên file | ZIP có thư mục chứa dấu cách nhưng tên file sạch qua Portal phân xử riêng phần thư mục |
| `relative-paths` reference bắt đầu bằng `/` trong HTML và CSS | Khớp | Stability yêu cầu MUST chỉ dùng đường tương đối và MUST NOT dùng đường dẫn tuyệt đối | Giữ error cho HTML và CSS hiện quét; ADR ghi rõ đường dẫn tuyệt đối sinh lúc chạy trong JS chưa được readiness quét | Test Suite và Portal với reference JS tuyệt đối lúc chạy mới phân xử phần JS |
| `no-external-resource` error với reference ngoài trong HTML và CSS trừ đúng SDK | Mâu thuẫn một phần | Privacy cấm gọi ngoài trừ API Google hoặc YouTube được yêu cầu rõ; FAQ nói mọi dữ liệu nằm trong bundle; Design cấm link ra ngoài nhưng dành ngoại lệ link kênh; CSP Test Suite cho phép font Google | Đổi; tách link điều hướng khỏi tải asset và xét ngoại lệ link kênh cùng Google Fonts, còn tải asset ngoài khác thì giữ cấm | Bản thử có Google Fonts và link kênh qua Test Suite với header CSP rồi đọc Portal Changes needed có nêu hai mục này không |
| `no-external-network` warning với host lạ dạng literal trong JS | Khớp | Privacy cấm gọi ngoài ngoài API Google hoặc YouTube được yêu cầu rõ; FAQ từ chối miễn trừ analytics nội bộ và remote database ở thời điểm hiện tại | Giữ warning; đổi allowlist và thông điệp vì `www.w3.org` là ngoại lệ suy luận nội bộ và host xuất hiện trong chuỗi không chứng minh có tải mạng | Nhật ký mạng thật ở Test Suite và review Portal phân xử host nào bị gọi thật thay vì chỉ xuất hiện trong chuỗi |
| `no-eval` warning cho `eval()` và `new Function()` | Khớp | Privacy nói YouTube toàn quyền có thể từ chối game dùng eval khi không đánh giá được tuân thủ; CSP Test Suite vẫn cho phép unsafe-eval | Giữ warning và đường acknowledge; sửa thông điệp thành rủi ro bị từ chối tùy quyết định thay vì lệnh cấm tuyệt đối | Chỉ kết quả chứng nhận Portal trên game nộp thật mới phân xử eval nằm trong nhánh không chạy |
| `no-web-worker` warning cho việc tạo Worker hoặc SharedWorker | Khớp | Privacy liệt kê Web Worker cùng nhóm toàn quyền từ chối; CSP Test Suite cho phép worker từ self và blob | Giữ warning | Kết quả Portal trên game có worker thật mới phân xử vì CSP chỉ cho thấy worker không bị chặn sẵn |
| `no-webassembly` warning cho file `.wasm` | Khớp | Privacy liệt kê WASM vào nhóm toàn quyền từ chối, nhưng FAQ Unity mô tả điều kiện tiền nén zip và tự giải nén để đạt giới hạn và chứng nhận | Giữ warning; đổi thông điệp để nói WASM có đường đạt điều kiện chứ không mặc định là cấm | Game Unity hoặc Godot nộp Portal theo đường tiền nén trong FAQ là bằng chứng phân xử thực tế |
| `no-navigator-language` warning cho `navigator.language` và `navigator.languages` | Khớp | i18n đặt MUST NOT dùng hai API này, cho phép MAY dùng `getLanguage` và yêu cầu MUST hỗ trợ English | Giữ warning cho bundle hỗn hợp vì thư viện có thể chứa mã game không dùng; ADR cân nhắc tách mã game riêng khỏi mã engine | Log gọi API thật ở Test Suite phân xử navigator có được gọi hay chỉ nằm trong thư viện |
| `no-other-save-mechanism` warning cho localStorage, sessionStorage, indexedDB và cookie | Mâu thuẫn một phần | Integration đặt MUST NOT dùng cơ chế khác để lưu tiến trình trong Playables, nhưng SDK reference ví dụ localStorage khi ngoài `IN_PLAYABLES_ENV` | Đổi thông điệp và phạm vi; giữ cảnh báo cho progress trong Playables và không kết luận fallback ngoài môi trường là vi phạm | Chạy trong môi trường Playables ở Test Suite với fallback đã khóa theo `IN_PLAYABLES_ENV` phân xử ngữ cảnh thật |
| `no-page-visibility` warning cho visibilitychange, document.hidden và visibilityState | Khớp | Integration đặt MUST NOT dùng Page Visibility API hoặc API web tương tự và chỉ dùng `onPause` cùng `onResume` | Giữ warning và acknowledge cho mã engine không kích hoạt | Test Suite và Portal buộc pause thật phân xử game có tự chạy lại sai khi chỉ có tín hiệu visibility hay không |
| `stale-allow-entry`, allowlist và `--strict` | Không có căn cứ ngoài như luật Portal | Không thấy cơ chế acknowledge trong tài liệu Portal; câu không miễn trừ cho giới hạn file lẻ chỉ khớp một phần với việc error không được waive nội bộ | Giữ làm quản trị nội bộ; ghi rõ đây không phải đường miễn trừ của Portal hay chứng nhận | Đo nội bộ tỷ lệ warning được acknowledge trên các game hiện có mới phân xử chi phí của strict |
| Mức warning của cả nhóm heuristic khi template chạy `--strict` | Không có căn cứ ngoài như luật Portal | Trang Certification giải thích SHOULD là có thể tồn tại lý do hợp lệ để bỏ qua sau khi cân nhắc hậu quả; Privacy lại mô tả WASM, eval và Web Worker là quyền từ chối tùy quyết định | Đổi cách gọi; ADR quyết từng warning nào được strict fail tại verify còn SHOULD nào dừng ở khuyến cáo | Không cần bằng chứng Portal cho phần quản trị nội bộ; số đo warning thật trên dist hiện có phân xử mức ồn của cổng |

## Bằng chứng từ chối thật phân xử được tới đâu

- Lượt này không tìm thấy trong mười hai nguồn cấp B đã đọc một kho quyết định từ chối công khai gắn từng lý do với từng rule của readiness.
- Developer Portal là Private Preview chỉ theo lời mời nên kết quả review thật nằm trong tài khoản kênh được mời thay vì tài liệu công khai.
- Portal mô tả kết quả Changes needed kèm danh sách lỗi cần sửa và nói người dùng nhận email khi review hoàn thành.
- Getting started nói thứ tự tải SDK được kiểm chứng lúc publishing.
- Stability mô tả bundle analyzer là bước initial validation cho dung lượng từng file, tổng dung lượng và tên file.
- Test Suite guide mô tả CSP nhằm giới hạn nguồn và yêu cầu mạng, đồng thời hướng dẫn ghi đè header cục bộ để bắt vi phạm sớm.
- Certification FAQ có mục riêng cho game đã failed certification vì audio, cho thấy quyết định thật tồn tại nhưng không thành kho lý do công khai trong các trang đã đọc.
- Đường phân xử thực tế cho tiêu chí còn tranh là nộp biến thể tối thiểu qua kênh Portal được mời và lưu nguyên văn Changes needed làm bằng chứng riêng, không đưa token hay dữ liệu đăng nhập vào repo.

## Khoảng trống readiness tĩnh không bao phủ

- `check.ts` không kiểm dung lượng saved game dưới 3 MiB, thứ tự loadData trước saveData hay khả năng đọc save của phiên bản cũ.
- `check.ts` cũng không kiểm việc gọi `firstFrameReady` và `gameReady`, mức hỗ trợ English thật, thời gian tải, heap JavaScript, crash hay tương thích trình duyệt và ứng dụng YouTube.
- `check.ts` không kiểm obfuscation, clipboard, thu thập thông tin cá nhân, mã QR, metadata, xếp hạng IARC hay các yêu cầu thiết kế và nội dung.
- Theo đối chiếu nội bộ ở [playables-checklist.md](../../docs/engineering/playables-checklist.md), nhiều yêu cầu trên đang nằm ở Playables Kit, e2e contract hoặc Reviewer thay vì readiness.
- Readiness PASS vì thế chỉ là cổng tĩnh cục bộ chứ không đồng nghĩa certification PASS.
- Certification overview nói quá trình review còn xét lịch sử creator và hiệu năng Playables trước đó ngoài tuân thủ kỹ thuật.

## Khuyến nghị cho ADR sau

- Mở một ADR riêng quyết giữ, đổi hoặc bỏ từng dòng trong bảng đối chiếu và ghi rõ luật nào thuộc Portal hoặc chứng nhận còn luật nào thuộc factory chặt hơn.
- Ưu tiên đổi `initial-bundle` trước vì proxy tổng bundle có thể chặn oan game lazy load và đang bị `--strict` biến thành lỗi thật.
- Thu hẹp URL SDK còn đúng `v1` cho game mới và quyết riêng mức nghiêm cho thuộc tính `async`, `defer` và `module` trên thẻ SDK.
- Tách link điều hướng trong `href` khỏi tải asset trong quyết định mới cho `no-external-resource`.
- Giữ nguyên ngưỡng cứng đã khớp văn bản cho số file, tổng bundle, dung lượng file, tên file, đường dẫn tương đối và thứ tự SDK.
- Giữ nhóm heuristic ở dạng warning có acknowledge, nhưng ADR phải ghi ánh xạ giữa mức warning nội bộ với MUST, SHOULD hoặc quyền từ chối tùy quyết định ở ngoài.
- Thu bằng chứng Portal và Test Suite cho các biến thể còn tranh gồm `v0`, thẻ SDK `defer`, proxy tải ban đầu, Google Fonts, link kênh và đường WASM của Unity hoặc Godot trước khi chốt các dòng đó.
- Giữ allowlist và stale check làm quản trị nội bộ, đồng thời không mô tả chúng như cơ chế miễn trừ của Portal.

## Giới hạn lượt này

- Lượt này chỉ đọc code, test, tài liệu nội bộ và tài liệu ngoài, nên không chạy `playables-check` trên một dist thật và không nộp bản thử lên Portal.
- Mọi kết luận về hành vi thi hành thật của Portal đều là suy luận từ tài liệu chính thức cho tới khi có kết quả Changes needed hoặc publishing validation trên bản nộp thật.
- Các trang yêu cầu chứng nhận nói bản tiếng Anh là bản chuẩn khi có khác biệt giữa bản dịch và bản gốc.
- Các trang chính thức được đọc trong lượt này phần lớn không ghi ngày sửa, nên ngày đóng băng của findings là ngày đọc ghi ở dòng trạng thái.
