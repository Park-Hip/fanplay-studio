# Kế hoạch Factory v0.2

> Kế hoạch · viết 04/12/2026 · cập nhật 06/12/2026
> Cơ sở: [phân tích Tap Dot](../v0.1/analysis.md) · [case study Tap Dot](../v0.1/case-study-tap-dot.md) · [kế hoạch v0.1](../v0.1/plan.md)
> Trạng thái: `color-slide` đã vào `main` lúc 20:55 ngày 05/12/2026 (PR #56); chờ log đầy đủ từ VPS rồi mới phân tích và đóng phiên bản.

**Sửa đúng những chỗ Tap Dot kẹt, rồi chạy một game thứ hai trên VPS và đo lại bằng cùng bộ chỉ số.**
**Người vẫn chỉ chạm ba lần: đặt hàng, duyệt BRIEF, duyệt PR cuối.**

| Mục         | Kế hoạch                                                                  | Thực tế 05/12/2026                                                             |
| ----------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Đích        | Game thứ hai đi trọn luồng trên VPS, người chỉ chạm 3 lần                 | `color-slide` vào `main` (PR #56); người còn gộp tay và sửa công cụ giữa chừng |
| Game đo     | Puzzle trượt màu dời từ v0.1, hoặc game cỡ Tap Dot                        | `color-slide`: lưới 4x4, 3 màn, lưu tiến độ; 4 issue, không issue phát sinh    |
| Nơi chạy    | VPS Ubuntu 24.04, 4 vCPU, 8 GB                                            | VPS 2 vCPU; CPU steal tới 73,8%, `verify` chậm 4-5 lần                         |
| Đội bot     | Chief, Builder, Reviewer; Reviewer thêm vai chẩn đoán                     | Như kế hoạch; Reviewer dùng tài khoản GitHub riêng `parkhip-bot-junior`        |
| Công cụ mới | Cổng chống xoá test, `factory next`, `factory report`, thời gian tất định | Vào `main` 04/12 trước khi chạy; thêm 4 PR sửa công cụ trong lúc chạy (mục 4)  |
| Chỉ số      | 9 chỉ số, đo như Tap Dot ([định nghĩa](../../metrics.md))                 | Một phần đo được từ GitHub; phần còn lại chờ log chat và chi phí               |

## 1. Giả thuyết và chỉ số

Giả thuyết rút từ bảng tóm tắt của [phân tích Tap Dot](../v0.1/analysis.md); không thêm giả thuyết mới sau khi đã thấy kết quả.
Cột "Sơ bộ" lấy từ [báo cáo GitHub](report-color-slide.md) và [sự cố](logs/incidents.md); số chính thức ghi vào [bảng chỉ số](../../metrics.md) khi phân tích xong.
Mã S1-S13 trong file này là sự cố của Color Slide, không phải của Tap Dot.

| #   | Thay đổi                                                     | Issue       | Chỉ số                                  | v0.1             | Đích         | Sơ bộ 06/12                                                      |
| --- | ------------------------------------------------------------ | ----------- | --------------------------------------- | ---------------- | ------------ | ---------------------------------------------------------------- |
| H1  | Thời gian tất định trong template, lint cấm `waitForTimeout` | #22, #24    | Việc phát sinh vì test chập chờn        | 2                | 0            | 0                                                                |
| H2  | Cổng chống xoá và làm yếu test                               | #23         | Test bị xoá hay làm yếu lọt qua công cụ | 1 (Reviewer bắt) | 0 (cổng bắt) | Chờ phân tích                                                    |
| H3  | `pnpm factory next` chờ CI và sinh tin bàn giao              | #25         | Tỉ lệ chi phí của Chief                 | 74%              | ≤ 40%        | Chờ `usage.jsonl`                                                |
| H4  | `next` và `coordinate_bots` thay cho gọi tên bằng chữ        | #25, PR #47 | Phút đứng im, không tính đêm            | 57               | ≤ 10         | Chờ chat; có ít nhất 77 phút im trước khi có PR #47 (S5)         |
| H5  | Reviewer chẩn đoán (`DIAGNOSIS:`) trước khi gọi người        | #26         | Lần người tự chẩn đoán                  | 5                | ≤ 1          | Chờ chat; 0 comment `DIAGNOSIS:`                                 |
| H6  | H1 tới H5 cộng lại                                           | -           | Tin nhắn của người ngoài kế hoạch       | 13               | ≤ 3          | Chờ chat; tới 15:59 có 1 tin, cộng nhiều thao tác GitHub (sự cố) |
| H7  | H1 tới H5 cộng lại                                           | -           | Thời gian làm việc                      | 306 phút         | ≤ 150 phút   | 343 phút                                                         |
| H8  | `pnpm factory report`                                        | #32         | Số liệu tự sinh bằng một lệnh           | Không            | Có           | Một phần: bảng GitHub có, chi phí chưa                           |
| H9  | Giữ cổng `merge-pr` từ v0.1                                  | PR #13      | Gộp trước khi có verdict                | 1                | 0            | 1: người gộp PR #54 (S13)                                        |

- Không đo ở v0.2: lọc CI theo game (#33) và `@quarantine` (#34) chỉ có tác dụng khi có từ ba game, hoặc khi có test chập chờn chưa sửa được.
- H7 tính theo định nghĩa trong `metrics.md`, đã trừ 2 khoảng im từ 60 phút trở lên (167 phút).
  Hai khoảng đó là lúc kẹt (S5, S9), không phải lúc nghỉ; phân tích cần xét lại cách trừ này.
- Chỉ số phụ từ báo cáo: qua Reviewer ngay lần đầu 2/4 (Tap Dot 5/6); 9 lượt CI, cả 9 xanh.

## 2. Quyết định cần người chốt

| #   | Câu hỏi                                                                                 | Trạng thái 06/12                                                                                                             |
| --- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 1   | Cho phép sửa `templates/game-phaser/` và file contract (V02-1, V02-2)                   | **Đã chốt**: #24 vào `main` 04/12                                                                                            |
| 2a  | MausBot có nhận tin từ tiến trình ngoài không (cho nhịp tim, V02-7)                     | **Chưa rõ**; câu trả lời của bot tự đánh thức Chief nhờ `coordinate_bots` (PR #47), nhưng chưa có gì đánh thức khi cả đội im |
| 2b  | MausBot có đổi model theo từng lượt không (V02-7)                                       | **Chưa kiểm**                                                                                                                |
| 3   | Hạ tầng VPS, tài khoản Claude và ChatGPT riêng cho bot, repo public hay private (V02-6) | **Một phần**: đã chạy trên VPS 2 vCPU, ít hơn 4 vCPU trong kế hoạch; tài khoản AI của bot cần điền; repo vẫn public          |
| 4   | Ai gộp PR #16 của Tap Dot                                                               | **Đã trả lời** trong [phân tích Tap Dot](../v0.1/analysis.md): người gộp lúc 23:15 bằng tài khoản bot                        |

## 3. Đối chiếu mốc luật trước v0.1

[Luật viết trước](https://github.com/Park-Hip/fanplay-studio/blob/3e7b7777c06dacecc5fe67b432583015e63089da/docs/factory/versions/v0.1/rules-baseline.md) giữ nguyên làm mốc bất biến tại nhãn `charter-viet-truoc`.
Dưới đây là những thay đổi quan trọng nhất lộ ra sau Tap Dot:

| Nhóm luật                                 | Ở mốc cũ | Sau v0.1 (`tap-dot`)                                                                    | Khoá tiếp ở v0.2                                         |
| ----------------------------------------- | -------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| A5, CH10, CH12, BU15 (không merge `main`) | Lời dặn  | Đã khoá bằng 3 ruleset GitHub và tài khoản `parkhip-bot` (PR #18)                       | Giữ; kiểm thử lại từ VPS (V02-6)                         |
| A17, CH6, RV12 (chỉ merge khi có verdict) | Lời dặn  | Bị vượt ở việc 3; đã khoá bằng `pnpm factory merge-pr` (PR #13)                         | Mở rộng cổng sang chống xoá và làm yếu test (V02-3)      |
| A4, BU14 (không xoá hay làm yếu test)     | Lời dặn  | Bị vượt ở việc 1 (Reviewer bắt được, CI không bắt)                                      | Khoá bằng cổng so danh sách test và cấm `.skip` (V02-3)  |
| Giữ nhịp chờ CI                           | Chưa có  | Phát sinh ở việc 1; Chief nhận `skills/wait-ci.md` (PR #9) nhưng tốn 74% chi phí        | Đưa về `pnpm factory next` không tốn token (V02-4)       |
| Đường chẩn đoán khi Builder dừng (BU12)   | Chưa có  | Builder dừng đúng luật ở việc 4, nhưng Chief không đọc code nên mọi ca kẹt rơi về người | Giao bước chẩn đoán cho Reviewer (V02-5)                 |
| Chống lách kiểu dữ liệu, test chập chờn   | Chưa có  | Phát sinh ở việc 1, 4, 5, 6 (ép kiểu `e2eConfig`, chứng minh sai bằng `--workers=1`)    | Thời gian tất định (V02-2) và mẫu issue flaky (V02-5)    |
| Tên gọi khi bàn giao (A16)                | Lời dặn  | Gọi sai `@Chief` gây đứng im 57 phút                                                    | Sinh tin bàn giao tự động từ `pnpm factory next` (V02-4) |

## 4. Issue

Nhãn trên GitHub: `factory:v0.2` cho cả đợt; `priority:p0`, `priority:p1`, `priority:p2` để lọc theo đợt.
Tiêu chí nghiệm thu và bằng chứng của từng issue nằm trong chính issue trên GitHub.

| Mã     | Đợt | Issue | Việc                                                                                        | Phân tích v0.1 | Trạng thái                                     |
| ------ | --- | ----- | ------------------------------------------------------------------------------------------- | -------------- | ---------------------------------------------- |
| V02-1  | P0  | #22   | Spike Playwright Clock với Phaser 4 trên template và `tap-dot`                              | A1             | **Xong** 04/12, kết luận trong issue           |
| V02-2  | P0  | #24   | Thời gian tất định, mở rộng `E2EConfig`, chuyển test chung vào contract                     | A1, A6         | **Xong** 04/12, PR #31                         |
| V02-3  | P0  | #23   | Cổng chống xoá và làm yếu test trong `pr-check` và `merge-pr`                               | A5             | **Xong** 04/12, PR #28                         |
| V02-4  | P0  | #25   | `pnpm factory next <slug>`: chờ CI, chọn bước tiếp, sinh tin bàn giao                       | A3, A4         | **Xong** 04/12, PR #29, #35                    |
| V02-5  | P0  | #26   | Charter và skill cho luồng v0.2: `next`, chẩn đoán qua Reviewer, mẫu flaky, checklist BRIEF | A2, A7         | **Xong** 04/12, PR #30, #35                    |
| V02-6  | P1  | -     | Đội bot trên VPS, tài khoản riêng, trang chơi thử có mật khẩu                               | A9, A10        | **Một phần**, chưa mở issue; xem dưới bảng     |
| V02-7  | P1  | -     | Nhịp tim khi cả đội im, model theo độ khó                                                   | A4, A9         | **Chưa làm**, chưa mở issue                    |
| V02-8  | P1  | #32   | `pnpm factory report <slug>`: bảng số liệu và chi phí                                       | A10            | **Xong** 04/12, PR #37                         |
| V02-9  | P1  | -     | Chạy game thứ hai trên VPS và đối chiếu chỉ số                                              | -              | **Đã chạy** `color-slide` 05/12; chờ đối chiếu |
| V02-10 | P2  | #33   | Lọc CI e2e chỉ chạy game có thay đổi                                                        | -              | **Xong** 04/12, PR #36                         |
| V02-11 | P2  | #34   | `@quarantine` cho test chập chờn và bộ eval hồi quy cho cổng kiểm tra                       | A5, A7         | **Xong** 04/12, PR #38                         |

**V02-6, phần còn lại.**
Đã có: bot chạy trên VPS; Reviewer có tài khoản GitHub riêng; trang chơi thử qua sslip.io (link trong PR #56).
Chưa kiểm: dựng lại VPS sạch bằng `deploy/vps/setup.sh` trong 30 phút; mật khẩu trang chơi thử; trang mở được trên điện thoại ở khung dọc và ngang; mentor ghép nối trình duyệt mới và giao việc trong 5 phút; tài khoản Claude và ChatGPT tách khỏi người vận hành.
Cần thêm: VPS đủ 4 vCPU, vì 2 vCPU làm `verify` chậm 4-5 lần (S9).

**V02-7.**
Nhịp tim: game có issue mở mà quá 10 phút không có sự kiện GitHub hay chat thì nhắc Chief chạy `pnpm factory next <slug>`; quá 30 phút thì báo người.
S5 cho thấy vẫn cần: sau PR #47, câu trả lời của bot tự đánh thức Chief, nhưng khi cả đội im thì không có gì đánh thức.
Model theo độ khó: nếu MausBot không đổi model theo lượt thì thêm bot Builder thứ hai chỉ nhận ca đã qua `DIAGNOSIS:`.

**Việc phát sinh trong lúc chạy**, đều do người làm, gộp thẳng vào `main`:

| PR  | Gộp lúc     | Việc                                                                       | Sự cố |
| --- | ----------- | -------------------------------------------------------------------------- | ----- |
| #47 | 05/12 14:09 | Chief giao việc bằng `coordinate_bots`, thay cho chuỗi @mention            | S5    |
| #49 | 05/12 14:43 | Đặt quyền 100755 cho `playables-check.js` để `pnpm install` không đổi file | S2    |
| #51 | 05/12 16:35 | Vòng đời `verify`: `verify-status`, `verify-stop`, tiến độ trực tiếp       | S8    |
| #53 | 05/12 16:46 | Bỏ bước nạp tsx khi khởi chạy lệnh có giám sát, cho VPS 2 vCPU             | S9    |

## 5. Cấu hình lần chạy

| Mục                                 | Giá trị                                                                                                      |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Game                                | `color-slide`, 4 issue kế hoạch (#42-#45), PR đưa vào `main` #56                                             |
| Commit `main` lúc giao game         | `e705866`; người đặt hàng lúc 12:22, issue #42 mở lúc 12:26 ngày 05/12/2026                                  |
| Đồng bộ vào game giữa chừng         | PR #48 (14:20): mang #47                                                                                     |
|                                     | PR #52 (16:52): mang #49, #51, #53                                                                           |
| Máy chạy bot                        | VPS 2 vCPU, worktree trong `/srv/fanplay/worktrees`; nhà cung cấp và RAM cần điền                            |
| Phiên bản MausBot                   | 0.1.195 (PR #47)                                                                                             |
| Model của Chief, Builder, Reviewer  | Cần điền                                                                                                     |
| Tài khoản GitHub của bot            | `parkhip-bot` cho Chief và Builder, `parkhip-bot-junior` cho Reviewer                                        |
| Tài khoản Claude và ChatGPT của bot | Cần điền                                                                                                     |
| Hạn mức gói trước và sau khi chạy   | Không ghi lại                                                                                                |
| Log                                 | [logs/](logs/README.md): chat tới 15:59 và 13 sự cố; phần còn lại nằm trong thư mục dữ liệu MausBot trên VPS |

## 6. Việc còn lại để đóng v0.2

| #   | Việc                                                                                                               | Ghi vào                                       |
| --- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| 1   | Xuất log đầy đủ từ VPS: chat cả ngày, `usage.jsonl`, `spans.jsonl` ([cách làm](logs/README.md#nguồn-và-cách-xuất)) | `logs/`                                       |
| 2   | Chạy lại báo cáo kèm `--mausbot-log logs/usage.jsonl` để có chi phí và tỉ lệ của Chief                             | `report-color-slide.md`                       |
| 3   | Điền các dòng "Cần điền" ở mục 5; bổ sung sự cố chỉ thấy trong chat sau 15:59                                      | `plan.md`, `logs/incidents.md`                |
| 4   | Phân tích: mỗi sự cố hoặc điểm nghẽn một section, có quyết định và đường khoá                                      | `analysis.md`, `metrics.md`, `rule-ledger.md` |
| 5   | Chuyển V02-6, V02-7 và các quyết định từ phân tích thành issue                                                     | `../v0.3/plan.md`                             |
