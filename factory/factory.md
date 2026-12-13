# Factory hiện hành

Ngày: 2026-12-12. Trạng thái: mô tả factory đang chạy sau v0.3; ADR-001 đã chấp nhận ngày 2026-12-12 nhưng chưa cài vào luồng đang chạy; ADR-002 đã chấp nhận ngày 2026-12-12 thu hẹp vai trò chat của ADR-001.

## Đọc nhanh

- Trang này cho biết factory hiện làm một game thế nào: ai làm gì, việc đi qua đâu, cổng nào chặn và đo bằng gì.
- Ba bot làm việc trên GitHub: Chief lập kế hoạch, Builder viết code, Reviewer duyệt; người duyệt kế hoạch, gộp vào `main` và phát hành.
- Mọi thành phần ở đây có từ v0.1 đến v0.3, trước vòng R&D; các ADR cũ của chúng đã bị xóa và không còn hiệu lực.
- Mỗi thành phần ghi giả định nó dựa vào, vì mỗi thành phần của harness là một giả định có thể cũ đi khi model mạnh lên.
- ADR-001 đã quyết thay điều phối bằng blueprint nhưng chưa cài; các thành phần còn lại chưa có ADR và vẫn có thể được giữ, đổi hoặc gỡ bằng một ADR mới.
- ADR-002 đã chấp nhận dựng lại lớp factory cho MVP và rà soát mọi cổng bằng spike, xem [kế hoạch v0.5](versions/v0.5/plan.md).
- ADR-003 đã chấp nhận đổi readiness-check sang đo byte tải tới `gameReady()` và tách mức Portal khỏi mức factory, phần còn tranh về biên và runtime chờ bằng chứng Test Suite cùng Portal thật.
- ADR-004 đã chấp nhận cổng verify cục bộ chỉ chống sửa đổi tình cờ sau PASS, cấm dùng report bẩn cho mở PR và ship, và coi server xanh trên đúng head SHA là bằng chứng cứng duy nhất cho merge.
- ADR-007 đã chấp nhận cấm dùng điểm benchmark của hãng làm thước thắng thay model, thay cho ADR-005 đã bị xóa vì không đạt ngưỡng ADR và phần hợp đồng model nằm ở tài liệu cài đặt.
- ADR-006 đang ở trạng thái đề xuất chờ bằng chứng lượt đầu cho việc giữ contract và monkey bắt buộc ở lượt full và CI, gồm ma trận tiêm lỗi, đa seed và bảng lỗi lọt CI xanh.

## Luồng một game

1. Người gửi ý tưởng; Chief viết `games/<slug>/BRIEF.md` và chờ người duyệt ([skill new-game](../skills/new-game.md)).
2. Chief chia 3 đến 6 issue theo thứ tự phụ thuộc ([skill plan-issues](../skills/plan-issues.md)).
3. `pnpm factory tick` chạy mỗi 60 giây, đọc GitHub và giao việc thẳng cho Builder hoặc Reviewer ([skill wait-ci](../skills/wait-ci.md)).
4. Builder làm mỗi issue thành một PR vào `game/<slug>`, tự chạy `verify` rồi bật auto-merge ([skill build-issue](../skills/build-issue.md)).
5. CI chạy `check` và `policy`; Reviewer xem diff và ảnh ba khung rồi duyệt hoặc yêu cầu sửa ([skill review-pr](../skills/review-pr.md)).
6. Trượt hai lần liên tiếp thì Reviewer chẩn đoán nguyên nhân gốc và ghi `DIAGNOSIS:` cho Builder.
7. Đủ issue thì Chief mở PR `game/<slug>` vào `main`; người duyệt và gộp ([skill ship-game](../skills/ship-game.md)).
8. Người đóng gói ZIP và nộp lên Developer Portal ([skill package-game](../skills/package-game.md)).

## Thành phần và giả định

