# Chốt ADR cho contract E2E và monkey

Ngày: 2026-12-12. Trạng thái: brief chuẩn bị grill; chưa chốt quyết định nào và chưa tạo ADR.

Câu hỏi: ADR cho contract E2E đóng băng và monkey có seed giữ cơ chế hiện tại ở mức nào cho factory mới khi archive ghi 0 lần bắt lỗi thật trên game thật, và bằng chứng trên game thật nào phải thu ở lượt chạy đầu để giữ tiếp hay thay thế?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) về việc mỗi cổng trên đường MVP phải qua rà soát riêng bằng spike rồi chốt bằng ADR giữ, đổi hay bỏ.
Hạn giờ: 2 giờ.
Điều kiện dừng: Người vận hành chốt hoặc hoãn từng quyết định dưới đây thành giữ, đổi hay bỏ kèm mức bắt buộc và điều kiện mở lại, và không quyết định nào được ghi cứng khi bằng chứng phân xử bắt buộc còn thiếu.

## Cách đọc brief này

- Brief này chỉ chuẩn bị hồ sơ cho lượt grill và không tự chốt thay người vận hành.
- Brief này không tạo ADR trong thư mục quyết định và không đề xuất sửa code trong lượt này.
- Mỗi quyết định gồm hiện trạng kèm dòng code, bằng chứng archive và fixture đã có, đề xuất của brief kèm lý do, phương án thay thế mạnh nhất và bằng chứng còn thiếu.
- Đề xuất của brief là phương án khởi điểm để tranh luận chứ không phải nội dung đã chấp nhận cho ADR.
- Ticket gốc là [24-adr-contract-monkey.md](../../.scratch/fanplay-factory-mvp/issues/24-adr-contract-monkey.md) thuộc loại grilling và đang bị chặn bởi ticket 12.

## Căn cứ đã đọc

- Findings đóng băng về hiệu lực trên ba game cũ là [e2e-contract-monkey-effectiveness.md](e2e-contract-monkey-effectiveness.md).
- Findings cài mới game-shell và hành vi SDK bị fake che mất là [game-shell-fresh-install.md](game-shell-fresh-install.md).
- Code contract là [contract.ts](../../packages/playables-e2e/src/contract.ts).
- Code monkey là [monkey.ts](../../packages/playables-e2e/src/monkey.ts) và [monkey.test.ts](../../packages/playables-e2e/src/monkey.test.ts).
- Code fixture là [fixtures.ts](../../packages/playables-e2e/src/fixtures.ts) và cấu hình là [config.ts](../../packages/playables-e2e/src/config.ts).
- Code fake SDK là [fake-sdk.ts](../../packages/playables-e2e/src/fake-sdk.ts).
- Code verify gọi contract là [verify.ts](../../tools/factory/src/verify.ts).
- Wrapper mẫu là [contract.spec.ts](../../templates/game-shell/e2e/contract.spec.ts) trong template game-shell.

## Danh sách quyết định theo thứ tự đề xuất grill

1. Phần trùng với verify và phần là lớp duy nhất là câu hỏi mở đường vì nó quyết định contract còn giữ lại phần nào sau khi bỏ trùng, và brief đề xuất giữ contract như lớp hành vi runtime duy nhất cho vòng đời, envelope save, đóng băng pause, canvas và mute.
2. Mức giữ contract đóng băng là câu hỏi quyết định 7 test và 2 wrapper khóa có bắt buộc ở full và CI hay chỉ là khuyến cáo, và brief đề xuất giữ bắt buộc ở full kèm trạng thái giữ có điều kiện cho tới khi có bằng chứng lượt đầu.
3. Seed và số bước monkey là câu hỏi quyết định monkey chạy một seed cố định 24 bước hay đổi sang đa seed theo commit, và brief đề xuất giữ cơ chế seed tái hiện và 24 bước cho lượt đầu nhưng chỉ tính monkey đạt khi game đã khai báo bất biến.
4. Fake SDK bổ sung hành vi bị che là câu hỏi quyết định từ chối async, giới hạn saveData và pause ngắn không resume vào ở lượt nào, và brief đề xuất đưa cả ba nhóm vào ngay đợt đầu vì kit đã có nhánh phòng vệ tương ứng chưa được contract chạm tới.
5. Mức đầu tư cho trượt giả timeout và retry là câu hỏi quyết định có tăng timeout hay bật retry tự động hay không, và brief đề xuất giữ retries bằng 0 và đầu tư vào đo thời lượng từng test cùng phân loại quá tải thay vì chạy lại tự động.
6. Bằng chứng lượt chạy đầu là câu hỏi quyết định số liệu nào phải thu trên game thật để giữ tiếp hay thay thế contract và monkey, và brief đề xuất thu báo cáo máy đọc theo từng test, ma trận tiêm lỗi, đa seed và bảng lỗi lọt CI xanh ngay ở lượt prototype đầu.

## Quyết định 1: Phần nào của contract trùng verify và phần nào là lớp duy nhất?

### Hiện trạng

