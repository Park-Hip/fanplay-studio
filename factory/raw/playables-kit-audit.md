# playables-kit thừa hay thiếu gì so với chứng nhận Playables

Ngày: 2026-12-12. Trạng thái: đóng băng; lượt nghiên cứu ticket 13 ngày 2026-12-12, chờ một ADR riêng cho playables-kit.

## Đọc nhanh

- Phần lõi của kit như vòng đời, tải trước khi lưu, envelope có migrate, âm thanh theo YouTube và ngôn ngữ qua getLanguage đã phủ đúng các MUST liên quan trong tài liệu chính thức đã đọc.
- Phần thừa lớn nhất cho factory MVP là ads, openVideo, openPlayable cùng nhiều getter và export không có nơi tiêu thụ nào trong src của game.
- Phần thiếu quan trọng không nằm ở số lượng API mà ở các bảo đảm xuyên tầng như dừng thật game loop, lưu tại milestone, gửi bestScore khớp save và nạp SDK trước mã game.
- Các bảo đảm xuyên tầng đó hiện nằm trong bridge và scene của game-shell chứ không nằm trong kit, nên ADR riêng cho kit cần ghi rõ ranh giới trách nhiệm thay vì tuyên bố kit tự đạt chứng nhận.

Câu hỏi: Yêu cầu chứng nhận Playables chính thức đòi lớp bọc SDK ở mức nào cho các đường vòng đời, lưu, âm thanh và ngôn ngữ mà game MVP cần, và kit hiện tại thừa hay thiếu gì so với mức đó?
Quyết định mở khóa: một ADR riêng cho playables-kit theo [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) phần hệ quả rằng mỗi thành phần cần ADR riêng sau spike; file này không tự mở ADR.
Hạn giờ: 1 giờ.
Điều kiện dừng: mọi API công khai của kit đều có đối chiếu với yêu cầu MUST tương ứng, mọi API không dùng đều có số file gọi đếm được trong hai game cũ và game-shell, và từng phần kit đều có đề xuất giữ, đổi hoặc bỏ cho factory MVP.

## Cách thu

- Code kit được đọc toàn bộ ở [kit.ts](../../packages/playables-kit/src/kit.ts), [host.ts](../../packages/playables-kit/src/host.ts), [local-host.ts](../../packages/playables-kit/src/local-host.ts), [save.ts](../../packages/playables-kit/src/save.ts), [language.ts](../../packages/playables-kit/src/language.ts), [errors.ts](../../packages/playables-kit/src/errors.ts), [test-hooks.ts](../../packages/playables-kit/src/test-hooks.ts), [index.ts](../../packages/playables-kit/src/index.ts) và [ytgame.d.ts](../../packages/playables-kit/types/ytgame.d.ts).
- Mức dùng thật được đếm bằng một script Python rà toàn văn 33 file TypeScript trong games/color-slide/src gồm 15 file, games/tap-dot/src gồm 11 file và templates/game-shell/src gồm 7 file.
- Script đếm theo mẫu gọi cụ thể như kit.save.load() và kit.lifecycle.gameReady() chứ không đếm từ đơn lẻ vì các từ như phase và health xuất hiện trong ngữ cảnh không phải kit.
- Repo hiện chỉ có hai thư mục trong games/ là color-slide và tap-dot nên phạm vi ba nơi tiêu thụ gồm hai game cũ cộng templates/game-shell chứ không có game cũ thứ ba trong cây làm việc hiện tại.
- Công cụ TinyFish được gọi qua Skill tinyfish-websearch rồi search ba truy vấn giới hạn tên miền developers.google.com, sau đó fetch_content bốn URL chính thức.
- Bốn URL được đọc toàn văn là SDK reference, Getting started, Certification overview và Integration requirements.
- Các URL chỉ xuất hiện trong snippet kết quả tìm kiếm như trang dịch sang ngôn ngữ khác, revision history và trang tổng quan không được dùng làm bằng chứng trong lượt này.
- Lượt này không chạy game, không chạy test của kit và không kiểm chứng hành vi runtime trên YouTube thật.

## API công khai của kit và host thật

Bảng dưới đây liệt kê từng thành phần của PlayablesKit và host thật nằm dưới nó trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 26 đến dòng 68.