| Thành phần                  | Hiện làm gì                                                                                                  | Giả định nó dựa vào                                                 |
| --------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| Ba vai bot                  | Chief, Builder, Reviewer, mỗi vai một model và một worktree ([bots/](../bots/README.md))                     | Một agent không tự lập kế hoạch, làm và chấm việc của mình đáng tin |
| Reviewer khác họ model      | Reviewer dùng model khác nhà cung cấp với Builder                                                            | Model cùng họ có chung điểm mù                                      |
| Điều phối tất định          | `tick` đọc GitHub, giữ trạng thái và giao việc, không qua Chief                                              | Bot không giữ trạng thái và bàn giao đáng tin qua chat              |
| Issue nhỏ                   | 3 đến 6 issue mỗi game, mỗi PR dưới khoảng 300 dòng đổi                                                      | Model làm hỏng khi một lượt ôm phạm vi lớn                          |
| Phiên bot dài               | Mỗi bot một luồng MausBot kéo qua nhiều issue                                                                | Ngữ cảnh dài không làm loãng chỉ dẫn                                |
| Test nghiệm thu của Builder | Builder viết `e2e/gameplay.spec.ts` cùng PR với code                                                         | Test do người làm code viết vẫn bắt được lệch spec                  |
| Vỏ game và contract chung   | `templates/game-shell/`, `@fanplay/playables-kit`, contract E2E và monkey test có seed                       | Bot không tự giữ yêu cầu nền tảng Playables qua mọi game            |
| Cổng trên server            | CI `check`, `policy` chạy từ `main`, Ruleset, `CODEOWNERS`, auto-merge ([AGENTS.md](../AGENTS.md#luật-cứng)) | Luật chỉ nằm trong chữ hoặc cổng mềm thì bị vượt                    |
| Phản hồi sớm ở máy          | `pnpm factory verify` khóa bản build bằng `distHash`; `--fast` khi đang sửa                                  | Vòng sửa cục bộ nhanh hơn chờ CI                                    |
| Reviewer chơi bằng mắt      | Xem diff, ảnh PNG ba khung từ CI, chẩn đoán khi trượt hai lần                                                | Lỗi hình học và bố cục chỉ mắt người hoặc model mới thấy            |
| Credential của bot          | Bot có quyền ghi GitHub trong shell                                                                          | Bot cần tự push và mở PR                                            |
| Hạ tầng                     | Một VPS cố định 2 vCPU, 8 GB RAM, chạy OpenMausBot ([deploy/vps](../deploy/vps/README.md))                   | Máy là ràng buộc, không phải biến                                   |

## Người làm gì

- Duyệt `BRIEF.md` trước khi chia issue.
- Trả lời khi một bot leo thang `ESCALATE_HUMAN`.
- Duyệt và gộp PR phát hành vào `main`, PR đổi `pnpm-lock.yaml` và mọi đường dẫn ngoài `games/**`.
- Chơi thử bản phát hành, đóng gói và nộp lên Developer Portal.

## Số đo hiện có

`pnpm factory report <slug>` sinh mọi con số từ GitHub và log MausBot; `pnpm factory export-log <slug>` xuất log đã che thông tin nhạy cảm.
Bốn số chính, đo theo mỗi game:

| Số đo      | Nghĩa                                                                         | Đã đo được chưa                      |
| ---------- | ----------------------------------------------------------------------------- | ------------------------------------ |
| Phút người | Phút người gỡ kẹt, duyệt sản phẩm và sửa công cụ giữa lượt                    | Chưa; ba lượt chạy đều không ghi     |
| Thời gian  | Thời gian đồng hồ từ issue đầu tới khi game vào `main`, và thời gian bot chạy | Có, từ `report`                      |
| Lỗi lọt    | Lỗi người chơi thử tìm thấy sau khi Reviewer duyệt                            | Chưa; chưa có danh sách kiểm cố định |
| Chi phí    | Token theo bot và khoảng USD có ghi nguồn giá                                 | Có, từ `report`; USD là ước tính     |

Mỗi lượt chạy giữ cố định máy, model của từng bot và cỡ game, hoặc ghi rõ biến nào đổi.
Một game mỗi phiên bản chỉ là một mẫu; so hai phiên bản cần một bộ việc đóng băng, hiện chưa có.

## Còn mở

- ADR-001 đã chấp nhận thay toàn bộ điều phối bằng blueprint trên GitHub Actions, nhưng luồng ở trên vẫn là cách factory đang chạy cho tới khi workflow đầu chạy thay được.
- Mọi thành phần trên chạy được qua ba game, nhưng chưa thành phần nào được đo riêng tác dụng của nó.
- Ba câu hỏi đầu tiên đang được trả lời trong [v0.4](versions/v0.4/plan.md), với log ba game trong [archive](archive/README.md) là bằng chứng có sẵn.
