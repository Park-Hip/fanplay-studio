# Nhập môn Fanplay Studio cho người mới

Ngày: 2026-12-12. Trạng thái: tài liệu nhập môn cho người vận hành chưa từng làm game, giải thích các khái niệm của repo bằng thuật ngữ lập trình web.

## Repo này là gì

Repo này là một game factory, tức một hệ thống sản xuất game Playables của YouTube bằng đội bot và các cổng kiểm tự động.
Sản phẩm cuối là các game web nhỏ chạy được ngay trong YouTube.
Mỗi game là một thư mục tự chứa trong `games/<slug>/`.
Các gói dùng chung nằm ở `packages/` và mẫu khởi đầu cho game mới nằm ở `templates/game-shell/`.
Phần còn lại của repo là máy móc sản xuất gồm đội bot, quy trình, lệnh kiểm tra và các cổng trên GitHub.

## Game Playables là một web app tĩnh chạy nhờ YouTube

Game không chạy trên máy chủ riêng của mình.
Game là một bundle tĩnh gồm `index.html` cùng JavaScript và hình ảnh đóng trong một file ZIP.
YouTube tải bundle đó về và chạy nó như một trang bị nhúng.
Mọi dữ liệu của game phải nằm trong bundle và không được gọi máy chủ ngoài lúc chơi, trừ các API của Google hoặc YouTube được tài liệu cho phép rõ.
Vì chạy nhờ YouTube nên game nói chuyện với trang chủ qua một SDK truy cập bằng biến toàn cục `window.ytgame`.
SDK đó cung cấp vòng đời, lưu tiến trình lên mây, tạm dừng khi người chơi bị gián đoạn, ngôn ngữ của người chơi, trạng thái âm thanh, gửi điểm và quảng cáo.
Game phải tải thẻ SDK trước mọi mã game của mình.
Game báo `firstFrameReady` khi hiện khung hình đầu tiên.
Game báo `gameReady` khi người chơi tương tác được.
Báo `gameReady` khi màn hình tải còn hiện sẽ trượt chứng nhận.
Dữ liệu lưu gửi qua `saveData` là một chuỗi tối đa 3 MiB và phải tải xong bằng `loadData` trước khi ghi.
Game không được dùng `localStorage` hay cơ chế khác để lưu tiến trình trong môi trường YouTube.
Khi bị ngắt bởi cuộc gọi hoặc quảng cáo, YouTube gọi `onPause` và game phải dừng mọi thực thi cho tới khi có `onResume`.
Tự dùng Page Visibility API để tạm dừng là bị cấm.
`getLanguage` cho biết locale của người chơi và game bắt buộc hỗ trợ tiếng Anh.
Không được đọc `navigator.language` để lấy ngôn ngữ.
Khi chạy ngoài YouTube trên trình duyệt thường, SDK thật không tồn tại.
Repo giải quyết điểm này bằng một host giả lập tại chỗ để game vẫn chạy được lúc phát triển.

## Cấu trúc một game

`BRIEF.md` trong thư mục game là đặc tả gồm vòng chơi cốt lõi, điều khiển và bảng tiêu chí nghiệm thu.
Mỗi dòng tiêu chí ghi hành động, kết quả mong đợi, kiểm bằng gì và kiểm được thế nào.
`src/main.ts` là điểm vào của game.
`src/scenes/` chứa các màn hình chơi theo thư viện Phaser.
Game loop của Phaser hiểu đơn giản là mỗi khung hình thư viện gọi hàm cập nhật của scene với thời gian trôi qua.
`src/kit.ts` là cầu nối duy nhất được phép gọi SDK.
`e2e/gameplay.spec.ts` là test chơi thật mô phỏng thao tác chạm và chuột rồi kiểm tra trạng thái game đổi đúng hay không.
Test cần tua thời gian một cách tất định nên game phơi ra các hook kiểm thử thường gọi là DebugState.
DebugState cho phép test đọc điểm số hiện tại và bảo game chạy trước một khoảng thời gian cho trước thay vì chờ thời gian thật.
Ba khung hình kiểm tra là điện thoại dọc, máy tính ngang và khung vuông, vì lỗi bố cục thường chỉ xuất hiện ở một khung.

