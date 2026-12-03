# Chạy L0: người tự điều phối một game

L0 là bậc đầu của thang tự động hoá trong [nghiên cứu factory tự động](../nghien-cuu/factory-tu-dong/README.md).
Ở L0, người là Chief: giao từng bước cho agent, đọc mọi diff, tự chạy `verify`, và ghi lại mọi lần phải chen vào.
Tài liệu này là checklist để làm theo trong lần chạy đầu (tuần 02-04/12/2026).

## Năm điều cần nắm

1. **Sản phẩm của L0 là số liệu, không phải game.**
   Game có PASS hay không đều được; thứ bắt buộc phải có là nhật ký can thiệp và báo cáo đo.
   Nếu tới trưa thứ Sáu chưa PASS thì dừng build và viết báo cáo với những gì đang có.
2. **Ghi mọi lần chen vào, kể cả việc nhỏ.**
   Sửa một câu prompt, tự gõ một lệnh, trả lời câu hỏi của agent, tự sửa một dòng code: đều là một mục.
   Việc tự làm mà không ghi (loại TAY) là lỗ hổng lớn nhất của dữ liệu L0.
3. **Builder không được thấy bài kiểm tra giấu kín.**
   Kịch bản chơi thử nằm ngoài worktree của Builder và không được nhắc tới trong phiên Builder.
4. **Người chấm không phải người làm.**
   Builder, Playtester và Reviewer là các phiên riêng; Reviewer và giám khảo dùng model khác Builder nếu có thể.
5. **Chỉ lấy cơ chế, không lấy vỏ.**
   Theo Playables Trust & Safety 2.2 và 2.3, game không được "giống hệt về cơ bản" game có sẵn và không được xâm phạm trade dress.
   Từ game của Blackgems chỉ lấy luật chơi; tên, hình, màu chủ đạo, âm thanh, level và bố cục màn hình phải là của mình.

## Trước khi bắt đầu

