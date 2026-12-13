# Brief chuẩn bị ADR cho game-shell và gói e2e

Ngày: 2026-12-12. Trạng thái: hồ sơ chuẩn bị cho lượt grill, chưa chốt quyết định và chưa tạo ADR.

Câu hỏi: Template game-shell đóng gói kèm lockfile và ngữ cảnh workspace ra sao gồm những file nào và cài trong CI ở đâu, fake SDK bổ sung các hành vi bị che ở mức nào gồm từ chối async, giới hạn saveData, pause ngắn không bảo đảm resume, sendScore, ContentType, getLanguage và tải SDK chậm hoặc lỗi mạng, và test fixture tối thiểu nào chạy trong CI của factory mới?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) về việc giữ, đổi hay bỏ game-shell và gói e2e cho factory mới; brief này chỉ chuẩn bị hồ sơ để grill và không tự chốt thay người vận hành.
Hạn giờ: 2 giờ.
Điều kiện dừng: Người vận hành chốt hoặc hoãn tường minh từng quyết định theo thứ tự đề xuất dưới đây thành giữ, đổi hay bỏ kèm mức fake phải mô phỏng, và phần chờ prototype tiêm lỗi hoặc chạy SDK thật được ghi thành điều kiện mở lại thay vì ngầm coi là đã chứng minh.

## Đọc nhanh

- Bản sao nguyên vẹn của riêng template không cài đặt được vì thiếu lockfile riêng và thiếu ngữ cảnh workspace bao quanh.
- Khi khôi phục ngữ cảnh workspace tối thiểu gồm gốc workspace, lockfile gốc, ba gói nội bộ và tệp cấu hình gốc thì cài đặt, build, readiness, typecheck và contract một khung hình đều đạt trong prototype đã chạy thật.
- Fake SDK hiện luôn phân giải gần như mọi lời gọi async thành công nên các nhánh lỗi của game và của kit không được contract chạm tới.
- Kit đã tự vệ một phần cho save, điểm số và ngôn ngữ nhưng contract chưa tiêm lỗi tương ứng để chứng minh các lớp tự vệ đó.
- Brief này không sửa fake SDK, không tạo ADR và không chạy kiểm tra nào trong lượt grill.

## Căn cứ đã đọc

- Findings đóng băng ở [game-shell-fresh-install.md](game-shell-fresh-install.md) là căn cứ prototype cài mới và bảng hành vi SDK bị fake che cho brief này.
- Findings đóng băng ở [e2e-contract-monkey-effectiveness.md](e2e-contract-monkey-effectiveness.md) là căn cứ số lỗi contract và monkey bắt được trên ba game cũ cho quyết định test fixture tối thiểu.
- Code template được đọc ở [package.json của game-shell](../../templates/game-shell/package.json).
- Code template được đọc ở [tsconfig.json của game-shell](../../templates/game-shell/tsconfig.json).
- Code template được đọc ở [index.html của game-shell](../../templates/game-shell/index.html).
- Code template được đọc ở [contract.spec.ts của game-shell](../../templates/game-shell/e2e/contract.spec.ts) và [playwright.config.ts của game-shell](../../templates/game-shell/playwright.config.ts).
- Code fake SDK được đọc ở [fake-sdk.ts](../../packages/playables-e2e/src/fake-sdk.ts).
- Code fixture và contract được đọc ở [fixtures.ts](../../packages/playables-e2e/src/fixtures.ts), [contract.ts](../../packages/playables-e2e/src/contract.ts), [config.ts](../../packages/playables-e2e/src/config.ts) và [monkey.ts](../../packages/playables-e2e/src/monkey.ts).
- Code kit bao quanh SDK được đọc ở [host.ts](../../packages/playables-kit/src/host.ts), [save.ts](../../packages/playables-kit/src/save.ts), [kit.ts](../../packages/playables-kit/src/kit.ts) và [errors.ts](../../packages/playables-kit/src/errors.ts).
- Typings được đọc ở [ytgame.d.ts](../../packages/playables-kit/types/ytgame.d.ts).
- Gốc workspace được đọc ở [package.json gốc](../../package.json), [pnpm-workspace.yaml](../../pnpm-workspace.yaml) và [.npmrc](../../.npmrc).
- CI hiện hành được đọc ở [ci.yml](../../.github/workflows/ci.yml).
- Ticket gốc được đọc ở [32-adr-game-shell-e2e.md](../../.scratch/fanplay-factory-mvp/issues/32-adr-game-shell-e2e.md).

## Danh sách quyết định và đề xuất một dòng

