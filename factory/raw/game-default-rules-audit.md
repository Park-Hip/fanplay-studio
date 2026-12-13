# Audit luật mặc định cho code game, đối chiếu chứng nhận Playables

Ngày: 2026-12-12. Trạng thái: đóng băng; lượt nghiên cứu ticket 20 ngày 2026-12-12, chờ ADR về luật mặc định cho code game.

Câu hỏi: Các giới hạn 250 dòng, migrate khi đổi save và ràng buộc asset trong AGENTS.md và template có căn cứ trong chứng nhận Playables không, hay là luật tự đặt đang gây vòng sửa thừa?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) vì ADR-002 đòi mỗi thành phần trên đường MVP có ADR riêng sau spike, kể cả khi giữ nguyên hiện trạng.
Hạn giờ: 2 giờ.
Điều kiện dừng: mọi luật mặc định trong AGENTS.md và template đều có đối chiếu căn cứ ngoài, mức thi hành thật trong repo và bằng chứng vòng sửa đếm được trong archive ba game, kèm đề xuất giữ, đổi hoặc bỏ cho ADR sau.

## Đọc nhanh

- Trần 250 dòng mỗi file không có căn cứ trong chứng nhận Playables, là luật tự đặt để chống God Scene và đã gây ít nhất năm lần chỉnh sửa cục bộ chỉ để né trần trong archive ba game.
- Tăng SAVE_VERSION kèm migrate có căn cứ thật ở mức yêu cầu đọc được save cũ, nhưng cơ chế tăng số và viết hàm migrate là cách làm của repo chứ không phải chữ của chứng nhận, và repo chưa có cổng máy nào bắt được việc quên tăng version.
- Ràng buộc tên file có căn cứ MUST khớp từng ký tự, cấm gọi ngoài và đóng gói sẵn asset có căn cứ MUST, còn định dạng WebP, PNG, OGG, MP3 và bảng nguồn giấy phép trong BRIEF là tự đặt.
- Cấm eval, Web Worker và WebAssembly cứng ở mức eslint error là chặt hơn chứng nhận, vì chứng nhận chỉ nói YouTube có quyền từ chối tùy quyết định nếu không đánh giá được tuân thủ.
- Cấm import động, cấm globalThis và cấm gọi ytgame trực tiếp không có dòng MUST tương ứng, là luật tự đặt nhằm chống lách cấm gọi ngoài và giữ một cửa SDK duy nhất.
- Yêu cầu en là MUST, yêu cầu vi là lựa chọn sản phẩm của factory và không có căn cứ chứng nhận.
- Nội dung 13+ và xóa quyền IP bên thứ ba có căn cứ MUST, nhưng việc ghi nguồn asset trong BRIEF, không nút thoát, chia sẻ, link ngoài và mã QR mới chỉ có Reviewer và người kiểm.

## Cách thu và phạm vi

- Nguồn chữ được đọc ở [AGENTS.md của repo](../../AGENTS.md), [AGENTS.md của game-shell](../../templates/game-shell/AGENTS.md) và hai file [AGENTS.md của color-slide](../../games/color-slide/AGENTS.md) cùng [AGENTS.md của tap-dot](../../games/tap-dot/AGENTS.md).
- Mức thi hành được đọc ở [eslint.config.js](../../eslint.config.js), [rules.ts của readiness-check](../../packages/readiness-check/src/rules.ts), [check.ts của readiness-check](../../packages/readiness-check/src/check.ts), [save.ts của playables-kit](../../packages/playables-kit/src/save.ts) và các file test đi kèm trong cùng thư mục.
- Luồng cổng được đọc ở [verify.ts](../../tools/factory/src/verify.ts), [package.json của game-shell](../../templates/game-shell/package.json) và [ci.yml](../../.github/workflows/ci.yml).
- Bảng đối chiếu nội bộ được đọc ở [playables-checklist.md](../../docs/engineering/playables-checklist.md).
- Bằng chứng vòng sửa được đếm trong [analysis.md của archive v0.2](../archive/versions/v0.2/analysis.md), [chat.md của archive v0.3](../archive/versions/v0.3/logs/chat.md) và [report-paper-kite.md của archive v0.3](../archive/versions/v0.3/report-paper-kite.md).
- Ba game trong archive là color-slide và tap-dot đang nằm trong games, cộng paper-kite của v0.3 chỉ còn log và báo cáo vì game này đã bị gỡ khỏi games.
- Công cụ TinyFish được gọi bằng skill tinyfish-websearch trước, rồi search bằng bốn truy vấn có lọc developers.google.com, rồi fetch toàn văn tám trang chứng nhận chính thống.
- Chỉ nguồn được fetch toàn văn mới tính bằng chứng cấp B, còn snippet tìm kiếm chỉ dùng để chọn trang và không dùng làm bằng chứng.
- Lượt này không sửa file nào khác ngoài file findings này, không chạy docs-check và không tốn phí agent thật.

