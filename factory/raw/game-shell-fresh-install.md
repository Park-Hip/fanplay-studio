# Cài mới game-shell trong môi trường sạch và hành vi SDK bị fake che mất

Ngày: 2026-12-12. Trạng thái: đóng băng; prototype đã chạy thật trên bản sao tạm ngoài repo và đã xóa thư mục tạm.

Câu hỏi: Prototype cài mới từ game-shell trong môi trường sạch cho thấy bước nào không tái lập được, và fake SDK cùng fixture che mất lỗi SDK thật nào mà test trên trình duyệt thật bắt được?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) về việc giữ, đổi hay bỏ game-shell và gói e2e cho factory mới.
Hạn giờ: 1 giờ.
Điều kiện dừng: Bản sao tạm ngoài repo đã chạy cài đặt, build, readiness và contract ở một khung hình, thư mục tạm đã xóa, và findings đã phân biệt lỗi đóng gói với hành vi SDK chỉ suy từ code fake.

## Đọc nhanh

- Bản sao nguyên vẹn của riêng templates/game-shell không cài đặt được.
- Nguyên nhân chặn đầu tiên là thiếu pnpm-lock.yaml trong chính template.
- Nguyên nhân chặn thứ hai là ba phụ thuộc workspace không tồn tại ngoài workspace của repo.
- Khi khôi phục ngữ cảnh workspace tối thiểu thì cài đặt, build, readiness, typecheck và contract một khung hình đều đạt.
- Kết luận về code game là vỏ mẫu tự nó không hỏng ở bước build hay contract.
- Kết luận về đóng gói là template chỉ tái lập được khi đi kèm gốc workspace, ba gói nội bộ và lockfile ở gốc repo.
- Máy hiện tại mặc định dùng Node v22.21.0 nên cài đặt theo workspace gốc bị chặn bởi engine-strict.
- Prototype dùng Node v24.23.0 đặt trước PATH để đạt điều kiện Node từ 24 trở lên.
- Bộ nhớ đệm Chromium của Playwright đã có sẵn trên máy nên bước cài trình duyệt không được kiểm trong trạng thái đệm trống.

## Phương pháp chạy thật

- Thư mục tạm chính là C:\Users\Hiep\AppData\Local\Temp\opencode\fanplay-shell-fresh-20261212 nằm ngoài repo.
- Lệnh sao chép loại bỏ node_modules, dist, test-results, playwright-report và .factory khỏi bản mẫu.
- Bản sao chính gồm 18 tệp nguồn và không gồm pnpm-lock.yaml hay pnpm-workspace.yaml.
- Thư mục tạm đối chứng là C:\Users\Hiep\AppData\Local\Temp\opencode\fanplay-shell-workspace-20261212 nằm ngoài repo.
- Bản đối chứng giữ cấu trúc templates/game-shell rồi chỉ bổ sung pnpm-workspace.yaml, pnpm-lock.yaml, package.json gốc, tsconfig.base.json, .npmrc và ba thư mục packages.
- Cả hai thư mục tạm đã bị xóa sau khi chạy xong và kiểm tra Test-Path đều trả về False.
- Thời lượng dưới đây là thời lượng tường đo bằng Stopwatch của PowerShell quanh từng lệnh.

### Nguồn: templates/game-shell/package.json

Cấp bằng chứng: implementation thật trong template.
Tệp này khai báo @fanplay/playables-kit, @fanplay/playables-e2e và @fanplay/readiness-check đều theo giao thức workspace.
Tệp này không khai báo trường engines.node riêng.
Tệp này định nghĩa build bằng vite build.
Tệp này định nghĩa readiness bằng playables-check dist --strict --allow readiness.allow.json.
Tệp này định nghĩa test:e2e bằng playwright test.
Chữ trích: workspace:* và playables-check dist --strict --allow readiness.allow.json.

### Nguồn: pnpm-workspace.yaml và .npmrc ở gốc repo

Cấp bằng chứng: implementation thật ở gốc workspace.
Tệp pnpm-workspace.yaml liệt kê packages, templates, games và tools làm thành viên workspace.
Tệp .npmrc đặt engine-strict=true.
Tệp package.json gốc đặt engines.node là từ 24 trở lên.
Hệ quả là bản sao đứng một mình không có workspace để giải quyết workspace:* và không có khóa phiên bản để cài đóng băng.