## playables-kit là lớp bọc SDK

Gói `packages/playables-kit` là adapter nằm giữa game và SDK thật.
Game gọi qua kit thay vì gọi thẳng `window.ytgame` để repo kiểm soát các bất biến khó.
Kit duy trì máy trạng thái vòng đời và chặn gọi trùng `firstFrameReady` và `gameReady`.
Kit chặn ghi dữ liệu trước khi tải xong bằng lỗi riêng của nó.
Dữ liệu lưu đi qua một phong bì có số phiên bản và hàm di chuyển dữ liệu cũ khi cấu trúc đổi.
Kit tự xả hàng đợi ghi mỗi khi tạm dừng.
Âm thanh đi qua subscribe nhận trạng thái bật tắt hiện tại rồi các thay đổi sau đó.
Ngôn ngữ đi qua `getLanguage` rồi khớp chuỗi đầy đủ trước và rơi về phần tử đầu danh sách khi lỗi.
Host thật là đối tượng `ytgame` của YouTube.
Local host là bản giả trong bộ nhớ dùng khi chạy ngoài YouTube.
Một số API của kit như quảng cáo và mở video hiện chưa có game nào tiêu thụ, phần này đang chờ ADR riêng của kit phân xử giữ hay bỏ.

## readiness-check là phép quét tĩnh trên bản dựng

Readiness là cổng kiểm chạy trên thư mục `dist/` sau bước build, trước khi đóng gói nộp cổng.
Nó giống một linter cộng ngân sách dung lượng cho bundle cuối.
Trần cứng của YouTube là tổng bundle dưới 250 MiB.
Mỗi file đơn lẻ phải dưới 30 MiB và đây là giới hạn cứng không miễn trừ.
Tổng số file tối đa là 8000.
Tên file chỉ chứa alphanumeric và các ký tự đặc biệt là gạch dưới, gạch ngang và dấu chấm.
File chỉ được tham chiếu bằng đường dẫn tương đối.
Thẻ SDK phải đứng trước mọi script của game.
Một nhóm pattern tĩnh bị cảnh báo gồm `eval`, Web Worker, WebAssembly, đọc ngôn ngữ của trình duyệt, lưu bằng cơ chế khác và Page Visibility API.
Allowlist trong factory cho phép thừa nhận từng warning kèm lý do, và lệnh chạy strict sẽ biến warning chưa thừa nhận thành lỗi fail.
Readiness PASS chỉ là cổng tĩnh ở máy nhà.
Readiness PASS không đồng nghĩa được YouTube chứng nhận, vì chứng nhận còn xem hành vi lúc chạy, nội dung, xếp hạng tuổi IARC, metadata khi nộp và lịch sử kênh.
ADR-003 đã chấp nhận đổi cách đo dung lượng tải khởi đầu sang byte tải thật tới lúc gọi `gameReady()` và tách mức của Portal khỏi mức của factory cho từng rule.

## verify là đường ống kiểm tra tất định

Lệnh `pnpm factory verify <slug>` chạy sáu bước và dừng ngay ở bước hỏng đầu tiên.
Sáu bước đó là định dạng và lint, kiểm tra kiểu, build ra `dist/`, kiểm readiness tĩnh, rồi chạy test đầu cuối bằng Playwright.
Test đầu cuối gồm lớp contract chung cho mọi game và lớp gameplay riêng của từng game.
Lớp contract kiểm thứ tự vòng đời, lưu và khôi phục dữ liệu, đóng băng lúc tạm dừng, cấm Page Visibility, chuyển đổi tắt tiếng, ngôn ngữ và chuỗi thao tác chạm lẫn chuột.
Lớp monkey tự sinh các thao tác ngẫu nhiên theo hạt giống cố định rồi kiểm tra không có lỗi bảng điều khiển và bất biến của game không bị phá.
Mọi test đầu cuối chạy với SDK giả được tiêm vào thay cho bản thật, đồng hồ giả có bước 16 mili giây, và mọi request ra ngoài localhost đều bị chặn.
Chế độ `--fast` chỉ chạy một khung hình điện thoại dọc cho vòng sửa ở máy nhà.
Chế độ full chạy đủ ba khung hình và là điều kiện bắt buộc trước khi ship.

