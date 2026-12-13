# Đóng gói và nộp Portal: khâu kỹ thuật ngoài code game chặn ở cổng cuối

Ngày: 2026-12-12. Trạng thái: đóng băng; lượt chạy thử fixture ngày 2026-12-12, chờ người vận hành nộp thật trên Portal.

Câu hỏi: Chạy thử đóng gói ZIP bằng distHash và đối chiếu checklist nộp Portal hiện tại cho thấy khâu kỹ thuật nào ngoài code game có thể làm game đầu trượt ở cổng cuối?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md).
Hạn giờ: 1 giờ.
Điều kiện dừng: đóng gói thử trên fixture chạy thật có ghi ZIP và điểm chặn, và mọi khâu ngoài code game trong bảng đều có nguồn toàn văn hoặc ghi rõ chưa có bằng chứng.

## Đọc nhanh

- `factory package` chỉ khóa đúng bản đã verify PASS, chứ không tự kiểm entry point, tên file hay dung lượng của ZIP.
- Fixture thiếu `index.html` ở gốc và có tên file chứa dấu cách vẫn đóng gói thành công, trong khi readiness trên cùng fixture đó báo lỗi `entry` và `file-name`.
- Cổng cuối ngoài code game gồm kênh được onboard và có quyền quản lý kênh, trạng thái Private Preview chỉ theo lời mời, chọn entry point khi tải ZIP, metadata và thumbnail bắt buộc, xếp hạng IARC, và tối đa 10 game chờ review mỗi kênh.
- Checklist nội bộ trong repo đã nêu đúng IARC và giới hạn 10 game chờ duyệt, nhưng chưa nêu entry point, điều kiện kênh, Private Preview, bước Test trên bốn nền tảng, hay việc khóa sửa trong lúc đang review.

## Cách chạy thử

- Fixture tối thiểu được tạo trong thư mục tạm ngoài repo theo mẫu `markVerified` của [test-fixtures.ts](../../tools/factory/src/test-fixtures.ts).
- Fixture gồm `src/main.ts`, `package.json`, thư mục `dist/` và file `.factory/verify-report.json` tự dựng với `verdict` PASS, `mode` full, `sourceHash` và `distHash` tính bằng đúng hàm `hashSources` và `hashDirectory` của factory.
- Đường đóng gói được gọi là `packageGame` trong [package-game.ts](../../tools/factory/src/package-game.ts), tức đúng hàm mà lệnh `package` trong [cli.ts](../../tools/factory/src/cli.ts) gọi.
- Chạy thử dùng Node v24.23.0 tại máy này và thư mục fixture đã xóa sau khi chạy xong.
- Năm biến thể được chạy là happy, sửa `dist` sau verify, entry xấu kèm tên file xấu, verify fast, và sửa nguồn sau verify.
- Đối chiếu Portal dùng TinyFish search rồi fetch toàn văn tám URL trên developers.google.com, và chỉ nguồn toàn văn mới tính là bằng chứng.

## Bước đóng gói đã chạy thật

Bảng này là tổng hợp của lượt chạy thử và không phải bằng chứng ngoài.

| Biến thể | Kết quả | ZIP hoặc điểm chặn | Đối chiếu sau đóng gói |
| --- | --- | --- | --- |
| Happy | Đóng gói thành công | `cho-dem-abcdef1.zip`, 272 byte, chứa `assets/index.js` 6 byte và `index.html` 42 byte ở gốc ZIP | `distHash` tính lại sau đóng gói khớp báo cáo |
| Sửa `dist` sau verify | Bị chặn trước khi tạo ZIP | Thông báo dist khác bản đã verify | Không có ZIP mới |
| Thiếu `index.html` gốc và tên file có dấu cách | Đóng gói thành công | `cho-dem-abcdef1.zip`, 366 byte, chứa `home.html`, `assets/index.js` và `assets/my sprite.png` | `distHash` khớp, nhưng readiness báo lỗi `entry` và `file-name` trên cùng bản đó |
| Verify fast | Bị chặn trước khi tạo ZIP | Thông báo PASS fast chỉ có 1 viewport | Không có ZIP mới |
| Sửa nguồn sau verify | Bị chặn trước khi tạo ZIP | Thông báo nguồn đã đổi sau verify | Không có ZIP mới |

- Tên ZIP lấy tên game kèm 7 ký tự đầu của commit khi cây làm việc sạch, ngược lại lấy `src-` cộng 7 ký tự đầu của `sourceHash`, theo `buildVersion` trong [verified-build.ts](../../tools/factory/src/verified-build.ts).
- ZIP chứa mọi file đệ quy dưới `dist/` với đường dẫn tương đối dùng gạch chéo về phía trước và không có thư mục bao ngoài.
- Nội dung ZIP không được `packageGame` kiểm thêm lần nào sau khi khóa hash, nên mọi lỗi readiness chỉ bị chặn nếu lượt verify trước đó đã chạy readiness thật.
- `preview` dùng cùng cổng `assertVerifiedBuild` như `package`, nên preview trên web nội bộ không chứng minh ZIP đạt chuẩn Portal.