### Nguồn: templates/game-shell/tsconfig.json

Cấp bằng chứng: implementation thật trong template.
Tệp này mở rộng đường dẫn ../../tsconfig.base.json.
Đường dẫn đó trỏ ra ngoài thư mục templates/game-shell tới gốc repo.
Bản sao đứng một mình vì vậy thiếu tệp cơ sở cho typecheck ngay cả khi bỏ qua lỗi cài đặt.

## Bảng bước cài mới trên bản sao nguyên vẹn đứng một mình

| Bước | Lệnh chính | Thời lượng | Kết quả | Lỗi nguyên văn rút gọn |
| --- | --- | --- | --- | --- |
| Sao chép | robocopy templates/game-shell sang thư mục tạm ngoài repo | Dưới 1 giây | Đạt | 18 tệp được chép với 0 tệp lỗi |
| Kiểm tra khóa | Kiểm tra pnpm-lock.yaml và pnpm-workspace.yaml trong bản sao | Dưới 1 giây | Thiếu | Cả hai tệp đều không tồn tại trong bản sao |
| Cài đóng băng | pnpm install --frozen-lockfile | 0,32 giây | Thất bại | ERR_PNPM_NO_LOCKFILE Cannot install with frozen-lockfile because pnpm-lock.yaml is absent |
| Cài không đóng băng | pnpm install --no-frozen-lockfile | 0,38 giây | Thất bại | ERR_PNPM_WORKSPACE_PKG_NOT_FOUND @fanplay/playables-e2e@workspace:* is in the dependencies but no package named @fanplay/playables-e2e is present in the workspace |
| Build | pnpm run build | 0,32 giây | Thất bại | vite build rồi ELIFECYCLE Command failed with exit code 1 kèm WARN node_modules missing |
| Readiness | pnpm run readiness | 0,32 giây | Thất bại | playables-check dist --strict --allow readiness.allow.json rồi ELIFECYCLE Command failed with exit code 1 kèm WARN node_modules missing |
| Contract một khung | pnpm exec playwright test e2e/contract.spec.ts --project=phone-portrait | 0,31 giây | Thất bại | ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL Command playwright not found |

## Bảng đối chứng khi khôi phục ngữ cảnh workspace tối thiểu

| Bước | Điều kiện bổ sung ngoài bản sao chính | Thời lượng | Kết quả | Ghi chú đo được |
| --- | --- | --- | --- | --- |
| Cài đặt và kiểm điều kiện Node | Node v24.23.0 đứng trước PATH và lockfile gốc được chép vào | 7,13 giây | Đạt | pnpm báo Done in 6,9s với 142 gói reused và 0 gói downloaded từ mạng vì bộ nhớ đệm pnpm đã ấm |
| Cài đặt dưới Node mặc định của máy | Node v22.21.0 từ PATH mặc định và .npmrc gốc được chép vào | 0,31 giây | Thất bại | ERR_PNPM_UNSUPPORTED_ENGINE Expected version >=24 Got v22.21.0 |
| Build | Workspace tối thiểu như trên | 1,22 giây | Đạt | vite báo built in 562ms và tạo dist/index.html cùng hai chunk tải |
| Readiness | dist vừa build và readiness.allow.json của template | 0,40 giây | Đạt | playables-check báo PASSED với 3 tệp và 4 mục acknowledged cho chunk Phaser |
| Typecheck | tsconfig.base.json ở gốc bản đối chứng | 4,03 giây | Đạt | tsc -p tsconfig.json không báo lỗi |
| Contract khung phone-portrait | dist vừa build, Chromium trong bộ đệm Playwright và FANPLAY_E2E_PORT=4199 | 12,86 giây | Đạt | Playwright báo 8 passed trong 10,8 giây gồm 7 test contract và 1 test monkey |

## Nhận định về bước nào không tái lập được

