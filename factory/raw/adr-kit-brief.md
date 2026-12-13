# Brief chuẩn bị ADR cho playables-kit

Ngày: 2026-12-12. Trạng thái: hồ sơ chuẩn bị cho lượt grill, chưa chốt quyết định và chưa mở ADR.

Câu hỏi: Playables-kit giữ lõi API nào cho MVP gồm vòng đời, lưu, pause, âm thanh, ngôn ngữ và sendScore, đóng băng hay xóa các bề mặt không ai dùng gồm ads, openVideo, openPlayable và nhiều getter, sửa flush khi pause, hằng mềm 500 KiB, fallback ngôn ngữ, hợp đồng sendScore, phép đo dung lượng save và ranh giới trách nhiệm với bridge cùng scene của game-shell ra sao?
Quyết định mở khóa: một ADR riêng cho playables-kit theo [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) phần hệ quả rằng mỗi thành phần cần ADR riêng sau spike; brief này chỉ chuẩn bị hồ sơ để grill và không tự chốt thay người vận hành.
Hạn giờ: 2 giờ.
Điều kiện dừng: người vận hành chốt từng câu hỏi dưới đây thành giữ, đóng băng, deprecate hay xóa kèm hợp đồng đúng cho pause, ngôn ngữ, điểm số và dung lượng, và không còn bảo đảm xuyên tầng nào được ghi là trách nhiệm của kit khi thiếu bằng chứng runtime phân xử.

## Đọc nhanh

- Phần lõi vòng đời, lưu có envelope và migrate, pause, âm thanh và ngôn ngữ đã dùng ở cả ba nơi tiêu thụ và phủ đúng các MUST liên quan đã thu.
- Phần thừa lớn nhất cho MVP là ads, openVideo, openPlayable và nhiều getter có 0 file gọi trong 33 file src của hai game cũ và game-shell.
- Phần thiếu quan trọng nằm ở bảo đảm xuyên tầng như serialize giá trị hiện tại khi pause, gửi điểm khớp best trong save và dừng thật game loop chứ không nằm ở số lượng API.
- Ba điểm đo lường và ngôn ngữ còn thiếu căn cứ trực tiếp gồm hằng mềm 500 KiB, phép đo length nhân hai và fallback về phần tử đầu thay vì en.
- Brief này không chốt thay người vận hành, không tạo ADR và không đề xuất sửa code trong lượt grill.

## Căn cứ đã đọc