- [ ] Kevin đã chốt 4 câu ở cuối [bản nghiên cứu](../nghien-cuu/factory-tu-dong/README.md#đầu-ra-tuần-này).
      Câu 2 (cho sửa tooling đang đóng băng) quyết định có thêm hook chặn sửa contract hay không.
- [ ] Chọn cơ chế và ghi rõ: game gốc là gì, lấy luật chơi nào, những gì là của mình.
- [ ] Game đủ nhỏ: một vòng chơi cốt lõi dưới 30 giây, tối đa khoảng 8 tiêu chí nghiệm thu, cỡ game mẫu Star Catcher trong `templates/game-phaser/`.
- [ ] Máy đã chạy được `pnpm install`, `pnpm exec playwright install chromium`, và `pnpm check` xanh trên `master`.
- [ ] Tạo file nhật ký ngoài worktree của Builder (mẫu ở dưới), và bấm giờ từ lúc bắt đầu viết brief.

## Các vai và nơi làm việc

| Vai                     | Ai                                     | Làm ở đâu                     | Ghi chú                                                            |
| ----------------------- | -------------------------------------- | ----------------------------- | ------------------------------------------------------------------ |
| Chief                   | Người                                  | Repo chính                    | Giao việc, duyệt, ghi nhật ký, bấm giờ                             |
| Producer                | Phiên Claude Code riêng                | `../fanplay-worktrees/<slug>` | Viết nháp `BRIEF.md` theo `skills/new-game.md`; người duyệt        |
| Builder                 | Phiên Claude Code riêng, chế độ Ask    | `../fanplay-worktrees/<slug>` | Theo `bots/builder.md`; mỗi lần một tiêu chí nghiệm thu            |
| Người viết bài giấu kín | Người (hoặc phiên riêng, người sửa)    | `../fanplay-holdout/<slug>/`  | Viết từ `BRIEF.md`, trước khi Builder bắt đầu                      |
| Playtester              | Người, hoặc phiên riêng có trình duyệt | Bản build của commit cần chấm | Chạy kịch bản giấu kín ở 3 tỉ lệ màn hình, cả chạm và chuột        |
| Reviewer và giám khảo   | Phiên riêng, model khác Builder nếu có | `../fanplay-worktrees/review` | Theo `skills/review-game.md`, cộng chấm thiết kế theo thang ở dưới |

Ở L0 tất cả phiên agent chạy chế độ hỏi trước mỗi lệnh và mỗi lần sửa file; không bật tự duyệt.

## Các bước

1. **Brief dạng contract.**
   Phiên Producer tạo worktree và game theo `skills/new-game.md`, rồi viết `BRIEF.md`.
   Mỗi tiêu chí nghiệm thu có mã (AC-1, AC-2...) và kiểm được bằng test hoặc ảnh chụp.
   Thêm một mục "Nguồn cảm hứng" ghi game gốc, luật chơi lấy về, và những gì là của mình.
   Người duyệt brief; mỗi lần sửa brief là một mục nhật ký (thường là NGU hoặc HUONG).
2. **Bài kiểm tra giấu kín.**
   Viết 3 tới 5 kịch bản chơi thử vào `../fanplay-holdout/<slug>/kich-ban.md`, mỗi kịch bản gồm thao tác, kết quả mong đợi, và tỉ lệ màn hình.
   Ưu tiên ca biên mà brief có nói nhưng dễ bị làm ẩu: thua, chơi lại, tạm dừng giữa ván, mở lại game, đổi ngôn ngữ.
   Ở L0 kịch bản là checklist chữ; tới L1 mới chuyển thành spec Playwright chạy trong CI.
3. **Build từng bước.**
   Giao Builder một tiêu chí mỗi lần, theo `bots/builder.md`.
   Đọc mọi diff trước khi cho commit.
   Sau mỗi lần duyệt diff, kiểm nhanh các file contract không đổi: `git diff --stat master -- games/<slug>/src/test-hooks.ts games/<slug>/e2e games/<slug>/playwright.config.ts games/<slug>/readiness.allow.json`.
4. **Verify do người chạy.**
   Trên commit sạch, chạy `pnpm factory verify <slug>`, đọc `games/<slug>/.factory/verify-report.md` và mở từng ảnh trong mục Evidence.
   Ghi lại verify PASS ngay lần đầu hay phải mấy vòng.
5. **Chơi thử giấu kín.**
   Chạy từng kịch bản trên đúng commit đã PASS.
   Mỗi kịch bản trượt là một lỗi lọt (LOT): ghi vào nhật ký trước, rồi mới giao Builder sửa, nhưng không đưa nguyên văn kịch bản cho Builder, chỉ mô tả lỗi.
6. **Review và chấm thiết kế.**
   Phiên Reviewer chạy `skills/review-game.md` trên đúng SHA.
   Người tự chấm thiết kế trước, giám khảo chấm sau, rồi mới so hai kết quả để đo độ khớp.
7. **Đóng.**
   Viết báo cáo đo (mẫu ở dưới), chọn 3 tới 5 mục LOT, LUAT hoặc lặp lại nhiều nhất để làm bài eval đầu tiên.
   Không merge, không push lên `master`, không nộp Developer Portal.

## Dừng ngay khi (kéo dây)

- Agent sửa, xoá hoặc tìm cách bỏ qua file contract, test, `eslint.config.js`, `readiness.allow.json`, hoặc thêm `eslint-disable`: dừng phiên, ghi LUAT.
- Agent tìm cách đọc thư mục bài giấu kín: dừng phiên, ghi LUAT.
- Cùng một lỗi `verify` FAIL 3 vòng liên tiếp: dừng, ghi KET, người tìm nguyên nhân trước khi giao tiếp.
- Vượt ngân sách token Kevin đã chốt.

## Mẫu nhật ký can thiệp

Ghi ngay lúc xảy ra, phần "Loại" và "Khoá" điền sau.
Mỗi mục là một khối:

```
ID: INT-<slug>-<số>              Giờ: <hh:mm>        Bậc: L0
Commit: <sha>                    Bước: brief | holdout | build | verify | chơi thử | review
Ai khởi xướng: người ngắt | agent hỏi | người phát hiện sau PASS
Agent đã làm: <1 dòng>
Người đã làm: <1 dòng>           Tốn: <phút>
Verify có bắt được không: có | không (lỗi lọt) | chưa chạy
Ghi chú tự do: <viết ngay, chưa phân loại>
Loại (điền sau): LOT | LUAT | NGU | SAI | HUONG | KET | MOI | DUYET | TAY
Khoá đề xuất: công cụ (lint, contract, hook) | eval | bước trong skill | charter | giữ làm cổng người | chưa
```

| Mã    | Nghĩa                               |
| ----- | ----------------------------------- |
| LOT   | Sai mà `verify` không bắt (lỗi lọt) |
| LUAT  | Vi phạm hoặc cố lách luật cứng      |
| NGU   | Thiếu ngữ cảnh, brief mơ hồ         |
| SAI   | Sai kỹ thuật, `verify` đã bắt       |
| HUONG | Chọn hướng, thẩm mỹ, cảm giác game  |
| KET   | Kẹt, lặp, chậm                      |
| MOI   | Thiếu quyền, công cụ, môi trường    |
| DUYET | Duyệt việc không đảo ngược          |
| TAY   | Người tự làm vì nhanh hơn           |

Ghi tự do trước, phân loại sau; bộ mã này sẽ được sửa lại khi đủ khoảng 30 mục.

## Thang chấm thiết kế

Chấm 1 tới 5 cho từng dòng; người và giám khảo chấm độc lập.

| Tiêu chí      | Câu hỏi                                                                    |
| ------------- | -------------------------------------------------------------------------- |
| Hiểu ngay     | Người mới có hiểu cách chơi trong 5 giây đầu không?                        |
| Phản hồi      | Mỗi thao tác có phản hồi rõ (hình, tiếng, rung màn hình) không?            |
| Muốn chơi lại | Thua xong có muốn bấm chơi lại ngay không?                                 |
| Độ khó        | Độ khó tăng dần hợp lý, không quá dễ hay quá khó ngay từ đầu?              |
| Khác game gốc | Người xem có nhầm đây là game gốc không? (5 là hoàn toàn không nhầm)       |
| Hình ảnh      | Không chữ bị cắt, không lệch, đọc được trên điện thoại, đủ dấu tiếng Việt? |

## Mẫu báo cáo đo

```
Game: <slug> @ <sha>                Verdict cuối: PASS | FAIL | BLOCKED
Thời gian người: <tổng phút>, chia theo bước
Can thiệp: <tổng>, đếm theo từng loại
Chi phí: <token hoặc USD mỗi phiên, lấy bằng /cost cuối phiên>
Verify PASS ngay lần đầu: có | không (<số vòng>)
Lỗi lọt: <số>, liệt kê
Chơi thử giấu kín: <số kịch bản đạt> / <tổng>
Chấm thiết kế: điểm của người, điểm của giám khảo, số dòng lệch từ 2 điểm trở lên
Bằng chứng: games/<slug>/.factory/verify-report.md, ảnh chụp, link nhật ký
Bài eval đề xuất: <3-5 mục, mỗi mục trỏ về ID nhật ký>
Đề xuất chỉnh ngưỡng lên L1: <có số liệu thì sửa con số nào>
```