- Bước cài đặt đứng một mình không tái lập được vì template thiếu lockfile riêng.
- Bước cài đặt đứng một mình cũng không tái lập được vì ba phụ thuộc workspace cần gốc workspace bao quanh template.
- Bước build đứng một mình không tái lập được vì hệ quả trực tiếp của cài đặt thất bại.
- Bước readiness đứng một mình không tái lập được vì lệnh gọi playables-check và thư mục dist đều vắng mặt.
- Bước contract đứng một mình không tái lập được vì playwright vắng mặt sau cài đặt thất bại.
- Bước typecheck đứng một mình còn thiếu thêm tsconfig.base.json ở hai cấp trên thư mục template.
- Điều kiện máy thiếu được ghi rõ thứ nhất là Node mặc định v22.21.0 thấp hơn mức tối thiểu 24 của gốc repo.
- Điều kiện máy thiếu được ghi rõ thứ hai là bộ đệm trình duyệt trống chưa được mô phỏng trong lượt này.
- Máy thật đã có sẵn các thư mục chromium trong bộ đệm Playwright nên contract chạy được mà không cần lệnh cài trình duyệt.
- Lượt đối chứng không đo được thời gian cài tải từ mạng lạnh vì pnpm tái sử dụng bộ nhớ đệm có sẵn.
- Lỗi đóng gói vì vậy nằm ở đơn vị đóng gói của template chứ không nằm ở code game mẫu hay nội dung contract.

### Nguồn: templates/game-shell/AGENTS.md và BRIEF.md

Cấp bằng chứng: tài liệu của template.
AGENTS.md của template liệt kê e2e/gameplay.spec.ts như test nghiệm thu của game.
Thư mục e2e thật của template chỉ chứa contract.spec.ts.
BRIEF.md của template cũng yêu cầu mỗi dòng tiêu chí nghiệm thu thành một test trong e2e/gameplay.spec.ts.
Hệ quả là game mới phải tự tạo tệp gameplay.spec.ts chứ template không cung cấp khung sẵn.
Đây là điểm lệch tài liệu so với thư mục thật và không phải lỗi của gói e2e.

### Nguồn: templates/game-shell/e2e/contract.spec.ts và playwright.config.ts

Cấp bằng chứng: wrapper thật trong template.
Wrapper contract chỉ gồm import definePlayablesContract rồi gọi không tham số.
Wrapper cấu hình chỉ gồm import createPlayablesConfig rồi gọi không tham số.
Hai wrapper này khớp với cách gọi mặc định trong gói và không tự chứa logic kiểm tra.
Vị trí test mà Playwright báo trong lượt đối chứng trỏ tới packages/playables-e2e/src/contract.ts chứ không trỏ tới tệp wrapper trong game.

### Nguồn: packages/playables-e2e/src/config.ts và contract.ts

Cấp bằng chứng: implementation thật của gói e2e.
Gói cung cấp lựa chọn extraLocales và monkey trong PlayablesContractOptions.
Wrapper bị khóa của template không truyền lựa chọn nào nên game không tắt được monkey hay thêm locale qua wrapper hiện tại.
Gói cung cấp các lựa chọn port, testDir và webServerTimeout trong PlayablesConfigOptions.
Wrapper bị khóa của template không truyền lựa chọn nào nên cấu hình chạy là cấu hình mặc định gồm ba khung hình và vite preview trên cổng lấy từ FANPLAY_E2E_PORT hoặc 4173.
Cấu hình mặc định dùng vite preview phục vụ dist đã build sẵn và không build lại trong bước test.
Hệ quả là contract chỉ chạy được sau một bước build riêng đã đạt.

## Đối chiếu wrapper của template với contract của gói