1. Template đóng gói kèm lockfile là câu hỏi nền về đơn vị tái lập, và brief đề xuất template không mang lockfile riêng mà chỉ tái lập trong workspace với lockfile gốc repo là nguồn khóa duy nhất.
2. Ngữ cảnh workspace tối thiểu và nơi cài trong CI là câu hỏi quyết định file nào phải đi cùng template, và brief đề xuất liệt kê tường minh gốc workspace, lockfile gốc, ba gói nội bộ và tệp gốc rồi cài đóng băng tại gốc workspace trong CI.
3. Cơ chế từ chối async bằng SdkError là câu hỏi nền của fake SDK, và brief đề xuất thêm tiêm lỗi có cấu hình theo từng lời gọi async với mặc định giữ nguyên hành vi phân giải thành công hiện tại.
4. Giới hạn 3 MiB và UTF-16 của saveData là câu hỏi quyết định fake có tự kiểm payload hay dựa vào kit, và brief đề xuất fake từ chối payload vượt giới hạn hoặc không well-formed bằng SdkError mang mã đúng loại.
5. Pause ngắn không bảo đảm resume là câu hỏi quyết định contract có ca trục xuất không, và brief đề xuất thêm một ca pause rồi không bao giờ resume để kiểm nhánh flush save trong cửa sổ ngắn.
6. SendScore từ chối số vượt MAX_SAFE_INTEGER là câu hỏi quyết định lớp kiểm thứ hai nằm ở fake, và brief đề xuất fake từ chối mọi giá trị không phải số nguyên an toàn thay vì dựa hoàn toàn vào kit.
7. Thuộc tính ContentType trên ytgame thật là câu hỏi quyết định fake có gắn enum runtime hay không, và brief đề xuất fake gắn VIDEO bằng 0 và PLAYABLE bằng 1 khớp hằng số kit đang dùng.
8. GetLanguage bị từ chối là câu hỏi quyết định nhánh rơi về en có vào contract hay không, và brief đề xuất thêm cấu hình từ chối getLanguage kèm một ca trình duyệt kiểm rơi về en.
9. Mô phỏng tải SDK chậm hoặc lỗi mạng là câu hỏi quyết định mức độ mô phỏng ở tầng fixture, và brief đề xuất chỉ thêm chế độ route chậm và hủy theo lựa chọn cho test riêng chứ không mặc định trong contract.
10. Test fixture tối thiểu trong CI của factory mới là câu hỏi tổng hợp mọi quyết định trên, và brief đề xuất giữ nền bảy test contract cộng monkey có seed trên ba khung với ca lỗi mới chủ yếu ở tầng unit của fake.

## Quyết định 1: Template đóng gói kèm lockfile riêng hay chỉ khóa qua lockfile gốc repo?

- Hiện trạng: Ba phụ thuộc của template đều dùng giao thức workspace tại [package.json của game-shell](../../templates/game-shell/package.json) dòng 15-24.
- Hiện trạng: Lệnh tạo game mới chỉ sao chép thư mục template sang games rồi đổi tên gói tại [new-game.ts](../../tools/factory/src/new-game.ts) dòng 32-41.
- Hiện trạng: Thư mục template không chứa pnpm-lock.yaml và prototype bản sao đứng một mình bị chặn ngay ở cài đóng băng.
- Bằng chứng prototype đã chạy: Bản sao nguyên vẹn đứng một mình thất bại với ERR_PNPM_NO_LOCKFILE trong 0,32 giây theo bảng bước cài mới của [game-shell-fresh-install.md](game-shell-fresh-install.md).
- Bằng chứng prototype đã chạy: Bản đối chứng có lockfile gốc chép vào đạt cài đóng băng trong 7,13 giây khi chạy dưới Node v24.23.0 theo bảng đối chứng của [game-shell-fresh-install.md](game-shell-fresh-install.md).
- Đề xuất của brief: ADR nên ghi template không mang lockfile riêng và lockfile gốc repo là nguồn khóa duy nhất cho mọi game tạo từ template.
- Đề xuất của brief: ADR nên bỏ cách diễn đạt template đứng một mình là game tự chứa hoàn toàn khi template còn phụ thuộc workspace như hiện tại.
- Phương án thay thế: Phát hành template kèm lockfile snapshot riêng và đổi ba phụ thuộc workspace sang bản phát hành cố định nếu muốn bản sao độc lập thật sự cài được ngoài repo.
- Bằng chứng còn thiếu: Prototype chưa đo cài đặt trên máy lạnh không có bộ nhớ đệm pnpm ấm nên thời lượng lấy từ bộ nhớ đệm có sẵn không đại diện cho CI lạnh.
- Bằng chứng còn thiếu: Chưa có test nào đo độ lệch giữa lockfile gốc và bất kỳ lockfile snapshot riêng nào nếu phương án thay thế được chọn.

## Quyết định 2: Ngữ cảnh workspace tối thiểu gồm file nào và cài trong CI ở đâu?

