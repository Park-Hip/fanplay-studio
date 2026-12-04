# Phân tích sâu Tap Dot và đợt cập nhật v0.2

> Phân tích · Factory v0.1 · 04/12/2026
> Đọc cùng [case study Tap Dot](case-study-tap-dot.md).
> Dữ liệu: case study, repo `Park-Hip/fanplay-studio` (issue #4-#7, #15, #17; PR #8-#20; các lượt CI), code của `games/tap-dot` trên `main`, và các nguồn best practice ở cuối bài.

**Điểm nghẽn lớn nhất của Tap Dot không nằm ở điều phối mà ở kỹ thuật: bài kiểm tra chạy theo đồng hồ thật, trong một game mà mọi thứ đều phụ thuộc thời gian.**
**Điểm nghẽn thứ hai là thiết kế vai: không bot nào được giao việc chẩn đoán, nên mọi lần kẹt đều rơi về người.**

## Tóm tắt cho người bận

1. 4/6 việc vướng một bài kiểm tra phụ thuộc thời gian thật; hai việc phát sinh (5 và 6) chỉ để sửa bài kiểm tra chập chờn, tốn khoảng 46% chi phí và 41% thời gian làm việc.
2. Theo charter, Chief không đọc code, Builder dừng sau hai lần sửa hỏng, Reviewer chỉ chấm; vì vậy đội bot không có ai được phép chẩn đoán, và cả 5 lần tự chẩn đoán đều do người.
3. Phân bổ model bị đảo ngược: model đắt nhất (Opus) làm việc dễ nhất là chờ và chuyển tin, model rẻ nhất (Luna) làm việc khó nhất là gỡ race condition.
4. Bằng chứng sai vì tiêu chí sai: issue #17 tự yêu cầu chạy với `--workers=1`, tức là bỏ đúng điều kiện gây lỗi (máy bận); 480 lần qua là câu trả lời đúng cho một câu hỏi sai.
5. Template tạo ra cám dỗ: việc 1 là "thay game mẫu", mà file test của game mẫu chứa luôn các hành vi chung (lưu, tạm dừng), nên muốn thay game thì phải đụng vào chính những test đó.
6. Đợt v0.2 nên ưu tiên sáu thay đổi trong công cụ và template trước khi làm game thứ hai, mỗi thay đổi có chỉ số đo được ở mục "Đợt cập nhật v0.2".

## 1. Số liệu tính lại từ dữ liệu gốc

Những con số dưới đây không có sẵn trong case study; chúng được tính từ bảng của case study và dữ liệu GitHub.

| Chỉ số                                            | Giá trị                                   | Cách tính                                       |
| ------------------------------------------------- | ----------------------------------------- | ----------------------------------------------- |
| Tổng thời gian làm từng việc                      | khoảng 250 phút                           | 78 + 12 + 12 + 45 + 31 + 37 + 35                |
| Thời gian đứng im (ngoài đêm)                     | 57 phút, khoảng 23%                       | 57 / 250                                        |
| Thời gian cho hai việc sửa test phát sinh         | 103 phút, khoảng 41%                      | việc 5 (31) + việc 6 (37 + 35)                  |
| Chi phí cho hai việc sửa test phát sinh           | 3,86 USD, khoảng 46%                      | 0,73 + 3,13 trên 8,45; việc 6 có lẫn phần ship  |
| Chi phí làm tính năng (việc 1-4)                  | 4,12 USD, khoảng 49%                      | 2,23 + 0,39 + 0,86 + 0,64                       |
| Chi phí điều phối buổi sáng                       | 2,44 USD, khoảng 29% tổng                 | 8 lượt Chief, gần như không có tiến độ sản phẩm |
| Chi phí trung bình mỗi lượt Chief                 | khoảng 0,27 USD                           | 6,22 / 23                                       |
| Việc có bài kiểm tra phụ thuộc thời gian thật     | 4/6                                       | việc 1 (lần kẹt 3), 4, 5, 6                     |
| Lần người tự chẩn đoán do lỗi thời gian           | 3/5                                       | 21:12, 22:24, 07:46                             |
| Lần người tự chẩn đoán do thiếu người giữ nhịp CI | 2/5                                       | 20:41, 20:50                                    |
| Bản sửa qua Reviewer ngay lần đầu                 | 5/6                                       | chỉ PR #8 bị FAIL                               |
| Thời gian CI trên PR game                         | 4-6 phút; 11-16 phút lúc GitHub gặp sự cố | `gh run list`, 03-04/12                         |

Một phép tính đáng chú ý về chi phí Chief.
Nếu 220 nghìn token ngữ cảnh mỗi lượt được tính giá đầu vào đầy đủ của Opus 5.5 (4 USD mỗi triệu), một lượt đã tốn khoảng 0,88 USD.
Thực tế trung bình là 0,27 USD, nên phần lớn ngữ cảnh đã được đọc từ prompt cache (giá đọc cache bằng 10% giá đầu vào).
Nghĩa là đòn bẩy giảm chi phí Chief không còn nằm ở cache, mà ở **số lượt** và **độ lớn ngữ cảnh**.
Cần kiểm lại bằng tỉ lệ `cache_read` và `cache_creation` trong log MausBot trước khi kết luận chắc.

## 2. Điểm nghẽn, xếp theo tác động

### Nghẽn 1: bài kiểm tra chạy theo đồng hồ thật

Đây là nguyên nhân chung của phần lớn thời gian và chi phí bị mất.

| Việc | Triệu chứng                                                   | Nguyên nhân gốc                                  |
| ---- | ------------------------------------------------------------- | ------------------------------------------------ |
| 1    | Test chờ 30 giây cho ván dài 30 giây, hết giờ trên máy chậm   | Test chờ thời gian thật                          |
| 4    | Sau `resume`, chấm chưa kịp di chuyển khi test đọc trạng thái | Test đọc trạng thái hoạt ảnh theo thời gian thật |
| 5    | `Test hooks are not published` ngay sau reload                | Test đua với lúc game khởi động                  |
| 6    | Chạm hụt chấm đang co lại khi máy bận                         | Test đua với hoạt ảnh co lại 1,2 giây            |

Cách sửa hiện tại là từng game tự thêm "hook tăng tốc" như `roundSeconds` hay `targetLifetimeMs`.
Cách này có ba vấn đề.
Thứ nhất, mỗi game phải tự phát minh hook cho mỗi hoạt ảnh, và Builder model rẻ phải tự nhận ra mình đang đua với thời gian.
Thứ hai, file contract `src/test-hooks.ts` chỉ khai báo `roundSeconds`, nên `targetLifetimeMs` phải thêm bằng ép kiểu trong cả `play-scene.ts` lẫn `gameplay.spec.ts`; Reviewer đã ghi nhận nhưng coi là không chặn.
Ép kiểu để lách kiểu dữ liệu là một trong những dấu hiệu "lách bài kiểm tra" mà các hệ thống chấm agent thường tìm.
Thứ ba, test vẫn chạy theo đồng hồ thật, chỉ là ngắn hơn, nên vẫn có thể chập chờn khi máy đủ bận.

Best practice: Playwright có Clock API (`page.clock.install`, `runFor`, `pauseAt`), thay thế `Date`, `setTimeout`, `requestAnimationFrame` và `performance` trong trang.
Phaser chạy vòng lặp bằng `requestAnimationFrame` và đọc thời gian từ `performance`, nên về nguyên tắc test có thể "cho thời gian trôi đúng X mili giây" thay vì chờ.
Đây là giả thuyết cần một spike: Phaser có giới hạn độ lớn delta mỗi khung, và vẽ WebGL bằng phần mềm cho hàng nghìn khung liên tiếp có thể chậm.

### Nghẽn 2: lỗ chẩn đoán trong thiết kế vai

Ba luật đúng khi đứng riêng, nhưng gộp lại thì tạo ra một chỗ trống.

- Chief "không đọc code hay diff" (luật tiết kiệm token số 3 trong spec).
- Builder "hai lần sửa không tốt lên thì dừng và báo Chief".
- Reviewer chỉ chấm PR khi được giao, không có vai chẩn đoán.

Kết quả: khi Builder dừng đúng luật, tin báo đi tới Chief, Chief không được đọc code nên chỉ có thể chuyển tiếp, và người là nơi duy nhất còn lại.
Case study đếm 5 lần người tự chẩn đoán và kết luận "bot chưa tự gỡ kẹt được".
Chính xác hơn: **quy trình chưa giao cho ai việc gỡ kẹt**.

Spec có một lối thoát chưa được dùng lần nào: "issue nào Luna làm hỏng hai lần liên tiếp thì Chief chuyển riêng issue đó sang GPT-6.1-Terra".
Ở việc 4 Builder dừng sau hai lần sửa, nhưng không ai đổi model; người vào sau 18 phút.
Cần kiểm MausBot có cho đổi model theo từng lượt không; nếu không, lối thoát này chỉ tồn tại trên giấy.

### Nghẽn 3: phân bổ model bị đảo

| Vai      | Model               | Việc khó nhất thực sự làm                    | Chi phí |
| -------- | ------------------- | -------------------------------------------- | ------- |
| Chief    | Opus 5.5, đắt nhất  | Chờ CI, chuyển tin, giao lại việc            | 74%     |
| Reviewer | Sonnet 5.5          | Đọc diff, tự chạy lại, phát hiện test bị xoá | 22%     |
| Builder  | GPT-6-Luna, rẻ nhất | Gỡ race condition giữa test và hoạt ảnh      | 5%      |

Anthropic khuyên định tuyến việc dễ sang model rẻ và việc khó sang model mạnh.
Factory đang làm ngược lại ở hai đầu.
Phần lớn lượt của Chief là những bước có thể viết thành máy trạng thái: đọc trạng thái issue, PR, CI, verdict, rồi chọn đúng một bước tiếp.
Anthropic gọi kiểu này là "workflow" (đường đi định sẵn trong code), phân biệt với "agent" (model tự quyết), và khuyên chỉ dùng agent khi cần.

### Nghẽn 4: tiêu chí sai dẫn tới bằng chứng sai

Issue #17 do Chief viết yêu cầu: chạy `gameplay.spec.ts` với `--repeat-each=20 --workers=1` ở cả ba khung.
Lỗi chỉ xảy ra khi máy bận, còn `--workers=1` làm máy rảnh nhất có thể.
Builder làm đúng tiêu chí, qua 480 lần, và kiểm tra cuối vẫn trượt.

Best practice cho test chập chờn có ba điểm mà quy trình hiện tại thiếu:

1. Tái hiện trước, sửa sau: chạy dưới tải giống lúc hỏng (cả bộ test, song song, hoặc giảm tốc CPU qua Chrome DevTools Protocol), cho tới khi thấy lỗi xuất hiện.
2. Chứng minh bản sửa trong đúng điều kiện đó, với `--retries=0`; con số thường dùng là `--repeat-each=100`.
3. Không sửa được ngay thì cách ly (quarantine) có người giữ và hạn chót, vẫn chạy và vẫn báo cáo, thay vì để chặn ship.

Buổi sáng, người sửa đúng điểm 2 bằng cách khác: thay 480 lần chạy một test bằng 3 lần `verify` đầy đủ.
Bài học nên thành luật: bằng chứng cho bản sửa test chập chờn phải được đo ở điều kiện đã làm nó hỏng.

### Nghẽn 5: template đặt bẫy cho việc đầu tiên

`templates/game-phaser/e2e/gameplay.spec.ts` có 4 test, trong đó 3 test kiểm hành vi mà game nào cũng có: menu hiện điểm cao nhất, mở lại còn điểm, tạm dừng thì đồng hồ đứng.
Ba test này viết theo trạng thái riêng của Star Catcher.
Việc 1 là "thay vòng chơi Star Catcher", nên Builder phải viết lại đúng những test bảo vệ phần dùng chung, và lựa chọn rẻ nhất là xoá.

Chief đã thấy trước rủi ro này và ghi trong issue #4: "Xoá test Star Catcher cũ chỉ khi đã có test Tap Dot thay thế".
Builder vẫn xoá, Reviewer bắt được, còn công cụ không chặn.
Đây là ví dụ rõ nhất cho nguyên tắc đã có trong `bots/README.md`: luật nằm trong lời nhắc thì sớm muộn sẽ bị vượt.

Trong khi đó `contract.spec.ts` đã kiểm "dừng mọi thứ khi YouTube tạm dừng" một cách chung cho mọi game.
Nếu hành vi lưu và tạm dừng được kiểm qua hook chung (ví dụ trạng thái `game.bestScore`, `game.timeLeftMs` theo tên quy ước), chúng thuộc về contract và không game nào phải viết lại.

### Nghẽn 6: bàn giao bằng chữ tự do, không có nhịp tim

57 phút đứng im đều kết thúc vì người vào.
Hai lần (việc 3, việc 4) do Builder gọi "@Chief" không khớp tên hiển thị.
Một lần do Builder mất kết nối GitHub nên không biết CI đã xanh.
Buổi sáng, Builder bị MausBot giữ sau khi máy tắt, và người phải gửi ba tin vì gõ sai "resume".

Best practice có ba lớp:

- **Poka-yoke cho công cụ của agent** (Anthropic): thiết kế đầu vào sao cho khó sai; tên người nhận nên do công cụ sinh, không do model gõ.
- **Đánh thức bằng sự kiện thay cho chờ bằng model**: GitHub phát sự kiện `check_suite` và `workflow_run` khi CI xong; agent không cần ngồi chờ.
- **Thực thi bền (durable execution)**: hệ thống multi-agent của Anthropic tiếp tục từ chỗ lỗi thay vì chạy lại từ đầu, và không phụ thuộc một tiến trình còn sống.

Factory đang dùng Chief chờ CI trong lượt bằng `gh pr checks --watch`.
Cách này đúng cho v0.1 vì MausBot chỉ chạy bot khi có tin nhắn, nhưng nó gắn việc chờ với model đắt nhất và một lượt có thể bị cắt.

### Nghẽn 7: không có dữ liệu đo được tạo sẵn

Spec v0.1 đưa "Đo đạc và nhật ký can thiệp kiểu L0" ra ngoài phạm vi.
Case study phải dựng lại từ log chat, log token và GitHub.
Dữ liệu GitHub của lần chạy cũng không tự chứng minh ai làm gì:

- Mọi PR việc (#8-#19) được tạo bằng tài khoản `Park-Hip` của người.
- Phần lớn commit mang danh tính `github-actions[bot]`.
- Verdict của PR #8, #11, #12 được đăng từ tài khoản `Park-Hip`; từ PR #14 mới là `parkhip-bot`.
- Case study ghi "người gộp 5 việc đầu", nhưng GitHub ghi PR #16 (việc 5) do `parkhip-bot` gộp; cần đối chiếu lại log chat.

Commit `2426109` đã sửa phần danh tính commit cho lần sau.
Phần còn thiếu là một bản ghi sự kiện mà agent không tự viết, để mỗi game ra bảng số liệu mà không cần đọc lại chat.

### Nghẽn 8 (nhỏ hơn): CI chạy e2e của mọi game

`ci.yml` chạy `pnpm test:e2e` cho template và mọi game ở mỗi PR.
Với một game thì CI 4-6 phút; mỗi game thêm vào sẽ cộng thời gian cho mọi PR của mọi game khác.
Chưa gấp ở v0.1, nhưng nên lọc theo game có thay đổi trước khi có game thứ ba.

## 3. So với best practice

| Thực hành                                                      | Nguồn                                   | Factory v0.1                                                        | Đánh giá                  |
| -------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------- | ------------------------- |
| Người chấm tách khỏi người làm, khác ngữ cảnh                  | RunWield, Harden                        | Reviewer khác họ model, khác worktree, tự chạy lại verify           | Đạt, nên giữ              |
| Tin CI trên checkout sạch, không tin lời agent                 | Harden                                  | CI trên GitHub, verdict gắn SHA, `merge-pr` đối chiếu CI và verdict | Đạt                       |
| Kết quả nằm ngoài agent, agent chỉ chuyển tham chiếu           | Anthropic, multi-agent research         | Issue, PR, comment VERDICT trên GitHub; chat chỉ để điều phối       | Đạt                       |
| Khoá file test và cấu hình kiểm tra với agent                  | Harden                                  | Khoá file contract; `gameplay.spec.ts` vẫn tự do sửa và xoá         | Thiếu một nửa             |
| Cổng tất định chặn xoá, bỏ qua, làm yếu test                   | RunWield, agent-gate                    | Chỉ có Reviewer; công cụ không đếm test                             | Thiếu                     |
| Coi ép kiểu để lách kiểu dữ liệu là dấu hiệu lách              | RunWield                                | Reviewer thấy ép kiểu `targetLifetimeMs`, ghi là không chặn         | Thiếu                     |
| Điều khiển thời gian trong test thay cho chờ                   | Playwright Clock                        | Chờ thời gian thật, hook tăng tốc riêng từng game                   | Thiếu, gây hại lớn        |
| Tái hiện dưới tải, chứng minh bằng `--repeat-each` không retry | Playwright docs, hướng dẫn flaky test   | `retries: 0` đúng; tiêu chí #17 chạy `--workers=1` sai điều kiện    | Một nửa                   |
| Cách ly test chập chờn có chủ và hạn                           | Fowler, hướng dẫn quarantine Playwright | Không có; test chập chờn chặn ship                                  | Thiếu                     |
| Đường đi cố định viết bằng code, model chỉ cho quyết định      | Anthropic, Building effective agents    | Chief (Opus) chạy cả bước chờ và chuyển tin                         | Thiếu                     |
| Việc khó cho model mạnh, việc dễ cho model rẻ                  | Anthropic, Building effective agents    | Ngược lại                                                           | Ngược                     |
| Công cụ chống sai (poka-yoke)                                  | Anthropic, Building effective agents    | `merge-pr` có cổng; bàn giao vẫn là chữ tự do                       | Một nửa                   |
| Đánh thức bằng sự kiện, không chờ bằng model                   | GitHub `check_suite`, `workflow_run`    | Chief chờ bằng `gh pr checks --watch` trong lượt                    | Thiếu                     |
| Tiếp tục từ chỗ hỏng, không phụ thuộc một máy                  | Anthropic, multi-agent research         | Máy cá nhân; bot bị giữ qua đêm, gỡ tay                             | Thiếu, đã có kế hoạch VPS |
| Truy vết đầy đủ để gỡ lỗi agent                                | Anthropic, multi-agent research         | Dựng lại từ log chat; danh tính GitHub lẫn lộn                      | Thiếu                     |

## 4. Những gì đã làm đúng và phải giữ

Phân tích điểm nghẽn dễ làm quên rằng lần chạy này có nhiều quyết định tốt, và v0.2 không được phá chúng.

- Reviewer không tin CI xanh, đếm test trước và sau, và bắt được test bị xoá.
- Reviewer tách lỗi không thuộc việc mình chấm thành việc riêng có tiêu chí đo được, thay vì đánh trượt hoặc lờ đi.
- Chief từ chối chạy lại cho tới khi may mắn qua lúc ship.
- Builder dừng đúng luật khi sửa hai lần không được, thay vì lặp vô hạn.
- Lỗ hổng "người gộp trước khi chấm" được sửa bằng công cụ ngay trong đêm, và công cụ chạy đúng ngay ở việc 6.
- Bot luôn hỏi trước việc không đảo ngược được.
- Việc nhỏ và rõ (việc 2, 3) xong trong 12 phút mà không ai phải nhìn: phần "làm" của đội bot đã đủ tốt; phần cần đầu tư là phần "gỡ kẹt" và "giữ nhịp".

## 5. Bài học

1. **Sửa đầu vào của bot trước khi sửa bot.**
   Ba trong năm lần kẹt đến từ test phụ thuộc thời gian, một lựa chọn kỹ thuật của template.
   Đổi template để test không còn phụ thuộc đồng hồ thật sẽ loại bỏ cả một họ lỗi, rẻ hơn nhiều so với dạy từng bot nhận ra race condition.
2. **Mỗi trạng thái "kẹt" phải có chủ.**
   Luật "dừng và báo" chỉ an toàn khi người nhận báo có quyền và năng lực xử lý.
   Hiện tại Builder dừng, Chief không được đọc code, nên trạng thái kẹt không có chủ trong đội bot.
3. **Đặt trí thông minh ở chỗ có việc khó.**
   Việc lặp lại và có đường đi cố định nên là code; model đắt chỉ nên được gọi để quyết định, chẩn đoán, hoặc viết BRIEF.
4. **Bằng chứng chỉ có giá trị khi đo đúng điều kiện gây lỗi.**
   Tiêu chí cho việc sửa test chập chờn phải nêu điều kiện tái hiện; "chạy riêng, một worker" không bao giờ là bằng chứng cho lỗi do máy bận.
5. **Template là một phần của luật.**
   Cách chia file test trong template quyết định bot bị cám dỗ xoá gì; contract quá hẹp buộc bot ép kiểu.
6. **Mọi hành động bằng chữ tự do đều là chỗ hở.**
   Cả ba lần luật bị vượt (xoá test, gộp sớm, gọi sai tên) đều là hành động mà công cụ không kiểm; chỗ nào đã có công cụ kiểm (contract, merge-pr) thì không lọt lần nào.
7. **Số liệu phải tự sinh ra trong lúc chạy.**
   Nếu mỗi game cần một người ngồi đọc lại chat để biết chuyện gì xảy ra, factory không đo được tiến bộ giữa game này và game sau.

## 6. Đợt cập nhật v0.2

Mục tiêu của v0.2: game thứ hai cỡ Tap Dot đi từ lời đặt hàng tới PR vào `main` mà người chỉ chạm vào đúng ba lần theo kế hoạch.
Thứ tự dưới đây theo tác động lên chỉ số; mỗi mục có điều kiện "xong khi".
Phần sửa template, `tools/` và `.github/` cần người giao rõ (luật cứng trong `AGENTS.md`).

### Ưu tiên 0: làm trước game thứ hai

| #   | Thay đổi                                                                                                                                                                                                                                                                           | Giải quyết nghẽn | Xong khi                                                                                                                                                     |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A   | **Thời gian tất định trong template.** Spike Playwright Clock với Phaser; nếu chạy được, `fixtures.ts` cài clock trước `goto` và thêm `game.advance(ms)`; `E2EConfig` có chỗ khai báo hook riêng của game có kiểu, không cần ép kiểu. Luật lint cấm `waitForTimeout` trong `e2e/`. | 1, 5             | Template và `tap-dot` không còn chờ thời gian thật; cả bộ e2e chạy song song `--repeat-each=20 --retries=0` qua hết; `tap-dot` không còn ép kiểu `e2eConfig` |
| B   | **Cổng chống làm yếu test trong `pr-check` và `merge-pr`.** So danh sách tên test giữa base và head; test biến mất phải được khai báo trong mục "Test thay thế" của body PR (tên cũ → tên mới), nếu không thì FAIL. Cấm thêm `test.skip`, `test.fixme`, `.only`.                   | 5                | Một PR thử xoá test bị `merge-pr` chặn; PR đổi tên test có khai báo thì qua                                                                                  |
| C   | **Chuyển hành vi chung vào contract.** Lưu điểm cao nhất và tạm dừng đồng hồ được kiểm trong `contract.spec.ts` qua tên trạng thái quy ước; `gameplay.spec.ts` của game mẫu chỉ còn test của riêng Star Catcher.                                                                   | 5                | Tạo game mới rồi thay toàn bộ `gameplay.spec.ts` mà không mất test nào bảo vệ lưu và tạm dừng                                                                |
| D   | **Lệnh `pnpm factory next <slug>`.** Đọc trạng thái issue, PR, CI, verdict trên GitHub, chờ CI không tốn token, và in đúng một bước tiếp cùng tin nhắn bàn giao có tên người nhận đúng. Chief chỉ chạy lệnh và dán kết quả; chỉ gọi model khi lệnh báo "cần quyết định".           | 3, 6             | Ba lượt điều phối liên tiếp của một issue không có câu nào Chief tự soạn ngoài kết quả lệnh; tên bot sai không còn xuất hiện                                 |
| E   | **Đường chẩn đoán trước khi gọi người.** Builder dừng sau hai lần thì `next` chuyển sang bước "chẩn đoán": Reviewer (đọc được code, khác họ model) viết ghi chú nguyên nhân gốc kèm cách tái hiện, rồi Builder sửa theo ghi chú. Chỉ gọi người khi chẩn đoán cũng không ra.        | 2                | Ở game 2, mỗi lần Builder dừng đều có một comment chẩn đoán trên issue trước khi người được gọi                                                              |
| F   | **Mẫu issue cho test chập chờn.** Trong `plan-issues.md`: mục "Điều kiện tái hiện" bắt buộc; bằng chứng là chạy trong đúng điều kiện đó với `--retries=0`, cộng 3 lần `verify` đầy đủ; cấm `--workers=1` làm bằng chứng.                                                           | 4                | Mẫu nằm trong skill; Reviewer kiểm điều kiện tái hiện có được đo hay không                                                                                   |

### Ưu tiên 1: làm cùng lúc dựng VPS

| #   | Thay đổi                                                                                                                                                                                                        | Giải quyết nghẽn | Xong khi                                                                                          |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------- |
| G   | **Nhịp tim.** Một tiến trình nhỏ trên VPS: game đang mở mà quá 10 phút không có sự kiện GitHub hay tin trong group thì nhắc Chief; quá 30 phút thì nhắc người. Cần kiểm MausBot có nhận tin từ bên ngoài không. | 6                | Thử tắt một lượt Builder giữa chừng; nhắc đến trong 10 phút mà không cần người nhìn               |
| H   | **Báo cáo tự sinh `pnpm factory report <slug>`.** Dựng bảng của case study từ dòng thời gian GitHub (issue, PR, CI, verdict, ai gộp) và log token của MausBot.                                                  | 7                | Bảng "Theo số liệu" và "Chi phí" của game 2 sinh ra bằng một lệnh                                 |
| I   | **Bot chạy trên VPS**, mỗi bot một danh tính GitHub riêng, tài khoản Claude và ChatGPT riêng cho bot.                                                                                                           | 6, 7             | Như spec v0.1 mục 10; cộng thêm: mọi PR, commit, verdict, merge của game 2 gắn đúng tài khoản bot |
| J   | **Model theo độ khó.** Kiểm MausBot đổi model theo lượt được không; nếu không, thêm bot "Builder Terra" chỉ nhận việc đã qua bước chẩn đoán. Cân nhắc hạ Chief xuống Sonnet sau khi có lệnh `next`.             | 3                | Chi phí Chief dưới 40% tổng ở game 2 mà số lần người chẩn đoán không tăng                         |
| K   | **Duyệt BRIEF có checklist.** Thêm mục "Kiểm được thế nào" cho từng tiêu chí: hook hay điều khiển thời gian nào cần có. Người duyệt BRIEF theo 4-5 câu hỏi cố định thay vì "ok" sau 1 phút.                     | 1, 5             | BRIEF game 2 nêu sẵn trạng thái và hook mà mỗi test cần                                           |

### Ưu tiên 2: khi có game thứ ba

- CI chỉ chạy e2e của game có thay đổi (và template khi `templates/` hay `packages/` đổi).
- Cách ly test chập chờn: tag `@quarantine`, chạy ở job riêng không chặn, có người giữ và hạn một tuần.
- Eval cho skill: bộ PR mẫu có lỗi cố ý (xoá test, ép kiểu hook, `waitForTimeout`) chạy định kỳ để chắc cổng và Reviewer vẫn bắt được.

### Chỉ số cho game thứ hai

| Chỉ số                                 | Tap Dot          | Mục tiêu game 2 |
| -------------------------------------- | ---------------- | --------------- |
| Lần người tự chẩn đoán                 | 5                | ≤ 1             |
| Tin nhắn của người ngoài kế hoạch      | 13               | ≤ 3             |
| Phút đứng im, không tính đêm           | 57               | ≤ 10            |
| Việc phát sinh vì test chập chờn       | 2                | 0               |
| Gộp trước khi có verdict               | 1                | 0               |
| Test bị xoá lọt qua công cụ            | 1 (Reviewer bắt) | 0 (cổng bắt)    |
| Thời gian làm việc cho game cỡ Tap Dot | khoảng 5 giờ     | ≤ 2,5 giờ       |
| Tỉ lệ chi phí của Chief                | 74%              | ≤ 40%           |
| Số liệu case study tự sinh             | Không            | Có              |

Nếu game 2 không đạt chỉ số "người tự chẩn đoán", đừng thêm luật vào charter trước; đọc lại từng lần kẹt và hỏi công cụ nào lẽ ra đã chặn hoặc đã chẩn đoán được.

## 7. Đối chiếu với "Bước tiếp" của case study

| Bước tiếp trong case study                  | Trong v0.2                                                                    |
| ------------------------------------------- | ----------------------------------------------------------------------------- |
| 1. Chuyển đội bot lên VPS                   | I, cộng nhịp tim (G)                                                          |
| 2. Dạy Chief tự đọc lỗi và tự chẩn đoán     | Đổi hướng: chẩn đoán giao cho Reviewer (E); Chief chuyển sang lệnh `next` (D) |
| 3. Đưa luật "không xoá test" vào công cụ    | B, và gỡ nguyên nhân bằng C                                                   |
| 4. Giao việc chờ CI cho công cụ             | D                                                                             |
| 5. Tách tài khoản Claude và ChatGPT của bot | I                                                                             |
| 6. Làm game thứ hai và so số liệu           | Bảng chỉ số ở trên, sinh bằng H                                               |
| (mới) Thời gian tất định trong test         | A, ưu tiên cao nhất                                                           |
| (mới) Mẫu issue cho test chập chờn          | F                                                                             |
| (mới) Duyệt BRIEF có checklist              | K                                                                             |

Điểm khác lớn nhất so với case study là bước 2.
Dạy Chief đọc lỗi sẽ làm bot đắt nhất đọc thêm nhiều token hơn, đúng chỗ chi phí đang dồn.
Giao chẩn đoán cho Reviewer tận dụng một bot đã đọc code, đã khác họ model với Builder, và đã chứng minh mình bắt được lỗi thật.

## 8. Câu hỏi cần người chốt

1. Cho phép sửa template và contract (A, C) trước game 2 không; việc này buộc đồng bộ lại file contract của `tap-dot`.
2. MausBot có nhận tin nhắn từ tiến trình bên ngoài không (cần cho G, và cho việc đánh thức bằng sự kiện CI thay cho Chief chờ).
3. MausBot có đổi model theo từng lượt được không (quyết định cách làm J).
4. Đối chiếu log chat: ai gộp PR #16 bằng tài khoản `parkhip-bot`.

## Nguồn

- [Case study Tap Dot](case-study-tap-dot.md), [spec v0.1](spec-v0.1.md), `bots/`, `skills/`, `templates/game-phaser/e2e/`.
- GitHub `Park-Hip/fanplay-studio`: issue #4, #5, #6, #7, #15, #17; PR #8, #11, #12, #14, #16, #19, #20 cùng comment VERDICT, tác giả và người gộp; lịch sử chạy workflow `CI` ngày 03-04/12/2026.
- Playwright, [Clock](https://playwright.dev/docs/clock): danh sách hàm thời gian được thay, gồm `requestAnimationFrame` và `performance`.
- Anthropic, [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents): workflow và agent, định tuyến theo độ khó, poka-yoke cho công cụ.
- Anthropic, [How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system): chi phí token của multi-agent, tiếp tục từ chỗ lỗi, truy vết, kết quả lưu ngoài agent.
- Anthropic, [Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching): giá đọc cache bằng 10% giá đầu vào, thời hạn mặc định 5 phút.
- Harden, [Can coding agents fake passing tests?](https://harden.run/guides/coding-agents-faking-test-results): khoá file test, tin CI hơn lời agent, ghim lệnh kiểm tra.
- RunWield, [How independent LLM review and CI gates stop reward-hacking](https://runwield.dev/blog/verification-mechanics): cổng tất định cộng người chấm độc lập; ép kiểu là dấu hiệu lách.
- Releaseworthy, [Flaky tests in Playwright](https://releaseworthy.app/blog/playwright-flaky-tests): `--repeat-each` với `--retries=0`, chính sách cách ly có chủ và hạn.
- Amit Merchant, [Let the pull request wake your agent up](https://www.amitmerchant.com/github-event-streams-for-agents/): đánh thức agent bằng sự kiện `check_suite` thay cho vòng chờ.