| Hạng mục | Phía template | Phía gói e2e | Điểm lệch đã biết |
| --- | --- | --- | --- |
| Đăng ký contract | Gọi definePlayablesContract không tham số | Mặc định bật monkey và kiểm en cùng vi rồi rơi về en cho ja-JP | Không lệch nội dung nhưng lựa chọn của gói không tới được tay game qua wrapper bị khóa |
| Cấu hình Playwright | Gọi createPlayablesConfig không tham số | Mặc định ba khung hình phone-portrait, desktop-landscape và square | Không lệch nội dung nhưng mọi lựa chọn cổng và thư mục test đều nằm ngoài wrapper |
| Nguồn phục vụ | Không có lệnh build trong cấu hình test | webServer chạy pnpm exec vite preview và không build lại | Bước build phải đạt trước contract nếu không lượt test không có gì để phục vụ |
| Tệp kiểm thử của game | AGENTS.md và BRIEF.md nhắc e2e/gameplay.spec.ts | Gói chỉ cung cấp contract và monkey dùng chung | Template thiếu khung gameplay.spec.ts dù tài liệu mô tả như thể tệp đã có |
| Đường dẫn kiểu | tsconfig.json mở rộng ../../tsconfig.base.json | Gói e2e giả định cây workspace của repo | Bản sao đứng một mình thiếu tệp cơ sở ở gốc repo |
| Phụ thuộc | Ba phụ thuộc dùng workspace:* | Ba gói đích nằm ở packages trong cùng workspace | Bản sao đứng một mình không giải quyết được phụ thuộc |
| Khóa phiên bản | Không mang pnpm-lock.yaml riêng | Gói được khóa qua lockfile gốc của repo | Cài frozen-lockfile đứng một mình tất yếu thất bại |
| Tải SDK | index.html nạp script game_api trước mã game theo khối chặn | Fixture chặn đúng URL game_api và trả về fake SDK | Độ lệch nằm ở độ tin cậy và độ trễ của việc tải thật như bảng SDK dưới đây nêu |

### Nguồn: packages/playables-e2e/src/fixtures.ts

Cấp bằng chứng: implementation thật của fixture dùng chung.
Fixture chặn mọi yêu cầu không nằm trên localhost rồi ghi nhận và hủy các yêu cầu đó.
Fixture đăng ký tuyến fake cho đúng địa chỉ https://www.youtube.com/game_api/v1 ngay trong hàm open trước khi điều hướng.
Fixture cài đồng hồ giả của Playwright tại mốc 1.000.000 rồi tạm dừng tại mốc cách thời điểm khởi động khoảng 100.000 ms.
Fixture chỉ chờ tối thiểu một lần gameReady trước khi cho test đọc trạng thái.
Fixture tự hủy mọi console error và page error còn lại ở cuối mỗi test.
Thời gian giả và phản hồi tức thì của fake là điều kiện của lượt test chứ không phải hành vi của SDK thật trên YouTube.

## Bảng hành vi SDK bị fake bỏ qua hoặc đơn giản hóa