- Hiện trạng: Gốc workspace liệt kê packages, templates, games và tools làm thành viên tại [pnpm-workspace.yaml](../../pnpm-workspace.yaml) dòng 1-5.
- Hiện trạng: Gốc repo đặt engines.node từ 24 trở lên và packageManager pnpm 10.19.0 tại [package.json gốc](../../package.json) dòng 6-9.
- Hiện trạng: Gốc repo đặt engine-strict bằng true tại [.npmrc](../../.npmrc) dòng 1.
- Hiện trạng: Tsconfig của template mở rộng tệp cơ sở ở hai cấp trên thư mục template tại [tsconfig.json của game-shell](../../templates/game-shell/tsconfig.json) dòng 1-2.
- Hiện trạng: Ba gói nội bộ mà template cần nằm ở [package.json của playables-kit](../../packages/playables-kit/package.json), [package.json của playables-e2e](../../packages/playables-e2e/package.json) và [package.json của readiness-check](../../packages/readiness-check/package.json).
- Hiện trạng: Gói e2e tự nó lại phụ thuộc playables-kit theo giao thức workspace tại [package.json của playables-e2e](../../packages/playables-e2e/package.json) dòng 13-16.
- Hiện trạng: CI hiện hành cài đóng băng tại gốc workspace rồi mới cài Chromium cho gói e2e tại [ci.yml](../../.github/workflows/ci.yml) dòng 36-39.
- Bằng chứng prototype đã chạy: Bản đối chứng chỉ bổ sung pnpm-workspace.yaml, pnpm-lock.yaml, package.json gốc, tsconfig.base.json, .npmrc và ba thư mục packages rồi đạt build, readiness, typecheck và contract theo [game-shell-fresh-install.md](game-shell-fresh-install.md).
- Bằng chứng prototype đã chạy: Cài đặt dưới Node mặc định v22.21.0 của máy chủ bị chặn bởi ERR_PNPM_UNSUPPORTED_ENGINE trong bản đối chứng.
- Đề xuất của brief: Ngữ cảnh tối thiểu nên gồm pnpm-workspace.yaml, pnpm-lock.yaml, package.json gốc, .npmrc, tsconfig.base.json và ba thư mục packages playables-kit, playables-e2e cùng readiness-check đi kèm chính template.
- Đề xuất của brief: CI của factory mới nên cài đóng băng tại gốc workspace như CI hiện hành tại [ci.yml](../../.github/workflows/ci.yml) dòng 36-39 chứ không cài trong thư mục template hay thư mục game.
- Đề xuất của brief: ADR nên ghi bộ ba điều kiện máy gồm Node từ 24 trở lên theo engines ở gốc, pnpm theo packageManager ở gốc và Chromium cho Playwright là một phần của ngữ cảnh cài.
- Phương án thay thế: Dựng bản sao workspace tối thiểu ngoài cây repo trong mỗi lượt CI để kiểm riêng khả năng cài của template thay vì dựa vào cài tại gốc workspace đầy đủ.
- Bằng chứng còn thiếu: Prototype chưa chạy trên máy không có bộ đệm Chromium của Playwright nên lệnh cài trình duyệt trong CI lạnh chưa có bằng chứng thời lượng hay đường dẫn lỗi.
- Bằng chứng còn thiếu: Chưa tách được tệp nào trong danh sách tối thiểu là bắt buộc cho từng bước cài, build, typecheck và contract bằng cách loại dần từng tệp.

## Quyết định 3: Fake SDK từ chối async bằng SdkError ở mức nào và tiêm lỗi ra sao?

