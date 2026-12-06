# Sổ luật qua các phiên bản

> Bảng sống · cập nhật mỗi lần phân tích xong một phiên bản, mỗi khi một luật được khoá bằng công cụ, và mỗi khi luật chuyển sang file khác

Sổ này theo dõi những luật đã đổi trạng thái hoặc đã gãy khi chạy thật.
Bài học lớn nhất của v0.1 là luật chỉ nằm trong chữ thì sớm muộn sẽ bị vượt, nên câu hỏi chính của sổ là: luật nào đã có công cụ chặn, và chặn ở đâu.

## Cách ghi

- Nguồn của luật là các file đang dùng: `AGENTS.md`, `bots/`, `skills/`, `eslint.config.js` và cổng trong `tools/factory/`.
  Sổ không chép lại nguyên văn luật, chỉ trỏ tới chỗ luật đang được viết và chỗ nó được chặn.
- Mỗi luật có một mã `R<số>` do sổ cấp, theo thứ tự vào sổ, không dùng lại số.
  Khi luật chuyển sang file khác, sửa cột "Viết ở", giữ nguyên mã.
- Cột "Chặn bằng" dùng ba nhãn: **Công cụ** (lint, CI hay lệnh `pnpm factory` chặn khi vi phạm), **Một phần** (công cụ chặn một phần), **Lời dặn** (chỉ nằm trong chữ).
- "Đã khoá" chưa phải "đã chứng minh": luật chỉ được coi là đứng vững khi qua một lần chạy thật mà không lọt.
- Cột "Mã cũ" là mã trong [mốc luật trước v0.1](https://github.com/Park-Hip/fanplay-studio/blob/3e7b7777c06dacecc5fe67b432583015e63089da/docs/factory/versions/v0.1/rules-baseline.md); file đã gỡ khỏi repo, chỉ còn trong lịch sử git.
  Mốc đó là ảnh chụp ngày 03/12/2026 và đã lỗi thời: nhiều skill trong đó đã đổi tên hoặc bỏ, nên không dùng nó làm nguồn luật.

## Luật đang theo dõi

| Mã  | Luật                                                                      | Viết ở                                                                  | Chặn bằng                                                                                                      |
| --- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| R1  | Bot không merge hay push vào `main`                                       | `AGENTS.md` luật cứng 5                                                 | Công cụ: ruleset GitHub và tài khoản bot riêng                                                                 |
| R2  | Chỉ gộp vào nhánh game khi CI xanh và có `VERDICT: PASS` trên đúng SHA    | `skills/merge-pr.md`, `bots/chief.md`                                   | Một phần: `pnpm factory merge-pr` kiểm đủ cổng, nhưng bot có quyền Write vẫn gộp thẳng được bằng `gh pr merge` |
| R3  | Không xoá hay làm yếu test để cho qua                                     | `AGENTS.md` luật cứng 4, `bots/builder.md`, `skills/build-issue.md`     | Công cụ: `pr-check`, `merge-pr`, `eval-gates`                                                                  |
| R4  | Bàn giao đủ trường và tới đúng bot                                        | `AGENTS.md` mục "Bàn giao", `bots/chief.md`                             | Một phần: tin và tham số do `next` sinh, bot vẫn phải dán                                                      |
| R5  | Builder kẹt thì Reviewer chẩn đoán (`DIAGNOSIS:`) trước khi gọi người     | `bots/builder.md`, `bots/chief.md`, `bots/reviewer.md`                  | Một phần: `next` chọn bước chẩn đoán, nội dung là lời dặn                                                      |
| R6  | Việc chờ CI do công cụ giữ, không do model                                | `skills/wait-ci.md`, `AGENTS.md` mục "Bàn giao"                         | Công cụ: `pnpm factory next`                                                                                   |
| R7  | Test không chờ đồng hồ thật                                               | `skills/build-issue.md`, `skills/review-pr.md`                          | Công cụ: lint cấm `waitForTimeout` trong `e2e/`                                                                |
| R8  | Không ép kiểu để lách `E2EConfig` hay `DebugState`                        | `bots/builder.md`, `bots/reviewer.md`, `skills/build-issue.md`          | Công cụ: lint cấm ép kiểu `e2eConfig`                                                                          |
| R9  | Bằng chứng sửa test chập chờn phải đo đúng điều kiện gây lỗi              | `skills/plan-issues.md`, `skills/build-issue.md`, `skills/review-pr.md` | Lời dặn                                                                                                        |
| R10 | Test chập chờn chưa sửa được thì cách ly, có issue theo dõi và hạn 7 ngày | [`quarantine.md`](../quarantine.md)                                     | Công cụ: `check-quarantine` trong CI                                                                           |

## Lịch sử từng luật

| Mã  | Mã cũ                | v0.1 Tap Dot                                                                                                                         | Thay đổi trước v0.2                                                                                                          | v0.2 Color Slide |
| --- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| R1  | A5, CH10, CH12, BU15 | Khoá bằng 3 ruleset GitHub và tài khoản bot riêng (PR #18)                                                                           | Thêm ngoại lệ cho phiên tương tác khi người yêu cầu rõ (PR #39)                                                              | Chờ phân tích    |
| R2  | A17, CH6, RV12       | Bị vượt ở việc 3 (người gộp sớm); đưa vào `merge-pr` trong đêm (PR #13), nhưng ở việc 6 Chief gộp bằng `gh pr merge`, không qua cổng | Không đổi                                                                                                                    | Chờ phân tích    |
| R3  | A4, BU14             | Bị vượt ở việc 1: Builder xoá 3 test, Reviewer bắt, CI không bắt                                                                     | Cổng so danh sách test và cấm `.skip`/`.only` trong `pr-check` và `merge-pr` (#23, PR #28); eval 4 ca trong CI (#34, PR #38) | Chờ phân tích    |
| R4  | A16                  | Gọi sai `@Chief` hai lần, đứng im 8 và 18 phút                                                                                       | `next` sinh tin bàn giao (#25, PR #29, #35); Chief giao việc bằng `coordinate_bots` (PR #47)                                 | Chờ phân tích    |
| R5  | BU12                 | Builder dừng đúng luật, nhưng Chief không đọc code nên cả 5 ca kẹt rơi về người                                                      | Reviewer có chế độ chẩn đoán (#26, PR #30); `next` chuyển sang bước chẩn đoán                                                | Chờ phân tích    |
| R6  | Chưa có              | Phát sinh ở việc 1; giao cho Chief bằng `skills/wait-ci.md` (PR #9), tốn 74% chi phí                                                 | Chuyển việc chờ sang `pnpm factory next`, không tốn token (#25)                                                              | Chờ phân tích    |
| R7  | Chưa có              | 4/6 việc vướng test phụ thuộc thời gian thật                                                                                         | Thời gian tất định trong template, lint cấm `waitForTimeout` (#24, PR #31)                                                   | Chờ phân tích    |
| R8  | Chưa có              | Ép kiểu `targetLifetimeMs`; Reviewer ghi nhận nhưng không chặn                                                                       | `E2EConfig` có chỗ cho hook riêng có kiểu (#24); lint cấm ép kiểu; Reviewer coi là FAIL (#26)                                | Chờ phân tích    |
| R9  | Chưa có              | Issue #17 dùng `--workers=1`; 480 lần qua mà kiểm tra cuối vẫn trượt                                                                 | Mẫu issue chập chờn bắt buộc "Điều kiện tái hiện", cấm `--workers=1` làm bằng chứng (#26)                                    | Chờ phân tích    |
| R10 | Chưa có              | Không có; test chập chờn chặn ship                                                                                                   | Nhãn `@quarantine` tối đa 7 ngày, CI FAIL khi quá hạn (#34, PR #38)                                                          | Chờ phân tích    |

## Đếm theo phiên bản

Đếm trên 10 luật của sổ; "Chưa có luật" là luật chỉ được viết ra sau khi phân tích.

| Thời điểm           | Công cụ | Một phần | Lời dặn | Chưa có luật | Bị vượt trong lần chạy |
| ------------------- | ------- | -------- | ------- | ------------ | ---------------------- |
| Trước v0.1          | 0       | 0        | 5       | 5            | -                      |
| Cuối v0.1           | 1       | 1        | 4       | 4            | 3 (R2, R3, R4)         |
| Trước khi chạy v0.2 | 6       | 3        | 1       | 0            | Chờ phân tích          |