| Hành vi SDK thật | Mức bằng chứng | Cách fake đang làm | Lỗi SDK thật có thể lọt qua |
| --- | --- | --- | --- |
| Mọi lời gọi async đều có thể bị từ chối bằng SdkError | Đã đọc toàn văn trang SDK chính thống và đối chiếu code fake | loadData, getLanguage, sendScore, openYTContent và quảng cáo gần như luôn phân giải thành công | Đường xử lý lỗi từ chối của game và của kit không được contract chạm tới |
| requestRewardedAd có thể phân giải false hoặc bị từ chối | Đã đọc toàn văn trang SDK chính thống và đối chiếu code fake | Fake luôn phân giải true | Game tưởng đã được thưởng khi quảng cáo chưa được xem trọn hoặc khi yêu cầu thất bại |
| requestInterstitialAd không bảo đảm quảng cáo đã hiện và có thể bị từ chối | Đã đọc toàn văn trang SDK chính thống và đối chiếu code fake | Fake luôn phân giải thành công | Game tưởng quảng cáo đã hiện hoặc bỏ qua nhánh lỗi không có quảng cáo |
| saveData đòi chuỗi UTF-16 hợp lệ và tối đa 3 MiB | Đã đọc toàn văn trang SDK chính thống và đối chiếu code fake | Fake nhận mọi chuỗi với mọi độ dài sau khi đã loadData | Chuỗi quá hạn mức hoặc chứa surrogate cô độc có thể đạt fake nhưng bị SDK thật từ chối |
| sendScore đòi số nguyên không vượt MAX_SAFE_INTEGER | Đã đọc toàn văn trang SDK chính thống và đối chiếu code fake | Fake nhận mọi đối tượng có value dạng số rồi phân giải | Điểm tràn số nguyên an toàn vẫn đạt fake dù SDK thật sẽ từ chối |
| openYTContent đòi id hợp lệ và mặc định VIDEO khi thiếu contentType | Đã đọc toàn văn trang SDK chính thống và đối chiếu code fake | Fake nhận unknown rồi phân giải mà không kiểm id hay contentType | id sai có thể đạt fake và chỉ lộ ra khi YouTube từ chối |
| engagement.ContentType là enum VIDEO và PLAYABLE trên ytgame thật | Đã đọc toàn văn trang SDK chính thống và đối chiếu code fake | Fake không đặt ContentType lên ytgame.engagement | Mã gọi trực tiếp ytgame.engagement.ContentType có thể suy biến thành undefined dưới fake trong khi kit tự định nghĩa lại hằng số 0 và 1 |
| onPause mở cửa sổ ngắn để lưu trước khi bị trục xuất và không bảo đảm resume | Đã đọc toàn văn trang SDK chính thống và đối chiếu code fake | Controls của fake cho pause và resume đồng bộ lặp lại vô hạn | Game lưu không kịp trong cửa sổ trục xuất hoặc giả định luôn được resume vẫn đạt fake |
| getLanguage có thể bị từ chối và trả thẻ BCP-47 từ cài đặt YouTube | Đã đọc toàn văn trang SDK chính thống và đối chiếu code fake | Fake luôn phân giải ngay thẻ cấu hình trong test | Nhánh rơi về en khi getLanguage thất bại không được chứng minh bởi contract |
| firstFrameReady phải trước gameReady và gameReady không được gọi khi còn màn hình tải | Đã đọc toàn văn trang SDK chính thống và đối chiếu code fake | Fake chỉ ghi lại lời gọi mà không chặn thứ tự hay số lần gọi | Ý nghĩa chứng nhận nằm ngoài fake và chỉ được giữ một phần bởi khẳng định thứ tự trong contract cùng lớp bảo vệ của kit |
| logError và logWarning là best-effort có giới hạn tốc độ và có thể mất dữ liệu | Đã đọc toàn văn trang SDK chính thống và đối chiếu code fake | Fake ghi lại mọi lời gọi vào danh sách calls | Mất nhật ký thật vì giới hạn tốc độ không lộ ra dưới fake |
| SDK_VERSION thật là chuỗi phiên bản của Google và IN_PLAYABLES_ENV chỉ đúng trong Playables | Đã đọc toàn văn trang SDK chính thống và đối chiếu code fake | Fake đặt SDK_VERSION là fake và IN_PLAYABLES_ENV luôn đúng | Nhánh ngoài Playables và nhánh nhận diện phiên bản không được fake bao phủ |
| Tải script SDK trước mã game là yêu cầu tích hợp | Đã đọc toàn văn trang getting_started chính thống và đối chiếu code fake | Fixture trả fake SDK cục bộ ngay tại tuyến đã chặn mà không có độ trễ hay lỗi tải mạng | Lỗi tải chậm, tải hỏng, URL sai khác hoặc mã game chạy trước SDK không lộ dưới fake |
| Độ trễ và thứ tự hoàn tất bất đồng bộ của SDK thật | Chỉ suy từ code fake và fixture | Toàn bộ promise của fake phân giải gần như tức thì và đều không có độ trễ mô phỏng | Race giữa pause với loadData hay saveData và race giữa đổi ngôn ngữ với khởi động có thể lọt qua |
| Đồng hồ giả của Playwright thay thế rAF, timer và Date.now trong lúc test | Chỉ suy từ code fixture | Fixture cài page.clock rồi tiến thời gian theo bước 16 ms | Lỗi phụ thuộc thời gian thực chỉ lộ khi trình duyệt thật và YouTube thật giữ nhịp đồng hồ khác |
| shareInviteCode, onGameDataAvailable và requestAd cũ trong typings đã bán cho repo | Chỉ suy từ đọc typings cục bộ và không thấy trên trang SDK đã fetch toàn văn | Fake và PlayablesHost đều không có các API này | Game dùng các API xem trước này sẽ lệch giữa typings, fake và trang SDK công khai mà lượt này không phân xử được |

## Đánh giá độ mạnh của bằng chứng theo hàng