- Findings đóng băng ở [playables-kit-audit.md](playables-kit-audit.md) là căn cứ chứa bằng chứng ngoài cấp B đã đọc toàn văn cho brief này.
- Ticket gốc được đọc ở [35-adr-playables-kit.md](../../.scratch/fanplay-factory-mvp/issues/35-adr-playables-kit.md).
- Code kit được đọc ở [kit.ts](../../packages/playables-kit/src/kit.ts), [host.ts](../../packages/playables-kit/src/host.ts), [local-host.ts](../../packages/playables-kit/src/local-host.ts), [save.ts](../../packages/playables-kit/src/save.ts), [language.ts](../../packages/playables-kit/src/language.ts), [errors.ts](../../packages/playables-kit/src/errors.ts), [test-hooks.ts](../../packages/playables-kit/src/test-hooks.ts), [index.ts](../../packages/playables-kit/src/index.ts) và [ytgame.d.ts](../../packages/playables-kit/types/ytgame.d.ts).
- Tầng vỏ được đọc ở [playables-bridge.ts của game-shell](../../templates/game-shell/src/playables-bridge.ts), [boot-scene.ts của game-shell](../../templates/game-shell/src/scenes/boot-scene.ts), [play-scene.ts của game-shell](../../templates/game-shell/src/scenes/play-scene.ts), [kit.ts của game-shell](../../templates/game-shell/src/kit.ts) và [index.html của game-shell](../../templates/game-shell/index.html).
- Mẫu tiêu thụ điểm số được đọc ở [play-scene.ts của tap-dot](../../games/tap-dot/src/scenes/play-scene.ts).
- Test kit được đọc ở [kit.test.ts](../../packages/playables-kit/src/kit.test.ts), [save.test.ts](../../packages/playables-kit/src/save.test.ts) và [language.test.ts](../../packages/playables-kit/src/language.test.ts).
- Mức dùng thật được đếm lại bằng script rà toàn văn 33 file TypeScript trong games/color-slide/src gồm 15 file, games/tap-dot/src gồm 11 file và templates/game-shell/src gồm 7 file theo mẫu gọi cụ thể như kit.save.load() chứ không đếm từ đơn lẻ.
- Nguồn SDK reference chính thức được đọc toàn văn qua findings ở [YouTube Playables SDK reference](https://developers.google.com/youtube/gaming/playables/reference/sdk).
- Nguồn Getting started chính thức được đọc toàn văn qua findings ở [YouTube Playables SDK Getting started](https://developers.google.com/youtube/gaming/playables/reference/getting_started).
- Nguồn Certification overview chính thức được đọc toàn văn qua findings ở [Certification](https://developers.google.com/youtube/gaming/playables/certification/requirements).
- Nguồn Integration requirements chính thức được đọc toàn văn qua findings ở [Integration requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_integration).

## Q1 - Lõi API nào được giữ cho MVP gồm vòng đời, lưu, pause, âm thanh, ngôn ngữ và sendScore?

- Hiện trạng: giao diện PlayablesKit khai báo lifecycle, pause, audio, save, language, sendScore, health, ads, openVideo, openPlayable và dispose trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 26 đến dòng 68.
- Hiện trạng: lifecycle.firstFrameReady() chỉ chạy khi đang booting và lifecycle.gameReady() tự gọi firstFrameReady() trước nếu đang booting trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 152 đến dòng 165.
- Hiện trạng: pause.onPause() và pause.onResume() là đa ký listener có hủy đăng ký trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 167 đến dòng 173.
- Hiện trạng: audio.subscribe() gọi ngay với trạng thái hiện tại rồi mới đăng ký listener trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 178 đến dòng 181.
- Hiện trạng: save.load() chặn ghi trước khi tải xong bằng SAVE_BEFORE_LOAD và giữ envelope version kèm migrate trong [save.ts](../../packages/playables-kit/src/save.ts) dòng 69 đến dòng 88 và dòng 122 đến dòng 127.
- Hiện trạng: language() chỉ đọc host.system.getLanguage() rồi resolve trong bộ nhớ trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 184 đến dòng 191.
- Hiện trạng: sendScore(value) chỉ kiểm số nguyên an toàn rồi chuyển thẳng xuống host trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 192 đến dòng 199.
- Hiện trạng: health.logError() chuyển thẳng xuống host còn KitError chuẩn hóa mọi lỗi SDK thành một đường bắt lỗi duy nhất trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 210 đến dòng 213 và [errors.ts](../../packages/playables-kit/src/errors.ts) dòng 38 đến dòng 45.
- Hiện trạng: findPlayablesSdk() là điểm kiểm tra IN_PLAYABLES_ENV duy nhất trong [host.ts](../../packages/playables-kit/src/host.ts) dòng 74 đến dòng 77.
- Số file gọi đếm được: lifecycle.firstFrameReady(), lifecycle.gameReady(), save.load(), language(), pause.onPause(), pause.onResume() và audio.subscribe() đều dùng ở 3 file trong 33 file src.
- Số file gọi đếm được: save.save() dùng ở 3 file với 5 lần gọi gồm color-slide gọi 2 lần, tap-dot gọi 2 lần và game-shell gọi 1 lần.
- Số file gọi đếm được: sendScore() dùng ở 1 file duy nhất là tap-dot và health.logError() dùng ở 5 file với 5 lần gọi trên các đường catch.
- Số file gọi đếm được: createPlayablesKit, findPlayablesSdk và createLocalHost đều dùng ở 3 file wrapper còn publishDebugState qua subpath test-hooks dùng ở 3 file play-scene.
- Bằng chứng chứng nhận đã thu: SDK reference đặt firstFrameReady là MUST và cấm gọi gameReady khi màn hình tải vẫn còn hiện.
- Bằng chứng chứng nhận đã thu: Integration requirements đặt MUST đợi loadData xong mới gọi saveData và MUST dừng mọi thực thi sau onPause.
- Bằng chứng chứng nhận đã thu: SDK reference đặt MUST dùng onAudioEnabledChange để cập nhật trạng thái âm thanh và cấm dùng hàm khác để xác định ngôn ngữ thay vì getLanguage.
- Bằng chứng chứng nhận đã thu: SDK reference cho phép sendScore ở mức MAY và nói điểm cao nhất sẽ được hiển thị trên YouTube.
- Đề xuất của brief: giữ cho MVP gồm lifecycle.firstFrameReady(), lifecycle.gameReady(), pause.onPause(), pause.onResume(), audio.subscribe(), save.load(), save.save(), language(), sendScore(), health.logError(), dispose(), findPlayablesSdk(), createLocalHost(), KitError và subpath test-hooks tách riêng như hiện tại.
- Đề xuất của brief: giữ máy trạng thái lifecycle ở nội bộ kit kể cả khi getter phase bị đưa khỏi bề mặt công khai ở Q2 vì thứ tự gọi và chặn gọi trùng vẫn cần thi hành.
- Phương án thay thế: giữ thêm các getter và API tiện ích hiện có cho MVP để tránh phá vỡ bề mặt dù chưa có nơi tiêu thụ nào trong src.
- Phương án thay thế: thu hẹp sendScore khỏi MVP vì sendScore chỉ là MAY và mới có một nơi tiêu thụ duy nhất.
- Bằng chứng còn thiếu: cần xác nhận không có bản phát hành nào bên ngoài ba nơi tiêu thụ đang gọi các API ngoài lõi trước khi ADR ghi cứng danh sách giữ.
- Bằng chứng còn thiếu: cần kết quả runtime trên YouTube thật hoặc Test Suite cho đường pause, resume và âm thanh vì lượt findings không chạy game và không chạy test của kit.

## Q2 - Các bề mặt không ai dùng gồm ads, openVideo, openPlayable và nhiều getter thì đóng băng, deprecate hay xóa khỏi bề mặt công khai?

- Hiện trạng: ads.interstitial() và ads.rewarded() đóng gói requestInterstitialAd và requestRewardedAd trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 60 đến dòng 65 và dòng 218 đến dòng 221.
- Hiện trạng: openVideo() và openPlayable() đóng gói openYTContent với ContentType cố định trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 52 đến dòng 55 và dòng 200 đến dòng 209.
- Hiện trạng: env, host, lifecycle.phase, pause.paused, audio.enabled, save.current, save.flush và health.logWarning đều là bề mặt công khai trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 26 đến dòng 68 và [save.ts](../../packages/playables-kit/src/save.ts) dòng 23 đến dòng 35.
- Hiện trạng: ContentType, PLAYABLES_SDK_URL, createSaveStore, measureSaveBytes, hai hằng dung lượng và resolveLanguage cũng được xuất khẩu công khai trong [index.ts](../../packages/playables-kit/src/index.ts) dòng 1 đến dòng 30.
- Hiện trạng: kit.host lộ nguyên host thô cho game trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 28 và dòng 147 nên game có thể bỏ qua mọi luật của kit.
- Số file gọi đếm được: ads.interstitial(), ads.rewarded(), openVideo(), openPlayable(), env, kit.host, lifecycle.phase, pause.paused, audio.enabled, save.current, save.flush(), health.logWarning() và dispose() đều có 0 file gọi trong 33 file src.
- Số file gọi đếm được: createSaveStore, resolveLanguage, measureSaveBytes, SAVE_LIMIT_BYTES, SAVE_SOFT_LIMIT_BYTES, PLAYABLES_SDK_URL, ContentType, registerInvariants, e2eBoolean và e2eString cũng có 0 file gọi trong 33 file src.
- Số file gọi đếm được: dispose, openVideo, openPlayable và ads.rewarded chỉ xuất hiện trong test của kit ngoài phạm vi 33 file src theo findings.
- Bằng chứng chứng nhận đã thu: bốn trang chính thức đã đọc không đặt ads, openVideo hay openPlayable vào nhóm MUST của vòng đời, lưu, âm thanh và ngôn ngữ.
- Bằng chứng chứng nhận đã thu: SDK reference đặt MUST dùng onAudioEnabledChange nên audio.subscribe() đã đủ thay thế getter audio.enabled cho đường âm thanh bắt buộc.
- Bằng chứng chứng nhận đã thu: Integration requirements cấm dùng cơ chế lưu tiến triển khác nên việc giữ save.current công khai không tạo thêm giá trị chứng nhận nào ngoài đường lưu đã có.
- Đề xuất của brief: xóa khỏi bề mặt công khai của MVP gồm ads, openVideo, openPlayable, ContentType, env, kit.host, lifecycle.phase, pause.paused, audio.enabled và health.logWarning.
- Đề xuất của brief: giữ nội bộ trong package gồm máy trạng thái phase, cờ paused, trạng thái audioEnabled, save.current và đường flush phục vụ pause và test của kit thay vì lộ cho game.
- Đề xuất của brief: giữ dispose() cho test và tháo đăng ký SDK nhưng không hứa là API game của MVP cho tới khi có consumer thật.
- Đề xuất của brief: thu createSaveStore, measureSaveBytes, hai hằng dung lượng, resolveLanguage và SdkCompat về nội bộ package vì 0 consumer trong src game.
- Phương án thay thế: đóng băng toàn bộ bề mặt hiện có bằng ghi chú deprecated và không thêm tính năng mới cho tới khi có consumer thứ hai.
- Phương án thay thế: xóa cứng cả bề mặt host ads và engagement mở nội dung khỏi PlayablesHost và LocalHost thay vì chỉ gỡ lớp bao ở kit.
- Bằng chứng còn thiếu: cần xác nhận không có game đã phát hành hay bản đóng gói nào bên ngoài repo đang gọi ads, openVideo, openPlayable hay các getter trước khi chọn xóa thay vì deprecate.
- Bằng chứng còn thiếu: cần quyết định của người vận hành về chu kỳ deprecate cho factory MVP vì repo chưa có chính sách phiên bản công khai cho kit.
- Bằng chứng còn thiếu: cần rà soát test của kit và contract của playables-e2e để liệt kê đúng chi phí gỡ từng bề mặt thay vì chỉ đếm src của game.

## Q3 - Sửa flush khi pause để serialize giá trị hiện tại ra sao?

- Hiện trạng: handler onPause nội bộ gọi notify(pauseListeners) trước rồi mới gọi save.flush() khi save.current khác undefined trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 108 đến dòng 114.
- Hiện trạng: save.flush() chỉ chờ writing hiện tại kết thúc trong [save.ts](../../packages/playables-kit/src/save.ts) dòng 152 đến dòng 154.
- Hiện trạng: save.save(data) serialize bằng JSON.stringify rồi mới đặt current bằng data và xếp hàng ghi trong [save.ts](../../packages/playables-kit/src/save.ts) dòng 130 đến dòng 150.
- Hiện trạng: test flush khi pause chỉ khóa trường hợp đã gọi save.save() từ trước trong [kit.test.ts](../../packages/playables-kit/src/kit.test.ts) dòng 166 đến dòng 173.
- Hiện trạng: scene giữ bản sao save riêng bằng spread và chỉ gọi kit.save.save() khi tới milestone trong [play-scene.ts của game-shell](../../templates/game-shell/src/scenes/play-scene.ts) dòng 28 đến dòng 31 và dòng 100 đến dòng 105.
- Số file gọi đếm được: save.flush() có 0 file gọi trong 33 file src và chỉ được kit tự dùng trên đường pause.
- Số file gọi đếm được: pause.onPause() dùng ở 3 file bridge và save.save() dùng ở 3 file với 5 lần gọi tại milestone.
- Bằng chứng chứng nhận đã thu: Integration requirements đặt SHOULD lưu tiến triển khi onPause và mô tả đợt flush cuối khi người dùng thoát game là best effort với tối đa 64 KiB.
- Bằng chứng chứng nhận đã thu: typings chính thức nói onPause được gọi cho mọi loại pause kể cả khi người dùng thoát và game chỉ có cửa sổ ngắn để lưu trạng thái trước khi bị loại bỏ trong [ytgame.d.ts](../../packages/playables-kit/types/ytgame.d.ts) dòng 531 đến dòng 537.
- Bằng chứng chứng nhận đã thu: Integration requirements đặt MUST dừng mọi thực thi sau onPause nên đường lưu khi pause phải xong trong cửa sổ ngắn chứ không được dựa vào vòng lặp tiếp tục chạy.
- Đề xuất của brief: đổi hợp đồng pause thành serialize lại save.current hiện tại sau khi notify listener và chỉ ghi khi chuỗi serialize khác chuỗi đã xếp hàng hoặc đã ghi gần nhất.
- Đề xuất của brief: giữ thứ tự notify listener trước rồi kit mới lưu để callback của game kịp gọi save.save() với snapshot mới nhất trong cùng lượt pause.
- Đề xuất của brief: ghi rõ trong ADR rằng serialize lại current chỉ cứu được giá trị game đã từng truyền vào save.save() hoặc đã tải qua load() chứ không tự đọc được bản sao nội bộ của scene.
- Phương án thay thế: giữ flush-only như hiện tại và bắt buộc game tự gọi save.save() trong listener onPause hoặc tại mọi milestone trước pause.
- Phương án thay thế: đăng ký một snapshot provider trong options.save để kit lấy bản mới nhất trực tiếp từ scene mỗi khi pause.
- Bằng chứng còn thiếu: cần bằng chứng runtime cho thấy saveData promise có được YouTube chờ và hoàn tất sau onPause trên Test Suite hay thiết bị thật hay không.
- Bằng chứng còn thiếu: cần ca kiểm chứng phân biệt ba tình huống gồm giá trị đã xếp hàng chờ ghi, object đã truyền vào save.save() rồi bị mutate và bản sao của scene chưa từng truyền vào kit.
- Bằng chứng còn thiếu: cần chốt hành vi khi load() lỗi để scene rơi về emptySave ở tầng vỏ trong khi cờ loaded của kit vẫn false khiến snapshot hiện tại không tồn tại.

## Q4 - Hằng mềm 500 KiB nên giữ, đổi giá trị hay bỏ?

- Hiện trạng: SAVE_SOFT_LIMIT_BYTES bằng 500 KiB và được chú thích là recommended trong [save.ts](../../packages/playables-kit/src/save.ts) dòng 4 đến dòng 7.
- Hiện trạng: save.save() từ chối ở ngưỡng cứng 3 MiB rồi chỉ phát warning khi đạt ngưỡng mềm 500 KiB mà vẫn lưu tiếp trong [save.ts](../../packages/playables-kit/src/save.ts) dòng 131 đến dòng 143.
- Hiện trạng: test hiện tại khóa việc một chuỗi dài bằng một nửa SAVE_LIMIT_BYTES theo phép đo cũ vẫn phát warning mềm và vẫn ghi thành công qua host trong [save.test.ts](../../packages/playables-kit/src/save.test.ts) dòng 98 đến dòng 104.
- Số file gọi đếm được: SAVE_SOFT_LIMIT_BYTES có 0 file gọi trong 33 file src và chỉ xuất hiện trong save.ts cùng test của kit.
- Bằng chứng chứng nhận đã thu: SDK reference và findings chỉ nêu trần cứng tối đa 3 MiB cho chuỗi save và mốc flush cuối tối đa 64 KiB chứ không nêu ngưỡng 500 KiB trong bốn trang đã đọc.
- Bằng chứng chứng nhận đã thu: chữ SHOULD lưu khi pause và mốc 64 KiB của đợt flush cuối thuộc đường thoát game chứ không phải khuyến cáo dung lượng cho mọi lần saveData.
- Đề xuất của brief: giữ 500 KiB như ngưỡng cảnh báo nội bộ của factory và bỏ chữ khuyến cáo chứng nhận khỏi chú thích cho tới khi có văn bản chính thức nêu con số này.
- Đề xuất của brief: chốt ngưỡng mềm chỉ phát warning qua onWarning và không bao giờ chặn save vì save bị chặn ở ngưỡng mềm có thể làm mất tiến triển thật.
- Phương án thay thế: bỏ hẳn ngưỡng mềm và chỉ giữ trần cứng 3 MiB kèm cảnh báo khi gần trần theo tỷ lệ phần trăm của trần cứng.
- Phương án thay thế: đổi ngưỡng mềm theo bằng chứng mới thu được từ Test Suite hoặc Portal nếu con số chính thức khác 500 KiB.
- Bằng chứng còn thiếu: cần tìm lại văn bản chính thức nêu 500 KiB nếu con số này đến từ một trang khác ngoài bốn trang đã đọc toàn văn trong findings.
- Bằng chứng còn thiếu: cần biến thể save vượt 500 KiB nhưng dưới 3 MiB qua Test Suite để xác nhận YouTube vẫn nhận và Portal không phát Changes needed riêng cho mốc này.
- Bằng chứng còn thiếu: cần đo dung lượng save thật của các game hiện có để biết ngưỡng warning đang phát tín hiệu hay chỉ tạo nhiễu.

## Q5 - Fallback ngôn ngữ ép về en và xử lý tag gạch dưới có script ra sao?

- Hiện trạng: resolveLanguage() khớp exact rồi primary theo dấu gạch ngang và cuối cùng rơi về supported[0] trong [language.ts](../../packages/playables-kit/src/language.ts) dòng 7 đến dòng 17.
- Hiện trạng: language() bắt lỗi getLanguage() rồi rơi về options.languages[0] trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 184 đến dòng 191.
- Hiện trạng: createPlayablesKit() bắt buộc danh sách languages có một thẻ mà primary theo dấu gạch ngang bằng en trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 73 đến dòng 75.
- Hiện trạng: chú thích của options ghi phần tử đầu là fallback và tiếng Anh là bắt buộc trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 11 đến dòng 15.
- Hiện trạng: test ngôn ngữ dùng danh sách en đứng đầu nên ca es-419 rơi về en và ca getLanguage lỗi cũng rơi về en trong [language.test.ts](../../packages/playables-kit/src/language.test.ts) dòng 5 đến dòng 17 và [kit.test.ts](../../packages/playables-kit/src/kit.test.ts) dòng 115 đến dòng 126.
- Hiện trạng: wrapper của game-shell đọc query lang thô rồi truyền vào createLocalHost trong khi mặc định là en-US trong [kit.ts của game-shell](../../templates/game-shell/src/kit.ts) dòng 25 đến dòng 28.
- Số file gọi đếm được: language() dùng ở 3 file boot-scene trong 33 file src.
- Số file gọi đếm được: resolveLanguage() có 0 file gọi trong 33 file src game và chỉ kit cùng test của kit dùng.
- Bằng chứng chứng nhận đã thu: SDK reference cấm dùng hàm khác để xác định ngôn ngữ hoặc lưu lựa chọn ngôn ngữ vào cloud save thay vì getLanguage.
- Bằng chứng chứng nhận đã thu: typings chính thức định nghĩa getLanguage trả BCP-47 như en-US hoặc es-419 trong [ytgame.d.ts](../../packages/playables-kit/types/ytgame.d.ts) dòng 577 đến dòng 596.
- Bằng chứng chứng nhận đã thu: findings không ghi nhận ca getLanguage thật nào trả tag gạch dưới hoặc tag có script cho tới thời điểm đọc.
- Đề xuất của brief: ép fallback về thẻ en đã khai báo kể cả khi en không đứng đầu danh sách và kể cả khi getLanguage() lỗi.
- Đề xuất của brief: chuẩn hóa tag nhận vào bằng cách thay gạch dưới bằng gạch ngang rồi thử exact và cắt dần subtag từ phải sang trái để zh-Hant-TW khớp được zh-Hant trước khi rơi về primary zh.
- Đề xuất của brief: áp cùng phép chuẩn hóa cho danh sách languages khai báo để thẻ en_US trong cấu hình không làm sai phép kiểm tra tiếng Anh bắt buộc.
- Phương án thay thế: giữ fallback về phần tử đầu và chỉ chuẩn hóa gạch dưới thành gạch ngang mà không xử lý script.
- Phương án thay thế: không chuẩn hóa gì thêm vì getLanguage chính thức luôn trả BCP-47 đúng chuẩn gạch ngang và mọi tag lạ đều rơi về en.
- Bằng chứng còn thiếu: cần bằng chứng từ Test Suite hoặc thiết bị thật về tập tag getLanguage trả về cho người dùng zh-Hant, zh-Hans và pt-BR.
- Bằng chứng còn thiếu: cần chốt danh sách ngôn ngữ MVP chỉ gồm en và vi hay sẽ có thêm ngôn ngữ có script để quyết định độ phức tạp của phép khớp cần giữ.
- Bằng chứng còn thiếu: cần test riêng cho danh sách đặt vi đứng đầu, tag vi_VN, tag en_US và tag zh-Hant-TW vì test hiện tại đều đặt en đứng đầu và chỉ dùng gạch ngang.

## Q6 - Hợp đồng sendScore khớp best trong save hay điểm của ván hiện tại?

- Hiện trạng: sendScore(value) chỉ kiểm Number.isSafeInteger(value) rồi chuyển xuống host.engagement.sendScore trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 192 đến dòng 199.
- Hiện trạng: chú thích tại khai báo nói YouTube sẽ hiển thị điểm tốt nhất trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 48 đến dòng 51.
- Hiện trạng: tap-dot tính bestScore mới bằng Math.max rồi gọi kit.save.save(this.save) nhưng lại gọi kit.sendScore(this.score) với điểm ván hiện tại trong [play-scene.ts của tap-dot](../../games/tap-dot/src/scenes/play-scene.ts) dòng 144 đến dòng 150.
- Hiện trạng: options của kit không có selector nào để kit tự suy ra bestScore từ SaveData vì SaveOptions chỉ gồm version, initial, migrate và onWarning trong [save.ts](../../packages/playables-kit/src/save.ts) dòng 9 đến dòng 21.
- Số file gọi đếm được: sendScore() dùng ở 1 file duy nhất là play-scene của tap-dot trong 33 file src.
- Số file gọi đếm được: save.save() dùng ở 3 file và tap-dot gọi save.save() tại cùng điểm kết thúc ván với sendScore().
- Bằng chứng chứng nhận đã thu: typings chính thức nói YouTube sắp xếp và hiển thị điểm cao nhất nên UI điểm cao trong game nên khớp với điểm gửi đi trong [ytgame.d.ts](../../packages/playables-kit/types/ytgame.d.ts) dòng 202 đến dòng 204.
- Bằng chứng chứng nhận đã thu: findings ghi sendScore là MAY nhưng điểm tốt nhất gửi đi phải khớp điểm tốt nhất trong save theo MUST có điều kiện tại bảng đối chiếu chứng nhận.
- Đề xuất của brief: chốt hợp đồng là điểm gửi đi phải là bestScore trong save sau khi save.save() của cùng milestone đã được gọi.
- Đề xuất của brief: giữ bề mặt sendScore(value) dạng passthrough cho MVP và sửa mẫu ở tap-dot cùng template để gửi Math.max của ván hiện tại và best đã lưu.
- Phương án thay thế: thêm selector điểm số vào options để kit tự đọc best từ save.current và đổi sendScore thành hàm không tham số.
- Phương án thay thế: giữ hợp đồng gửi điểm ván hiện tại và dựa vào việc YouTube tự giữ điểm cao nhất ở phía máy chủ.
- Bằng chứng còn thiếu: cần văn bản chính thức đầy đủ cho MUST có điều kiện về khớp best giữa điểm gửi và save vì findings chỉ còn bản tóm tắt trong bảng đối chiếu.
- Bằng chứng còn thiếu: cần kiểm chứng runtime rằng gửi điểm ván thấp hơn best đã lưu có bị YouTube bỏ qua lặng hay tạo sai lệch hiển thị trên UI điểm số.
- Bằng chứng còn thiếu: cần quyết định cho game không có khái niệm bestScore vì hợp đồng khớp save chỉ áp dụng được khi SaveData thật sự chứa một trường điểm tốt nhất.

## Q7 - Đo dung lượng save theo byte UTF-8 thật thay vì length nhân hai ra sao?

- Hiện trạng: measureSaveBytes() trả về serialized.length nhân 2 với chú thích đây là trường hợp xấu nhất là 2 byte cho mỗi UTF-16 code unit trong [save.ts](../../packages/playables-kit/src/save.ts) dòng 51 đến dòng 57.
- Hiện trạng: save.save() dùng số đo đó để từ chối ở ngưỡng SAVE_LIMIT_BYTES và cảnh báo ở ngưỡng mềm trong [save.ts](../../packages/playables-kit/src/save.ts) dòng 130 đến dòng 142.
- Hiện trạng: test ngưỡng cứng dùng chuỗi lặp đúng một nửa SAVE_LIMIT_BYTES rồi kỳ vọng bị từ chối theo phép đo nhân hai trong [save.test.ts](../../packages/playables-kit/src/save.test.ts) dòng 88 đến dòng 96.
- Hiện trạng: JSON.stringify luôn thoát lone surrogate thành dạng escape nên chuỗi serialize là well-formed UTF-16 theo chú thích trong mã nguồn tại [save.ts](../../packages/playables-kit/src/save.ts) dòng 128 đến dòng 130.
- Số file gọi đếm được: measureSaveBytes() và hai hằng dung lượng có 0 file gọi trong 33 file src game.
- Bằng chứng chứng nhận đã thu: typings chính thức nói chuỗi saveData phải là well-formed UTF-16 và tối đa 3 MiB trong [ytgame.d.ts](../../packages/playables-kit/types/ytgame.d.ts) dòng 362 đến dòng 386.
- Bằng chứng chứng nhận đã thu: findings ghi rõ văn bản chính thức không nói SDK đo chuỗi bằng UTF-8 hay UTF-16 code unit và cách đo nhân hai là phỏng đoán xấu nhất.
- Đề xuất của brief: đổi measureSaveBytes() sang đếm byte UTF-8 thật của chuỗi đã serialize bằng TextEncoder và giữ nguyên hai ngưỡng 3 MiB cùng ngưỡng mềm đã chốt ở Q4 trên cùng một đơn vị đo mới.
- Đề xuất của brief: giữ kiểm tra well-formed dựa vào JSON.stringify hiện tại và viết lại hai test ngưỡng theo fixture đúng byte UTF-8 ở biên 3 MiB và biên mềm.
- Phương án thay thế: giữ length nhân hai như biên an toàn xấu nhất cho tới khi có bằng chứng YouTube đo bằng UTF-8.
- Phương án thay thế: đo cả UTF-8 và UTF-16 rồi lấy giá trị lớn hơn để không bao giờ đánh giá thấp hơn cách đo nào của phía YouTube.
- Bằng chứng còn thiếu: cần fixture chuỗi ASCII có byte UTF-8 dưới 3 MiB nhưng byte UTF-16 vượt 3 MiB qua Test Suite để phân xử cách YouTube đếm thật.
- Bằng chứng còn thiếu: cần fixture chuỗi tiếng Việt và CJK để phân xử chiều ngược lại vì byte UTF-8 của ký tự BMP có thể lớn hơn byte UTF-16.
- Bằng chứng còn thiếu: cần ghi nhận phản ứng của SDK khi chuỗi vượt ngưỡng thật gồm reject bằng SIZE_LIMIT_EXCEEDED hay cắt lặng trước khi đổi đơn vị đo trong kit.

## Q8 - Ranh giới trách nhiệm giữa kit với bridge và scene của game-shell cho bảo đảm xuyên tầng ra sao?

- Hiện trạng: kit chỉ bảo đảm thứ tự firstFrameReady trước gameReady và chặn gọi trùng chứ không biết màn hình nào đang hiện trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 152 đến dòng 165.
- Hiện trạng: boot-scene gọi firstFrameReady() tại POST_RENDER rồi nạp save và language song song trước khi vào play-scene trong [boot-scene.ts của game-shell](../../templates/game-shell/src/scenes/boot-scene.ts) dòng 33 đến dòng 45.
- Hiện trạng: play-scene gọi gameReady() tại POST_RENDER đầu tiên của scene chính trong [play-scene.ts của game-shell](../../templates/game-shell/src/scenes/play-scene.ts) dòng 57 đến dòng 60.
- Hiện trạng: bridge gỡ listener HIDDEN và VISIBLE của Phaser, tắt pauseOnBlur, dừng loop bằng loop.sleep(), đóng băng game và tắt toàn bộ âm thanh khi pause trong [playables-bridge.ts của game-shell](../../templates/game-shell/src/playables-bridge.ts) dòng 12 đến dòng 29.
- Hiện trạng: bridge đặt game.sound.mute theo audio.subscribe() trong [playables-bridge.ts của game-shell](../../templates/game-shell/src/playables-bridge.ts) dòng 31 đến dòng 33.
- Hiện trạng: index.html đặt thẻ SDK chặn ở đầu head trước module game trong [index.html của game-shell](../../templates/game-shell/index.html) dòng 8 đến dòng 9 và dòng 32.
- Hiện trạng: boot-scene rơi về emptySave khi load lỗi nhưng cờ loaded của kit vẫn false nên save.save() về sau vẫn bị từ chối theo đường lỗi đã ghi trong findings.
- Số file gọi đếm được: pause.onPause(), pause.onResume() và audio.subscribe() dùng ở 3 file bridge còn firstFrameReady() dùng ở 3 boot-scene và gameReady() dùng ở 3 play-scene.
- Bằng chứng chứng nhận đã thu: Getting started yêu cầu nạp SDK bằng thẻ script trước mọi mã game.
- Bằng chứng chứng nhận đã thu: Integration requirements cấm gọi gameReady khi còn phần tử không tương tác được và bắt buộc dừng mọi thực thi sau onPause.
- Bằng chứng chứng nhận đã thu: typings chính thức nói gameReady MUST NOT được gọi khi màn hình tải vẫn còn hiện và onPause chỉ cho cửa sổ ngắn để lưu trạng thái.
- Đề xuất của brief: ghi ranh giới hai cột trong ADR với cột kit bảo đảm gồm thứ tự vòng đời, chặn ghi trước tải, envelope có migrate, thông báo pause và âm thanh, khớp ngôn ngữ và chuẩn hóa lỗi.
- Đề xuất của brief: ghi cột game-shell và từng game chịu trách nhiệm gồm nạp SDK trước mã game, gọi gameReady đúng lúc tương tác được, lưu tại milestone, dừng thật loop và render khi pause, áp trạng thái mute lên engine và gửi bestScore khớp save.
- Đề xuất của brief: cấm ADR tuyên bố kit tự đạt chứng nhận và bắt buộc mọi MUST xuyên tầng đều có một chủ sở hữu tên rõ ở tầng vỏ hoặc scene.
- Phương án thay thế: đẩy thêm bảo đảm vào kit bằng callback đã sẵn sàng tương tác, snapshot provider khi pause và bộ điều khiển vòng đời tổng quát cho mọi engine.
- Phương án thay thế: giữ ranh giới ngầm như hiện tại và chỉ mô tả kit thay vì lập bảng chủ sở hữu cho từng MUST xuyên tầng.
- Bằng chứng còn thiếu: cần kiểm chứng runtime rằng loop.sleep() cùng game.pause() thật sự dừng frame counter và render trên cả ba khung vì DebugState.frame hiện chỉ được đọc chứ chưa được dùng làm bằng chứng trong brief này.
- Bằng chứng còn thiếu: cần xác nhận thời điểm gameReady() của từng game mẫu nằm sau khi phần tử tương tác đầu tiên hiện thật chứ không chỉ sau POST_RENDER đầu tiên.
- Bằng chứng còn thiếu: cần biến thể Test Suite cho pause giữa ván, resume và thoát game để phân xử chủ sở hữu của từng hành vi lưu lúc pause.

## Thứ tự chốt đề xuất khi grill

- Thứ tự dưới đây đi từ khung trách nhiệm tới các hợp đồng đo lường phụ thuộc lẫn nhau.
- Chốt Q8 trước vì bảng chủ sở hữu xuyên tầng là khung dùng để gán trách nhiệm cho mọi quyết định còn lại.
- Chốt Q1 tiếp theo vì danh sách lõi giữ lại là tiền đề để quyết định xóa ở Q2 không xóa nhầm bề mặt đang dùng.
- Chốt Q2 sau Q1 vì chỉ khi lõi đã chốt mới phân biệt được bề mặt nào đóng băng và bề mặt nào xóa khỏi công khai.
- Chốt Q3 sau Q2 vì flush chỉ còn là đường nội bộ phục vụ pause sau khi save.flush() công khai đã được xử lý ở Q2.
- Chốt Q6 sau Q3 vì hợp đồng điểm số cần cùng một đường lưu tại milestone và cùng chủ sở hữu ở tầng scene.
- Chốt Q5 sau nhóm vòng đời và lưu vì fallback ngôn ngữ độc lập và chỉ cần chốt một phép khớp cùng một fallback mặc định.
- Chốt Q7 trước Q4 vì ngưỡng mềm chỉ có ý nghĩa khi đơn vị đo byte đã chốt ở Q7.
- Chốt Q4 sau cùng trong nhóm dung lượng vì giá trị 500 KiB phải xét lại trên đơn vị UTF-8 đã chọn.

## Phần đủ điều kiện ghi thẳng vào ADR ngay sau grill

- Ghi thẳng kit bảo đảm thứ tự firstFrameReady() trước gameReady() và chặn gọi trùng theo máy trạng thái nội bộ.
- Ghi thẳng kit chặn save.save() trước khi load() hoàn tất bằng SAVE_BEFORE_LOAD theo MUST của Integration requirements.
- Ghi thẳng envelope version kèm migrate và fallback về initial khi dữ liệu hỏng giúp đọc save cũ mà không crash.
- Ghi thẳng audio.subscribe() gọi ngay trạng thái hiện tại rồi cập nhật khi đổi theo MUST của SDK reference.
- Ghi thẳng language() chỉ đọc getLanguage() và không lưu lựa chọn ngôn ngữ vào cloud save.
- Ghi thẳng trần cứng save là 3 MiB theo SDK reference và typings chính thức.
- Ghi thẳng game-shell chịu trách nhiệm nạp SDK trước mã game, dừng thật game loop khi pause và áp trạng thái mute lên engine.

## Phần phải ghi là rủi ro chấp nhận tạm thời trong ADR

- Ghi rủi ro tạm thời khi flush khi pause chưa có bằng chứng runtime về cửa sổ lưu sau onPause.
- Ghi rủi ro tạm thời khi phép đo UTF-8 chưa có fixture phân xử cách YouTube đếm dung lượng thật.
- Ghi rủi ro tạm thời khi ngưỡng mềm 500 KiB chưa có văn bản chứng nhận đối chiếu trực tiếp.
- Ghi rủi ro tạm thời khi xóa bề mặt công khai chưa có xác nhận không còn bản phát hành nào bên ngoài repo đang dùng.
- Ghi rủi ro tạm thời khi hợp đồng sendScore khớp best chưa có văn bản MUST đầy đủ và chưa có kiểm chứng hiển thị runtime.
- Ghi rủi ro tạm thời khi gameReady() theo POST_RENDER chưa được kiểm chứng tương tác được trên thiết bị thật.

## Bằng chứng phải thu trước khi chốt cứng những dòng còn tranh

- Thu nhật ký Test Suite cho pause giữa ván, resume và thoát game trên game mẫu để phân xử flush và dừng loop thật.
- Thu fixture dung lượng gồm ASCII, tiếng Việt và CJK ở quanh ngưỡng 3 MiB để phân xử đơn vị đo của YouTube.
- Thu biến thể sendScore gửi điểm thấp hơn best đã lưu để đọc hành vi hiển thị và quyết định của YouTube.
- Thu tập tag getLanguage thật cho các ngôn ngữ có script và có gạch dưới để phân xử phép chuẩn hóa ngôn ngữ.
- Thu xác nhận phạm vi tiêu thụ bên ngoài repo cho các API dự kiến xóa trước khi chọn xóa thay vì deprecate.
- Lưu nguyên văn kết quả lỗi đã che thông tin đăng nhập làm bằng chứng riêng ngoài repo và chỉ trích dẫn phần cần cho ADR.

## Kết luận chuẩn bị cho grill

- Người vận hành chốt từng câu hỏi thành giữ, đóng băng, deprecate hay xóa ngay trong lượt grill và đánh dấu dòng nào còn là rủi ro tạm thời.
- ADR sau grill chỉ ghi cứng phần đã có văn bản chính thức, số file gọi đếm được hoặc quyết định quản trị MVP rõ ràng.
- Mọi dòng thiếu bằng chứng runtime phải kèm điều kiện mở lại và bằng chứng sẽ thu tiếp thay vì khẳng định kit tự đạt chứng nhận.
