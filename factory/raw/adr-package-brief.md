# Brief chuẩn bị ADR cho đóng gói và nộp Portal

Ngày: 2026-12-12. Trạng thái: hồ sơ chuẩn bị cho lượt grill, chưa chốt quyết định, chưa tạo ADR và chưa nộp Portal thật.

Câu hỏi: Package có tự kiểm entry point, tên file, dung lượng và thẻ SDK trước khi tạo ZIP ở mức nào, checklist tay nộp Portal gồm onboard kênh, Private Preview, chọn entry point, metadata, thumbnail, IARC và khóa sửa lúc review ra sao, và bằng chứng nộp thành công nào đóng gate cuối của MVP?
Quyết định mở khóa: một ADR riêng cho đóng gói và nộp Portal theo [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) phần mỗi thành phần trên đường MVP cần một ADR riêng sau spike.
Hạn giờ: 2 giờ.
Điều kiện dừng: người vận hành chốt từng câu hỏi dưới đây kèm bằng chứng đã thu hoặc rủi ro chấp nhận tạm thời và không câu hỏi nào bị ghi cứng bằng suy luận từ tài liệu khi Portal thật mới phân xử được.

## Đọc nhanh

- `packageGame` hiện chỉ khóa đúng bản đã verify PASS rồi tạo ZIP từ `dist/` chứ không tự kiểm entry point, tên file, dung lượng hay thẻ SDK.
- Lượt đóng gói thử trên fixture cho thấy bản thiếu `index.html` ở gốc và có tên file chứa dấu cách vẫn đóng gói thành công trong khi readiness báo lỗi trên cùng bản đó.
- Cổng ngoài code game gồm kênh được onboard, quyền quản lý kênh, Private Preview theo lời mời, chọn entry point khi tải ZIP, metadata và thumbnail bắt buộc, xếp hạng IARC và khóa sửa lúc đang review.
- Brief này chỉ chuẩn bị hồ sơ để grill và không tự chốt thay người vận hành, không tạo ADR, không đăng nhập Portal và không nộp Portal thật.

## Căn cứ đã đọc

- Ticket gốc được đọc ở [33-adr-package-portal.md](../../.scratch/fanplay-factory-mvp/issues/33-adr-package-portal.md).
- Findings đóng gói đã đóng băng được đọc ở [package-portal-submission.md](package-portal-submission.md) và là căn cứ chứa kết quả chạy fixture cùng bằng chứng tài liệu Portal cấp B đã thu.
- Code đóng gói hiện tại được đọc ở [package-game.ts](../../tools/factory/src/package-game.ts), [verified-build.ts](../../tools/factory/src/verified-build.ts) và [preview.ts](../../tools/factory/src/preview.ts).
- Bước readiness trong verify được đọc ở [verify.ts](../../tools/factory/src/verify.ts).
- Hàm kiểm readiness hiện có được đọc ở [check.ts](../../packages/readiness-check/src/check.ts) và [index.ts](../../packages/readiness-check/src/index.ts).
- Trình tự nộp hiện tại trong repo được đọc ở [package-game.md](../../skills/package-game.md) và [playables-checklist.md](../../docs/engineering/playables-checklist.md).
- Trạng thái vòng đời game trong factory được đọc ở [workspace.ts](../../tools/factory/src/workspace.ts).

## Q1 - Checklist tay nộp Portal đặt onboard kênh và quyền quản lý ra sao?