- Hiện trạng: Fake phân giải loadData ngay với save đã cấu hình mà không có đường từ chối tại [fake-sdk.ts](../../packages/playables-e2e/src/fake-sdk.ts) dòng 63-67.
- Hiện trạng: Fake chỉ từ chối saveData trước loadData bằng Error thông thường không mang errorType tại [fake-sdk.ts](../../packages/playables-e2e/src/fake-sdk.ts) dòng 68-73.
- Hiện trạng: Fake phân giải getLanguage ngay theo thẻ đã cấu hình tại [fake-sdk.ts](../../packages/playables-e2e/src/fake-sdk.ts) dòng 80-83.
- Hiện trạng: Fake phân giải sendScore và openYTContent mà không kiểm tham số tại [fake-sdk.ts](../../packages/playables-e2e/src/fake-sdk.ts) dòng 85-94.
- Hiện trạng: Fake luôn phân giải quảng cáo rewarded bằng true và quảng cáo interstitial luôn thành công tại [fake-sdk.ts](../../packages/playables-e2e/src/fake-sdk.ts) dòng 103-112.
- Hiện trạng: Cấu hình fake hiện chỉ có language, audioEnabled và savedData tại [fake-sdk.ts](../../packages/playables-e2e/src/fake-sdk.ts) dòng 6-10.
- Hiện trạng: Kit chuẩn hóa lỗi từ chối bằng cách đọc trường errorType dạng số rồi ánh xạ sang KitError tại [errors.ts](../../packages/playables-kit/src/errors.ts) dòng 38-45.
- Đối chiếu SDK chính thống: Typings khai báo SdkErrorType gồm UNKNOWN, API_UNAVAILABLE, INVALID_PARAMS và SIZE_LIMIT_EXCEEDED tại [ytgame.d.ts](../../packages/playables-kit/types/ytgame.d.ts) dòng 29-48.
- Đối chiếu SDK chính thống: Typings khai báo lớp SdkError mang trường errorType tại [ytgame.d.ts](../../packages/playables-kit/types/ytgame.d.ts) dòng 57-62.
- Đối chiếu SDK chính thống: LoadData, saveData, sendScore, openYTContent, getLanguage và quảng cáo đều được typings ghi là có thể bị từ chối bằng SdkError.
- Bằng chứng prototype đã chạy: Lượt prototype chỉ đối chiếu code fake với trang SDK chính thống đã đọc toàn văn chứ chưa tiêm lỗi nào vào fake vì fake hiện không có cơ chế tiêm lỗi.
- Đề xuất của brief: Fake nên có cấu hình tiêm lỗi theo từng lời gọi async gồm loadData, saveData, getLanguage, sendScore, openYTContent và quảng cáo với lỗi mang errorType dạng số khớp thứ tự SdkErrorType.
- Đề xuất của brief: Mặc định không tiêm lỗi nên giữ nguyên để contract hiện tại vẫn xanh khi chưa test nào bật cấu hình lỗi.
- Đề xuất của brief: Cơ chế tiêm nên hỗ trợ cả trường hợp bị từ chối bằng undefined vì kit đã ghi nhận tài liệu cảnh báo giá trị từ chối có thể là undefined tại [errors.ts](../../packages/playables-kit/src/errors.ts) dòng 34-37.
- Phương án thay thế: Chỉ thêm từ chối cho loadData và getLanguage trong contract trình duyệt mà không xây cơ chế tiêm tổng quát cho mọi lời gọi async.
- Bằng chứng còn thiếu: Chưa có prototype chạy thật nào tiêm từng loại lỗi vào fake rồi quan sát nhánh xử lý của kit và của game mẫu.
- Bằng chứng còn thiếu: Hình dạng runtime thật của SdkError khi bị từ chối trên YouTube thật chưa có bằng chứng ngoài typings và trang tài liệu đã đọc.

## Quyết định 4: Fake có tự kiểm giới hạn 3 MiB và UTF-16 của saveData không?

- Hiện trạng: Fake nhận saveData sau khi đã loadData rồi lưu nguyên chuỗi mà không kiểm độ dài hay độ well-formed tại [fake-sdk.ts](../../packages/playables-e2e/src/fake-sdk.ts) dòng 68-73.
- Hiện trạng: Kit tự kiểm hạn mức trước khi gọi host bằng phép đo độ dài nhân hai tại [save.ts](../../packages/playables-kit/src/save.ts) dòng 51-57.
- Hiện trạng: Kit từ chối save khi phép đo đạt ngưỡng 3 MiB tại [save.ts](../../packages/playables-kit/src/save.ts) dòng 128-139.
- Hiện trạng: Kit ghi nhận JSON.stringify luôn phát UTF-16 well-formed nên nhánh UTF-16 chủ yếu chạm tới game gọi thẳng host mà không qua kit tại [save.ts](../../packages/playables-kit/src/save.ts) dòng 128-130.
- Đối chiếu SDK chính thống: Typings đòi saveData là chuỗi UTF-16 hợp lệ có tối đa 3 MiB tại [ytgame.d.ts](../../packages/playables-kit/types/ytgame.d.ts) dòng 362-368.
- Đối chiếu SDK chính thống: Findings đã đọc toàn văn trang SDK chính thống ghi cùng giới hạn 3 MiB và yêu cầu UTF-16 hợp lệ.
- Đề xuất của brief: Fake nên từ chối bằng SdkError loại SIZE_LIMIT_EXCEEDED khi payload vượt mức 3 MiB theo cùng phép đo tệ nhất độ dài nhân hai mà kit đang dùng.
- Đề xuất của brief: Fake nên từ chối bằng SdkError loại INVALID_PARAMS khi chuỗi không well-formed theo String.prototype.isWellFormed.
- Đề xuất của brief: Biên đúng bằng 3 MiB nên được ghi là rủi ro tạm thời trong ADR vì phép so sánh hiện tại của kit dùng mức đạt ngưỡng trở lên.
- Phương án thay thế: Giữ fake lỏng và chỉ kiểm giới hạn ở kit bằng unit test của save store vì mọi game chuẩn đều đi qua kit.
- Bằng chứng còn thiếu: Chưa có bằng chứng SDK thật đo 3 MiB theo byte UTF-8, theo đơn vị mã UTF-16 hay theo độ dài chuỗi.
- Bằng chứng còn thiếu: Chưa có biến thể chạy thật với surrogate cô độc để phân xử fake có cần tự kiểm UTF-16 hay JSON qua kit đã đủ.