- Nhóm bằng chứng mạnh nhất gồm từ chối promise bằng SdkError, quảng cáo rewarded luôn đúng dưới fake, saveData không kiểm hạn mức và pause luôn resume được dưới fake.
- Nhóm bằng chứng mạnh này có cả văn bản SDK chính thống đọc toàn văn lẫn dòng code fake tương ứng.
- Nhóm suy từ code gồm độ trễ bằng không của fake và đồng hồ giả của fixture.
- Nhóm chỉ có typings cục bộ gồm các API xem trước invite code mà trang SDK đã fetch không nhắc tới.
- Kit đã tự vệ một phần cho save bằng tự kiểm hạn mức 3 MiB và cho điểm bằng kiểm số nguyên an toàn.
- Kit cũng tự vệ cho getLanguage bằng nhánh bắt lỗi rơi về locale đầu tiên mặc dù contract chưa kiểm nhánh đó.
- Lớp tự vệ của kit không làm các hàng trên biến mất vì contract chưa tiêm lỗi tương ứng.
- Shell mẫu không gọi sendScore, openYTContent hay quảng cáo nên các đường đó càng không có trong lượt đối chứng.

### Nguồn: https://developers.google.com/youtube/gaming/playables/reference/sdk

Cấp bằng chứng: tài liệu SDK chính thống đọc toàn văn bằng TinyFish.
Trang mô tả SdkErrorType gồm API_UNAVAILABLE, INVALID_PARAMS, SIZE_LIMIT_EXCEEDED và UNKNOWN.
Trang mô tả saveData đòi chuỗi UTF-16 hợp lệ cùng giới hạn tối đa 3 MiB.
Trang mô tả loadData, saveData, sendScore, openYTContent, getLanguage và quảng cáo đều trả về promise có thể bị từ chối bằng SdkError.
Trang mô tả điểm số phải không vượt MAX_SAFE_INTEGER.
Trang mô tả onPause có cửa sổ ngắn để lưu trước khi bị trục xuất và không bảo đảm game sẽ resume.
Trang mô tả logError và logWarning là best-effort và bị giới hạn tốc độ.
Trang mô tả contentType mặc định là VIDEO khi không được cung cấp.
Chữ trích: giới hạn 3 MiB của saveData và câu không bảo đảm resume của onPause.

### Nguồn: https://developers.google.com/youtube/gaming/playables/reference/getting_started

Cấp bằng chứng: tài liệu SDK chính thống đọc toàn văn bằng TinyFish.
Trang yêu cầu nạp https://www.youtube.com/game_api/v1 trước mọi mã game.
Trang getting_started đã fetch không mang nội dung chi tiết của các mục được liên kết về tích hợp bắt buộc.
Phần chi tiết vì vậy chỉ được dùng ở mức yêu cầu nạp script đứng trước mã game.

### Nguồn: packages/playables-e2e/src/fake-sdk.ts

Cấp bằng chứng: implementation thật của fake SDK.
Fake gắn IN_PLAYABLES_ENV bằng true và SDK_VERSION bằng chuỗi fake.
Fake phân giải loadData ngay với save đã cấu hình mà không có đường từ chối.
Fake từ chối saveData trước loadData bằng Error thông thường không mang errorType.
Fake phân giải sendScore và openYTContent mà không kiểm tham số.
Fake phân giải requestRewardedAd luôn bằng true.
Trình điều khiển pause và resume của fake gọi mọi listener đồng bộ mỗi lần được gọi.
Chữ trích: saveData before loadData và SDK_VERSION bằng fake.

### Nguồn: packages/playables-kit/src/host.ts, save.ts và kit.ts

Cấp bằng chứng: implementation thật của kit bao quanh SDK.
Kit định nghĩa lại ContentType với VIDEO bằng 0 và PLAYABLE bằng 1 vì enum ambient của typings không dùng trực tiếp được.
Kit lưu thuộc tính save qua createSaveStore và tự kiểm hạn mức trước khi gọi host.
Kit kiểm Number.isSafeInteger trước khi gửi điểm.
Kit bắt lỗi getLanguage rồi rơi về ngôn ngữ đầu tiên trong danh sách.
Kit ghi nhận khi flush save lúc pause chỉ là best effort vì YouTube có thể trục xuất game ngay sau đó.
Các lớp tự vệ này nằm trong kit chứ không nằm trong fake hay contract.

