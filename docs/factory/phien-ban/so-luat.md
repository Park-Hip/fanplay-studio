# Sổ luật qua các phiên bản

> Bảng sống · cập nhật mỗi lần hồi cứu, và mỗi khi một luật được khoá bằng công cụ
> Mốc gốc: [luật viết trước](../luat-viet-truoc.md), nhãn git `charter-viet-truoc`

Sổ này chỉ theo dõi những luật đã đổi trạng thái hoặc đã gãy khi chạy thật; luật chưa gặp vẫn ở mốc gốc.
Bài học lớn nhất của v0.1 là luật chỉ nằm trong chữ thì sớm muộn sẽ bị vượt, nên câu hỏi chính của sổ là: luật nào đã có công cụ chặn, và chặn ở đâu.

## Cách ghi

- Luật đã có trong mốc gốc giữ nguyên ID (`A4`, `BU14`, ...).
  Luật mới lộ ra sau mốc gốc đánh `N1`, `N2`, ... theo thứ tự xuất hiện, không dùng lại số.
- Cột "Kiểm bằng" dùng ba nhãn của mốc gốc: **Công cụ**, **Một phần**, **Lời dặn**.
- Mỗi phiên bản có một cột ghi chuyện gì xảy ra với luật trong lần chạy đó, kèm PR hoặc issue làm bằng chứng.
- "Đã khoá" chưa phải "đã chứng minh": luật chỉ được coi là đứng vững khi qua một lần chạy thật mà không lọt.

## Luật đang theo dõi

| ID                   | Luật                                                                                 | Mốc gốc                           | v0.1 Tap Dot                                                                         | Thay đổi trước v0.2                                                                                                          | v0.2 Color Slide | Kiểm bằng hiện tại                                        |
| -------------------- | ------------------------------------------------------------------------------------ | --------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | ---------------- | --------------------------------------------------------- |
| A5, CH10, CH12, BU15 | Không merge hay push vào `main`                                                      | Lời dặn                           | Khoá bằng 3 ruleset GitHub và tài khoản bot riêng (PR #18)                           | Thêm ngoại lệ cho phiên tương tác khi người yêu cầu rõ (PR #39)                                                              | Chờ hồi cứu      | Công cụ: ruleset GitHub                                   |
| A17, CH6, RV12       | Chỉ gộp khi CI xanh và có `VERDICT: PASS` trên đúng SHA                              | Lời dặn; A17 một phần (`package`) | Bị vượt ở việc 3 (người gộp sớm); khoá bằng `pnpm factory merge-pr` (PR #13)         | Không đổi                                                                                                                    | Chờ hồi cứu      | Công cụ: `merge-pr`                                       |
| A4, BU14             | Không xoá hay làm yếu test để cho qua                                                | Lời dặn                           | Bị vượt ở việc 1: Builder xoá 3 test, Reviewer bắt, CI không bắt                     | Cổng so danh sách test và cấm `.skip`/`.only` trong `pr-check` và `merge-pr` (#23, PR #28); eval 4 ca trong CI (#34, PR #38) | Chờ hồi cứu      | Công cụ: `pr-check`, `merge-pr`, `eval-gates`             |
| A16                  | Bàn giao đủ trường và gọi đúng người nhận                                            | Lời dặn                           | Gọi sai `@Chief` hai lần, đứng im 8 và 18 phút                                       | `pnpm factory next` sinh tin bàn giao (#25, PR #29, #35); Chief giao việc bằng `coordinate_bots` (PR #47)                    | Chờ hồi cứu      | Một phần: tin do công cụ sinh, việc dán tin vẫn do bot    |
| BU12 (lối ra), N2    | Builder dừng sau hai lần sửa không tốt lên thì phải có người chẩn đoán trong đội bot | Lời dặn                           | Builder dừng đúng luật, nhưng Chief không đọc code nên cả 5 ca kẹt rơi về người      | Reviewer có chế độ chẩn đoán, đăng `DIAGNOSIS:` trên issue (#26, PR #30); `next` chuyển sang bước chẩn đoán                  | Chờ hồi cứu      | Một phần: `next` chọn bước, nội dung chẩn đoán là lời dặn |
| N1                   | Luôn có đúng một bên giữ nhịp chờ CI                                                 | Chưa có                           | Phát sinh ở việc 1; giao cho Chief bằng `skills/wait-ci.md` (PR #9), tốn 74% chi phí | Chuyển việc chờ sang `pnpm factory next`, không tốn token (#25)                                                              | Chờ hồi cứu      | Công cụ: `next`                                           |
| N3                   | Test không chờ đồng hồ thật                                                          | Chưa có                           | 4/6 việc vướng test phụ thuộc thời gian thật                                         | Thời gian tất định trong template; lint cấm `waitForTimeout` trong `e2e/` (#24, PR #31)                                      | Chờ hồi cứu      | Công cụ: lint                                             |
| N4                   | Không ép kiểu để lách `E2EConfig`                                                    | Chưa có                           | Ép kiểu `targetLifetimeMs`; Reviewer ghi nhận nhưng không chặn                       | `E2EConfig` có chỗ cho hook riêng có kiểu (#24); lint cấm ép kiểu `e2eConfig`; Reviewer coi là FAIL (#26)                    | Chờ hồi cứu      | Công cụ: lint                                             |
| N5                   | Bằng chứng sửa test chập chờn phải đo đúng điều kiện gây lỗi                         | Chưa có                           | Issue #17 dùng `--workers=1`; 480 lần qua mà kiểm tra cuối vẫn trượt                 | Mẫu issue chập chờn bắt buộc "Điều kiện tái hiện", cấm `--workers=1` làm bằng chứng (#26)                                    | Chờ hồi cứu      | Lời dặn: `skills/plan-issues.md`, `skills/review-pr.md`   |
| N6                   | Test chập chờn chưa sửa được thì cách ly có người giữ và hạn                         | Chưa có                           | Không có; test chập chờn chặn ship                                                   | Nhãn `@quarantine` tối đa 7 ngày, CI FAIL khi quá hạn (#34, PR #38)                                                          | Chờ hồi cứu      | Công cụ: `check-quarantine`                               |

## Đếm theo phiên bản

Đếm trên 10 dòng của bảng trên; "Chưa có luật" là luật chỉ được viết ra sau khi hồi cứu.

| Thời điểm           | Công cụ | Một phần | Lời dặn | Chưa có luật | Bị vượt trong lần chạy |
| ------------------- | ------- | -------- | ------- | ------------ | ---------------------- |
| Mốc gốc             | 0       | 0        | 5       | 5            | -                      |
| Cuối v0.1           | 2       | 0        | 4       | 4            | 3 (A4, A17, A16)       |
| Trước khi chạy v0.2 | 7       | 2        | 1       | 0            | Chờ hồi cứu            |