- Hiện trạng: [package-game.md](../../skills/package-game.md) dòng 21 chỉ nói người nộp tải ZIP lên Developer Portal kèm metadata, thumbnail, xếp hạng IARC và tag accessibility.
- Hiện trạng: [playables-checklist.md](../../docs/engineering/playables-checklist.md) dòng 29 chỉ ghi xếp hạng IARC, tối đa 10 game chờ duyệt và việc mọi cập nhật đều duyệt lại ở cột nơi kiểm là người nộp.
- Hiện trạng: trường kênh trong [workspace.ts](../../tools/factory/src/workspace.ts) dòng 33 đến 34 vẫn nullable và chưa có cổng nào bắt buộc kênh đã được onboard trước khi đóng gói.
- Kết quả đóng gói thử trên fixture đã chạy: lượt fixture chỉ gọi đóng gói cục bộ và không đăng nhập Portal nên không có kết quả onboard hay quyền quản lý nào.
- Kết quả đóng gói thử trên fixture đã chạy: biến thể happy tạo ZIP thành công trong thư mục tạm nhưng kết quả đó không chứng minh tài khoản nộp vào được Developer Portal.
- Bằng chứng tài liệu Portal đã thu: Developer Portal yêu cầu kênh đã được onboard vào YouTube Playables và người dùng phải có quyền quản lý kênh theo findings ở [package-portal-submission.md](package-portal-submission.md).
- Bằng chứng tài liệu Portal đã thu: Certification nói quá trình review xét cả lịch sử của creator và hiệu năng Playables trước đó nên điều kiện kênh nằm ngoài phạm vi kiểm của `verify`.
- Đề xuất của brief: đặt xác nhận kênh đã onboard và tài khoản nộp có quyền quản lý kênh làm bước 0 bắt buộc trong checklist tay trước khi chạy verify phát hành và đóng gói.
- Đề xuất của brief: chỉ ghi bằng chứng đạt bước 0 bằng tên kênh, ngày xác nhận và quyền quản lý đã kiểm trên YouTube Studio rồi che mọi thông tin đăng nhập hay token khi lưu.
- Phần bắt buộc do người vận hành làm trên tài khoản thật: người vận hành tự đăng nhập tài khoản thật, tự xác nhận kênh đã onboard và tự xử lý quyền quản lý kênh trên YouTube Studio.

## Q2 - Private Preview theo lời mời được xử lý trong checklist thế nào?

- Hiện trạng: [package-game.md](../../skills/package-game.md) và [playables-checklist.md](../../docs/engineering/playables-checklist.md) đều chưa ghi trạng thái Private Preview hay điều kiện tham gia theo lời mời.
- Hiện trạng: findings đối chiếu checklist hiện tại kết luận điểm thiếu lớn nhất trong skills gồm entry point, điều kiện kênh được onboard, quyền quản lý kênh và trạng thái Private Preview tại [package-portal-submission.md](package-portal-submission.md).
- Kết quả đóng gói thử trên fixture đã chạy: lượt fixture không đăng nhập Portal và không tải fixture lên Portal nên không kiểm được lời mời hay thỏa thuận bổ sung nào.
- Bằng chứng tài liệu Portal đã thu: bản markdown của Developer Portal cảnh báo Portal đang ở Private Preview, tính năng có thể thay đổi và việc tham gia chỉ theo lời mời kèm khả năng cần thêm thỏa thuận.
- Đề xuất của brief: đặt xác nhận Portal đã mở theo lời mời cho kênh nộp và đã xử lý thỏa thuận bổ sung nếu Portal yêu cầu làm điều kiện tiên quyết trước lịch nộp trong checklist tay.
- Đề xuất của brief: ghi trạng thái Private Preview là rủi ro thời điểm trong ADR và chốt mốc xem lại khi Portal thay đổi điều kiện tham gia thay vì ghi cứng như luật vĩnh viễn.
- Phần bắt buộc do người vận hành làm trên tài khoản thật: người vận hành tự xác nhận thư mời trên tài khoản thật và tự chấp nhận mọi thỏa thuận bổ sung mà Portal yêu cầu.

## Q3 - Package tự kiểm entry point, tên file, dung lượng và thẻ SDK trước khi tạo ZIP hay chỉ dựa vào verify trước đó?