- Hiện trạng: Contract đăng ký 7 test nền tảng trong [contract.ts](../../packages/playables-e2e/src/contract.ts) dòng 22-165 và gọi thêm monkey ở cuối nếu lựa chọn không tắt tại dòng 167-169 của cùng tệp.
- Hiện trạng: Test vòng đời kiểm thứ tự firstFrameReady trước gameReady, loadData trước gameReady, gameReady đúng một lần và không logError lúc khởi động trong [contract.ts](../../packages/playables-e2e/src/contract.ts) dòng 22-40.
- Hiện trạng: Test vòng đời cũng kiểm canvas lấp đầy đúng viewport tại gốc tọa độ trong [contract.ts](../../packages/playables-e2e/src/contract.ts) dòng 34-36.
- Hiện trạng: Test lưu kiểm envelope có version nguyên từ 1 trở lên, kiểm mở lại với save hợp lệ không gọi saveData thêm và kiểm save tương lai xa v 999999 quay về trạng thái đầu mà không logError trong [contract.ts](../../packages/playables-e2e/src/contract.ts) dòng 47-69.
- Hiện trạng: Test pause kiểm frame đứng yên tuyệt đối trong lúc pause và chạy tiếp sau resume trong [contract.ts](../../packages/playables-e2e/src/contract.ts) dòng 71-83.
- Hiện trạng: Test ngôn ngữ kiểm en-US thành en, vi-VN thành vi và ja-JP rơi về en trong [contract.ts](../../packages/playables-e2e/src/contract.ts) dòng 111-128.
- Hiện trạng: Verify chạy sáu bước format, lint, typecheck, build, readiness rồi e2e trong [verify.ts](../../tools/factory/src/verify.ts) dòng 132-147.
- Hiện trạng: Bước e2e của verify ở chế độ full chạy pnpm run test:e2e là nơi duy nhất contract và monkey được chạy trong [verify.ts](../../tools/factory/src/verify.ts) dòng 138.
- Hiện trạng: Verify kiểm lệch wrapper contract so với template trước sáu bước và chặn FAIL nếu hai file wrapper bị sửa trong [verify.ts](../../tools/factory/src/verify.ts) dòng 252-255.
- Hiện trạng: Fixture tự fail ở cuối mỗi test nếu còn network ngoài localhost, page error hay console error trong [fixtures.ts](../../packages/playables-e2e/src/fixtures.ts) dòng 180-183 và dòng 332-335.

### Bằng chứng archive và fixture đã có

- Bằng chứng: Bảng trùng lặp trong findings ghi bốn chủ đề tự lưu qua SDK, tôn trọng pause, bỏ qua Page Visibility và lấy ngôn ngữ từ SDK trùng một phần ở mức tĩnh với readiness nhưng chỉ contract kiểm hành vi fail cứng lúc chạy.
- Bằng chứng: Bảng trùng lặp trong findings ghi contract là lớp duy nhất kiểm envelope save có version, kiểm save tương lai xa và kiểm không lưu trước tiến triển.
- Bằng chứng: Bảng trùng lặp trong findings ghi contract là lớp duy nhất kiểm canvas lấp đầy viewport và kiểm đúng một lần gameReady theo thứ tự với loadData.
- Bằng chứng: Findings ghi bước kiểm lệch wrapper kiểm file test chứ không kiểm hành vi game nên không trùng nội dung 7 test contract.
- Bằng chứng: Findings ghi monkey là lớp duy nhất đưa input ngẫu nhiên có seed qua chạm, kéo, pause-resume và resize rồi dừng ngay khi có lỗi.
- Bằng chứng: Unit test tổng hợp chứng minh monkey bắt được soft-lock tự dựng, console error, page error và lỗi bỏ qua pause trên fixture trong [monkey.test.ts](../../packages/playables-e2e/src/monkey.test.ts) dòng 182-262.

### Đề xuất của brief

- Đề xuất: ADR nên ghi contract là lớp hành vi runtime duy nhất của verify cho vòng đời, envelope save, đóng băng pause, bỏ qua Page Visibility, theo mute, rơi ngôn ngữ và canvas lấp đầy.
- Đề xuất: ADR nên ghi phần trùng với readiness chỉ là tín hiệu tĩnh sớm và không thay được kiểm hành vi lúc chạy vì readiness quét mẫu code cấm ở mức warning.
- Đề xuất: ADR nên ghi bước kiểm lệch wrapper và bước e2e là hai việc khác nhau trong verify, trong đó kiểm wrapper khóa bề mặt test còn bước e2e mới chấm hành vi game.
- Đề xuất: ADR nên bỏ yêu cầu contract kiểm lại định dạng, lint hay kiểu vì ba bước tĩnh đầu của verify đã bao phủ các việc đó.

### Phương án thay thế mạnh nhất

- Phương án thay thế: Bỏ 7 test contract riêng và chỉ giữ readiness tĩnh cộng gameplay test của từng game vì archive ghi 0 lần contract bắt lỗi thật trên game thật và mỗi lượt full tốn 24 lần chạy contract cộng monkey trên ba khung.
- Phương án thay thế: Gộp các khẳng định vòng đời và save vào một test khởi động duy nhất để cắt thời lượng mà vẫn giữ các bất biến rẻ nhất.

### Bằng chứng còn thiếu

- Bằng chứng còn thiếu: Chưa có đo thời lượng riêng của từng test contract trên ba khung trong điều kiện máy rảnh và máy bận để biết phần nào đắt.
- Bằng chứng còn thiếu: Chưa có ma trận tiêm lỗi cho từng khẳng định contract trên fixture game để biết test nào thật sự fail khi hành vi sai.
- Bằng chứng còn thiếu: Chưa có đếm lỗi thật trên game mới theo mẫu cổng bắt và cổng lọt để khẳng định phần lớp duy nhất có giá trị thực tế hay chỉ có giá trị suy luận.