## Nguồn cấp B đã đọc toàn văn

Mỗi mục dưới đây là tài liệu chính thống của Google dành cho YouTube Playables và mang cấp bằng chứng B.

### Stability and performance requirements

Nguồn: [Stability and performance requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability), Google, cấp bằng chứng B.
Đọc bởi: agent, toàn văn bằng TinyFish fetch_content.
Trang này đặt giới hạn tổng bundle, dung lượng từng file, số file, tên file, đường dẫn tương đối và dung lượng save.
Trang này không đặt giới hạn số dòng code cho bất kỳ file nào.
"Game MUST only use relative paths when referring to other files in the game bundle."
"Files in the game bundle MUST only contain alphanumeric and a few special characters: `_`, `-`, `.`."
"The total number of files in the game bundle MUST be at most 8000."

### Integration requirements

Nguồn: [Integration requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_integration), Google, cấp bằng chứng B.
Đọc bởi: agent, toàn văn bằng TinyFish fetch_content.
Trang này bắt buộc gọi saveData khi người chơi đạt tiến triển vật chất và cấm mọi cơ chế lưu tiến trình khác.
Trang này bắt buộc đọc được cloud save từ phiên bản cũ mà không lỗi hoặc crash, và chỉ SHOULD duy trì tiến trình qua các phiên bản.
Trang này bắt buộc tạm dừng và chạy lại bằng onPause và onResume của SDK và cấm Page Visibility API.
"Game MUST be able to use cloud save data from previous versions of the game without errors or crashes."
"Game MUST NOT use the web Page Visibility API or similar web APIs and MUST only use Playables SDK `onPause` and `onResume`."

### Privacy requirements

Nguồn: [Privacy requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_privacydata), Google, cấp bằng chứng B.
Đọc bởi: agent, toàn văn bằng TinyFish fetch_content.
Trang này cấm gọi ra ngoài tới mọi URL và dịch vụ, trừ API bắt buộc để tuân thủ yêu cầu kỹ thuật khác.
Trang này cấm tìm cách lách việc chặn gọi ngoài.
Trang này cho phép minify gồm bỏ khoảng trắng, dấu xuống dòng, comment, rút ngắn tên biến và gộp file.
Trang này nói code sẽ bị giới hạn ở tổng dung lượng hoặc độ phức tạp mà công cụ của YouTube quét và phân tích được, nhưng không đưa con số dòng.
Trang này nói YouTube có quyền một mình từ chối duyệt game dùng WebAssembly, eval hoặc Web worker nếu không đánh giá được tuân thủ.
"Game MUST NOT make external calls to any URLs or services."
"Games will be restricted to a total size or complexity of code that YouTube's tooling can scan and analyze."
"YouTube may decline to approve games it cannot evaluate for compliance due to use of language features such as WebAssembly, eval(), Web workers."

### Internationalization requirements

Nguồn: [Internationalization requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_i18n_l10n), Google, cấp bằng chứng B.
Đọc bởi: agent, toàn văn bằng TinyFish fetch_content.
Trang này bắt buộc hỗ trợ tiếng Anh và cấm navigator.language cùng navigator.languages.
Trang này không bắt buộc ngôn ngữ thứ hai nào.
"Game MUST support the English language."
"Game MUST NOT use web localization APIs, such as `navigator.languages` or `navigator.language`."

### Design requirements