- Hiện trạng: [package-game.ts](../../tools/factory/src/package-game.ts) dòng 11 đến 21 gọi `assertVerifiedBuild` rồi liệt kê mọi file đệ quy dưới `dist/` và ghi thẳng ZIP mà không kiểm thêm nội dung bundle.
- Hiện trạng: [verified-build.ts](../../tools/factory/src/verified-build.ts) dòng 12 đến 48 chỉ khóa trạng thái PASS, chế độ full, `sourceHash` và `distHash` rồi trả báo cáo verify.
- Hiện trạng: [verify.ts](../../tools/factory/src/verify.ts) dòng 144 chạy bước readiness sau build và trước e2e nên đường chuẩn qua full verify đã chặn phần lớn lỗi tĩnh trước khi package chạy.
- Hiện trạng: [preview.ts](../../tools/factory/src/preview.ts) dòng 41 dùng cùng cổng `assertVerifiedBuild` như package nên preview trên web nội bộ không chứng minh ZIP đạt chuẩn Portal.
- Kết quả đóng gói thử trên fixture đã chạy: biến thể happy tạo `cho-dem-abcdef1.zip` 272 byte chứa `index.html` 42 byte ở gốc ZIP và `assets/index.js` 6 byte theo findings ở [package-portal-submission.md](package-portal-submission.md).
- Kết quả đóng gói thử trên fixture đã chạy: biến thể thiếu `index.html` gốc và có tên file `assets/my sprite.png` vẫn tạo ZIP 366 byte thành công với `distHash` khớp sau đóng gói.
- Kết quả đóng gói thử trên fixture đã chạy: cùng biến thể xấu đó bị readiness báo lỗi `entry` và lỗi `file-name` nên package một mình đã lọt hai lỗi mà verify có readiness mới chặn được.
- Kết quả đóng gói thử trên fixture đã chạy: ba biến thể sửa `dist` sau verify, verify fast và sửa nguồn sau verify đều bị chặn trước khi tạo ZIP nhờ khóa hash và điều kiện mode full.
- Bằng chứng tài liệu Portal đã thu: Getting started nói một game should có file `index.html` trong thư mục gốc và đưa thẻ script SDK `v1` phải thêm trước mọi mã game.
- Bằng chứng tài liệu Portal đã thu: Stability đặt MUST cho tổng bundle dưới 250 MiB, mỗi file dưới 30 MiB, tối đa 8000 file và tên file chỉ chứa alphanumeric cùng `_`, `-`, `.`.
- Bằng chứng tài liệu Portal đã thu: Stability nói bundle analyzer kiểm tra ban đầu về dung lượng từng file, tổng dung lượng và tên file trước khi bundle đi xa hơn.
- Bằng chứng tài liệu Portal đã thu: Integration đặt MUST cho việc game tải YouTube Playables SDK trước mọi mã game.
- Đề xuất của brief: chốt package tự kiểm lại các luật tĩnh quyết định tính hợp lệ của bundle trên đúng `dist/` sẽ đóng thay vì chỉ dựa vào lượt verify trước đó.
- Đề xuất của brief: giữ khóa PASS full cùng `sourceHash` và `distHash` làm điều kiện nền của package và chỉ coi kiểm tĩnh trong package là lớp chặn cuối cho artifact nộp.
- Đề xuất của brief: ghi thẳng trong ADR rằng PASS của verify một mình không đủ làm bằng chứng ZIP nộp được khi package chưa tự kiểm entry point, tên file, dung lượng và thẻ SDK.
- Phần bắt buộc do người vận hành làm trên tài khoản thật: người vận hành chạy full verify trên commit phát hành sạch rồi đóng gói ngay trên `dist/` đó và không sửa tay `dist/` hay ZIP ở giữa hai lệnh.

## Q4 - Lệnh package thực thi các kiểm nào và bằng cơ chế nào?