## Quyết định 2: Giữ contract đóng băng hiện tại ở mức nào khi archive ghi 0 lần bắt lỗi thật?

### Hiện trạng

- Hiện trạng: Wrapper trong template chỉ gồm import definePlayablesContract rồi gọi không tham số trong [contract.spec.ts](../../templates/game-shell/e2e/contract.spec.ts) dòng 1-3.
- Hiện trạng: Gói cho phép tắt monkey bằng lựa chọn monkey bằng false và thêm locale ngoài en cùng vi trong [contract.ts](../../packages/playables-e2e/src/contract.ts) dòng 4-9.
- Hiện trạng: Wrapper bị khóa không truyền lựa chọn nào nên game không tắt được monkey hay thêm locale qua wrapper hiện tại theo findings cài mới.
- Hiện trạng: Alias registerContractTests trùng definePlayablesContract trong [contract.ts](../../packages/playables-e2e/src/contract.ts) dòng 172.
- Hiện trạng: Chế độ fast của verify chỉ chạy một khung phone-portrait, loại monkey bằng grep-invert và chọn spec gameplay không phải contract trong [verify.ts](../../tools/factory/src/verify.ts) dòng 121-124.
- Hiện trạng: Chế độ fast chọn mọi spec không phải contract khi game đã có gameplay spec và chỉ rơi về contract.spec.ts khi chưa có gameplay spec trong [verify.ts](../../tools/factory/src/verify.ts) dòng 109-118.
- Hiện trạng: Verify chặn dùng report fast cho đường ship và mở PR vì full mới chạy cả ba khung cộng monkey theo mô tả mode trong [verify.ts](../../tools/factory/src/verify.ts) dòng 17-24.

### Bằng chứng archive và fixture đã có

- Bằng chứng: Findings ghi số lỗi thật được archive ghi rõ là do contract bắt được bằng đúng tên test là 0 trên cả ba game cũ.
- Bằng chứng: Findings ghi 6 lỗi sản phẩm lọt CI xanh đều do Reviewer bắt gồm 1 ở color-slide và 5 ở paper-kite, và không dòng nào trong bảng lỗi thật có contract trong cột cổng bắt được.
- Bằng chứng: Findings ghi contract chỉ được kiểm chứng ở lượt full trước push cùng CI vì vòng lặp fast bỏ toàn bộ contract khi đã có gameplay spec.
- Bằng chứng: Lượt đối chứng cài mới ghi cả 7 test contract và 1 test monkey đều đạt trên khung phone-portrait trong 10,8 giây trên bản sao workspace tối thiểu.
- Bằng chứng: Unit test tổng hợp chứng minh monkey bắt được các loại lỗi trên fixture nhưng findings ghi rõ unit test tổng hợp chỉ chứng minh cơ chế có khả năng bắt loại lỗi chứ không tính vào số bắt được trên game thật.

### Đề xuất của brief

- Đề xuất: ADR nên giữ contract đóng băng ở mức bắt buộc cho mọi game mới ở lượt full và CI nhưng ghi thành giữ có điều kiện kèm điều kiện mở lại ở Quyết định 6 chứ không ghi là đã chứng minh hiệu lực.
- Đề xuất: ADR nên giữ nguyên hai wrapper khóa và không mở lựa chọn monkey hay locale cho từng game qua wrapper cho tới khi có bằng chứng game thật cần khác biệt đó.
- Đề xuất: ADR nên giữ fast chỉ chạy gameplay trên một khung như hiện tại cho tới khi đo được thời lượng contract riêng để quyết có thêm contract không monkey vào fast hay không.
- Đề xuất: ADR nên bỏ alias registerContractTests nếu muốn thu nhỏ bề mặt API vì alias này không thêm hành vi nào đã đo được.

### Phương án thay thế mạnh nhất

- Phương án thay thế: Hạ contract thành khuyến cáo không chặn ở CI và chỉ giữ monkey tự nguyện vì archive ghi 0 lần bắt lỗi thật trong khi chi phí 24 lần chạy mỗi lượt full là có thật.
- Phương án thay thế: Mở wrapper cho phép từng game tắt monkey hoặc thêm locale bằng khai báo có kiểm chứng vì nhu cầu game thật có thể khác mẫu mặc định.

### Bằng chứng còn thiếu

- Bằng chứng còn thiếu: Chưa có run nào trên game thật trong factory mới ghi contract FAIL trên lỗi sản phẩm thật kèm tên test và cách tái hiện.
- Bằng chứng còn thiếu: Chưa có số thời lượng contract theo từng test trên máy bận và máy rảnh để chốt fast có nên gồm contract hay không.
- Bằng chứng còn thiếu: Chưa có quyết định ngưỡng số cho điều kiện mở lại như số lỗi contract bắt được tối thiểu hay tỉ lệ tiêm lỗi bắt được tối thiểu trước khi giữ tiếp vô điều kiện.

## Quyết định 3: Monkey giữ seed và số bước mặc định hay đổi và bằng chứng nào phân xử?

### Hiện trạng