| API kit công khai | Host thật bên dưới | Lớp kit thêm vào |
| --- | --- | --- |
| env | host.IN_PLAYABLES_ENV | đổi boolean thành playables hoặc local |
| host | toàn bộ đối tượng host được chọn | lộ nguyên host thô cho game |
| lifecycle.phase | không có thuộc tính host tương ứng | máy trạng thái booting, loading, ready nằm ở kit |
| lifecycle.firstFrameReady() | game.firstFrameReady() | chỉ nhận khi đang booting và chặn gọi trùng |
| lifecycle.gameReady() | game.gameReady() | tự gọi firstFrameReady trước nếu đang booting và chặn gọi trùng khi ready |
| pause.paused | không có thuộc tính host tương ứng | cờ paused suy ra từ onPause và onResume của host |
| pause.onPause(callback) | system.onPause | đa ký listener, huỷ đăng ký được, tự flush save đã xếp hàng |
| pause.onResume(callback) | system.onResume | đa ký listener và lọc trạng thái trùng |
| audio.enabled | system.isAudioEnabled() lúc tạo kit | giữ trạng thái âm thanh hiện tại ở kit |
| audio.subscribe(callback) | system.onAudioEnabledChange cộng isAudioEnabled | gọi ngay với trạng thái hiện tại rồi gọi khi đổi và lọc trùng |
| save.load() | game.loadData() | envelope phiên bản, fallback initial khi hỏng, chặn ghi trước khi tải xong |
| save.save(data) | game.saveData(serialized) | JSON envelope, kiểm dung lượng, xếp hàng ghi và chỉ giữ ghi chờ mới nhất |
| save.current | không có thuộc tính host tương ứng | giá trị đã tải hoặc đã lưu gần nhất nằm ở kit |
| save.flush() | không có thuộc tính host tương ứng | chờ các ghi đã xếp hàng kết thúc |
| language() | system.getLanguage() | khớp exact rồi primary rồi fallback, lỗi thì rơi về phần tử đầu của danh sách |
| sendScore(value) | engagement.sendScore({ value }) | kiểm số nguyên an toàn và chuẩn hoá lỗi thành KitError |
| openVideo(videoId) | engagement.openYTContent với VIDEO | đóng gói contentType cố định |
| openPlayable(playableId) | engagement.openYTContent với PLAYABLE | đóng gói contentType cố định |
| health.logError() | health.logError() | chuyển thẳng không thêm gì |
| health.logWarning() | health.logWarning() | chuyển thẳng không thêm gì |
| ads.interstitial() | ads.requestInterstitialAd() | chuẩn hoá lỗi thành KitError |
| ads.rewarded(rewardId) | ads.requestRewardedAd(rewardId) | chuẩn hoá lỗi thành KitError |
| dispose() | hàm huỷ của onPause, onResume và onAudioEnabledChange | gỡ mọi đăng ký SDK và xoá listener ở kit |

Các export đứng độc lập ngoài PlayablesKit nằm trong [index.ts](../../packages/playables-kit/src/index.ts) gồm createPlayablesKit với options languages, save, host và onWarning.

- createSaveStore(host, options) cùng hằng SAVE_LIMIT_BYTES, hằng SAVE_SOFT_LIMIT_BYTES và hàm measureSaveBytes nằm trong [save.ts](../../packages/playables-kit/src/save.ts).
- resolveLanguage(requested, supported) nằm trong [language.ts](../../packages/playables-kit/src/language.ts) và chỉ khớp exact rồi primary theo dấu gạch ngang.
- createLocalHost(options) trả LocalHost gồm calls, savedData, pause(), resume() và setAudioEnabled(enabled) ngoài giao diện PlayablesHost.
- findPlayablesSdk(scope) nằm trong [host.ts](../../packages/playables-kit/src/host.ts) và chỉ trả ytgame khi IN_PLAYABLES_ENV đúng bằng true.
- PLAYABLES_SDK_URL, ContentType, KitError, KitErrorCode và SdkCompat là các export phụ trợ cho host, lỗi và kiểm tra tương thích kiểu.
- Subpath test-hooks xuất khẩu publishDebugState, registerSaveRoundTrip, registerInvariants, e2eNumber, e2eBoolean, e2eString, e2eConfig và các type E2E đi kèm trong [test-hooks.ts](../../packages/playables-kit/src/test-hooks.ts).
- Giao diện PlayablesHost trong [host.ts](../../packages/playables-kit/src/host.ts) dòng 15 đến dòng 43 phủ đúng bề mặt SDK reference gồm game, system, engagement, health, ads, IN_PLAYABLES_ENV và SDK_VERSION.
- Ba API hidden trong [ytgame.d.ts](../../packages/playables-kit/types/ytgame.d.ts) là ads.requestAd, game.shareInviteCode và game.onGameDataAvailable đều bị loại đúng khỏi PlayablesHost.
- SdkCompat trong [host.ts](../../packages/playables-kit/src/host.ts) dòng 63 là bằng chứng biên dịch rằng đối tượng ytgame thật khớp PlayablesHost.