- Hiện trạng: [check.ts](../../packages/readiness-check/src/check.ts) dòng 207 đến 246 cung cấp `checkBuild` quét bundle, entry, HTML, CSS và JS rồi áp allowlist cùng cờ strict để phân xử đạt hay không.
- Hiện trạng: [check.ts](../../packages/readiness-check/src/check.ts) dòng 63 đến 125 phát error cho số file, tổng dung lượng và dung lượng từng file đồng thời phát error `file-name` cho từng đoạn đường dẫn xấu.
- Hiện trạng: [check.ts](../../packages/readiness-check/src/check.ts) dòng 214 đến 221 phát error `entry` khi thiếu `index.html` ở gốc build.
- Hiện trạng: [check.ts](../../packages/readiness-check/src/check.ts) dòng 155 đến 183 phát error `sdk-script` khi thiếu SDK, SDK đứng sau script khác hoặc thẻ SDK có thuộc tính làm đổi thứ tự thực thi.
- Hiện trạng: [index.ts](../../packages/readiness-check/src/index.ts) dòng 1 đến 3 đã xuất `checkBuild`, `loadAllowList` và `formatReport` để nơi gọi trong factory dùng lại thay vì tự viết danh sách luật thứ hai.
- Hiện trạng: [package-game.ts](../../tools/factory/src/package-game.ts) dòng 18 đến 20 ghi ZIP trực tiếp ra đích cuối ngay sau khi đọc file mà chưa gọi `checkBuild`.
- Kết quả đóng gói thử trên fixture đã chạy: fixture tối thiểu thiếu thẻ SDK vẫn đóng gói được theo bảng đối chiếu trong findings ở [package-portal-submission.md](package-portal-submission.md).
- Kết quả đóng gói thử trên fixture đã chạy: biến thể sửa `dist` sau verify bị chặn vì `distHash` lệch chứ không phải vì package tự phát hiện lỗi entry hay lỗi tên file.
- Bằng chứng tài liệu Portal đã thu: FAQ nói giới hạn dung lượng từng file lẻ là hard limit và không miễn trừ nên kiểm dung lượng trong package phải dừng ở mức error không thương lượng.
- Đề xuất của brief: chốt package gọi `checkBuild` trên `dist/` hiện có theo đúng allowlist của game và chế độ strict như khi chạy readiness trong verify trước khi ghi ZIP.
- Đề xuất của brief: dùng lại một nguồn luật readiness duy nhất cho cả verify và package để ADR tránh tạo danh sách kiểm riêng dễ lệch theo thời gian.
- Đề xuất của brief: chốt các nhóm chặn cứng tối thiểu trong package gồm `entry`, `file-name`, `max-total-size`, `max-file-size`, `max-files` và `sdk-script` trên artifact sắp đóng.
- Đề xuất của brief: chốt package không build lại, không chạy e2e và không đo initial bundle bằng runtime vì build lại phá khóa `distHash` còn e2e và runtime thuộc bước verify.
- Đề xuất của brief: chốt package chỉ ghi ZIP đích sau khi kiểm pass và báo nguyên văn finding kèm rule, file và thông điệp khi kiểm fail.
- Phần bắt buộc do người vận hành làm trên tài khoản thật: người vận hành dừng nộp ngay khi package báo finding và sửa nguồn qua đường verify phát hành thay vì tự sửa tay trong `dist/` hay trong ZIP.

## Q5 - Chọn entry point khi tải ZIP lên Portal ra sao?

- Hiện trạng: [package-game.ts](../../tools/factory/src/package-game.ts) dòng 15 đến 20 đặt mọi file của `dist/` vào gốc ZIP theo đường dẫn tương đối dùng gạch chéo về phía trước và không có thư mục bao ngoài.
- Hiện trạng: [package-game.md](../../skills/package-game.md) dòng 21 chưa nhắc bước chọn entry point khi tải ZIP lên Portal.
- Hiện trạng: [verified-build.ts](../../tools/factory/src/verified-build.ts) dòng 51 đến 55 chỉ sinh tên phiên bản cho ZIP từ commit sạch hoặc `sourceHash` chứ không ghi entry point vào bất kỳ metadata nào trong repo.
- Kết quả đóng gói thử trên fixture đã chạy: ZIP happy chứa `index.html` ở gốc ZIP nên người nộp có ứng viên entry point chuẩn để chọn ở bước Details.
- Kết quả đóng gói thử trên fixture đã chạy: ZIP xấu chứa `home.html` và thiếu `index.html` gốc vẫn được tạo thành công nên bước chọn tay có thể chọn nhầm file không khởi động được game.
- Bằng chứng tài liệu Portal đã thu: Developer Portal yêu cầu tải bundle ở định dạng ZIP, tuân thủ các yêu cầu quy định và chọn entry point của bundle ở bước Details.
- Bằng chứng tài liệu Portal đã thu: Getting started nói một game should có file `index.html` trong thư mục gốc nhưng Portal vẫn bắt người nộp chọn entry point tường minh khi tải lên.
- Đề xuất của brief: chốt chuẩn factory là `index.html` ở gốc ZIP và checklist tay bắt buộc người nộp chọn đúng file đó làm entry point ở bước Details.
- Đề xuất của brief: ghi trong ADR rằng entry point là lựa chọn tường minh của người nộp trên Portal tại thời điểm tải lên còn trách nhiệm của factory là bảo đảm ứng viên chuẩn tồn tại qua kiểm trong package.
- Đề xuất của brief: cấm coi việc ZIP có `home.html` hay file HTML lồng sâu là đạt vì fixture đã chứng minh package hiện tạo được dạng đó.
- Phần bắt buộc do người vận hành làm trên tài khoản thật: người vận hành mở ZIP đã đóng gói kiểm tra bằng mắt rằng `index.html` nằm ở gốc rồi chọn đúng file đó khi tải lên Portal.