- Hiện trạng: Seed mặc định là hằng DEFAULT_MONKEY_SEED bằng 0x5eed0067 trong [monkey.ts](../../packages/playables-e2e/src/monkey.ts) dòng 3-5.
- Hiện trạng: Số bước mặc định là hằng DEFAULT_MONKEY_STEPS bằng 24 trong [monkey.ts](../../packages/playables-e2e/src/monkey.ts) dòng 5-7.
- Hiện trạng: Tỉ lệ chọn hành động là chạm 45 phần trăm, kéo 30 phần trăm, pause-resume 15 phần trăm và resize 10 phần trăm trong [monkey.ts](../../packages/playables-e2e/src/monkey.ts) dòng 176-182.
- Hiện trạng: Biến môi trường FANPLAY_MONKEY_SEED cho phép đặt lại seed và hàm phân giải seed trả seed mặc định khi thiếu hoặc rỗng trong [monkey.ts](../../packages/playables-e2e/src/monkey.ts) dòng 117-138.
- Hiện trạng: Đầu mỗi phiên monkey luôn log seed, viewport và số bước để tái hiện trong [monkey.ts](../../packages/playables-e2e/src/monkey.ts) dòng 223-225.
- Hiện trạng: Test monkey gắn annotation monkey-seed bằng seed đã phân giải trước khi chạy phiên trong [monkey.ts](../../packages/playables-e2e/src/monkey.ts) dòng 365-370.
- Hiện trạng: Sau mỗi bước monkey fail ngay khi có page error, console error hoặc vi phạm bất biến do game khai báo trong [monkey.ts](../../packages/playables-e2e/src/monkey.ts) dòng 236-270.
- Hiện trạng: Fixture trả danh sách rỗng khi game không khai báo bất biến trong [fixtures.ts](../../packages/playables-e2e/src/fixtures.ts) dòng 262-273.

### Bằng chứng archive và fixture đã có

- Bằng chứng: Findings ghi số lỗi thật được archive ghi rõ là do monkey bắt được trên game thật là 0.
- Bằng chứng: Findings ghi monkey chỉ tồn tại từ game thứ ba là paper-kite ở v0.3 nên hai game đầu không có cơ hội để monkey bắt lỗi.
- Bằng chứng: Findings ghi hai game còn trong repo hiện không khai báo invariants trong publishDebugState nên monkey hôm nay chỉ bắt crash và lỗi pause chứ chưa bắt soft-lock của game thật.
- Bằng chứng: Monkey không tự nó kiểm kết quả đúng của thao tác như cộng điểm hay qua màn nên các lỗi điểm số và va chạm trong bảng lỗi thật đều lọt qua monkey kể cả khi monkey đã chạy.
- Bằng chứng: Unit test trên Chromium headless chứng minh cùng một seed in ra log tái hiện đúng bước lỗi, đúng hành động và đúng lịch sử thao tác trong [monkey.test.ts](../../packages/playables-e2e/src/monkey.test.ts) dòng 264-394.
- Bằng chứng: Unit test tổng hợp chứng minh monkey bắt được soft-lock tự dựng trên fixture bằng đúng seed in ra log trong [monkey.test.ts](../../packages/playables-e2e/src/monkey.test.ts) dòng 214-262.

### Đề xuất của brief

- Đề xuất: ADR nên giữ nguyên cơ chế một seed tái hiện gồm hằng mặc định, biến môi trường FANPLAY_MONKEY_SEED, log đầu phiên và annotation monkey-seed cho lượt chạy đầu.
- Đề xuất: ADR nên giữ số bước mặc định 24 cho lượt chạy đầu vì chưa có bằng chứng đa seed hay nhiều bước hơn bắt thêm lỗi thật trên game thật.
- Đề xuất: ADR nên đổi điều kiện tính monkey đạt là mỗi game phải khai báo ít nhất một bất biến soft-lock hoặc phase, còn game chưa khai báo chỉ được ghi là đã kiểm crash và pause.
- Đề xuất: ADR nên dùng ma trận tiêm lỗi và chạy đa seed trên fixture làm bằng chứng phân xử việc tăng bước hay đổi seed trước khi đổi mặc định trên game thật.

### Phương án thay thế mạnh nhất

- Phương án thay thế: Đổi mỗi lượt full sang seed suy ra từ commit hoặc số PR và tăng số bước mặc định lên nhiều hơn 24 để một lỗi không nằm trên đường đi mặc định không bao giờ bị bỏ sót một cách cơ học.
- Phương án thay thế: Chạy nhiều seed trong một lượt full trên cả ba khung để tăng độ bao phủ ngẫu nhiên bất chấp thời lượng tăng.

### Bằng chứng còn thiếu

- Bằng chứng còn thiếu: Chưa có chạy monkey nhiều seed trên tap-dot và color-slide rồi ghi số seed làm lộ lỗi khác nhau cùng thời gian tốn thêm cho mỗi seed.
- Bằng chứng còn thiếu: Chưa có tiêm lỗi soft-lock, console error, page error và bỏ qua pause vào fixture game rồi đo tỉ lệ monkey bắt được theo số bước 24.
- Bằng chứng còn thiếu: Chưa có ngưỡng tối thiểu cho khai báo invariants của game vì không có ngưỡng này thì số lỗi monkey bắt được trên game thật sẽ mãi là 0 một cách cơ học.
- Bằng chứng còn thiếu: Chưa có so sánh seed cố định với seed theo commit trên cùng bộ lỗi tiêm vào để biết đổi seed có thêm giá trị bắt lỗi hay chỉ thêm biến thiên.

