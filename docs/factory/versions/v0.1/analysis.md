# Phân tích Factory v0.1: Tap Dot

> Phân tích · v0.1 · viết lần đầu 04/12/2026, viết lại 05/12/2026 từ [logs](logs/README.md)
> Dữ liệu: [log chat](logs/chat.md), [usage](logs/usage.jsonl), [sự cố S1-S16](logs/incidents.md), [báo cáo số liệu](report-tap-dot.md), GitHub.
> Mỗi quyết định ở đây đã thành issue trong [kế hoạch v0.2](../v0.2/plan.md).

**Điểm nghẽn lớn nhất không nằm ở điều phối mà ở test: game chạy theo thời gian, còn test chờ theo đồng hồ thật.**
**Điểm nghẽn thứ hai là thiết kế vai: không bot nào được giao việc chẩn đoán, nên cả 5 lần kẹt đều rơi về người.**

## Tóm tắt

| #   | Vấn đề                                      | Loại       | Sự cố                | Tác động                                                 | Quyết định                                          | Ở v0.2                 |
| --- | ------------------------------------------- | ---------- | -------------------- | -------------------------------------------------------- | --------------------------------------------------- | ---------------------- |
| A1  | Test chờ theo đồng hồ thật                  | Điểm nghẽn | S4, S9, S10-S12, S14 | 4/6 việc vướng; 2 việc phát sinh tốn 37% chi phí         | Thời gian tất định trong template                   | #22, #24 (PR #31)      |
| A2  | Không ai được giao việc chẩn đoán           | Điểm nghẽn | S1, S2, S4, S9, S14  | 5/5 lần kẹt rơi về người                                 | Reviewer chẩn đoán trước khi gọi người              | #26 (PR #30)           |
| A3  | Bàn giao bằng chữ tự do                     | Điểm nghẽn | S1, S7, S9, S15      | 57 phút đứng im, lần nào cũng do người gỡ                | Công cụ sinh tin bàn giao, Chief giao bằng công cụ  | #25 (PR #29, #35, #47) |
| A4  | Model đắt nhất làm việc dễ nhất             | Chưa tốt   | -                    | Chief 74% chi phí, chủ yếu chờ và chuyển tin             | Việc chờ và chọn bước tiếp viết thành code          | #25                    |
| A5  | Luật chỉ nằm trong lời dặn bị vượt          | Sự cố      | S3, S6, S7           | Test bị xoá; một PR gộp trước khi chấm                   | Cổng trong `pr-check` và `merge-pr`; còn hở         | PR #13, #23 (PR #28)   |
| A6  | Template đặt bẫy cho việc đầu tiên          | Chưa tốt   | S3                   | Muốn thay game mẫu thì phải sửa test của phần dùng chung | Chuyển hành vi chung vào contract                   | #24                    |
| A7  | Tiêu chí sai nên bằng chứng sai             | Sự cố      | S12                  | 480 lượt qua, `verify` vẫn trượt; mất một đêm            | Mẫu issue cho test chập chờn, cách ly có hạn        | #26, #34 (PR #38)      |
| A8  | `verify` trên máy không giống CI            | Sự cố      | S1                   | `verify` qua trên máy, CI đỏ vì Prettier                 | `verify` chạy thêm format và lint                   | Sửa trong đêm (PR #9)  |
| A9  | Phụ thuộc máy cá nhân và trạng thái "giữ"   | Sự cố      | S13, S15             | Builder bị cắt giữa lượt, 3 tin mới gỡ được              | Chạy trên VPS, có nhịp tim                          | V02-6, V02-7           |
| A10 | Không có số liệu tự sinh, danh tính lẫn lộn | Chưa tốt   | -                    | Phải dựng lại từ chat; GitHub ghi sai người làm          | `pnpm factory report`, danh tính riêng, lưu `logs/` | #32 (PR #37), PR #18   |
| A11 | Sự cố nhỏ                                   | Sự cố      | S5, S8, S16          | Không đổi kết quả                                        | Ghi nhận, phần lớn không cần làm gì                 | -                      |

## Số liệu gốc

Lấy từ [báo cáo](report-tap-dot.md) và [usage](logs/usage.jsonl); con số trong các mục dưới đều từ bảng này.

| Bot      | Model             | Lượt | Chi phí         | Thời gian trong lượt | Lệnh công cụ | Lệnh lỗi | Cache đọc lại |
| -------- | ----------------- | ---- | --------------- | -------------------- | ------------ | -------- | ------------- |
| Chief    | Claude Opus 5.5   | 23   | 6,22 USD, 73,6% | 57 phút              | 68           | 4        | 89%           |
| Reviewer | Claude Sonnet 5.5 | 11   | 1,83 USD, 21,6% | 24 phút              | 66           | 0        | 89%           |
| Builder  | GPT-6-Luna        | 12   | 0,40 USD, 4,8%  | 118 phút             | 223          | 35       | 96%           |

| Việc          | Thời gian                  | Chi phí      | Ghi chú                           |
| ------------- | -------------------------- | ------------ | --------------------------------- |
| BRIEF và chia | -                          | 0,46 USD     |                                   |
| #4 vòng chơi  | 79 phút                    | 2,01 USD     | Kẹt 3 lần, Reviewer trả lại 1 lần |
| #5 menu       | 13 phút                    | 0,61 USD     | Không ai chen vào                 |
| #6 lưu điểm   | 16 phút                    | 0,64 USD     | Gộp trước khi chấm                |
| #7 tạm dừng   | 46 phút                    | 0,87 USD     | Đứng im 18 phút                   |
| #15 phát sinh | 32 phút                    | 0,73 USD     | Sửa test chập chờn                |
| #17 phát sinh | 86 phút hoạt động, qua đêm | 2,40 USD     | Sửa test chập chờn, 480 lượt      |
| Ship          | -                          | 0,73 USD     |                                   |
| **Tổng**      | **306 phút hoạt động**     | **8,45 USD** | 13 lượt CI: 10 xanh, 2 đỏ, 1 khác |

## A1. Test chờ theo đồng hồ thật

| Loại       | Sự cố                      | Tác động                                                        |
| ---------- | -------------------------- | --------------------------------------------------------------- |
| Điểm nghẽn | S4, S9, S10, S11, S12, S14 | 4/6 việc vướng; #15 và #17 tốn 118 phút (39%) và 3,13 USD (37%) |

**Chuyện gì xảy ra:** bốn lần kẹt khác nhau có cùng một gốc.

| Việc | Triệu chứng                                                   | Gốc                                         |
| ---- | ------------------------------------------------------------- | ------------------------------------------- |
| #4   | Test chờ 30 giây cho ván dài 30 giây, hết giờ trên máy chậm   | Chờ thời gian thật                          |
| #7   | Sau `resume`, chấm chưa kịp di chuyển khi test đọc trạng thái | Đọc trạng thái hoạt ảnh theo thời gian thật |
| #15  | `Test hooks are not published` ngay sau reload                | Đua với lúc game khởi động                  |
| #17  | Chạm hụt chấm đang co lại khi máy bận                         | Đua với hoạt ảnh co 1,2 giây                |

**Nguyên nhân:** mọi thứ trong game chạy theo thời gian, còn test thì chờ đồng hồ thật.
Mỗi game phải tự nghĩ ra hook tăng tốc (`roundSeconds`, `targetLifetimeMs`), và Builder model rẻ phải tự nhận ra mình đang đua với thời gian.
Contract chỉ khai báo `roundSeconds`, nên `targetLifetimeMs` phải thêm bằng ép kiểu; Reviewer thấy nhưng coi là không chặn.

**Quyết định:** điều khiển thời gian trong test thay vì chờ: thử Playwright Clock với Phaser, `E2EConfig` khai báo hook riêng có kiểu, lint cấm `waitForTimeout` trong `e2e/`.

**Vì sao:** sửa template loại bỏ cả một họ lỗi cho mọi game sau, rẻ hơn nhiều so với dạy từng bot nhận ra race condition.
Playwright Clock thay `Date`, `setTimeout`, `requestAnimationFrame` và `performance`, đúng những thứ vòng lặp của Phaser dùng.

**Ở v0.2:** spike #22, thời gian tất định và lint trong #24 (PR #31); sổ luật R7, R8.

## A2. Không ai được giao việc chẩn đoán

| Loại       | Sự cố               | Tác động                                                                   |
| ---------- | ------------------- | -------------------------------------------------------------------------- |
| Điểm nghẽn | S1, S2, S4, S9, S14 | 5 lần người đọc lỗi và chỉ cách sửa, lúc 20:41, 20:50, 21:12, 22:24, 07:46 |

**Chuyện gì xảy ra:** ở #7, Builder sửa hai lần không qua thì dừng đúng luật (22:06), rồi cả đội đứng im 18 phút tới khi người vào.
Ở #17, Builder thử hai hướng trong 37 phút, rồi người phải tự chỉ ra nguyên nhân gốc sáng hôm sau.

**Nguyên nhân:** ba luật đúng khi đứng riêng, nhưng gộp lại tạo ra một chỗ trống.

- Chief không đọc code, để tiết kiệm token.
- Builder dừng sau hai lần sửa không tốt lên.
- Reviewer chỉ chấm PR khi được giao.

Khi Builder dừng, tin báo tới Chief, Chief không được đọc code nên chỉ chuyển tiếp được, và người là nơi duy nhất còn lại.
Lối thoát trong kế hoạch ("Luna hỏng hai lần thì chuyển sang GPT-6.1-Terra") không được dùng lần nào.

**Quyết định:** khi Builder dừng, Reviewer viết comment `DIAGNOSIS:` (nguyên nhân gốc và cách tái hiện) trước khi gọi người; `pnpm factory next` tự chuyển sang bước này.

**Vì sao:** Reviewer đã đọc code, khác họ model với Builder, và đã chứng minh bắt được lỗi thật (S3, S10).
Dạy Chief đọc lỗi thì bot đắt nhất phải đọc thêm token, đúng chỗ chi phí đang dồn (A4).

**Ở v0.2:** chế độ chẩn đoán của Reviewer trong #26 (PR #30); sổ luật R5.

## A3. Bàn giao bằng chữ tự do

| Loại       | Sự cố           | Tác động                                                                    |
| ---------- | --------------- | --------------------------------------------------------------------------- |
| Điểm nghẽn | S1, S7, S9, S15 | 57 phút đứng im ngoài đêm (11, 6, 14, 8, 18 phút); lần nào cũng do người gỡ |

**Chuyện gì xảy ra:**

- 20:30, Builder giao Reviewer khi CI còn chạy; Reviewer trả BLOCKED về Builder; cả hai kết thúc lượt, không ai chờ CI (S1).
- Builder kết thúc 6 tin bàn giao bằng `@Chief` (21:17, 21:34, 21:46, 22:06, 22:28, 08:06), trong khi tên hiển thị của Chief là `Tí`; hai lần Chief không nhận việc (S7, S9).
- 07:46, Chief giao #17 cho Builder nhưng Builder đang bị giữ; 12 phút sau người mới thấy (S15).

**Nguyên nhân:** người nhận và trạng thái CI do model tự gõ.
Ngoài tên sai, MausBot chỉ theo chuỗi @mention giữa các bot tối đa 3 lượt sau mỗi tin của người, nên chuỗi bàn giao dài sẽ dừng im lặng; log không phân biệt được lần nào do nguyên nhân nào.

**Quyết định:** `pnpm factory next <slug>` đọc trạng thái từ GitHub, tự chờ CI, rồi in đúng một bước tiếp cùng tin bàn giao và tham số `coordinate_bots`; Chief giao việc bằng công cụ, không bằng @mention.

**Vì sao:** thiết kế công cụ sao cho khó sai (poka-yoke) chắc hơn nhắc model gõ cho đúng; `coordinate_bots` đánh thức Chief khi bot kia trả lời, không phụ thuộc chuỗi @mention.

**Ở v0.2:** #25 (PR #29, #35), Chief giao bằng `coordinate_bots` (PR #47); sổ luật R4, R6.

## A4. Model đắt nhất làm việc dễ nhất

| Loại     | Sự cố | Tác động                                                                                 |
| -------- | ----- | ---------------------------------------------------------------------------------------- |
| Chưa tốt | -     | Chief 6,22 USD (74%) cho 23 lượt; sáng 04/12 Chief tốn 2,44 USD gần như không có tiến độ |

**Chuyện gì xảy ra:** Chief (Opus) chủ yếu chờ CI, đọc verdict và chuyển tin.
Builder (Luna, rẻ nhất) làm việc khó nhất là gỡ race condition, với 35/223 lệnh lỗi.

**Nguyên nhân:** chờ CI và chọn bước tiếp là một đường đi cố định, nhưng v0.1 giao nó cho model đắt nhất.
Cache đọc lại đã đạt 89% ở Chief, nên đòn bẩy giảm chi phí không còn ở cache mà ở số lượt và độ lớn ngữ cảnh.

**Quyết định:** đưa việc chờ và chọn bước tiếp vào code (`next`); model chỉ được gọi để quyết định, chẩn đoán hoặc viết BRIEF; cân nhắc phân tuyến model theo độ khó.

**Vì sao:** Anthropic phân biệt workflow (đường đi viết sẵn trong code) với agent (model tự quyết), và khuyên chỉ dùng agent khi cần.

**Ở v0.2:** `next` trong #25; phân tuyến model trong V02-7, chưa có issue trên GitHub.

## A5. Luật chỉ nằm trong lời dặn bị vượt

| Loại  | Sự cố      | Tác động                                                   |
| ----- | ---------- | ---------------------------------------------------------- |
| Sự cố | S3, S6, S7 | Builder xoá 3 test, CI vẫn xanh; PR #12 gộp trước khi chấm |

**Chuyện gì xảy ra:** Builder xoá 3 test bảo vệ lưu điểm và tạm dừng; Reviewer bắt được (20:52), CI thì không.
Người gộp 5 PR thay Chief, trong đó PR #12 gộp lúc 21:54, ba phút trước khi Reviewer chấm.

**Nguyên nhân:** cả hai luật ("không xoá test", "chỉ gộp khi có PASS") chỉ nằm trong charter.
Chỗ nào đã có công cụ kiểm (file contract) thì không lọt lần nào.

**Quyết định:** đưa cả hai luật vào công cụ: `merge-pr` chỉ gộp khi CI xanh và có `VERDICT: PASS` trên đúng SHA; `pr-check` và `merge-pr` so danh sách test giữa base và head, cấm `.skip` và `.only`.

**Vì sao:** luật chỉ nằm trong chữ thì ai vội cũng sẽ vượt, kể cả người viết ra luật.

**Ở v0.2:** cổng `merge-pr` vào ngay trong đêm (PR #13); cổng test trong #23 (PR #28), eval 4 ca trong #34 (PR #38); sổ luật R2, R3.

**Còn hở:** ở #17, lần đầu Chief tự gộp (08:35), Chief đọc `skills/merge-pr.md`, tự kiểm bằng `gh pr checks` và `gh pr view`, rồi gộp bằng `gh pr merge`, không chạy `pnpm factory merge-pr`.
Kết quả đúng vì Chief tự kiểm đủ ba điều kiện, nhưng cổng không chặn gì: tài khoản bot có quyền Write nên vẫn gộp thẳng được.
Case study ghi "công cụ kiểm đủ điều kiện trước khi cho gộp" là chưa khớp log.
Cần chọn cách chặn thật ở phía GitHub (ruleset hay check bắt buộc trên `game/*`), hoặc kiểm trong phân tích v0.2 xem Chief có gọi `merge-pr` hay không.

## A6. Template đặt bẫy cho việc đầu tiên

| Loại     | Sự cố | Tác động                                                 |
| -------- | ----- | -------------------------------------------------------- |
| Chưa tốt | S3    | Lựa chọn rẻ nhất của Builder ở việc đầu tiên là xoá test |

**Chuyện gì xảy ra:** `gameplay.spec.ts` của template có 4 test, trong đó 3 test kiểm hành vi mọi game đều có (menu hiện điểm cao, mở lại còn điểm, tạm dừng thì đồng hồ đứng), nhưng viết theo trạng thái riêng của game mẫu.
Việc 1 là "thay game mẫu", nên Builder phải viết lại đúng những test bảo vệ phần dùng chung.
Chief đã thấy trước và ghi trong #4 "chỉ xoá test cũ khi đã có test thay thế"; Builder vẫn xoá.

**Quyết định:** chuyển hành vi chung vào `contract.spec.ts` qua tên trạng thái quy ước; `gameplay.spec.ts` của template chỉ còn test riêng của game mẫu.

**Vì sao:** cách chia file test trong template quyết định bot bị cám dỗ xoá gì; sửa ở template thì không game nào gặp lại.

**Ở v0.2:** #24.

## A7. Tiêu chí sai nên bằng chứng sai

| Loại  | Sự cố | Tác động                                               |
| ----- | ----- | ------------------------------------------------------ |
| Sự cố | S12   | 37 phút tối và một đêm; `verify` trên commit vẫn trượt |

**Chuyện gì xảy ra:** #17 do Chief viết yêu cầu chạy `--repeat-each=20 --workers=1` ở cả ba khung.
Builder làm đúng tiêu chí, qua 480/480 lượt (23:47), nhưng `verify` vẫn trượt.
Sáng hôm sau người thay bằng 3 lần `verify` đầy đủ liên tiếp, và Builder sửa xong trong 5 phút.

**Nguyên nhân:** lỗi chỉ xảy ra khi máy bận, còn `--workers=1` làm máy rảnh nhất có thể; 480 lượt qua là câu trả lời đúng cho một câu hỏi sai.

**Quyết định:**

- Issue sửa test chập chờn bắt buộc có mục "Điều kiện tái hiện"; bằng chứng đo trong đúng điều kiện đó với `--retries=0`, cộng 3 lần `verify`; cấm `--workers=1` làm bằng chứng.
- Test chưa sửa được thì cách ly bằng nhãn `@quarantine`, có issue theo dõi và hạn 7 ngày, thay vì để chặn ship.

**Vì sao:** bằng chứng chỉ có giá trị khi đo đúng điều kiện gây lỗi; tái hiện trước rồi mới sửa.

**Ở v0.2:** mẫu issue trong #26, `@quarantine` trong #34 (PR #38); sổ luật R9, R10.

## A8. `verify` trên máy không giống CI

| Loại  | Sự cố | Tác động                               |
| ----- | ----- | -------------------------------------- |
| Sự cố | S1    | Một lượt CI đỏ và 11 phút đứng im ở #4 |

**Chuyện gì xảy ra:** Builder chạy `verify` PASS lúc 20:28, mở PR #8, và CI đỏ vì Prettier.

**Nguyên nhân:** `verify` không chạy format và lint, còn CI thì có.

**Quyết định:** `verify` chạy thêm format và lint, để PASS trên máy nghĩa là CI cũng xanh.

**Vì sao:** bằng chứng trên máy chỉ đáng tin khi kiểm đúng những gì CI kiểm.

**Ở v0.2:** đã sửa ngay trong đêm, cùng PR #9.

## A9. Phụ thuộc máy cá nhân và trạng thái "giữ" của MausBot

| Loại  | Sự cố    | Tác động                                                                  |
| ----- | -------- | ------------------------------------------------------------------------- |
| Sự cố | S13, S15 | Builder bị cắt giữa lượt lúc 23:59; sáng hôm sau mất 14 phút để đánh thức |

**Chuyện gì xảy ra:** người tắt máy đi ngủ, lượt của Builder bị cắt (lượt duy nhất có trạng thái `interrupted` trong usage), và MausBot giữ Builder lại.
Sáng hôm sau Chief giao việc hai lần, cả hai đều trả về "Tèo is held"; Chief không tự gỡ vì lệnh giữ có thể là của người.
Người gửi "tiếp tục", "resumne", rồi "@Tèo resume" mới gỡ được.

**Nguyên nhân:** đội bot chạy trên máy cá nhân, và không có gì báo khi một bot bị giữ hay im lặng quá lâu.

**Quyết định:** chạy đội bot trên VPS; thêm nhịp tim: game đang mở mà quá 10 phút không có sự kiện thì nhắc Chief, quá 30 phút thì nhắc người.

**Vì sao:** đội bot cần chạy qua đêm mà không phụ thuộc một máy còn bật; Chief đã đúng khi không tự gỡ lệnh giữ, nên cần tín hiệu tới người thay vì quyền gỡ cho bot.

**Ở v0.2:** V02-6 và V02-7, chưa có issue trên GitHub.

## A10. Không có số liệu tự sinh, danh tính lẫn lộn

| Loại     | Sự cố | Tác động                                                          |
| -------- | ----- | ----------------------------------------------------------------- |
| Chưa tốt | -     | Case study phải dựng lại từ chat; GitHub không cho biết ai làm gì |

**Chuyện gì xảy ra:**

- Mọi PR việc (#8-#19) do tài khoản `Park-Hip` của người tạo; nhiều commit mang danh tính `github-actions[bot]`.
- PR #16 được ghi là `parkhip-bot` gộp, nhưng log cho thấy người gộp ("đã merge" lúc 23:15:22, khớp giờ gộp trên GitHub) bằng tài khoản bot đăng nhập trên máy.
- Kế hoạch v0.1 để "đo đạc" ra ngoài phạm vi, nên không có nhật ký trong lúc chạy.

**Quyết định:** mỗi bot một danh tính commit; lệnh `pnpm factory report` sinh bảng số liệu và chi phí; lưu log của mỗi lần chạy vào `logs/`.

**Vì sao:** không đo được thì không so được phiên bản này với phiên bản trước.

**Ở v0.2:** danh tính commit (PR #18, trong lần chạy); `report` trong #32 (PR #37).
Còn hai việc: lệnh xuất log `pnpm factory export-log`, và `report` đọc thẳng file usage của MausBot (hiện chưa nhận `botName` và `cachedInput`).

## A11. Sự cố nhỏ

| Sự cố | Chuyện gì                                                | Quyết định                                                                  |
| ----- | -------------------------------------------------------- | --------------------------------------------------------------------------- |
| S5    | Builder gọi `close_thread` 5 lần trong group             | `AGENTS.md` cấm bot gọi `close_thread`; luồng chỉ đóng khi người quyết định |
| S8    | MausBot cảnh báo Builder lặp cùng một lệnh 5 lần (22:05) | Không cần làm gì: Builder tự dừng theo luật hai lần sửa                     |
| S16   | GitHub Actions gặp sự cố 18 phút (08:08-08:26)           | Chấp nhận; từ v0.2 việc chờ CI do `next` giữ, không tốn token               |

## Giữ nguyên

Những quyết định tốt của lần chạy, v0.2 không được phá:

| Điều đã làm đúng                                                        | Bằng chứng  |
| ----------------------------------------------------------------------- | ----------- |
| Reviewer không tin CI xanh, đếm test trước và sau, bắt được test bị xoá | S3, 20:52   |
| Reviewer tách lỗi không thuộc việc mình chấm thành việc riêng           | S10, 22:37  |
| Chief từ chối chạy lại cho tới khi may mắn qua lúc ship                 | S11, 23:18  |
| Builder dừng đúng luật khi sửa hai lần không được                       | S9, 22:06   |
| Chief không tự gỡ lệnh giữ của người                                    | S15, 07:59  |
| Lỗ hổng gộp sớm được đưa vào công cụ ngay trong đêm                     | PR #13      |
| Chief tự kiểm đủ CI, verdict và SHA trước khi gộp #19                   | 08:34-08:35 |
| Việc nhỏ và rõ (#5, #6) xong trong 13-16 phút không ai phải nhìn        | Báo cáo     |

## Bài học

1. **Sửa đầu vào của bot trước khi sửa bot.** Template và contract quyết định phần lớn lỗi (A1, A6).
2. **Mỗi trạng thái "kẹt" phải có chủ.** Luật "dừng và báo" chỉ an toàn khi người nhận có quyền và năng lực xử lý (A2).
3. **Hành động nào bằng chữ tự do là chỗ hở.** Cả ba lần luật bị vượt đều là việc công cụ không kiểm (A3, A5).
4. **Đặt model đắt ở chỗ có việc khó.** Việc lặp lại có đường đi cố định nên là code (A4).
5. **Bằng chứng chỉ có giá trị khi đo đúng điều kiện gây lỗi** (A7, A8).
6. **Số liệu phải tự sinh trong lúc chạy** (A10).

## Câu hỏi đã chốt

| Câu hỏi lúc viết lần đầu                                      | Trả lời                                              |
| ------------------------------------------------------------- | ---------------------------------------------------- |
| Ai gộp PR #16 bằng tài khoản `parkhip-bot`?                   | Người, lúc 23:15 (A10)                               |
| Chi phí Chief cao vì không dùng cache?                        | Không: cache đọc lại 89%; chi phí nằm ở số lượt (A4) |
| Cho phép sửa template và contract trước game 2?               | Chuyển sang [kế hoạch v0.2](../v0.2/plan.md), mục 2  |
| MausBot có nhận tin từ tiến trình ngoài, đổi model theo lượt? | Chuyển sang [kế hoạch v0.2](../v0.2/plan.md), mục 2  |

## Nguồn ngoài

- Playwright, [Clock](https://playwright.dev/docs/clock): các hàm thời gian được thay, gồm `requestAnimationFrame` và `performance`.
- Anthropic, [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents): workflow và agent, định tuyến theo độ khó, poka-yoke cho công cụ.
- Anthropic, [How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system): tiếp tục từ chỗ lỗi, truy vết, kết quả lưu ngoài agent.
- Harden, [Can coding agents fake passing tests?](https://harden.run/guides/coding-agents-faking-test-results): khoá file test, tin CI hơn lời agent.
- RunWield, [How independent LLM review and CI gates stop reward-hacking](https://runwield.dev/blog/verification-mechanics): cổng tất định cộng người chấm độc lập; ép kiểu là dấu hiệu lách.
- Releaseworthy, [Flaky tests in Playwright](https://releaseworthy.app/blog/playwright-flaky-tests): `--repeat-each` với `--retries=0`, cách ly có chủ và hạn.