## Q6 - Metadata và thumbnail từng tỉ lệ được điền theo chuẩn nào?

- Hiện trạng: [package-game.md](../../skills/package-game.md) dòng 21 chỉ nhắc chung metadata, thumbnail, xếp hạng IARC và tag accessibility mà không liệt kê trường bắt buộc hay tỉ lệ thumbnail.
- Hiện trạng: [playables-checklist.md](../../docs/engineering/playables-checklist.md) dòng 25 cấm logo trong tiêu đề hay thumbnail nhưng chưa liệt kê đủ trường metadata của bước Details.
- Hiện trạng: [workspace.ts](../../tools/factory/src/workspace.ts) dòng 26 đến 35 chỉ giữ slug, title, status, template, createdAt và channel của game chứ chưa giữ mô tả, thể loại, publisher, developer hay nguồn thumbnail.
- Kết quả đóng gói thử trên fixture đã chạy: fixture chỉ chứa `src/main.ts`, `package.json`, `dist/` và báo cáo verify tự dựng nên không có metadata hay thumbnail nào được đóng trong ZIP.
- Bằng chứng tài liệu Portal đã thu: Design đặt MUST cho việc developer cung cấp mọi trường metadata bắt buộc khi dùng Developer Portal để xuất bản game gồm thumbnail nhiều tỉ lệ, mô tả, tiêu đề, thể loại và thông tin publisher hoặc developer.
- Bằng chứng tài liệu Portal đã thu: Developer Portal mô tả bước Details yêu cầu metadata gồm tiêu đề, mô tả, thể loại, publisher và developer cùng thumbnail theo từng tỉ lệ khung hình.
- Đề xuất của brief: chốt checklist tay buộc người nộp điền đủ tiêu đề, mô tả, thể loại, publisher và developer theo giới hạn ký tự mà Portal hiển thị tại thời điểm nộp.
- Đề xuất của brief: chốt checklist tay buộc tải thumbnail ở mọi tỉ lệ khung hình mà Portal yêu cầu trong lượt nộp đó và kiểm tra trực tiếp trên màn hình Details thay vì khóa danh sách tỉ lệ trong repo.
- Đề xuất của brief: giữ luật cấm logo hay branding trong thumbnail trong checklist tay và đối chiếu với luật giao diện trong [playables-checklist.md](../../docs/engineering/playables-checklist.md) dòng 25.
- Đề xuất của brief: ghi trong ADR rằng metadata và thumbnail nằm ngoài ZIP do `packageGame` tạo nên PASS của package không chứng minh bước Details đạt.
- Phần bắt buộc do người vận hành làm trên tài khoản thật: người vận hành tự điền metadata trên Portal, tự tải thumbnail từng tỉ lệ và tự xem lại cài đặt quảng cáo mặc định ở bước Details trước khi nộp.

## Q7 - IARC và khóa sửa lúc đang review được xử lý ra sao?

- Hiện trạng: [package-game.md](../../skills/package-game.md) dòng 21 đã nhắc xếp hạng IARC nhưng chưa nói IARC là điều kiện trước khi nộp review.
- Hiện trạng: [playables-checklist.md](../../docs/engineering/playables-checklist.md) dòng 29 đã nhắc IARC và tối đa 10 game chờ duyệt nhưng chưa ghi khóa sửa trong lúc chờ review.
- Hiện trạng: findings kết luận skills chưa nhắc giới hạn 10 game chờ review, khóa sửa lúc review và đường liên hệ Partner Manager tại [package-portal-submission.md](package-portal-submission.md).
- Kết quả đóng gói thử trên fixture đã chạy: lượt fixture không đăng nhập Portal và không nộp review nên không tạo được IARC và không kiểm được khóa sửa nào.
- Bằng chứng tài liệu Portal đã thu: Developer Portal nói game phải có xếp hạng IARC trước khi nộp review theo câu trích trong findings ở [package-portal-submission.md](package-portal-submission.md).
- Bằng chứng tài liệu Portal đã thu: Developer Portal cho mỗi kênh tối đa 10 game đang chờ review tại một thời điểm theo câu trích trong findings ở [package-portal-submission.md](package-portal-submission.md).
- Bằng chứng tài liệu Portal đã thu: Developer Portal nói trong lúc chờ review thì không sửa được game và muốn sửa phải bấm Cancel review rồi nộp lại.
- Bằng chứng tài liệu Portal đã thu: Developer Portal mô tả bốn bước Details, Test, Age rating và Review and publish với bước Test gồm link xem trước cùng Test Suite trên bốn nền tảng.
- Đề xuất của brief: đặt IARC mới hoàn thành hoặc IARC đã import hợp lệ làm cổng bắt buộc ngay trước Submit for review trong checklist tay.
- Đề xuất của brief: đặt kiểm tra kênh chưa chạm trần 10 game chờ review làm cổng ngay trước Submit for review trong cùng checklist tay.
- Đề xuất của brief: chốt trong lúc chờ review thì cấm sửa bundle, metadata hay thumbnail trừ khi người vận hành chủ động Cancel review và chấp nhận vòng nộp từ đầu.
- Đề xuất của brief: ghi trong ADR rằng Cancel review là quyết định không đảo ngược của lượt nộp hiện tại nên phải do người vận hành bấm trên tài khoản thật.
- Phần bắt buộc do người vận hành làm trên tài khoản thật: người vận hành tự hoàn thành IARC, tự kiểm trần chờ review và tự quyết định Cancel review khi cần sửa nóng game đang chờ duyệt.