## Quyết định 5: Pause ngắn không bảo đảm resume được mô phỏng tới mức nào?

- Hiện trạng: Trình điều khiển pause và resume của fake gọi mọi listener đồng bộ mỗi lần được gọi tại [fake-sdk.ts](../../packages/playables-e2e/src/fake-sdk.ts) dòng 119-124.
- Hiện trạng: Contract hiện tại luôn resume sau pause rồi khẳng định frame chạy tiếp tại [contract.ts](../../packages/playables-e2e/src/contract.ts) dòng 71-83.
- Hiện trạng: Kit ghi nhận flush save lúc pause chỉ là best effort vì YouTube có thể trục xuất game ngay sau đó tại [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 108-114.
- Đối chiếu SDK chính thống: Typings mô tả onPause có cửa sổ ngắn để lưu trước khi bị trục xuất và khẳng định không bảo đảm game sẽ resume tại [ytgame.d.ts](../../packages/playables-kit/types/ytgame.d.ts) dòng 531-553.
- Đối chiếu SDK chính thống: Typings mô tả onResume cũng không bảo đảm sau khi đã pause tại [ytgame.d.ts](../../packages/playables-kit/types/ytgame.d.ts) dòng 555-575.
- Đề xuất của brief: Fake nên có điều khiển pause rồi trục xuất không bao giờ gọi resume để contract kiểm nhánh flush save hoàn tất không phụ thuộc resume.
- Đề xuất của brief: Ca contract mới nên pause, tua đồng hồ ngắn, khẳng định fake đã nhận saveData do kit flush và khẳng định game không treo ở trạng thái chờ resume.
- Đề xuất của brief: Ca resume hiện tại nên giữ nguyên làm nền vì đóng băng khi pause và chạy lại sau resume vẫn là hành vi phải kiểm.
- Phương án thay thế: Chỉ kiểm nhánh flush khi pause ở unit test của kit mà không thêm ca trình duyệt nào cho trục xuất không resume.
- Bằng chứng còn thiếu: Prototype chưa chạy ca pause không resume nào trên trình duyệt thật hay trên fake đã sửa.
- Bằng chứng còn thiếu: Độ dài cửa sổ ngắn trên YouTube thật chưa có số đo nên chưa chốt được phải tua bao lâu trong ca kiểm.

## Quyết định 6: SendScore có bị fake từ chối khi số vượt MAX_SAFE_INTEGER không?

- Hiện trạng: Fake nhận mọi đối tượng có value dạng số rồi phân giải sendScore mà không kiểm số nguyên an toàn tại [fake-sdk.ts](../../packages/playables-e2e/src/fake-sdk.ts) dòng 86-89.
- Hiện trạng: Kit chặn trước khi gửi bằng Number.isSafeInteger và từ chối bằng KitError loại INVALID_PARAMS tại [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 192-198.
- Hiện trạng: Contract hiện tại không có ca nào gọi sendScore vì vỏ mẫu không dùng điểm số.
- Đối chiếu SDK chính thống: Typings đòi score là số nguyên không vượt MAX_SAFE_INTEGER nếu không sẽ bị từ chối tại [ytgame.d.ts](../../packages/playables-kit/types/ytgame.d.ts) dòng 187-194.
- Đối chiếu SDK chính thống: Typings mô tả sendScore bị từ chối bằng SdkError khi thất bại tại [ytgame.d.ts](../../packages/playables-kit/types/ytgame.d.ts) dòng 219-224.
- Đề xuất của brief: Fake nên từ chối bằng SdkError loại INVALID_PARAMS khi value không phải số nguyên an toàn gồm vượt MAX_SAFE_INTEGER, lẻ phân số và NaN.
- Đề xuất của brief: Ca kiểm cho quyết định này nên nằm ở unit test của fake vì kit đã chặn ở lớp trên và contract trình duyệt sẽ trùng lặp lớp chặn đó.
- Phương án thay thế: Giữ fake lỏng và dựa hoàn toàn vào lớp chặn của kit vì mọi game chuẩn đều gửi điểm qua kit.sendScore.
- Bằng chứng còn thiếu: Chưa có bằng chứng runtime của SDK thật cho thấy giá trị vượt MAX_SAFE_INTEGER bị từ chối hay bị làm tròn lặng.
- Bằng chứng còn thiếu: Chưa có game mẫu nào gọi sendScore trong contract nên chưa đo được nhánh lỗi điểm số ở tầng trình duyệt.

## Quyết định 7: Fake có gắn thuộc tính ContentType lên engagement không?

- Hiện trạng: Đối tượng engagement của fake chỉ có sendScore và openYTContent mà không đặt ContentType tại [fake-sdk.ts](../../packages/playables-e2e/src/fake-sdk.ts) dòng 85-94.
- Hiện trạng: Kit tự định nghĩa lại ContentType với VIDEO bằng 0 và PLAYABLE bằng 1 vì enum ambient của typings không dùng trực tiếp được tại [host.ts](../../packages/playables-kit/src/host.ts) dòng 45-55.
- Hiện trạng: Kit luôn truyền contentType tường minh khi mở video và mở playable tại [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 200-209.
- Đối chiếu SDK chính thống: Typings khai báo ytgame.engagement.ContentType gồm VIDEO rồi PLAYABLE theo thứ tự đó tại [ytgame.d.ts](../../packages/playables-kit/types/ytgame.d.ts) dòng 229-238.
- Đối chiếu SDK chính thống: Typings mô tả contentType mặc định là VIDEO khi không được cung cấp tại [ytgame.d.ts](../../packages/playables-kit/types/ytgame.d.ts) dòng 248-252.
- Bằng chứng đã đối chiếu: Findings ghi mã gọi trực tiếp ytgame.engagement.ContentType có thể suy biến thành undefined dưới fake trong khi kit tự định nghĩa lại hằng số.
- Đề xuất của brief: Fake nên gắn engagement.ContentType với VIDEO bằng 0 và PLAYABLE bằng 1 khớp hằng số kit đang dùng.
- Đề xuất của brief: Fake và kiểm của nó nên khẳng định cả hành vi mặc định VIDEO khi openYTContent thiếu contentType.
- Phương án thay thế: Cấm game dùng trực tiếp ytgame.engagement.ContentType và bắt mọi lời gọi đi qua hằng số của kit.
- Bằng chứng còn thiếu: Giá trị runtime thật của enum trên SDK tải từ mạng chưa có bằng chứng ngoài thứ tự khai báo trong typings.
- Bằng chứng còn thiếu: Chưa có prototype chạy thật so sánh giá trị ContentType của fake sau khi gắn với giá trị mà SDK thật tự đặt.

## Quyết định 8: GetLanguage bị từ chối có vào contract trình duyệt không?

- Hiện trạng: Fake luôn phân giải getLanguage ngay bằng thẻ đã cấu hình hoặc en-US tại [fake-sdk.ts](../../packages/playables-e2e/src/fake-sdk.ts) dòng 80-83.
- Hiện trạng: Contract ngôn ngữ hiện tại chỉ mở game với các thẻ phân giải thành công gồm en-US, vi-VN, locale thêm và ja-JP rơi về en tại [contract.ts](../../packages/playables-e2e/src/contract.ts) dòng 111-128.
- Hiện trạng: Kit bắt lỗi getLanguage rồi rơi về ngôn ngữ đầu tiên trong danh sách tại [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 184-191.
- Hiện trạng: Kit bắt buộc danh sách ngôn ngữ phải chứa en nếu không sẽ ném lỗi ngay khi tạo tại [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 73-75.
- Đối chiếu SDK chính thống: Typings mô tả getLanguage trả thẻ BCP-47 từ cài đặt YouTube và có thể bị từ chối bằng SdkError tại [ytgame.d.ts](../../packages/playables-kit/types/ytgame.d.ts) dòng 577-596.
- Đề xuất của brief: Fake nên có cấu hình từ chối getLanguage và contract nên thêm một ca trình duyệt khẳng định game rơi về en khi getLanguage bị từ chối.
- Đề xuất của brief: Ca này nên khẳng định thêm rằng game vẫn gọi gameReady và không logError lúc khởi động vì nhánh rơi ngôn ngữ là một phần của khởi động.
- Phương án thay thế: Chỉ giữ kiểm nhánh bắt lỗi getLanguage ở unit test của kit mà không thêm ca trình duyệt vì contract ngôn ngữ hiện tại đã phủ thẻ lạ rơi về en.
- Bằng chứng còn thiếu: Prototype chưa tiêm lỗi từ chối getLanguage vào fake nên chưa quan sát game mẫu rơi về en trong trình duyệt thật.
- Bằng chứng còn thiếu: Chưa phân xử được getLanguage bị từ chối trên SDK thật có kèm chuỗi dự phòng nào hay hoàn toàn không có giá trị trả về.

## Quyết định 9: Mô phỏng tải SDK chậm hoặc lỗi mạng ở mức nào?

- Hiện trạng: Index.html nạp script SDK chặn trước mọi mã game tại [index.html của game-shell](../../templates/game-shell/index.html) dòng 8-9.
- Hiện trạng: Fixture chặn đúng tuyến game_api rồi trả fake SDK cục bộ ngay lập tức mà không có độ trễ hay lỗi tải tại [fixtures.ts](../../packages/playables-e2e/src/fixtures.ts) dòng 193-198.
- Hiện trạng: Fixture chặn mọi yêu cầu ngoài localhost rồi hủy các yêu cầu đó tại [fixtures.ts](../../packages/playables-e2e/src/fixtures.ts) dòng 180-183.
- Hiện trạng: Kit tự rơi về local host trong bộ nhớ khi không tìm thấy SDK trong Playables tại [host.ts](../../packages/playables-kit/src/host.ts) dòng 74-77.
- Hiện trạng: Toàn bộ promise của fake phân giải gần như tức thì và đều không có độ trễ mô phỏng.
- Đối chiếu SDK chính thống: Findings đã đọc trang getting_started chính thống xác nhận yêu cầu nạp game_api trước mọi mã game.
- Đề xuất của brief: Fixture nên có chế độ route làm chậm phản hồi game_api theo số mili giây cấu hình được chỉ bật cho test riêng.
- Đề xuất của brief: Fixture nên có chế độ hủy hoặc lỗi cho tuyến game_api để kiểm game không sập khi SDK không tải được và kit rơi về local host như thiết kế.
- Đề xuất của brief: Hai chế độ trên không nên bật mặc định trong bảy test contract vì độ trễ thật sẽ phá tính tất định của đồng hồ giả tại [fixtures.ts](../../packages/playables-e2e/src/fixtures.ts) dòng 203-219.
- Phương án thay thế: Không mô phỏng tải chậm hay lỗi mạng ở tầng fixture và chỉ dựa vào readiness tĩnh kiểm thứ tự thẻ SDK trong bản đã build.
- Bằng chứng còn thiếu: Chưa có prototype nào chạy ca tải SDK chậm hay hủy tải trên trình duyệt thật với fixture hiện tại.
- Bằng chứng còn thiếu: Hành vi thật của YouTube khi game_api tải chậm hoặc lỗi chưa có bằng chứng từ Test Suite hay Developer Portal.
- Bằng chứng còn thiếu: Chưa đo được mức chậm tối thiểu làm lộ race giữa khởi động game và fake SDK trả về tức thì.

## Quyết định 10: Test fixture tối thiểu nào chạy trong CI của factory mới?

- Hiện trạng: Contract đăng ký bảy test nền tảng gồm vòng đời, không lưu sớm, lưu khôi phục có version, đóng băng khi pause, bỏ qua Page Visibility, theo mute và đổi ngôn ngữ tại [contract.ts](../../packages/playables-e2e/src/contract.ts) dòng 21-165.
- Hiện trạng: Contract gọi thêm monkey ở cuối nếu lựa chọn không tắt tại [contract.ts](../../packages/playables-e2e/src/contract.ts) dòng 167-169.
- Hiện trạng: Monkey mặc định dùng seed cố định đọc từ hằng và in log tái hiện đầu phiên tại [monkey.ts](../../packages/playables-e2e/src/monkey.ts) dòng 3-7.
- Hiện trạng: Cấu hình dùng ba khung hình phone-portrait, desktop-landscape và square tại [config.ts](../../packages/playables-e2e/src/config.ts) dòng 12-16.
- Hiện trạng: Cấu hình dùng vite preview phục vụ dist đã build sẵn và không build lại trong bước test tại [config.ts](../../packages/playables-e2e/src/config.ts) dòng 41-49.
- Hiện trạng: Test đơn vị của gói e2e hiện chỉ phủ cấu hình, thứ tự save trước loadData, pause và resume cơ bản của fake tại [playables-e2e.test.ts](../../packages/playables-e2e/src/playables-e2e.test.ts) dòng 45-102.
- Hiện trạng: CI hiện hành chạy e2e sau build và readiness rồi bắt buộc có PNG trong test-results tại [ci.yml](../../.github/workflows/ci.yml) dòng 51-66.
- Bằng chứng đã đếm được: Findings trên ba game cũ ghi số lỗi thật do contract bắt được bằng đúng tên test là 0 và số lỗi thật do monkey bắt được trên game thật là 0 theo [e2e-contract-monkey-effectiveness.md](e2e-contract-monkey-effectiveness.md).
- Bằng chứng đã đếm được: Cùng findings đó ghi 6 lỗi sản phẩm lọt qua CI xanh đều do Reviewer bắt và chủ yếu là lỗi hình học hoặc chữ vẽ chứ không phải lỗi vòng đời.
- Đề xuất của brief: Nền tối thiểu trong CI nên giữ bảy test contract cộng một lượt monkey có seed trên ba khung hình như hiện tại.
- Đề xuất của brief: Các ca tiêm lỗi từ Quyết định 3 đến Quyết định 8 nên nằm chủ yếu ở unit test của fake trong CI rẻ tiền bằng vitest thay vì nhân thêm ca trình duyệt trên ba khung.
- Đề xuất của brief: Chỉ hai ca trình duyệt mới nên xét vào contract khi đã chốt gồm pause không resume ở Quyết định 5 và getLanguage bị từ chối ở Quyết định 8.
- Đề xuất của brief: CI nên giữ thứ tự build trước contract và giữ cổng PNG evidence vì cấu hình e2e không tự build lại dist.
- Phương án thay thế: Chỉ chạy contract trên một khung phone-portrait trong CI của factory mới và để full ba khung cho verify cục bộ trước khi mở PR.
- Bằng chứng còn thiếu: Chưa đo thời lượng riêng của bảy test contract, monkey và các ca lỗi mới trên ba khung trong điều kiện máy rảnh và máy bận.
- Bằng chứng còn thiếu: Chưa có mẫu lỗi thật nào do ca tiêm lỗi mới bắt được vì fake hiện chưa tiêm được lỗi và game thật chưa từng fail các ca đó.

## Thứ tự chốt đề xuất khi grill

1. Chốt template đóng gói kèm lockfile ở Quyết định 1 trước vì nó định nghĩa đơn vị tái lập mà mọi quyết định workspace phía sau dựa vào.
2. Chốt ngữ cảnh workspace tối thiểu và nơi cài trong CI ở Quyết định 2 ngay sau đó vì danh sách file và gốc cài là tiền đề để chạy mọi fixture trong CI.
3. Chốt cơ chế tiêm lỗi từ chối async ở Quyết định 3 tiếp theo vì các quyết định 4, 6 và 8 đều cần cơ chế này để có ca kiểm.
4. Chốt giới hạn saveData ở Quyết định 4 sau khi cơ chế tiêm đã rõ vì payload quá hạn mức và chuỗi lỗi UTF-16 là hai nhánh kiểm độc lập với nhau.
5. Chốt pause không bảo đảm resume ở Quyết định 5 vì đây là ca trình duyệt mới có rủi ro cao nhất trong nhóm hành vi bị che.
6. Chốt sendScore ở Quyết định 6 và ContentType ở Quyết định 7 vì cả hai đều là kiểm rẻ ở tầng fake và không cần thêm ca trình duyệt mặc định.
7. Chốt getLanguage bị từ chối ở Quyết định 8 vì ca này mở rộng contract ngôn ngữ hiện tại sang nhánh lỗi khởi động.
8. Chốt mức mô phỏng tải SDK chậm hoặc lỗi mạng ở Quyết định 9 vì quyết định này chỉ có ý nghĩa sau khi fixture đã có các chế độ lỗi của từng lời gọi.
9. Chốt test fixture tối thiểu trong CI ở Quyết định 10 sau cùng vì danh sách test chỉ gán được khi mọi quyết định trên đã biết mức mô phỏng phải trả phí chạy.

## Phần đủ điều kiện ghi thẳng vào ADR ngay sau grill

- Ghi thẳng bản sao template đứng một mình không cài được vì thiếu lockfile riêng và thiếu ngữ cảnh workspace bao quanh.
- Ghi thẳng ngữ cảnh tối thiểu đã chạy đạt trong prototype gồm gốc workspace, lockfile gốc, package.json gốc, tsconfig.base.json, .npmrc và ba gói nội bộ.
- Ghi thẳng SdkErrorType gồm bốn loại UNKNOWN, API_UNAVAILABLE, INVALID_PARAMS và SIZE_LIMIT_EXCEEDED theo typings chính thống đã bán kèm repo.
- Ghi thẳng saveData đòi UTF-16 hợp lệ và tối đa 3 MiB, sendScore đòi số nguyên không vượt MAX_SAFE_INTEGER và onPause không bảo đảm resume theo typings chính thống.
- Ghi thẳng kit đã tự chặn hạn mức save, số nguyên an toàn của điểm số và nhánh rơi ngôn ngữ khi getLanguage lỗi bằng các dòng code đã dẫn.
- Ghi thẳng bảy test contract và monkey có seed hiện là nền của gói e2e trên ba khung hình.
- Ghi thẳng số lỗi thật do contract và monkey bắt được trên ba game cũ đếm được là 0 để ADR không khẳng định hiệu lực vượt bằng chứng.

## Phần phải ghi là rủi ro chấp nhận tạm thời trong ADR

- Ghi rủi ro tạm thời khi template không có lockfile riêng vì cài đặt chỉ tái lập được trong workspace đầy đủ của factory mới.
- Ghi rủi ro tạm thời ở biên đúng bằng 3 MiB của saveData cho tới khi có biến thể phân xử trên SDK thật hoặc Test Suite.
- Ghi rủi ro tạm thời khi gắn ContentType số học trong fake theo thứ tự khai báo typings vì giá trị runtime thật chưa được quan sát.
- Ghi rủi ro tạm thời rằng các ca tiêm lỗi mới chưa có một lỗi thật nào bắt được trên game thật nên hiệu lực vẫn là khả năng suy từ code.
- Ghi rủi ro tạm thời về tải SDK chậm và lỗi mạng vì chưa có prototype mô phỏng hai trạng thái đó trên trình duyệt thật.