## Mức dùng thật trong src của game

Bảng dưới đây đếm số file gọi trong tổng 33 file src của hai game cũ và game-shell.

| API | Số file gọi | Ghi chú |
| --- | --- | --- |
| createPlayablesKit | 3 | mỗi nơi tiêu thụ một file src/kit.ts |
| findPlayablesSdk | 3 | truyền host tường minh vào createPlayablesKit |
| createLocalHost | 3 | nằm trong hàm localHost() tự chế của từng src/kit.ts |
| lifecycle.firstFrameReady() | 3 | mỗi boot-scene một lần |
| lifecycle.gameReady() | 3 | mỗi play-scene một lần |
| save.load() | 3 | mỗi boot-scene một lần |
| language() | 3 | mỗi boot-scene một lần |
| pause.onPause() | 3 | mỗi playables-bridge một lần |
| pause.onResume() | 3 | mỗi playables-bridge một lần |
| audio.subscribe() | 3 | mỗi playables-bridge một lần |
| save.save() | 3 file và 5 lần gọi | color-slide gọi 2 lần, tap-dot gọi 2 lần, template gọi 1 lần |
| sendScore() | 1 | chỉ tap-dot gọi trong play-scene |
| health.logError() | 5 file và 5 lần gọi | nằm trên các đường catch của boot-scene và play-scene |
| publishDebugState | 3 | mỗi play-scene một lần qua subpath test-hooks |
| e2eNumber | 2 | color-slide và tap-dot |
| e2eConfig | 1 | chỉ tap-dot đọc roundSeconds |
| registerSaveRoundTrip gọi trực tiếp | 0 | hook save đi qua options của publishDebugState |

Các API có 0 file gọi trong 33 file src gồm env, kit.host, lifecycle.phase, pause.paused, audio.enabled, save.current, save.flush, openVideo, openPlayable, health.logWarning, ads.interstitial, ads.rewarded và dispose.

Các export độc lập cũng có 0 file gọi trong 33 file src gồm createSaveStore, resolveLanguage, measureSaveBytes, SAVE_LIMIT_BYTES, SAVE_SOFT_LIMIT_BYTES, PLAYABLES_SDK_URL, ContentType, KitError, registerInvariants, e2eBoolean và e2eString.

- Từ ytgame chỉ xuất hiện trong comment của ba file playables-bridge chứ không có lời gọi SDK trực tiếp nào trong src.
- Từ navigator.language chỉ xuất hiện trong comment của ba file src/kit.ts chứ không có dòng đọc ngôn ngữ trình duyệt nào trong src.
- Từ localStorage có 0 lần xuất hiện trong 33 file src.
- Cả ba wrapper src/kit.ts đều truyền host tường minh theo mẫu findPlayablesSdk() rồi mới đến localHost() tự chế, nên đường mặc định createLocalHost() nằm trong kit không bao giờ chạy trên ba nơi tiêu thụ này.
- Repo-wide ngoài ba phạm vi src thì dispose, openVideo, openPlayable và ads.rewarded chỉ xuất hiện trong test của kit, còn PLAYABLES_SDK_URL không có nơi tiêu thụ nào ngoài định nghĩa và export của nó.

## Nguồn cấp B đã đọc toàn văn

Mỗi mục dưới đây là tài liệu chính thống của Google dành cho YouTube Playables và mang cấp bằng chứng B.

### SDK reference