## Q8 - Bằng chứng nào tính là nộp thành công để đóng gate cuối của MVP?

- Hiện trạng: [workspace.ts](../../tools/factory/src/workspace.ts) dòng 29 đến 30 khai trạng thái vòng đời game là draft rồi in-review rồi ready rồi submitted rồi live mà chưa gắn định nghĩa bằng chứng cho từng chuyển trạng thái.
- Hiện trạng: [package-game.md](../../skills/package-game.md) dòng 21 chỉ nói người nộp cập nhật trạng thái submitted trong `game.json` qua PR riêng nếu cần mà không nêu bằng chứng Portal nào phải thu.
- Hiện trạng: [playables-checklist.md](../../docs/engineering/playables-checklist.md) dòng 29 ghi mọi cập nhật đều duyệt lại ở mức người nộp nhưng chưa phân biệt ZIP đã đóng, lượt nộp đã tiếp nhận và kết quả review.
- Kết quả đóng gói thử trên fixture đã chạy: ZIP happy 272 byte tại máy cục bộ chỉ chứng minh package tạo artifact thành công chứ không chứng minh Portal tiếp nhận hay review xong.
- Kết quả đóng gói thử trên fixture đã chạy: năm biến thể fixture đều dừng ở cổng cục bộ của factory và không có biến thể nào đi qua bước Details, Test, Age rating hay Review and publish của Portal.
- Bằng chứng tài liệu Portal đã thu: Developer Portal mô tả kết quả review có dạng Ready to publish, Ready to publish kèm khuyến nghị thay đổi hoặc Changes needed kèm danh sách lỗi cần sửa.
- Bằng chứng tài liệu Portal đã thu: Developer Portal nói Portal gửi email khi review hoàn thành và bước cuối của quy trình gồm Review and publish nằm trên Portal.
- Bằng chứng tài liệu Portal đã thu: Certification nói Playable không đạt MUST sẽ không được phép xuất bản trên YouTube nên trạng thái review thay đổi trọng lượng pháp lý của lượt nộp.
- Đề xuất của brief: chốt ZIP đã tạo, ảnh màn hình tải lên hay lời khai đã nộp đều chưa tính là bằng chứng đóng gate cuối của MVP.
- Đề xuất của brief: chốt mốc nộp thành công để đóng gate cuối là Portal tiếp nhận lượt nộp cho đúng kênh, đúng game và đúng ZIP đã khóa kèm trạng thái chờ review nhìn thấy được trên Portal.
- Đề xuất của brief: chốt hồ sơ bằng chứng tối thiểu gồm tên ZIP, commit phát hành, `distHash` tương ứng, ngày nộp, kênh nộp và bản trích trạng thái chờ review đã che thông tin đăng nhập lưu ngoài repo.
- Đề xuất của brief: chốt email kết quả Ready to publish hoặc Ready to publish kèm khuyến nghị là bằng chứng của mốc publish sẵn sàng chứ không thay thế bằng chứng tiếp nhận lượt nộp ở gate MVP.
- Đề xuất của brief: chốt chỉ cập nhật trạng thái submitted sau khi đã có bằng chứng Portal tiếp nhận và ghi rõ PR cập nhật trạng thái không tự tạo bằng chứng nộp.
- Phần bắt buộc do người vận hành làm trên tài khoản thật: người vận hành tự bấm Submit for review và tự bấm Publish khi có Ready to publish trên Portal thật vì cả hai thao tác nằm ngoài repo.