## Quyết định 4: Fake SDK bổ sung từ chối async, giới hạn saveData và pause ngắn ở lượt nào?

### Hiện trạng

- Hiện trạng: Fake phân giải loadData ngay với save đã cấu hình mà không có đường từ chối trong [fake-sdk.ts](../../packages/playables-e2e/src/fake-sdk.ts) dòng 63-67.
- Hiện trạng: Fake chỉ từ chối saveData trước loadData bằng Error thông thường không mang errorType trong [fake-sdk.ts](../../packages/playables-e2e/src/fake-sdk.ts) dòng 68-73.
- Hiện trạng: Fake phân giải getLanguage ngay với thẻ đã cấu hình mà không có đường từ chối trong [fake-sdk.ts](../../packages/playables-e2e/src/fake-sdk.ts) dòng 80-83.
- Hiện trạng: Fake phân giải sendScore và openYTContent mà không kiểm tham số trong [fake-sdk.ts](../../packages/playables-e2e/src/fake-sdk.ts) dòng 86-93.
- Hiện trạng: Fake luôn phân giải requestRewardedAd bằng true và requestInterstitialAd luôn thành công trong [fake-sdk.ts](../../packages/playables-e2e/src/fake-sdk.ts) dòng 103-111.
- Hiện trạng: Trình điều khiển pause và resume của fake gọi mọi listener đồng bộ mỗi lần được gọi và luôn có resume đi kèm trong [fake-sdk.ts](../../packages/playables-e2e/src/fake-sdk.ts) dòng 119-124.
- Hiện trạng: Kit tự kiểm hạn mức lưu 3 MiB trước khi gọi host trong [save.ts](../../packages/playables-kit/src/save.ts) dòng 4-5 và dòng 131-139.
- Hiện trạng: Kit rơi về ngôn ngữ đầu tiên khi getLanguage bị từ chối trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 184-191.
- Hiện trạng: Kit ghi nhận flush save lúc pause chỉ là best effort vì YouTube có thể trục xuất game ngay sau đó trong [kit.ts](../../packages/playables-kit/src/kit.ts) dòng 108-114.

### Bằng chứng archive và fixture đã có

- Bằng chứng: Findings cài mới ghi nhóm bằng chứng mạnh nhất gồm từ chối promise bằng SdkError, quảng cáo rewarded luôn đúng dưới fake, saveData không kiểm hạn mức và pause luôn resume được dưới fake.
- Bằng chứng: Findings cài mới ghi mọi lời gọi async của SDK thật đều có thể bị từ chối bằng SdkError theo trang SDK chính thống đã đọc toàn văn.
- Bằng chứng: Findings cài mới ghi saveData đòi chuỗi UTF-16 hợp lệ và tối đa 3 MiB trong khi fake nhận mọi chuỗi với mọi độ dài sau khi đã loadData.
- Bằng chứng: Findings cài mới ghi onPause mở cửa sổ ngắn để lưu trước khi bị trục xuất và không bảo đảm resume trong khi fake cho pause và resume đồng bộ lặp lại vô hạn.
- Bằng chứng: Findings cài mới ghi kit đã tự vệ một phần cho save bằng tự kiểm hạn mức 3 MiB và cho getLanguage bằng nhánh bắt lỗi rơi về locale đầu tiên mặc dù contract chưa kiểm nhánh đó.
- Bằng chứng: Unit test của kit chứng minh nhánh rơi về en khi getLanguage bị từ chối và nhánh flush save lúc pause trong [kit.test.ts](../../packages/playables-kit/src/kit.test.ts) dòng 121-126 và dòng 166-173.
- Bằng chứng: Contract hiện tại không có ca nào tiêm từ chối async, vượt hạn mức save hay pause không resume vì fake hiện tại không có cơ chế tiêm lỗi.

### Đề xuất của brief

- Đề xuất: ADR nên đưa vào ngay đợt đầu cho factory mới việc fake hỗ trợ tiêm từ chối có cấu hình cho loadData, saveData và getLanguage vì cả ba đường này đều chạm nhánh lỗi đã có trong kit.
- Đề xuất: ADR nên đưa vào ngay đợt đầu việc fake kiểm hạn mức 3 MiB và UTF-16 hợp lệ cho saveData ở tầng host, đồng thời giữ kiểm hạn mức trong kit ở tầng unit test để phân biệt lỗi của game gọi host trực tiếp với lỗi của kit.
- Đề xuất: ADR nên thêm ca pause không resume vào ngay đợt đầu để kiểm nhánh flush save trong cửa sổ ngắn trước trục xuất vì contract pause hiện tại luôn resume đồng bộ.
- Đề xuất: ADR nên đưa việc từ chối sendScore, openYTContent và quảng cáo cùng rewarded trả false vào cùng đợt đầu vì fake hiện đang phân giải mọi lời gọi này thành công tuyệt đối.
- Đề xuất: ADR nên hoãn mô phỏng độ trễ, race bất đồng bộ, giới hạn tốc độ logError và lỗi tải script SDK sang sau lượt chạy đầu vì các hàng này mới dừng ở mức suy từ code fake.

### Phương án thay thế mạnh nhất