## Vòng đời của một báo cáo verify

Sau khi chạy xong, verify ghi một báo cáo tại `.factory/verify-report.json` trong thư mục game.
Báo cáo ghi kết luận PASS hay FAIL, chế độ full hay fast, thời điểm bắt đầu, commit lúc chạy, cờ cây có bẩn hay không, danh sách bước kèm thời gian từng bước, ảnh bằng chứng, mã lượt chạy và đường dẫn log.
Khi PASS ở chế độ full, báo cáo mang thêm `sourceHash` là hàm băm của mã nguồn trong thư mục game và `distHash` là hàm băm của toàn bộ thư mục `dist/`.
`sourceHash` bỏ qua các thư mục `node_modules`, `dist`, `test-results`, `playwright-report` và `.factory`.
Khi một bản dựng sắp rời factory để mở PR, xem trước hoặc đóng ZIP, cổng `assertVerifiedBuild` kiểm tra lại rằng không có lượt verify đang chạy dở, trạng thái gần nhất là PASS, báo cáo là PASS ở chế độ full, mã nguồn không đổi so với `sourceHash`, và thư mục `dist/` không đổi so với `distHash`.
Nhờ vậy việc sửa code sau khi verify mà không chạy lại sẽ bị cổng từ chối.
ADR-004 đã chấp nhận sự thật là các hàm băm này công khai và báo cáo tự ghi được trong thư mục game, nên cổng cục bộ chỉ chống sửa đổi tình cờ chứ không chống giả mạo có chủ ý.
Bằng chứng cứng cho merge là máy chủ GitHub chạy lại kiểm tra trên đúng commit của PR.
Từ ADR-004, đường mở PR và đóng gói còn phải từ chối khi HEAD khác commit trong báo cáo hoặc khi cây làm việc bẩn.

## Luồng một game đi qua factory

Ý tưởng của người vận hành được Chief viết thành `BRIEF.md` và chờ người duyệt.
Chief chia game thành các issue nhỏ có thứ tự phụ thuộc.
Builder làm từng issue thành một pull request vào nhánh `game/<slug>` và tự bật tự gộp sau khi verify đạt.
Máy chủ chạy lại CI gồm kiểm tra chung và chính sách PR trên đúng commit của pull request.
Reviewer là một bot khác model xem diff và ảnh ba khung hình rồi duyệt hoặc yêu cầu sửa trên đúng SHA đó.
Đủ các issue thì Chief mở pull request phát hành vào `main` và người vận hành duyệt gộp.
Người đóng gói ZIP khớp `distHash` đã PASS và nộp lên Developer Portal bằng tay.
Nộp Portal thành công là mốc cuối của MVP vì đó là cổng ngoài hệ thống mà factory không tự chấm được.
Các luật như không sửa file contract trong game hay không làm yếu kiểm tra được thi hành bằng cổng trên máy chủ chứ không chỉ bằng lời dặn.

## Thuật ngữ hay gặp

- Bundle là toàn bộ file tĩnh của game đóng trong một ZIP nộp lên Portal.
- Host là đối tượng `ytgame` của YouTube hoặc bản giả lập tại chỗ của nó khi chạy ngoài YouTube.
- Scene là một màn hình chơi của Phaser, và game loop là nhịp thư viện gọi cập nhật mỗi khung hình.
- Contract là bộ test chung mọi game phải đạt, đóng băng trong gói dùng chung và game không được tự sửa bản sao của nó.
- Monkey là chương trình tự sinh thao tác ngẫu nhiên theo hạt giống cố định để tìm lỗi phá trạng thái.
- `distHash` là dấu vân tay của bản dựng cuối, dùng để chứng minh bản sắp nộp đúng là bản đã được kiểm tra.
