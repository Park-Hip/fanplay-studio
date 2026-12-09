# Game factory: bản đồ

Factory là dự án R&D: đội bot làm game YouTube Playables, người duyệt và phát hành.
Nó độc lập với các cổng Gate 0-2 và tài liệu sản phẩm trong [`docs/product/`](../product/).
Luật cho agent nằm ở [`AGENTS.md`](../../AGENTS.md), [`bots/`](../../bots/README.md) và [`skills/`](../../skills/README.md); thư mục này giữ những gì factory đã học và đã quyết.

## Tìm gì ở đâu

| Cần                                                       | Mở                                     |
| --------------------------------------------------------- | -------------------------------------- |
| Factory gồm những phần nào, mỗi phần trưởng thành tới đâu | [components/](components/README.md)    |
| Cách làm đang dùng, đang thử, đang cân nhắc               | [practices/](practices/README.md)      |
| Nguồn, câu hỏi mở và phát hiện từ nghiên cứu              | [research/](research/README.md)        |
| Đề xuất thiết kế chưa chốt                                | [designs/](designs/README.md)          |
| Quyết định đã chốt (ADR)                                  | [decisions/](decisions/README.md)      |
| Từng phiên bản: kế hoạch, log, báo cáo, phân tích         | [versions/](versions/README.md)        |
| Định nghĩa và số của các chỉ số                           | [metrics.md](metrics.md)               |
| Luật nào chặn bằng gì, bị vượt khi nào                    | [rule-ledger.md](rule-ledger.md)       |
| Cài và vận hành                                           | [runbooks/](runbooks/mausbot-setup.md) |

## Nguyên tắc nền

Mỗi nguyên tắc trỏ tới practice có bằng chứng; trạng thái thật nằm ở [radar](practices/README.md).

1. **Không có bằng chứng đúng SHA thì chưa xong** ([P-006](practices/p-006-build-once-ci-evidence.md)).
2. **Luật có cổng mới là luật**; lời dặn chỉ là gợi ý ([P-001](practices/p-001-rules-as-code-with-remediation.md), [P-017](practices/p-017-base-sourced-gates.md)).
3. **Code giữ trạng thái và nhịp, agent làm phần cần suy luận** ([P-004](practices/p-004-deterministic-orchestration.md), [P-009](practices/p-009-blueprint-workflow.md)).
4. **Người kiểm khác người viết**: khác vai, khác nhà cung cấp model, và oracle viết trước code ([P-003](practices/p-003-cross-vendor-reviewer.md), [P-011](practices/p-011-independent-oracle.md)).
5. **Mọi vòng lặp có trần và hạn chót** ([P-005](practices/p-005-bounded-fix-loops.md), [P-014](practices/p-014-deadlines-and-caps.md)).
6. **Test không được nói dối**: tất định, rẻ trước, đắt sau ([P-002](practices/p-002-deterministic-tests.md), [P-018](practices/p-018-cheaper-test-layers.md)).
7. **Mỗi cổng là một giả định** về điều model chưa làm được; ghi lại để gỡ khi hết cần ([P-021](practices/p-021-harness-assumptions-with-exit.md)).

## Vòng học

```
Câu hỏi Q ──> Study ──> Phát hiện F ──> Practice P ──> ADR
   ^                                                    │
   │                                                    v
Phân tích phiên bản <── Lần chạy đo <── Giả thuyết H trong plan.md
   │
   └──> cập nhật trạng thái P, độ trưởng thành thành phần, sổ luật, chỉ số
```

1. **Hỏi:** mở `Q-NNN` trong [questions.md](research/questions.md), nói rõ quyết định đang chờ.
2. **Nghiên cứu:** tạo study trong [research/studies/](research/README.md#quy-trình); nguồn vào [sources.md](research/sources.md), phát hiện có cấp bằng chứng A/B/C.
3. **Đề xuất:** phát hiện gợi ra cách làm thì thêm practice ở trạng thái `Đánh giá`; thiết kế lớn viết ở [designs/](designs/README.md).
4. **Quyết:** chọn làm thì viết ADR; practice lên `Thử`.
5. **Đo:** `plan.md` của phiên bản đặt giả thuyết H cho practice, lần chạy đo kiểm giả thuyết.
6. **Học:** `analysis.md` ghi kết quả; cập nhật radar, [thành phần](components/README.md), [sổ luật](rule-ledger.md) và [chỉ số](metrics.md).

## Quy ước

- Tên file tiếng Anh `kebab-case`, nội dung tiếng Việt, mỗi câu một dòng.
- Mã `S`, `Q`, `F`, `P` cấp tăng dần, không dùng lại; định nghĩa ở đâu xem [research/README.md](research/README.md#quy-ước-mã).
- Repo công khai: không đường dẫn máy, IP, email, token hay tên người vận hành.
- `pnpm factory docs-check` (chạy trong `pnpm test`) kiểm liên kết, mã, metadata practice và tên lệnh; tài liệu hỏng thì CI đỏ.

<!-- rollout test ADR-010: sync attack doi file khac main -->