- Phương án thay thế: Không sửa fake thêm hành vi nào và dựa vào unit test của kit đã mock từ chối cùng kiểm tra trên Portal thật vì fake càng giả lập nhiều càng dễ sai lệch khỏi SDK thật.
- Phương án thay thế: Chỉ thêm tiêm từ chối cho getLanguage và pause không resume là hai nhánh kit đã tự phòng vệ, còn hạn mức save và từ chối quảng cáo để sau bằng chứng game thật dùng các đường đó.

### Bằng chứng còn thiếu

- Bằng chứng còn thiếu: Chưa có ca contract nào trên trình duyệt thật chứng minh game rơi về en khi getLanguage bị từ chối thay vì chỉ đọc thẻ ngôn ngữ phân giải thành công.
- Bằng chứng còn thiếu: Chưa có ca pause không resume chứng minh save đã kịp flush trong cửa sổ ngắn hay game giả định luôn được resume vẫn đạt fake.
- Bằng chứng còn thiếu: Chưa có phân biệt loại lỗi nào thuộc fake phải bắt ở tầng host và loại nào thuộc kit phải bắt ở tầng unit test cho hạn mức save và số nguyên an toàn của sendScore.
- Bằng chứng còn thiếu: Chưa có bằng chứng Portal hay Test Suite cho các API quảng cáo và invite code xem trước để chốt fake cho các đường không có game mẫu nào gọi.

## Quyết định 5: Mức đầu tư xử lý trượt giả timeout và retry là bao nhiêu?

### Hiện trạng

- Hiện trạng: Cấu hình Playwright đặt retries bằng 0 cho mọi lượt chạy trong [config.ts](../../packages/playables-e2e/src/config.ts) dòng 28-35.
- Hiện trạng: Cấu hình Playwright đặt timeout mặc định cho mỗi test là 60 giây và expect timeout là 15 giây trong [config.ts](../../packages/playables-e2e/src/config.ts) dòng 33-34.
- Hiện trạng: Cấu hình Playwright đặt webServerTimeout mặc định là 120 giây cho vite preview phục vụ dist đã build sẵn trong [config.ts](../../packages/playables-e2e/src/config.ts) dòng 42-49.
- Hiện trạng: Fixture cài đồng hồ giả với bước 16 ms và cung cấp advance để tua thời gian game tất định trong [fixtures.ts](../../packages/playables-e2e/src/fixtures.ts) dòng 10-16 và dòng 221-236.
- Hiện trạng: Verify phân loại BLOCKED cho môi trường hỏng gồm thiếu trình duyệt, thiếu lệnh và thiếu script nhưng không có mẫu cho timeout do quá tải trong [verify.ts](../../tools/factory/src/verify.ts) dòng 149-163.

### Bằng chứng archive và fixture đã có

- Bằng chứng: Findings ghi số trượt giả gắn trực tiếp với contract đếm được ở mức gọi tên là 1 test mute timeout ở color-slide kèm một nhóm không đếm được tên trong lượt 9 test timeout.
- Bằng chứng: Findings ghi cùng một lượt quá tải ở color-slide còn ghi 9 test timeout trong một lượt và 1 test gameplay timeout trong lượt chứa test contract mute kia.
- Bằng chứng: Findings ghi tap-dot có 3 cơ chế test chập chờn khác nhau trước khi đồng hồ tất định và fixture chặn mạng được áp dụng.
- Bằng chứng: Findings ghi 480 lượt đạt với workers bằng 1 vẫn trượt verify cho thấy số lượt đạt ở máy rảnh không đo được tỉ lệ trượt giả khi máy bận.
- Bằng chứng: Findings ghi paper-kite ghi 0 issue phát sinh vì test chập chờn và 0 lượt CI đỏ nên tỉ lệ trượt giả không suy ra được từ một game duy nhất.
- Bằng chứng: Findings ghi archive không giữ log từng test của mọi lượt chạy cục bộ nên không đếm được tổng số lần contract hay gameplay đỏ ở máy Builder.

### Đề xuất của brief

- Đề xuất: ADR nên giữ retries bằng 0 cho contract và monkey ở lượt full vì retry tự động che lỗi chập chờn thật và nhân thời gian CI mà chưa có số đo tỉ lệ cứu được.
- Đề xuất: ADR nên đầu tư vào báo cáo máy đọc theo từng test gồm tựa, khung hình, seed, thời lượng và kết quả để đếm được mẫu số trượt giả thay vì tăng timeout toàn cục.
- Đề xuất: ADR nên phân loại timeout khi máy quá tải thành trạng thái chặn có ghi nhận để chạy lại thủ công trên cùng SHA thay vì coi là lỗi code của game.
- Đề xuất: ADR nên giữ nguyên timeout test 60 giây và expect timeout 15 giây cho lượt đầu cho tới khi có phân bố thời lượng từng test trên máy rảnh và máy bận.

### Phương án thay thế mạnh nhất

- Phương án thay thế: Bật retries bằng 1 hoặc 2 cho toàn bộ e2e và tăng timeout test lên 120 giây để giảm đỏ giả trên VPS bận bất chấp che mất lỗi chập chờn thật.
- Phương án thay thế: Tách lượt contract khỏi lượt gameplay để contract timeout không chặn gameplay và ngược lại khi máy bận.

### Bằng chứng còn thiếu