Nguồn: [YouTube Playables SDK reference](https://developers.google.com/youtube/gaming/playables/reference/sdk), Google, cập nhật 2026-10-26, cấp bằng chứng B.
Đọc bởi: agent qua TinyFish fetch_content, toàn văn.
Trang này định nghĩa firstFrameReady là MUST và phải gọi trước gameReady, đồng thời cấm gọi gameReady khi màn hình tải vẫn còn hiện.
Trang này định nghĩa saveData nhận chuỗi well-formed UTF-16 tối đa 3 MiB và loadData trả chuỗi đã serialize để game tự phân tích.
Trang này cấm dùng hàm khác để xác định ngôn ngữ hoặc lưu lựa chọn ngôn ngữ vào cloud save thay vì getLanguage.
Trang này dạy kiểm IN_PLAYABLES_ENV bằng cách kết hợp typeof ytgame khác undefined với cờ đúng true và đưa ví dụ ghi localStorage khi chạy ngoài môi trường.

Trích: "The game MUST call this API" đối với firstFrameReady và "MUST NOT call this API when a loading screen is still shown" đối với gameReady.
Trích: "Do not use other functions to determine the user's language or locale, or store their language preference in the cloud save" đối với getLanguage.
Trích: "The game MUST use this API to update the game audio state" đối với onAudioEnabledChange.

### Getting started

Nguồn: [YouTube Playables SDK - Getting started](https://developers.google.com/youtube/gaming/playables/reference/getting_started), Google, cập nhật 2026-10-26, cấp bằng chứng B.
Đọc bởi: agent qua TinyFish fetch_content, toàn văn được trích xuất.
Trang này yêu cầu nạp SDK bằng thẻ script trước mọi mã game và phân biệt các tích hợp bắt buộc với tích hợp tùy chọn.
Trang này dẫn tới SDK reference để xem chi tiết triển khai và tới test suite để kiểm chứng tích hợp.
Phần ví dụ mã cho tích hợp bắt buộc bị công cụ trích xuất bỏ trống nên lượt này không suy ra MUST từ trang này mà lấy MUST từ trang Integration requirements và SDK reference.

Trích: "Import the YouTube Playables SDK by adding this line before any of your game code".

### Certification overview

Nguồn: [Certification](https://developers.google.com/youtube/gaming/playables/certification/requirements), Google, cập nhật 2026-10-26, cấp bằng chứng B.
Đọc bởi: agent qua TinyFish fetch_content, toàn văn.
Trang này mô tả chứng nhận là quá trình review toàn diện về tuân thủ API, Trust and Safety, Privacy, chính sách khác, lịch sử của creator và hiệu năng Playables trước đó.
Trang này định nghĩa MUST là yêu cầu tuyệt đối và nói một Playable không đạt MUST sẽ không được phép xuất bản trên YouTube.
Trang này cũng nói bản tiếng Anh của các yêu cầu là bản chuẩn để phân xử khi có tranh chấp.

Trích: "This word, or the terms REQUIRED or SHALL, means that the definition is an absolute requirement of the specification."

### Integration requirements

Nguồn: [Integration requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_integration), Google, cập nhật 2026-10-26, cấp bằng chứng B.
Đọc bởi: agent qua TinyFish fetch_content, toàn văn.
Trang này gồm sáu mục về nạp SDK, báo sẵn sàng, điểm số người dùng, cloud save, nút tắt tiếng và tạm dừng rồi tiếp tục.
Trang này cấm gọi gameReady khi còn phần tử không tương tác được và nói spinner tải chỉ biến mất sau lời gọi đó.
Trang này bắt buộc tôn trọng cài đặt âm thanh hệ thống và YouTube, bắt buộc dừng mọi thực thi sau onPause và cấm dùng Page Visibility API.
Trang này mô tả đợt flush cuối khi người dùng thoát game là best effort và chỉ lưu được tối đa 64 KiB.

Trích: "Game MUST await loadData before calling saveData" đối với cloud save.
Trích: "Game MUST NOT use any other mechanism to save user progress" đối với cloud save.
Trích: "Game MUST pause all execution after onPause is called" đối với pause và resume.

## Bảng đối chiếu MUST với kit

Bảng tổng hợp dưới đây không mang dòng Nguồn và không được dùng làm bằng chứng.

| Yêu cầu chính thức | Mức kit | Đánh giá |
| --- | --- | --- |
| Nạp SDK trước mọi mã game theo MUST | findPlayablesSdk chỉ đọc ytgame toàn cục và không nạp gì | Chưa bao phủ trong kit |
| firstFrameReady trước gameReady theo MUST | lifecycle giữ máy trạng thái và chặn gọi trùng | Đã bao phủ |
| gameReady chỉ khi sẵn sàng tương tác và không khi còn màn tải theo MUST và MUST NOT | kit bảo đảm thứ tự nhưng không biết màn hình nào đang hiện | Bao phủ sai một phần |
| saveData khi người chơi có tiến triển vật chất theo MUST | kit.save.save() chỉ lưu khi game chủ động gọi và không tự lưu giá trị hiện tại lúc pause | Bao phủ sai một phần |
| Không dùng cơ chế lưu tiến triển khác theo MUST NOT | local host giữ save trong bộ nhớ và không hề dùng localStorage | Đã bao phủ |
| Đợi loadData xong mới saveData theo MUST | save() từ chối bằng SAVE_BEFORE_LOAD khi load chưa xong | Đã bao phủ |
| Đọc được cloud save của bản cũ mà không lỗi hoặc crash theo MUST | envelope v và d cộng migrate tuỳ chọn, hỏng dữ liệu thì về initial | Đã bao phủ về không crash |
| Chuỗi save well-formed UTF-16 và tối đa 3 MiB theo SDK reference | đo độ dài nhân 2 rồi từ chối từ ngưỡng 3 MiB, JSON tự thoát lone surrogate | Đã bao phủ theo nghĩa an toàn |
| Tôn trọng YouTube audio qua isAudioEnabled và onAudioEnabledChange theo MUST | audio.subscribe gọi ngay trạng thái hiện tại rồi cập nhật khi đổi | Đã bao phủ |
| Không phát âm khi YouTube tắt tiếng và nút trong game không được ảnh hưởng đầu ra theo MUST | kit chỉ phát boolean enabled còn bridge của template mới đặt game.sound.mute | Bao phủ sai một phần |
| Không phát âm bất ngờ và tôn trọng volume thiết bị theo MUST | kit không có API âm lượng và không quản lý việc phát âm | Chưa bao phủ trong kit |
| Không nên hiện nút mute toàn cục trong game theo SHOULD NOT | kit không cung cấp nút tắt tiếng toàn cục nào | Đã bao phủ theo kiểu vắng mặt |
| Dừng mọi thực thi sau onPause và chỉ tiếp tục ở onResume theo MUST | kit phát thông báo và giữ cờ paused còn bridge mới dừng loop, render và âm thanh | Bao phủ sai một phần |
| Không dùng Page Visibility API theo MUST NOT | kit không dùng API này nhưng bridge phải gỡ listener HIDDEN và VISIBLE của Phaser | Bao phủ sai một phần |
| Lưu tiến triển khi onPause theo SHOULD | kit tự gọi save.flush() sau khi báo pause nhưng flush chỉ ghi các lệnh save đã xếp hàng sẵn | Bao phủ sai một phần |
| Ngôn ngữ chỉ qua getLanguage và không lưu vào cloud save theo SDK reference | language() chỉ đọc getLanguage rồi resolve ở bộ nhớ, không ghi save | Đã bao phủ |
| sendScore là MAY nhưng điểm tốt nhất gửi phải khớp điểm tốt nhất trong save theo MUST có điều kiện | kit chỉ kiểm số nguyên an toàn còn tap-dot gửi điểm của ván hiện tại thay vì bestScore trong save | Bao phủ sai một phần |

- Mẫu ở [boot-scene.ts](../../templates/game-shell/src/scenes/boot-scene.ts) dòng 42 cho load và language chạy song song với firstFrameRendered rồi mới vào play-scene nên thứ tự firstFrameReady trước gameReady nằm ở scene chứ không nằm ở kit.
- Mẫu ở [index.html](../../templates/game-shell/index.html) dòng 8 và dòng 9 đặt thẻ SDK chặn ở đầu head trước module game nên MUST nạp SDK trước mã game nằm ở tầng vỏ chứ không nằm ở kit.
- Mẫu ở [playables-bridge.ts](../../templates/game-shell/src/playables-bridge.ts) dòng 12 đến dòng 29 mới là nơi gỡ listener Page Visibility của Phaser, dừng loop và tắt toàn bộ âm thanh khi pause.
- Đường lỗi tải save trong boot-scene của template rơi về emptySave để vào game nhưng cờ loaded trong kit vẫn là false nên các lệnh save.save() sau đó sẽ bị từ chối bằng SAVE_BEFORE_LOAD.
- Hàm migrate do game tự viết nếu ném lỗi thì load() sẽ bị lỗi lây và promise đã lỗi bị giữ lại nên gọi load() lần hai không tải lại từ đầu.
- Hằng SAVE_SOFT_LIMIT_BYTES bằng 500 KiB trong [save.ts](../../packages/playables-kit/src/save.ts) dòng 7 không xuất hiện trong bốn trang chính thức đã đọc, vốn chỉ nêu trần 3 MiB và mốc flush cuối 64 KiB.
- Cách đo length nhân 2 trong [save.ts](../../packages/playables-kit/src/save.ts) dòng 55 đến dòng 57 là phỏng đoán xấu nhất nên một chuỗi toàn ký tự ASCII dưới 3 MiB thật vẫn có thể bị từ chối khi chạm ngưỡng nhân đôi.

## Local host và ngữ cảnh IN_PLAYABLES_ENV

- SDK reference dạy kết hợp typeof ytgame khác undefined với IN_PLAYABLES_ENV đúng true và ví dụ trong trang đó ghi localStorage khi chạy ngoài môi trường.
- findPlayablesSdk trong [host.ts](../../packages/playables-kit/src/host.ts) dòng 74 đến dòng 77 áp đúng phép kiểm tra này theo kiểu chỉ giữ ytgame khi IN_PLAYABLES_ENV bằng true.
- Comment trong [host.ts](../../packages/playables-kit/src/host.ts) dòng 71 và dòng 72 giải thích rằng SDK ngoài YouTube vẫn nạp script nhưng chạy dạng no-op nên không được dùng làm host.
- Local host ngược với ví dụ chính thức ở chỗ không ghi localStorage mà giữ save trong bộ nhớ của tiến trình trang như ghi rõ trong [local-host.ts](../../packages/playables-kit/src/local-host.ts) dòng 40 đến dòng 45.
- Lựa chọn giữ trong bộ nhớ khớp MUST NOT dùng cơ chế lưu tiến triển khác nhưng đánh đổi việc mất save sau mỗi lần tải lại trang khi phát triển cục bộ.
- Mặc định của local host là SDK_VERSION bằng local, ngôn ngữ en-US, âm thanh bật, save rỗng như người chơi lần đầu và rewarded luôn cấp thưởng.
- Ba wrapper src/kit.ts tự tạo local host với ngôn ngữ đọc từ query lang để xem trước tiếng Việt, còn kit mặc định không truyền host sẽ luôn là en-US.
- env của kit suy ra từ IN_PLAYABLES_ENV của host được chọn nên một host tự chế đặt sai cờ này có thể làm env lệch với host thật.
- kit.host lộ nguyên host nên game có thể bỏ qua kit và gọi SDK thô, dù cả ba nơi tiêu thụ hiện tại đều có 0 file dùng kit.host.

## Đề xuất giữ, đổi hoặc bỏ cho factory MVP

Bảng đề xuất dưới đây không mang dòng Nguồn và không được dùng làm bằng chứng.

| Thành phần | Đề xuất | Căn cứ ngắn |
| --- | --- | --- |
| lifecycle.firstFrameReady() và lifecycle.gameReady() | Giữ | lõi MUST và đang dùng ở cả ba nơi |
| pause.onPause() và pause.onResume() | Giữ | lõi MUST và bridge phụ thuộc trực tiếp |
| audio.subscribe() | Giữ | lõi MUST và subscribe đã gọi ngay trạng thái hiện tại |
| audio.enabled | Bỏ khỏi bề mặt công khai | 0 file gọi vì subscribe đã đủ thay thế |
| pause.paused | Bỏ khỏi MVP rồi thêm lại khi có consumer | 0 file gọi trong src |
| lifecycle.phase | Bỏ khỏi bề mặt công khai nhưng giữ máy trạng thái nội bộ | 0 file gọi nhưng thứ tự gọi vẫn cần chặn trùng |
| env | Bỏ | 0 file gọi và chỉ có ý nghĩa qua findPlayablesSdk |
| kit.host lộ thô | Bỏ khỏi PlayablesKit | 0 file gọi và mở đường bỏ qua mọi luật của kit |
| save.load() và save.save() | Giữ | lõi cloud save MUST và đang dùng ở cả ba nơi |
| save.current và save.flush() ở bề mặt game | Giữ flush cho đường pause còn lại đều thu hẹp nội bộ | cả hai đều 0 file gọi trong src nhưng flush là đường kit tự dùng |
| Tự flush save khi pause | Đổi hợp đồng rồi mới xét mã | hiện chỉ flush ghi đã xếp hàng chứ không serialize giá trị hiện tại |
| language() | Giữ | đang dùng ở cả ba nơi và là đường getLanguage duy nhất |
| resolveLanguage | Giữ nội bộ và giữ test riêng | 0 consumer ngoài nhưng tách được logic khớp ngôn ngữ để kiểm thử |
| Fallback khi getLanguage lỗi | Đổi sang luôn rơi về en | hợp đồng hiện tại rơi về phần tử đầu nên [vi, en] sẽ rơi về vi |
| sendScore() | Giữ và sửa mẫu gửi điểm | MAY chính thức nhưng tap-dot cần gửi bestScore trong save thay vì điểm ván |
| health.logError() | Giữ | đang dùng ở 5 file trên các đường lỗi |
| health.logWarning() | Bỏ khỏi MVP | 0 file gọi dù chỉ là một dòng chuyển thẳng rẻ |
| openVideo() và openPlayable() | Bỏ khỏi MVP | 0 file gọi và ngoài nhóm MUST của ticket này |
| ads.interstitial() và ads.rewarded() | Bỏ khỏi MVP | 0 file gọi và ngoài phạm vi vòng đời, lưu, âm thanh, ngôn ngữ |
| ContentType | Bỏ cùng openVideo và openPlayable | chỉ được kit dùng nội bộ cho hai hàm này |
| dispose() | Giữ | 0 consumer trong game nhưng cần cho test và tháo đăng ký SDK |
| createLocalHost và các điều khiển LocalHost | Giữ | ba wrapper dùng local host còn pause, resume, setAudioEnabled và calls phục vụ fake SDK ở tầng kiểm thử |
| createSaveStore độc lập | Thu về nội bộ package | 0 consumer trong src game, chỉ kit và test của kit dùng |
| measureSaveBytes và hai hằng dung lượng | Giữ nội bộ và rà lại hằng 500 KiB | chỉ save.ts và test dùng, còn 500 KiB chưa có căn cứ trong bốn trang đã đọc |
| PLAYABLES_SDK_URL | Bỏ hoặc bắt index.html của template dùng thật | 0 nơi tiêu thụ toàn repo ngoài định nghĩa |
| KitError | Giữ | chuẩn hoá lỗi SDK thành một đường bắt lỗi duy nhất cho game |
| findPlayablesSdk | Giữ | điểm kiểm tra IN_PLAYABLES_ENV duy nhất và đang dùng ở cả ba nơi |
| SdkCompat | Giữ nội bộ package | bằng chứng biên dịch khớp typings, game không cần dùng trực tiếp |
| test-hooks | Giữ tách subpath như hiện tại | publishDebugState dùng 3 nơi còn e2eBoolean, e2eString và registerInvariants thuộc hạ tầng kiểm thử dùng chung |
| types/ytgame.d.ts | Giữ | host tham chiếu triple-slash để SdkCompat bắt lệch SDK, phần API hidden đã bị loại đúng |

- ADR riêng cho playables-kit nên ghi rõ kit chỉ bảo đảm thứ tự vòng đời, chặn ghi trước tải, envelope có migrate, thông báo pause và âm thanh, khớp ngôn ngữ và chuẩn hoá lỗi.
- ADR riêng cho playables-kit nên ghi rõ game-shell và từng game vẫn chịu trách nhiệm nạp SDK trước mã game, gọi gameReady đúng lúc tương tác được, lưu tại milestone, dừng thật loop và render khi pause, và gửi bestScore khớp save khi dùng sendScore.
- Ba wrapper src/kit.ts của game nên được cân nhắc bỏ truyền host tường minh để kit tự chọn host, trừ khi cần query lang cho local host, vì cách truyền tường minh hiện tại làm đường mặc định của kit thành mã chết trên dữ liệu thật.
- Local host nên giữ trong bộ nhớ cho MVP thay vì học theo ví dụ localStorage trong SDK reference, vì repo cấm localStorage trong game và contract kiểm thử đã có fake host riêng của nó.