Nguồn: [Design requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_design), Google, cấp bằng chứng B.
Đọc bởi: agent, toàn văn bằng TinyFish fetch_content.
Trang này bắt buộc chơi được ở mọi tỉ lệ khung hình, hỗ trợ chạm và chuột cho mọi thao tác và không khóa xoay màn hình.
Trang này cấm nút chia sẻ trong game, link ra ngoài, nút thoát và nút tắt tiếng tổng riêng là SHOULD NOT.
"Game MUST support touch input for all interactions."
"Game MUST support mouse input for all interactions."
"Game MUST NOT display in-game sharing prompts."

### Trust and Safety requirements

Nguồn: [Trust and Safety requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_trustsafety), Google, cấp bằng chứng B.
Đọc bởi: agent, toàn văn bằng TinyFish fetch_content.
Trang này bắt buộc nội dung phù hợp khán giả từ 13 tuổi và không nhắm riêng trẻ em.
Trang này bắt buộc xử lý sạch quyền sở hữu trí tuệ, nhãn hiệu, nhạc và quyền nhân thân của bên thứ ba.
"Playables content MUST be suitable for the general audience (Age 13+)."
"Playables uploaded by content owners MUST have fully cleared third-party intellectual property rights."

### Certification FAQ

Nguồn: [Certification FAQ](https://developers.google.com/youtube/gaming/playables/support/certification_faq), Google, cấp bằng chứng B.
Đọc bởi: agent, toàn văn bằng TinyFish fetch_content.
Trang này xác nhận không gọi ngoài kể cả analytics nội bộ và mọi dữ liệu game phải nằm trong bundle.
Trang này nói giới hạn dung lượng từng file là giới hạn cứng không có ngoại lệ.
"Can my internal analytics be excluded from the external call requirements? No."
"Today, all game data must be included as part of the game bundle."

### Certification overview

Nguồn: [Certification overview](https://developers.google.com/youtube/gaming/playables/certification/requirements), Google, cấp bằng chứng B.
Đọc bởi: agent, toàn văn bằng TinyFish fetch_content.
Trang này định nghĩa MUST là yêu cầu tuyệt đối và game không đạt MUST sẽ không được phép xuất bản.
Trang này cho YouTube bảo lưu quyền từ chối game không tuân thủ chính sách.
"If a Playable cannot meet any of such requirements, it will not be allowed to publish on YouTube."

## Danh sách luật mặc định và mức thi hành thật

- Trần 250 dòng code mỗi file, bỏ dòng trống và comment, miễn games/*/src/data/** nằm ở [AGENTS.md của repo](../../AGENTS.md) và [AGENTS.md của game-shell](../../templates/game-shell/AGENTS.md).
- Trần này có cổng máy thật ở eslint mức error trong [eslint.config.js](../../eslint.config.js) và chạy trong cả verify lẫn CI qua pnpm lint --max-warnings 0.
- Trần này không có trong readiness rules và pr-policy không kiểm số dòng, nên cổng duy nhất là lint trong required check check.
- Mọi gọi SDK qua kit trong src/kit.ts và cấm ytgame, localStorage, sessionStorage, indexedDB, navigator.language, Page Visibility API và lách qua window, self, globalThis là luật code game trong [AGENTS.md của repo](../../AGENTS.md).
- Nhóm cấm này có cổng máy thật ở eslint mức error gồm no-restricted-globals, no-restricted-properties và no-restricted-syntax.
- Nhóm cấm này có cổng máy thứ hai ở readiness mức warning cho mã đã build gồm no-other-save-mechanism, no-navigator-language và no-page-visibility.
- Readiness chạy --strict trong package của game-shell nên warning chưa được allowlist sẽ làm bước readiness thất bại.
- File readiness.allow.json của từng game bị pr-policy khóa không cho sửa, nên không tự nới cảnh báo được.
- Cấm fetch, XMLHttpRequest, WebSocket và EventSource có cổng máy thật kép gồm eslint error trên mã nguồn và readiness no-external-network mức warning trên mã đã build.
- Cấm gọi ngoài còn có cổng ở readiness no-external-resource mức error cho tham chiếu tuyệt đối ngoài bundle trong HTML và CSS.
- Cấm gọi ngoài còn được contract e2e chặn và báo lỗi mọi request ra ngoài theo [playables-checklist.md](../../docs/engineering/playables-checklist.md).
- Cấm eval và new Function có cổng máy thật kép gồm eslint error và readiness no-eval mức warning.
- Cấm Web Worker và SharedWorker có cổng máy thật kép gồm eslint error và readiness no-web-worker mức warning.
- Cấm WebAssembly có cổng máy thật ở eslint cấm định danh WebAssembly và readiness no-webassembly mức warning chỉ khi file .wasm xuất hiện trong bundle.
- Cấm import động có cổng máy thật duy nhất ở eslint cấm ImportExpression.
- Cấm gọi mạng cài trong thư mục dữ liệu vẫn bị chặn trong khi trần 250 dòng được miễn, đúng như test trong [eslint-rules.test.ts](../../tools/factory/src/eslint-rules.test.ts).
- Tên file chỉ A-Z a-z 0-9 _ . - có cổng máy thật ở readiness file-name mức error và không lọt được qua allowlist vì chỉ là cảnh báo mới được chấp nhận.
- Giới hạn dung lượng từng file dưới 30 MiB là error và dưới 512 KiB là SHOULD ở readiness, khớp certification.
- Tăng SAVE_VERSION kèm migrate khi đổi cấu trúc SaveData đã có nằm ở [AGENTS.md của repo](../../AGENTS.md), [kit.ts của game-shell](../../templates/game-shell/src/kit.ts) và hai game hiện tại.
- Luật tăng version không có cổng máy nào phát hiện việc đổi hình dạng SaveData mà quên tăng số.
- Kit chỉ hành xử mềm khi quên migrate, gồm ghi cảnh báo rồi quay về dữ liệu khởi tạo, tức mất tiến trình chứ không làm verify đỏ.
- Contract dùng chung chỉ kiểm lưu và khôi phục ở phiên bản hiện tại qua registerSaveRoundTrip, còn kiểm migrate v1 chỉ tồn tại khi từng game tự viết test riêng như color-slide và tap-dot đã làm.
- Chỉ lưu khi có tiến triển, không lưu lúc mới mở và không lưu mỗi frame có cổng một phần ở contract không lưu trước khi người chơi đạt tiến triển.
- Kit cấm ghi trước khi load xong ở mức lỗi máy, nhưng không cấm lưu mỗi frame.
- Chơi được bằng chạm, kéo và chuột ở phone-portrait, desktop-landscape và square có cổng máy thật ở verify mặc định chạy đủ ba khung cộng monkey test có seed.
- Monkey test và contract còn là cổng máy cho lỗi console và bất biến do game tự khai báo.
- Đủ en và vi, tiếng Việt đủ dấu, không tràn chữ hay chồng chữ ở cả ba khung chưa có cổng máy đầy đủ.
- Kit bắt có en làm ngôn ngữ dự phòng và contract kiểm ngôn ngữ dự phòng, nhưng độ đầy đủ của bản vi và việc tràn chữ vẫn do ảnh chụp và Reviewer kiểm bằng mắt.
- Nội dung 13+, không IP bên thứ ba và asset của creator phải ghi nguồn giấy phép trong BRIEF.md chỉ có Reviewer và người kiểm, không có cổng máy.
- Không nút thoát, nút chia sẻ, link ngoài hay mã QR chỉ có Reviewer dựa trên ảnh chụp.
- Tài liệu readiness tự nhận các mục hiệu năng, thông tin cá nhân và giao diện là chưa tự động hoặc do Reviewer kiểm.

## Bằng chứng vòng sửa trong archive ba game

- Archive v0.2 ghi trần 250 đã sát ngay ở color-slide với play-scene.ts 227 dòng và hud.ts 198 dòng, và đề xuất ban đầu là miễn dữ liệu tĩnh cộng nới trần lên 300 đến 350 dòng.
- Quyết định cuối của v0.2 và ADR-009 được archive trích lại là giữ trần 250 và chỉ miễn src/data/**.
- Trong chat v0.3 đếm được 11 lần xuất hiện của chuỗi 250.
- Trong số đó có ít nhất bốn lần chỉnh sửa trực tiếp vì trần trên paper-kite gồm vượt một dòng phải thu gọn helper thừa, file phình quá 250 phải gộp geometry vào một getter metrics, chuyển helper lưu save ra khỏi scene và xác nhận đúng 250 dòng mới qua lint.
- Trên tap-dot của v0.3 có một lần gom logic điểm vào src/progress.ts để scene không vượt trần 250 dòng.
- Trên color-slide của v0.2 có một lần tạo module tiến triển nhỏ để giữ play-scene.ts dưới trần 250 dòng.
- Tổng cộng archive ghi nhận ít nhất sáu lần né trần 250 trên ba game, chưa tính lần đọc file bằng sed không liên quan.
- Hiện tại file dài nhất trong hai game đang còn là play-scene.ts của color-slide với 238 dòng code theo cách đếm bỏ trống và comment, tức vẫn sát trần 250.
- Đếm archive không tìm thấy lần nào tên file asset bị phá vỡ vì ký tự lạ.
- Đếm archive không tìm thấy vòng sửa nào riêng cho việc cấm fetch, eval, Worker hay WebAssembly ngoài các lần tra cứu và chạy lint thông thường.
- Bằng chứng migrate cho thấy cả tap-dot và color-slide đều đã tăng từ SAVE_VERSION 1 lên 2 kèm migrate v1 và test khôi phục.
- Archive v0.2 ghi sự cố ảnh cuối test rơi vào save v1 đã migrate thành 0/3 nên trông như mất tiến trình dù test PASS, và Builder phải đảo thứ tự kiểm tra để ảnh cuối là trạng thái thật.
- Đó là một vòng sửa bằng chứng do migrate gây ra, nhưng nguyên nhân là ảnh chụp cuối test gây hiểu nhầm chứ không phải luật migrate sai.
- Không có dữ liệu đếm được trong archive về số vòng sửa do luật asset gây ra, vì cả ba game đều dùng asset tự vẽ hoặc không dùng asset ngoài và chưa có game creator thật nào đi qua vòng này.
- Không có dữ liệu đếm được trong archive về việc Reviewer bắt quên tăng SAVE_VERSION, vì hai lần đổi save đã thấy đều đã tăng version ngay trong cùng thay đổi.

## Bảng đối chiếu từng luật

| Luật | Căn cứ ngoài | Thi hành trong repo | Vòng sửa trong archive | Đề xuất cho ADR sau |
| --- | --- | --- | --- | --- |
| Trần 250 dòng mỗi file, miễn src/data/** | Không có căn cứ về số dòng, certification chỉ giới hạn dung lượng và độ phức tạp quét được và còn cho phép minify gộp file | Cổng máy thật ở eslint error, chạy trong verify và required check check, không có trong readiness hay pr-policy | Ít nhất sáu lần né trần trên ba game, file hiện dài nhất 238 dòng vẫn sát trần | Giữ như luật chất lượng tự đặt thì phải ghi rõ nguồn là ADR-009 chứ không ghi là yêu cầu chứng nhận, hoặc đổi sang cảnh báo, hoặc nới lên 300 đến 350 và miễn i18n như đề xuất cũ của v0.2 |
| Mọi gọi SDK qua kit, cấm ytgame trực tiếp | Không có MUST bắt dùng wrapper, certification chỉ bắt gọi đúng hàm SDK | Cổng máy thật ở eslint cấm định danh ytgame và cấm lách qua window, self, globalThis | Không có vòng sửa đếm được | Giữ, vì đây là cửa duy nhất thi hành thứ tự vòng đời và một mối gọi SDK cho mọi game |
| Cấm localStorage, sessionStorage, indexedDB làm nơi lưu tiến trình | Khớp MUST chỉ lưu tiến trình qua saveData và loadData | Cổng máy thật ở eslint và readiness no-other-save-mechanism mức warning | Không có vòng sửa đếm được | Giữ nguyên |
| Cấm navigator.language và navigator.languages | Khớp MUST NOT dùng web localization API | Cổng máy thật ở eslint và readiness no-navigator-language mức warning | Không có vòng sửa đếm được | Giữ nguyên |
| Cấm Page Visibility API để tạm dừng, bắt buộc onPause và onResume | Khớp MUST trong integration | Cổng máy thật ở eslint, readiness no-page-visibility mức warning và contract e2e | Không có vòng sửa đếm được | Giữ nguyên |
| Cấm fetch, XMLHttpRequest, WebSocket, EventSource và mọi gọi ngoài | Khớp MUST NOT external calls và FAQ cấm cả analytics | Cổng máy thật kép ở eslint, readiness no-external-resource mức error cho HTML và CSS, readiness no-external-network mức warning cho host lạ trong JS và contract chặn request ngoài | Không có vòng sửa riêng đếm được | Giữ nguyên, nên ghi rõ ngoại lệ duy nhất là API của Google và YouTube để khỏi hiểu là cấm cả fetch tới tài nguyên đóng gói |
| Cấm eval và new Function | Certification chỉ nói có thể từ chối nếu dùng eval làm mất khả năng đánh giá, new Function không được nêu tên | Cổng máy thật kép ở eslint error và readiness no-eval mức warning | Không có vòng sửa đếm được | Giữ ở eslint nhưng sửa chữ trong AGENTS.md thành có thể bị từ chối chứ không nói certification cấm tuyệt đối |
| Cấm Web Worker và SharedWorker | Certification chỉ nói có thể từ chối nếu dùng Web worker làm mất khả năng đánh giá | Cổng máy thật kép ở eslint error và readiness no-web-worker mức warning | Không có vòng sửa đếm được | Giữ như trên, đổi cách ghi căn cứ |
| Cấm WebAssembly | Certification chỉ nói có thể từ chối nếu dùng WASM làm mất khả năng đánh giá | Cổng máy ở eslint cấm định danh và readiness no-webassembly mức warning khi có file .wasm | Không có vòng sửa đếm được, Unity dùng WASM là trường hợp certification FAQ vẫn mô tả nên cấm cứng có thể chặn đường Unity sau này | Giữ cho đường Phaser hiện tại nhưng ADR nên chốt ngoại lệ cho engine xuất WASM nếu factory mở đường đó |
| Cấm import động | Không tìm thấy dòng MUST hay SHOULD nào cấm import động trong tám trang toàn văn đã đọc | Cổng máy thật duy nhất ở eslint cấm ImportExpression | Không có vòng sửa đếm được | Giữ nếu muốn bundle dự đoán được, nhưng phải ghi là luật tự đặt, hoặc hạ xuống cảnh báo |
| Cấm globalThis và lách qua window, self | Không có MUST trực tiếp, chỉ có MUST NOT lách việc chặn gọi ngoài | Cổng máy thật ở eslint no-restricted-syntax và no-restricted-properties | Không có vòng sửa đếm được | Giữ, căn cứ ghi là chống lách cấm gọi ngoài |
| Tên file chỉ A-Z a-z 0-9 _ . - | Khớp MUST từng ký tự trong stability | Cổng máy thật ở readiness file-name mức error, không allowlist được | Không có lần phá vỡ nào trong archive | Giữ nguyên |
| Mọi asset đóng gói sẵn, không tải từ mạng | Khớp MUST và FAQ nói mọi dữ liệu nằm trong bundle | Cổng máy thật qua cấm gọi ngoài ở eslint, readiness và contract | Không có vòng sửa đếm được | Giữ nguyên |
| Mỗi file nên dưới 512 KiB, ảnh WebP hoặc PNG, âm thanh OGG hoặc MP3 ngắn | Ngưỡng 512 KiB là SHOULD trong certification, còn lựa chọn định dạng không có căn cứ | Ngưỡng dung lượng có readiness cảnh báo và allowlist có lý do, còn định dạng không có cổng máy | Không có vòng sửa đếm được | Giữ ngưỡng như SHOULD, chuyển định dạng thành khuyến nghị rõ ràng là tự đặt |
| Tăng SAVE_VERSION và viết migrate khi đổi cấu trúc SaveData | Khớp MUST đọc được save cũ không lỗi hoặc crash và SHOULD giữ tiến trình, còn cơ chế tăng số là cách làm của repo | Không có cổng máy phát hiện quên tăng version, kit chỉ cảnh báo rồi đặt lại dữ liệu khởi tạo, contract chỉ kiểm vòng tròn phiên bản hiện tại | Hai game đã tăng 1 lên 2 đúng luật, một vòng sửa ảnh bằng chứng do save đã migrate gây hiểu nhầm | Giữ chữ luật nhưng bổ sung cổng máy, ví dụ contract bắt buộc có test migrate từ mọi version đã phát hành khi version lớn hơn một, và cân nhắc biến việc thiếu migrate thành lỗi thay vì đặt lại im lặng |
| Chỉ lưu khi có tiến triển, không lưu lúc mở game và không lưu mỗi frame | Khớp MUST lưu khi có tiến triển vật chất, còn cấm lưu mỗi frame là tự đặt để giảm ghi thừa | Cổng máy một phần ở contract không lưu trước tiến triển và kit cấm lưu trước load, không có cổng cấm lưu mỗi frame | Không có vòng sửa đếm được | Giữ, ghi rõ phần cấm lưu mỗi frame là tự đặt |
| Chơi được bằng chạm, kéo, chuột ở ba khung phone-portrait, desktop-landscape, square | Khớp MUST chạm và chuột mọi thao tác và mọi tỉ lệ khung hình, ba khung tên riêng là cách thi hành của repo | Cổng máy thật ở verify mặc định và monkey test có seed | Không có vòng sửa riêng cho luật này ngoài các vòng nhìn ảnh ba khung thông thường | Giữ nguyên |
| Đủ en và vi, tiếng Việt đủ dấu, không tràn hay chồng chữ | En là MUST, vi và độ đầy đủ dấu không có căn cứ certification | Cổng máy một phần cho en và ngôn ngữ dự phòng, phần tràn chữ do Reviewer nhìn ảnh | Không có số đếm vòng sửa riêng trong archive | Giữ vi như yêu cầu sản phẩm của studio, ghi rõ là tự đặt |
| Nội dung 13+, không IP bên thứ ba | Khớp MUST trong trust and safety | Không có cổng máy, Reviewer và Producer kiểm | Không có vòng sửa đếm được | Giữ nguyên, cân nhắc checklist máy cho từ khóa và nhãn tuổi trong BRIEF |
| Asset và giọng, hình, nhạc của creator phải ghi nguồn và giấy phép trong BRIEF.md | Nguyên tắc xử lý sạch quyền là MUST, định dạng bảng trong BRIEF là tự đặt | Không có cổng máy, pr-policy và verify không đọc bảng Assets | Chưa có dữ liệu vì ba game archive đều không có creator thật | Giữ, nên bổ sung cổng máy tối thiểu là BRIEF thiếu bảng Assets hoặc ô giấy phép trống thì verify đỏ |
| Không nút thoát, chia sẻ, link ngoài và mã QR | Khớp MUST cho nút chia sẻ, link ngoài, nút thoát và QR trong design và privacy | Không có cổng máy đầy đủ, Reviewer dựa trên ảnh chụp | Không có vòng sửa đếm được | Giữ, cân nhắc contract quét DOM tìm thẻ a ngoài và nút có nhãn thoát |

## Kết luận cho ADR sau

- Nhóm có căn cứ ngoài và cổng máy thật gồm tên file, cấm gọi ngoài, cấm lưu bằng cơ chế khác, cấm navigator.language, cấm Page Visibility, tạm dừng bằng onPause và onResume, chạm và chuột ba khung, hỗ trợ en, nội dung 13+ và quyền IP nên giữ nguyên.
- Nhóm có căn cứ ngoài một phần nhưng repo đang làm cứng hơn chữ gồm eval, Web Worker, WebAssembly và migrate nên giữ hành vi nhưng sửa cách ghi căn cứ và bổ sung cổng cho migrate.
- Nhóm tự đặt thuần gồm trần 250 dòng, cấm import động, bắt buộc vi, cấm lưu mỗi frame và định dạng asset nên ADR sau phải tự biện minh bằng lợi ích đo được hoặc hạ xuống khuyến nghị.
- Bằng chứng vòng sửa thừa rõ nhất chỉ nằm ở trần 250 dòng với ít nhất sáu lần né trần trên ba game và con số 238 trên 250 ở file dài nhất hiện tại.
- Bằng chứng vòng sửa cho migrate chỉ có một lần ảnh cuối test gây hiểu nhầm, không đủ căn cứ để bỏ luật này vì nó gánh một MUST thật.
- Ba lỗ hổng thi hành đáng đóng trước là không cổng máy nào bắt quên tăng SAVE_VERSION, không cổng máy nào bắt thiếu bảng giấy phép asset trong BRIEF và không cổng máy nào bắt thiếu bản vi.
