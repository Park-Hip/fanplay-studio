# Vòng lặp phiên bản factory

Mỗi phiên bản factory (v0.1, v0.2, ...) là một vòng cải thiện: lên kế hoạch, chạy một game thật, lưu lại log và sự cố, rồi phân tích để ra kế hoạch cho phiên bản sau.
Thư mục này giữ tài liệu của từng vòng theo cùng một khuôn, để so được phiên bản này với phiên bản trước bằng số liệu chứ không bằng cảm giác.

**Factory là dự án R&D.**
Nó độc lập với các cổng Gate 0-2 và tài liệu sản phẩm trong [`docs/product/`](../../product/): chỉ số của factory không dùng để đánh giá cổng nào, và tiêu chí của cổng (Channel DNA, Test Suite chính thức, chi phí hay ngày công mỗi game) không phải tiêu chí nghiệm thu của factory.

## Một phiên bản gồm những gì

```
vX.Y/
├─ plan.md              Trước khi chạy: đích, tiêu chí, cấu hình lần chạy
├─ logs/                Dữ liệu thô của lần chạy, không sửa tay
│  ├─ README.md         Nguồn, khoảng thời gian, cách xuất, những gì đã che
│  ├─ chat.md           Log chat MausBot: tin nhắn và hoạt động công cụ của bot
│  ├─ usage.jsonl       Token và chi phí từng lượt bot, đầu vào cho `pnpm factory report`
│  ├─ spans.jsonl       Thời gian từng bước và từng lệnh của bot
│  └─ incidents.md      Danh sách sự cố: lúc nào, chuyện gì, ai phát hiện, gỡ bằng gì
├─ report-<slug>.md     Số liệu do `pnpm factory report` sinh từ GitHub và `usage.jsonl`
└─ analysis.md          Phân tích sự cố, điểm chưa tốt, điểm nghẽn; quyết định cho bản sau
```

File dùng chung cho mọi phiên bản nằm ở gốc [`docs/factory/`](../README.md): [`metrics.md`](../metrics.md) (định nghĩa và số của từng chỉ số), [`rule-ledger.md`](../rule-ledger.md) (luật nào chặn bằng gì), [radar practice](../practices/README.md) và [độ trưởng thành thành phần](../components/README.md).
Phiên bản là bước "đo" trong vòng học của factory: kế hoạch đặt giả thuyết cho practice, phân tích ghi kết quả.
Bài kể chuyện cho người ngoài đọc (như [case study Tap Dot](v0.1/case-study-tap-dot.md)) là tuỳ chọn.

Không có thư mục mẫu riêng: [v0.1](v0.1/) là mẫu, phiên bản mới chép cấu trúc của file cùng tên rồi điền.

## Các bước

| Bước             | Khi nào                                | Ghi vào                                                                                                   | Ai làm                                                      |
| ---------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| 1. Kế hoạch      | Trước khi sửa factory                  | `plan.md`, mỗi practice đang thử có một giả thuyết H                                                      | Người, hoặc bot khi được giao                               |
| 2. Chốt cấu hình | Ngay trước khi giao game dùng để đo    | Mục "Cấu hình lần chạy" trong `plan.md`                                                                   | Người                                                       |
| 3. Ghi sự cố     | Trong lúc chạy, ngay khi xảy ra        | `logs/incidents.md`, một dòng mỗi sự cố                                                                   | Người vận hành                                              |
| 4. Lưu log       | Khi PR đưa game vào `main` đã được gộp | `logs/chat.md`, `logs/usage.jsonl`, `logs/spans.jsonl`                                                    | Script xuất, không sửa tay                                  |
| 5. Báo cáo       | Sau khi lưu log                        | `report-<slug>.md`                                                                                        | `pnpm factory report <slug> --mausbot-log logs/usage.jsonl` |
| 6. Phân tích     | Sau khi có báo cáo                     | `analysis.md`; cập nhật `metrics.md`, `rule-ledger.md`, trạng thái practice và độ trưởng thành thành phần | Người, hoặc bot khi được giao                               |
| 7. Kế hoạch sau  | Sau phân tích                          | `vX.Y+1/plan.md`, mỗi quyết định thành issue                                                              | Người                                                       |

## Luật của vòng lặp

1. **Log là bằng chứng gốc.**
   Mọi con số và mọi sự cố trong `analysis.md` phải trỏ được về một dòng trong `logs/` hoặc `report-<slug>.md`.
   Không sửa tay file trong `logs/` trừ `incidents.md` và `README.md`; `logs/chat.md` nằm trong `.prettierignore` để giữ nguyên dữ liệu.
2. **Lọc và che trước khi commit, vì repo public.**
   Chỉ xuất thread của lần chạy và usage của các bot factory; che email, token, đường dẫn máy và tên người vận hành; quét lại trước khi commit.
3. **Mỗi section của `analysis.md` là một sự cố hoặc điểm nghẽn**, có bằng chứng, nguyên nhân, quyết định và lý do.
4. **Mỗi lỗi lọt hoặc luật bị vượt phải có đường khoá**: cổng trong công cụ, ca eval trong `tools/factory/src/gate-eval-cases.ts`, bước trong skill, hoặc giữ làm cổng người; rồi ghi vào `rule-ledger.md`.
5. **Chỉ số định nghĩa đúng một lần**, trong `metrics.md`.
   Đổi định nghĩa thì tính lại số của các phiên bản cũ, hoặc ghi rõ là không so được.
6. **Cấu hình lần chạy chốt bằng commit.**
   Ghi SHA của `main` lúc giao game đo, và mọi PR vào `main` được đồng bộ vào nhánh game giữa chừng.
   Có thể gắn nhãn git `factory-vX.Y` vào commit đó để so nhanh: `git diff factory-v0.1 factory-v0.2 -- AGENTS.md bots skills templates tools`.
7. **Đóng phiên bản khi phân tích xong**, không phải khi game vào `main`.
   Sau khi đóng, `plan.md` và `analysis.md` chỉ sửa link hỏng.

## Các phiên bản

| Phiên bản | Game đo       | Trạng thái                                                                                                                                                                 | Kế hoạch             | Log                                                | Báo cáo                                          | Phân tích                    |
| --------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | -------------------------------------------------- | ------------------------------------------------ | ---------------------------- |
| v0.1      | `tap-dot`     | Đã đóng 04/12/2026                                                                                                                                                         | [plan](v0.1/plan.md) | [logs](v0.1/logs/README.md), 16 sự cố              | [report-tap-dot](v0.1/report-tap-dot.md)         | [analysis](v0.1/analysis.md) |
| v0.2      | `color-slide` | Đã đóng 06/12/2026 (chạy xong 05/12/2026, PR #56 vào `main`; đã chốt baseline bằng `report` mới)                                                                           | [plan](v0.2/plan.md) | [logs](v0.2/logs/README.md), 15 sự cố              | [report-color-slide](v0.2/report-color-slide.md) | [analysis](v0.2/analysis.md) |
| v0.3      | `paper-kite`  | Đã đóng 09/12/2026 (chạy xong 08/12/2026; đóng không playtest, không phân tích theo quyết định của người bảo trì; kết luận chuyển sang v0.4 qua các nghiên cứu 09/12/2026) | [plan](v0.3/plan.md) | [logs](v0.3/logs/README.md), 4 sự cố có bằng chứng | [report-paper-kite](v0.3/report-paper-kite.md)   | -                            |