## Nguồn cấp B đã đọc toàn văn

Mỗi mục dưới đây là tài liệu chính thống của Google dành cho YouTube Playables và mang cấp bằng chứng B.

### Developer Portal

Nguồn: [YouTube Playables - Developer Portal](https://developers.google.com/youtube/gaming/playables/developer_portal), Google, cập nhật 2026-11-06, cấp bằng chứng B.
Đọc bởi: agent qua TinyFish fetch_content, toàn văn.
Trang này yêu cầu kênh đã được onboard vào YouTube Playables và người dùng có quyền quản lý kênh.
Trang này mô tả bốn bước Details, Test, Age rating và Review and publish.
Bước Details yêu cầu tải bundle ở định dạng ZIP, tuân thủ các yêu cầu quy định và chọn entry point của bundle.
Bước Details cũng yêu cầu metadata gồm tiêu đề, mô tả, thể loại, publisher và developer, cùng thumbnail theo từng tỉ lệ khung hình.
Bước Test cung cấp link xem trước trên YouTube và link chạy Playables Test Suite cho desktop web, mobile web, YouTube cho Android và YouTube cho iOS.
Game phải có xếp hạng IARC trước khi nộp review.
Mỗi kênh có tối đa 10 game đang chờ review tại một thời điểm.
Trong lúc chờ review thì không sửa được game, muốn sửa phải bấm Cancel review rồi nộp lại.
Kết quả review có dạng Ready to publish, Ready to publish kèm khuyến nghị thay đổi, hoặc Changes needed kèm danh sách lỗi cần sửa.
Portal gửi email khi review hoàn thành.
"Upload the Playable bundle in ZIP format while adhering to specified requirements, and select the bundle's entry point."
"Your game must have an age rating from the International Age Rating Coalition (IARC) before you can submit it for review."
"Each channel can have up to 10 games in review at a time."

### Developer Portal bản markdown

Nguồn: [Developer Portal bản markdown](https://developers.google.com/youtube/gaming/playables/developer_portal.md.txt), Google, ngày không ghi trên trích đoạn, cấp bằng chứng B.
Đọc bởi: agent qua TinyFish fetch_content, toàn văn.
Trang này có cảnh báo Private Preview không xuất hiện trong bản HTML mà fetch_content trả về ở lượt này.
Cảnh báo nói Portal đang ở Private Preview, tính năng có thể thay đổi và việc tham gia chỉ theo lời mời.
"At this time, the Playables Developer Portal is in Private Preview. Features are subject to change. Participation is by invitation only and may require additional agreements."

### Certification

Nguồn: [Certification](https://developers.google.com/youtube/gaming/playables/certification/requirements), Google, cập nhật 2026-10-26, cấp bằng chứng B.
Đọc bởi: agent qua TinyFish fetch_content, toàn văn.
Trang này nói mọi Playable đều qua review trước khi công khai.
Quá trình review xét cả tuân thủ API, Trust and Safety, Privacy, chính sách khác, lịch sử của creator và hiệu năng Playables trước đó.
Trang này định nghĩa MUST là yêu cầu tuyệt đối và nói Playable không đạt MUST sẽ không được phép xuất bản trên YouTube.
"If a Playable cannot meet any of such requirements, it will not be allowed to publish on YouTube."

### Stability and performance requirements

Nguồn: [Stability and performance requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability), Google, cập nhật 2026-10-26, cấp bằng chứng B.
Đọc bởi: agent qua TinyFish fetch_content, toàn văn.
Dung lượng tải ban đầu MUST dưới 30 MiB và SHOULD dưới 15 MiB.
Tổng bundle MUST mặc định dưới 250 MiB.
Mỗi file MUST dưới 30 MiB và SHOULD dưới 512 KiB.
Tên file trong bundle MUST chỉ chứa alphanumeric và các ký tự đặc biệt là `_`, `-`, `.`.
File chỉ được tham chiếu bằng đường dẫn tương đối.
Tổng số file trong bundle MUST tối đa 8000.
Trang này nói bundle analyzer kiểm tra ban đầu về dung lượng từng file, tổng dung lượng và tên file.
"Files in the game bundle MUST only contain alphanumeric and a few special characters: `_`, `-`, `.`."

### Design requirements

Nguồn: [Design requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_design), Google, cập nhật 2026-10-26, cấp bằng chứng B.
Đọc bởi: agent qua TinyFish fetch_content, toàn văn.
Developer MUST cung cấp mọi trường metadata bắt buộc khi dùng Developer Portal để xuất bản game.
Danh sách metadata gồm thumbnail nhiều tỉ lệ khung hình, mô tả game, tiêu đề game, thể loại game và thông tin publisher hoặc developer.
"Developer MUST provide all required metadata fields when using the Developer Portal to publish games."

### Integration requirements

Nguồn: [Integration requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_integration), Google, cập nhật 2026-10-26, cấp bằng chứng B.
Đọc bởi: agent qua TinyFish fetch_content, toàn văn.
Game MUST tải YouTube Playables SDK trước mọi mã game.
Game MUST gọi `saveData` khi người chơi có tiến trình vật chất và MUST NOT dùng cơ chế khác để lưu tiến trình.
Trang này là căn cứ ngoài cho các cổng readiness mà lượt chạy thử đối chiếu.

### Certification FAQ

Nguồn: [Certification FAQ](https://developers.google.com/youtube/gaming/playables/support/certification_faq), Google, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent qua TinyFish fetch_content, toàn văn.
Dung lượng ban đầu được đo bằng tổng byte đã tải tới lúc gọi `gameReady`.
FAQ trả lời không miễn trừ cho giới hạn dung lượng từng file và gọi giới hạn này là hard limit.
Để thấy dung lượng ban đầu thật cho bản đã tải lên, FAQ hướng dẫn dùng Test Suite trỏ vào `index.html` của bản đã tải lên Portal.
"No. The individual file size is a hard limit."

### Getting started

Nguồn: [YouTube Playables SDK - Getting started](https://developers.google.com/youtube/gaming/playables/reference/getting_started), Google, cập nhật 2026-10-26, cấp bằng chứng B.
Đọc bởi: agent qua TinyFish fetch_content, toàn văn.
Trang này nói một game should có file `index.html` trong thư mục gốc.
Trang này đưa đúng thẻ script SDK `v1` và yêu cầu thêm thẻ này trước mọi mã game.
"A game should have an `index.html` file in the root directory."

## Khâu kỹ thuật ngoài code game có thể chặn ở cổng cuối

Bảng này là tổng hợp của lượt nghiên cứu và không có dòng Nguồn theo quy tắc của factory/raw.

| Khâu | Điều cổng cuối đòi | Repo đã có cổng nào | Rủi ro cho game đầu |
| --- | --- | --- | --- |
| Trạng thái Portal | Private Preview, chỉ theo lời mời và có thể cần thỏa thuận bổ sung | Chưa ghi trong skills/package-game.md | Không có lời mời thì không nộp được dù ZIP đúng |
| Điều kiện kênh | Kênh phải được onboard và người nộp phải có quyền quản lý kênh | Chưa ghi trong skills/package-game.md | Tài khoản thường bị chặn ở bước đăng nhập Portal |
| Định dạng ZIP | Tải lên ở định dạng ZIP và tuân thủ các yêu cầu quy định | `packageGame` tạo ZIP bằng fflate từ `dist/` | Tên ZIP và cấu trúc thư mục của factory chưa từng được Portal thật chấp nhận kiểm chứng |
| Entry point | Phải chọn entry point của bundle ở bước Details | ZIP đặt file ở gốc và không ghi entry point vào đâu | Chọn sai file hoặc để entry không phải `index.html` gốc có thể làm game không khởi động trên Portal |
| Cấu trúc file trong ZIP | `index.html` ở gốc là hướng dẫn should, còn Portal cho chọn entry point | Readiness báo lỗi `entry` khi thiếu `index.html` gốc | Fixture chạy thử cho thấy `package` một mình vẫn đóng gói được bản thiếu entry chuẩn |
| Tên file | Chỉ alphanumeric và `_`, `-`, `.` | Readiness rule `file-name` báo lỗi từng đoạn đường dẫn | Fixture chạy thử cho thấy `package` một mình vẫn đóng gói được tên có dấu cách |
| Dung lượng và số file | Tổng dưới 250 MiB, mỗi file dưới 30 MiB, tối đa 8000 file | Readiness có các rule tương ứng | `package` không tự kiểm lại, nên chỉ an toàn khi verify trước đó đã chạy readiness thật |
| Thứ tự SDK | SDK MUST tải trước mọi mã game | Readiness rule `sdk-script` và Playables Kit | Fixture tối thiểu thiếu thẻ SDK vẫn đóng gói được |
| Metadata bắt buộc | Tiêu đề, mô tả, thể loại, publisher, developer và thumbnail từng tỉ lệ | Skills chỉ nhắc chung là metadata và thumbnail | Thiếu một trường hoặc sai tỉ lệ là lỗi nộp ở bước Details |
| Xếp hạng IARC | Phải có xếp hạng IARC trước khi nộp review | Skills và playables-checklist.md đã nhắc | Chưa có IARC thì không qua được bước Age rating |
| Giới hạn chờ review | Tối đa 10 game trong review mỗi kênh | Playables-checklist.md đã nhắc, skills chưa nhắc | Game thứ 11 bị lỗi ngay khi bấm Submit for review |
| Bước Test | Test trên desktop web, mobile web, Android và iOS kèm Test Suite | Repo có verify cục bộ ba khung hình và preview tự chạy | Lỗi chỉ lộ trên app thật sẽ lọt xuống Changes needed |
| Khóa sửa lúc review | Không sửa được trong lúc chờ review, phải Cancel review để sửa | Chưa ghi trong skills/package-game.md | Sửa nhầm đường có thể hủy lượt review đang chờ |
| Liên hệ phát hành | Certification nói quy trình phát hành qua Partner Manager | Chưa ghi trong skills/package-game.md | Chờ liên hệ có thể là nút cổ chai ngoài kỹ thuật |
| Giới hạn 200 game mỗi kênh | Playables-checklist.md ghi con số này | Không thấy trong toàn văn Portal đã fetch ở lượt này | Coi là chưa có bằng chứng toàn văn cho tới khi đối chiếu lại trên tài liệu được fetch |

## Đối chiếu checklist hiện tại trong repo

- [package-game.md](../../skills/package-game.md) nêu đúng trình tự chuyển sang main sạch, chạy full verify rồi đóng gói.
- [package-game.md](../../skills/package-game.md) nêu đúng việc người nộp tải ZIP lên Portal kèm metadata, thumbnail, xếp hạng IARC và tag accessibility.
- [playables-checklist.md](../../docs/engineering/playables-checklist.md) nêu đúng IARC, tối đa 10 game chờ duyệt và việc mọi cập nhật đều duyệt lại.
- Điểm thiếu lớn nhất trong skills là entry point, điều kiện kênh được onboard, quyền quản lý kênh và trạng thái Private Preview.
- Điểm thiếu thứ hai là giới hạn 10 game chờ review, bước Test trên bốn nền tảng, khóa sửa lúc review và đường liên hệ Partner Manager.
- Con số 200 game mỗi kênh trong playables-checklist.md chưa gặp trong toàn văn Portal đã fetch ở lượt này nên không dùng làm khẳng định ở đây.

## Checklist tay còn lại cho người vận hành

- Xác nhận kênh YouTube đã được onboard vào YouTube Playables và tài khoản nộp có quyền quản lý kênh trên YouTube Studio.
- Xác nhận Portal đã mở theo lời mời cho kênh đó và xử lý mọi thỏa thuận bổ sung nếu Portal yêu cầu.
- Chạy full verify trên commit phát hành sạch rồi đóng gói bằng `pnpm factory package <slug>`.
- Mở ZIP đã đóng gói và kiểm tra bằng mắt rằng `index.html` nằm ở gốc ZIP.
- Ở bước Details của Portal, tải ZIP đó lên và chọn đúng `index.html` làm entry point.
- Điền đủ tiêu đề, mô tả, thể loại, publisher và developer theo giới hạn ký tự mà Portal hiển thị.
- Tải thumbnail ở mọi tỉ lệ khung hình mà Portal yêu cầu và không đặt logo hay branding vào thumbnail.
- Xem lại cài đặt quảng cáo mặc định ở bước Details trước khi nộp.
- Chạy bước Test và mở link xem trước trên desktop web, mobile web, YouTube cho Android và YouTube cho iOS.
- Hoàn thành bước Age rating bằng IARC mới hoặc import IARC đã có khi nội dung không đổi so với khai báo trước.
- Kiểm tra kênh chưa chạm trần 10 game đang chờ review trước khi bấm Submit for review.
- Lưu email kết quả review và mọi mục Changes needed nguyên văn làm bằng chứng cho game thật.
- Sau khi có Ready to publish thì bấm Publish trên Portal, vì bước này nằm ngoài repo hoàn toàn.

## Giới hạn lượt này

- Lượt này không đăng nhập Portal, không tải fixture lên Portal và không nộp game thật.
- Lượt này không đo dung lượng tải ban đầu tới lúc gọi `gameReady` trên bản đã tải lên Portal.
- Mọi kết luận về việc Portal thật chấp nhận ZIP của factory đều là suy luận từ tài liệu cho tới khi có kết quả review thật.
- Các trang chính thức được đọc ở lượt này phần lớn không ghi ngày sửa, nên ngày đóng băng là ngày đọc ghi ở dòng trạng thái.