## Q9 - Lỗi nộp từ Portal mở lại kết luận của game ra sao?

- Hiện trạng: [package-game.md](../../skills/package-game.md) dòng 21 chưa có đường xử lý khi Portal trả Changes needed hay khi người nộp phải Cancel review để sửa game.
- Hiện trạng: [playables-checklist.md](../../docs/engineering/playables-checklist.md) dòng 29 chỉ ghi mọi cập nhật đều duyệt lại mà chưa phân loại lỗi bundle, lỗi metadata và lỗi runtime trên nền tảng thật.
- Hiện trạng: [workspace.ts](../../tools/factory/src/workspace.ts) dòng 29 đến 30 không khai chuyển trạng thái ngược khi lượt nộp bị từ chối hay bị hủy nên submitted có thể bị giữ sai cho bản đã hỏng.
- Kết quả đóng gói thử trên fixture đã chạy: biến thể thiếu entry và tên file xấu vẫn qua package cục bộ nên ADR cần đường mở lại khi Portal hoặc đối chiếu tay phát hiện lỗi mà cổng cục bộ đã lọt.
- Kết quả đóng gói thử trên fixture đã chạy: ba biến thể bị khóa hash và mode chặn trước ZIP cho thấy lỗi phát hiện sớm ở factory rẻ hơn lỗi Portal trả về sau khi đã nộp.
- Bằng chứng tài liệu Portal đã thu: Developer Portal nói kết quả Changes needed kèm danh sách lỗi cần sửa và muốn sửa trong lúc chờ review thì phải Cancel review rồi nộp lại.
- Bằng chứng tài liệu Portal đã thu: Certification nói Playable không đạt MUST sẽ không được phép xuất bản nên Changes needed về MUST làm mất hiệu lực kết luận nộp thành công của bundle đó.
- Bằng chứng tài liệu Portal đã thu: Developer Portal cung cấp bước Test trên desktop web, mobile web, YouTube cho Android và YouTube cho iOS nên lỗi chỉ lộ trên app thật vẫn có thể quay lại thành Changes needed.
- Đề xuất của brief: chốt lỗi Changes needed làm mất hiệu lực bằng chứng nộp thành công của nguyên ZIP đó cho tới khi bản sửa được verify, đóng gói lại và Portal tiếp nhận lượt nộp mới.
- Đề xuất của brief: chốt lỗi entry, tên file, dung lượng hay thẻ SDK từ Portal mở lại trực tiếp Q3 và Q4 đồng thời cấm nộp lại nguyên ZIP đã bị bắt lỗi đó.
- Đề xuất của brief: chốt lỗi metadata, thumbnail hay IARC sửa ở checklist tay trên Portal mà không đổi `distHash` thì không mở lại kiểm trong package nhưng vẫn mở lại bước Details hoặc Age rating tương ứng.
- Đề xuất của brief: chốt lỗi runtime hoặc lỗi nền tảng từ bước Test mở lại cổng verify liên quan và yêu cầu biến thể sửa đi qua full verify cùng package mới trước khi nộp lại.
- Đề xuất của brief: chốt kết quả Ready to publish kèm khuyến nghị thay đổi không mở lại kết luận nộp thành công mà chỉ ghi khuyến nghị vào hồ sơ để xử lý ở vòng cập nhật sau.
- Đề xuất của brief: chốt sau Cancel review để sửa thì trạng thái submitted của bản cũ không được giữ nguyên mà phải hạ về trạng thái chưa nộp cho tới khi có bằng chứng tiếp nhận mới theo Q8.
- Phần bắt buộc do người vận hành làm trên tài khoản thật: người vận hành lưu nguyên văn email và danh sách Changes needed đã che thông tin đăng nhập rồi tự quyết định Cancel review trên Portal thật khi cần sửa.

## Thứ tự chốt đề xuất khi grill