- Bằng chứng còn thiếu: Chưa có phân bố thời lượng riêng của 7 test contract và 1 test monkey trên ba khung trong điều kiện máy rảnh và máy bận.
- Bằng chứng còn thiếu: Chưa có số lượt chạy từng test contract trên cả ba game cũ nên không tính được tỉ lệ trượt giả của contract.
- Bằng chứng còn thiếu: Chưa có thí nghiệm retry trên cùng một tập lỗi tiêm vào để biết retry cứu được bao nhiêu lượt đỏ giả và che mất bao nhiêu lượt đỏ thật.
- Bằng chứng còn thiếu: Chưa có ranh giới phân loại timeout do quá tải với timeout do game treo để verify không biến lỗi thật thành BLOCKED.

## Quyết định 6: Bằng chứng trên game thật nào phải thu ở lượt chạy đầu để giữ tiếp hay thay thế?

### Hiện trạng

- Hiện trạng: Contract không có bước lưu báo cáo riêng mà chỉ chạy nằm trong bước e2e của verify khi gọi pnpm run test:e2e ở chế độ full theo findings hiệu lực.
- Hiện trạng: Mỗi game theo contract chuẩn chịu 8 tựa test gồm 7 test contract và 1 test monkey nhân với 3 khung thành 24 lần chạy trong một lượt full theo findings hiệu lực.
- Hiện trạng: Fixture ghi toàn bộ console error và page error rồi fail ở cuối test nếu còn bất kỳ lỗi nào trong [fixtures.ts](../../packages/playables-e2e/src/fixtures.ts) dòng 171-178 và dòng 332-335.
- Hiện trạng: Fixture cung cấp evidence chụp PNG tại testInfo.outputPath và gắn vào báo cáo HTML trong [fixtures.ts](../../packages/playables-e2e/src/fixtures.ts) dòng 324-329.
- Hiện trạng: MonkeyTarget chỉ yêu cầu page, open, advance, state, checkInvariants, consoleErrors, pageErrors, tap, drag và sdk pause-resume trong [monkey.ts](../../packages/playables-e2e/src/monkey.ts) dòng 22-34.

### Bằng chứng archive và fixture đã có

- Bằng chứng: Findings ghi 6 lỗi sản phẩm lọt CI xanh đều là lỗi hình học hoặc chữ vẽ chứ không phải lỗi vòng đời, gồm lỗi va chạm, điểm số theo hình học và chồng chữ HUD.
- Bằng chứng: Findings ghi prototype cần lưu báo cáo Playwright dạng máy đọc cho từng test theo tựa, khung hình, seed và lượt chạy để đếm được số contract FAIL thật ở máy Builder.
- Bằng chứng: Findings ghi prototype cần tiêm lỗi có kiểm soát vào fixture game gồm soft-lock, console error, bỏ qua pause và lưu hỏng để đo tỉ lệ monkey bắt được theo số bước.
- Bằng chứng: Findings ghi prototype cần chạy monkey với nhiều seed trên tap-dot và color-slide rồi ghi số seed làm lộ lỗi khác nhau cùng thời gian tốn thêm cho mỗi seed.
- Bằng chứng: Findings ghi prototype cần ghi nhận mọi lần Reviewer bắt lỗi khi CI xanh theo mẫu game, lỗi, cổng bắt và cổng lọt để có mẫu số cho tỉ lệ lọt.
- Bằng chứng: Findings cài mới ghi lượt đối chứng chỉ chạy contract một khung trên bản sao workspace tối thiểu và không chạy SDK thật của YouTube hay Developer Portal.

### Đề xuất của brief

- Đề xuất: ADR nên bắt buộc lượt prototype đầu thu báo cáo máy đọc theo từng test gồm tựa test, khung hình, seed monkey, thời lượng và kết quả cho mọi lượt Builder và CI.
- Đề xuất: ADR nên bắt buộc ma trận tiêm lỗi tối thiểu gồm soft-lock, console error, page error, bỏ qua pause, lưu hỏng, từ chối getLanguage và pause không resume để đo tỉ lệ bắt theo loại lỗi.
- Đề xuất: ADR nên bắt buộc chạy đa seed trên tap-dot và color-slide ở lượt prototype để phân xử giữ 24 bước một seed hay đổi sang đa seed trước khi áp cho game mới.
- Đề xuất: ADR nên bắt buộc bảng lỗi lọt CI xanh theo mẫu game, lỗi, cổng bắt và cổng lọt cho mọi lượt Reviewer trên game thật đầu để thay thế số đếm 0 lần bắt được của archive cũ.
- Đề xuất: ADR nên bắt buộc soát ảnh evidence ở en và vi trên ba khung bằng mắt kèm đối chiếu chữ vẽ thật với debug state vì cả sáu lỗi sản phẩm lọt CI đều là lỗi hình học hoặc chữ vẽ.
- Đề xuất: Người vận hành nên chốt ngưỡng giữ tiếp hay thay thế bằng số trước lượt đầu như số lỗi thật contract bắt được tối thiểu hoặc tỉ lệ tiêm lỗi bắt được tối thiểu thay vì chốt sau khi đã thấy kết quả.

### Phương án thay thế mạnh nhất

- Phương án thay thế: Dựa vào Test Suite và Developer Portal làm oracle chính cho vòng đời và save thay vì tự thu ma trận tiêm lỗi trong factory vì Portal mới là nơi phán xét thật.
- Phương án thay thế: Chạy contract và monkey song song có đối chứng trên hai bản cùng một game gồm một bản giữ contract và một bản bỏ contract để đo trực tiếp lỗi lọt thêm.