### Nguồn: packages/playables-kit/types/ytgame.d.ts

Cấp bằng chứng: typings chính thức đã bán kèm trong repo theo README của chính thư mục đó nhưng không được fetch lại trong lượt này.
Typings mô tả SdkErrorType, SdkError và các promise bị từ chối bằng SdkError.
Typings mô tả saveData đòi UTF-16 hợp lệ và tối đa 3 MiB.
Typings mô tả onPause có cửa sổ ngắn để lưu và không bảo đảm resume.
Typings còn mô tả shareInviteCode cùng onGameDataAvailable thuộc API xem trước riêng và requestAd cũ đã lên lịch loại bỏ.
Hàng invite code trong bảng trên vì vậy chỉ dừng ở mức suy từ typings cục bộ.

## Khuyến nghị cho ADR sau

### Giữ

- Giữ wrapper hai tệp bị khóa nếu ADR muốn contract là nền tảng không thương lượng cho mọi game.
- Giữ thứ tự kiểm build trước contract vì cấu hình e2e phục vụ dist đã build sẵn.
- Giữ kiểm readiness sau build vì lượt đối chứng cho thấy readiness đạt trên dist vừa tạo với bốn acknowledged đã khai trong template.
- Giữ bảy test contract và monkey trong lượt chạy đối chứng vì cả tám test đều đạt trên khung phone-portrait.

### Đổi

- Đổi tài liệu đóng gói của template thành danh sách ngữ cảnh tối thiểu gồm gốc workspace, lockfile gốc, tsconfig.base.json, .npmrc, ba gói nội bộ, Node từ 24 trở lên và Chromium cho Playwright.
- Đổi một trong hai là bổ sung gameplay.spec.ts khung cho template hoặc sửa AGENTS.md cùng BRIEF.md để không mô tả tệp chưa tồn tại.
- Đổi fake SDK để hỗ trợ tiêm lỗi có cấu hình gồm từ chối loadData, từ chối saveData, từ chối getLanguage, từ chối sendScore, từ chối openYTContent và từ chối quảng cáo.
- Đổi fake SDK để rewarded ad có thể trả false và để saveData kiểm hạn mức 3 MiB cùng UTF-16 hợp lệ.
- Đổi fake SDK để gắn engagement.ContentType với VIDEO và PLAYABLE khớp hằng số mà kit đang dùng.
- Đổi fixture hoặc contract để có ca pause không resume nhằm kiểm nhánh flush save trong cửa sổ ngắn trước trục xuất.
- Đổi contract để kiểm nhánh rơi về en khi getLanguage bị từ chối thay vì chỉ kiểm thẻ ngôn ngữ phân giải thành công.
- Đổi cách đo cài mới trong cổng tương lai để phân biệt cài đặt trên bản sao nguyên vẹn với cài đặt trên cây workspace đầy đủ.
- Đổi thông điệp lỗi khi thiếu ngữ cảnh để chỉ thẳng workspace:* cùng lockfile gốc thay vì để build và contract chết dây chuyền khó đọc.

### Bỏ

- Bỏ cách diễn đạt template đứng một mình là game tự chứa hoàn toàn nếu ADR giữ nguyên phụ thuộc workspace hiện tại.
- Bỏ giả định rewarded ad phân giải true là đúng với SDK thật.
- Bỏ giả định mọi lời gọi SDK đều thành công khi viết contract cho đường lỗi.

## Phần chưa kiểm được

- Lượt này không kiểm cài đặt trên máy không có bộ đệm pnpm ấm.
- Lượt này không kiểm cài đặt trên máy không có bộ đệm Chromium của Playwright.
- Lượt này không chạy contract trên desktop-landscape và square trong bản đối chứng.
- Lượt này không chạy SDK thật của YouTube hay Developer Portal.
- Lượt này không tiêm lỗi từ chối vào fake SDK vì fake hiện tại không có cơ chế tiêm lỗi.
- Lượt này không phân xử các API invite code xem trước vì trang SDK công khai đã fetch không mô tả chúng.
- Các thư mục tạm đã xóa nên log chi tiết của từng lệnh chỉ còn được tóm tắt trong bảng của findings này.