- Chốt Q1 và Q2 trước vì onboard, quyền quản lý và lời mời Private Preview là điều kiện ngoài code có thể chặn toàn bộ lượt nộp dù ZIP đúng.
- Chốt Q3 tiếp theo vì nguyên tắc package tự kiểm hay dựa vào verify quyết định toàn bộ kiến trúc cổng cuối trong factory.
- Chốt Q4 sau Q3 vì danh sách kiểm và cơ chế gọi `checkBuild` chỉ có nghĩa khi đã chốt nguyên tắc tự kiểm.
- Chốt Q5 sau nhóm kiểm trong package vì entry point chuẩn ở gốc ZIP là đầu ra trực tiếp của các kiểm đã chốt.
- Chốt Q6 sau Q5 vì metadata và thumbnail thuộc bước Details cùng bước chọn entry point khi tải ZIP lên Portal.
- Chốt Q7 sau Q6 vì IARC, trần chờ review và khóa sửa lúc review là các cổng ngay trước và ngay sau Submit for review.
- Chốt Q8 sau Q7 vì định nghĩa nộp thành công phải dựa trên toàn bộ chuỗi Details, Test, Age rating và Review and publish đã chốt.
- Chốt Q9 sau cùng vì đường mở lại kết luận chỉ phân loại được khi đã chốt bằng chứng nộp thành công ở Q8.

## Phần đủ điều kiện ghi thẳng vào ADR ngay sau grill

- Ghi thẳng trình tự chuẩn là full verify trên commit phát hành sạch rồi mới đóng gói và nộp theo [package-game.md](../../skills/package-game.md) dòng 9 đến 21.
- Ghi thẳng `index.html` ở gốc ZIP là chuẩn entry point của factory dựa trên hướng dẫn should của Getting started và yêu cầu chọn entry point của Portal.
- Ghi thẳng ngưỡng bundle tĩnh gồm tổng dưới 250 MiB, từng file dưới 30 MiB, tối đa 8000 file và tên file chỉ chứa ký tự cho phép theo Stability.
- Ghi thẳng SDK phải tải trước mọi mã game theo Integration và Getting started.
- Ghi thẳng điều kiện kênh được onboard, quyền quản lý kênh, Private Preview theo lời mời, IARC trước review, trần 10 game chờ review và khóa sửa lúc review theo Developer Portal.
- Ghi thẳng ba dạng kết quả review là Ready to publish, Ready to publish kèm khuyến nghị hoặc Changes needed kèm danh sách lỗi theo Developer Portal.

## Phần phải ghi là rủi ro chấp nhận tạm thời trong ADR

- Ghi rủi ro tạm thời khi package chưa tự kiểm theo Q3 và Q4 vì ZIP lọt lỗi entry, lỗi tên file hoặc thiếu SDK chỉ lộ ở đối chiếu tay hay ở Portal.
- Ghi rủi ro tạm thời khi Private Preview thay đổi điều kiện tham gia vì checklist tay có thể lỗi thời trước lượt nộp thật tiếp theo.
- Ghi rủi ro tạm thời khi danh sách tỉ lệ thumbnail phụ thuộc màn hình Portal tại thời điểm nộp nên repo không khóa được con số cố định cho mọi lượt.
- Ghi rủi ro tạm thời khi initial bundle chưa được package đo bằng runtime tới lúc gọi `gameReady()` nên kiểm tĩnh trong package không thay thế Test Suite trên bản đã tải lên.
- Ghi rủi ro tạm thời khi chưa từng có Portal thật chấp nhận ZIP của factory cho tới khi lượt nộp đầu có bằng chứng tiếp nhận và kết quả review nguyên văn.

## Bằng chứng phải thu trước khi chốt cứng các dòng còn tranh

- Thu kết quả đóng gói lại trên fixture xấu sau khi package tự kiểm để khẳng định ZIP thiếu entry, tên file xấu và thiếu SDK đều bị chặn trước khi ghi ZIP.
- Thu xác nhận onboard kênh và quyền quản lý trên tài khoản thật cùng trạng thái lời mời Private Preview cho kênh nộp đầu.
- Thu bản trích trạng thái Portal cho lượt nộp đầu gồm đúng tên ZIP, commit phát hành và trạng thái chờ review đã che thông tin đăng nhập.
- Thu email kết quả review nguyên văn cho lượt nộp đầu ở dạng Ready to publish, Ready to publish kèm khuyến nghị hoặc Changes needed kèm danh sách lỗi.
- Thu kết quả bước Test trên desktop web, mobile web, YouTube cho Android và YouTube cho iOS cho bản đã tải lên Portal thay vì chỉ dựa vào preview nội bộ.