### Bằng chứng còn thiếu

- Bằng chứng còn thiếu: Chưa xác nhận paper-kite còn tồn tại ở dạng nào ngoài archive trước khi dùng game này làm mốc đo monkey vì thư mục games hiện chỉ còn tap-dot và color-slide theo findings.
- Bằng chứng còn thiếu: Chưa có lượt chạy game thật nào trong factory mới ghi contract hay monkey FAIL trên lỗi sản phẩm thật kèm seed và khung hình.
- Bằng chứng còn thiếu: Chưa có số đo thời lượng và tỉ lệ trượt giả của contract trên máy bận để đặt ngưỡng chi phí chấp nhận được cho lượt full.
- Bằng chứng còn thiếu: Chưa có quyết định thay thế nào sẵn sàng tiếp nhận các khẳng định lớp duy nhất nếu lượt đầu cho kết quả giữ tiếp bằng 0 lần bắt lỗi thật.

## Thứ tự chốt đề xuất khi grill

- Chốt Quyết định 1 trước vì bản đồ trùng và lớp duy nhất quyết định phần contract nào còn đáng giữ sau khi bỏ trùng với verify.
- Chốt Quyết định 2 ngay sau đó vì mức bắt buộc của contract đóng băng chỉ có ý nghĩa khi đã biết phần nào là duy nhất.
- Chốt Quyết định 3 tiếp theo vì điều kiện invariants của monkey quyết định số 0 lần bắt lỗi trên game thật là lỗi cơ chế hay lỗi khai báo.
- Chốt Quyết định 4 sau Quyết định 3 vì fake SDK tiêm lỗi là điều kiện để ma trận tiêm lỗi ở Quyết định 6 chạy được.
- Chốt Quyết định 5 sau khi đã biết chi phí đo được vì timeout và retry là quyết định chi phí vận hành của chính các cổng vừa chốt.
- Chốt Quyết định 6 sau cùng vì ngưỡng giữ tiếp hay thay thế phải tham chiếu mọi bằng chứng đã chốt ở năm quyết định trước.

## Phần đủ điều kiện ghi thẳng vào ADR ngay sau grill

- Ghi thẳng 7 test contract hiện hành và tựa test monkey có seed như hiện trạng trong code.
- Ghi thẳng archive ba game cũ ghi 0 lần contract và 0 lần monkey bắt lỗi thật trên game thật bằng đúng tên test.
- Ghi thẳng 6 lỗi sản phẩm lọt CI xanh đều do Reviewer bắt và không có dòng nào thuộc về contract hay monkey.
- Ghi thẳng contract là lớp duy nhất kiểm envelope save, canvas lấp đầy và thứ tự vòng đời lúc chạy so với các bước tĩnh của verify.
- Ghi thẳng fake hiện tại luôn phân giải loadData, getLanguage, quảng cáo và luôn resume sau pause nên chưa chạm nhánh lỗi async.
- Ghi thẳng cấu hình hiện tại đặt retries bằng 0, timeout test 60 giây và expect timeout 15 giây.
- Ghi thẳng monkey trên fixture đã chứng minh bắt soft-lock, console error, page error và bỏ qua pause bằng seed tái hiện được.

## Phần phải ghi là rủi ro chấp nhận tạm thời trong ADR

- Ghi rủi ro tạm thời khi giữ contract bắt buộc mà chưa có lần bắt lỗi thật nào trên game thật trong factory mới.
- Ghi rủi ro tạm thời khi giữ 24 bước một seed mặc định vì độ bao phủ chưa được đo bằng ma trận tiêm lỗi hay đa seed.
- Ghi rủi ro tạm thời khi game chưa khai báo bất biến thì monkey chỉ là kiểm crash và pause chứ không phải kiểm gameplay.
- Ghi rủi ro tạm thời khi fake chưa tiêm từ chối async và chưa có ca pause không resume cho tới khi đợt bổ sung đầu hoàn thành.
- Ghi rủi ro tạm thời khi timeout do quá tải vẫn thành FAIL thay vì BLOCKED trên máy bận.
- Ghi rủi ro tạm thời khi mẫu số lượt chạy từng test contract chưa được lưu máy đọc nên tỉ lệ trượt giả chưa tính được.

## Bằng chứng phải thu trước khi chốt cứng giữ tiếp vô điều kiện

- Thu báo cáo máy đọc theo từng test gồm tựa, khung hình, seed, thời lượng và kết quả cho mọi lượt Builder và CI trên game thật đầu.
- Thu ma trận tiêm lỗi gồm soft-lock, console error, page error, bỏ qua pause, lưu hỏng, từ chối getLanguage và pause không resume trên fixture và trên game thật.
- Thu chạy đa seed monkey trên tap-dot và color-slide kèm thời gian tốn thêm cho mỗi seed.
- Thu bảng lỗi lọt CI xanh theo mẫu game, lỗi, cổng bắt và cổng lọt từ mọi lượt Reviewer trên game thật đầu.
- Thu ảnh evidence en và vi trên ba khung kèm đối chiếu chữ vẽ thật với debug state.
- Thu phân bố thời lượng contract và tỉ lệ timeout trên máy rảnh và máy bận để chốt ngưỡng timeout và retry.
