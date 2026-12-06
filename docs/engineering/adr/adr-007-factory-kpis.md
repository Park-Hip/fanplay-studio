# ADR-007: Bộ KPI của factory R&D

- **Trạng thái:** Accepted (người vận hành chốt 06/12/2026)
- **Ngày:** 06/12/2026
- **Phạm vi:** `docs/factory/versions/{metrics,rule-ledger}.md`, các lệnh `report` và lệnh mới `export-log` trong `tools/factory/`
- **Liên quan:** [Phân tích v0.2](../../factory/versions/v0.2/analysis.md) · [Vòng lặp phiên bản](../../factory/versions/README.md) · [ADR-003](adr-003-build-once-and-evidence-review.md) · [ADR-004](adr-004-split-pr-policy-and-native-merge-gate.md) · [ADR-005](adr-005-deterministic-state-coordinator.md)

## Bối cảnh

Factory là dự án R&D.
Câu hỏi nghiên cứu của nó là: một đội bot có làm ra game đạt chuẩn với ít công người, nhanh, ít lỗi lọt và chi phí minh bạch hay không.
Factory độc lập với các cổng Gate 0-2 và tài liệu sản phẩm trong `docs/product/`, nên KPI chỉ đo factory theo câu hỏi đó.

Bộ chỉ số H1-H9 của v0.1 và v0.2 có 4 vấn đề:

- H3 (tỉ trọng chi phí Chief) có thể tăng khi Builder rẻ đi, dù toàn hệ thống tốt hơn.
- H7 trừ cả khoảng đứng im do kẹt như giờ nghỉ.
- Công cụ đo sai: bỏ sót `cachedInput` và `botName`, gán giá dự phòng khi `costUsd` rỗng, không nạp turn windows; nhiều con số trong phân tích v0.2 không do công cụ sinh ra.
- Chi phí là đại lượng quy đổi: `usage.jsonl` ghi `"billing": "subscription"`, nên ràng buộc thật là hạn mức gói, mà chưa phiên bản nào ghi lại.

Ngoài ra, từ v0.1 sang v0.2 đổi cùng lúc thể loại game, máy, cả 3 model và công cụ, nên khó gán nguyên nhân cho thay đổi của chỉ số.

## Phương án đã cân nhắc

- **A. 4 KPI chính, sửa công cụ đo, và chốt phạm vi v0.3 trong cùng ADR.**
  Được chọn phần KPI và sửa công cụ, có bổ sung theo phản biện; phạm vi phiên bản chuyển sang [Phân tích v0.2](../../factory/versions/v0.2/analysis.md) và `v0.3/plan.md`.
- **B. Giữ H1-H9.**
  Không chọn: giữ chỉ số dễ tối ưu lệch và không đo trực tiếp công người.

## Quyết định

1. **4 KPI chính, tính theo mỗi game:**
   - **KPI 1, phút người:** tổng phút người can thiệp, tách 3 loại: gỡ kẹt (chẩn đoán, sửa tay, chat ngoài kế hoạch), duyệt sản phẩm, và sửa công cụ giữa lượt chạy.
   - **KPI 2, thời gian:** thời gian đồng hồ từ lúc mở issue đầu tới khi game vào `main`, và thời gian bot hoạt động (hợp nhất turn windows từ `usage.jsonl`).
     Khoảng đứng im do kẹt không bị trừ như giờ nghỉ; chỉ trừ khoảng người chủ động dừng và có ghi lại.
     H7 định nghĩa lại như vậy, và v0.1, v0.2 được tính lại theo định nghĩa mới.
   - **KPI 3, lỗi lọt:** số lỗi người playtest tìm thấy sau khi Reviewer duyệt, theo checklist cố định ([ADR-003](adr-003-build-once-and-evidence-review.md)), ghi ở cột riêng trong `logs/incidents.md`.
   - **KPI 4, chi phí:** số chính là token theo bot (input chưa cache, input đã cache, output).
     USD là một khoảng, ghi nguồn giá: `reported`, `estimated` theo bảng giá đúng model, hoặc `fallback`.
     Ghi hạn mức gói trước và sau mỗi lần chạy.
     Không bao giờ ghi số ước tính là chi phí đã xác nhận.
2. **Chỉ số chẩn đoán, không dùng làm mục tiêu tối ưu:** tỉ trọng chi phí Chief, độ trễ bàn giao p50 và p95 ([ADR-005](adr-005-deterministic-state-coordinator.md)), tỉ lệ qua Reviewer lần đầu, số lượt E2E mỗi game theo nơi chạy, số lần gặp flaky, số lần gộp trước verdict kể cả bypass (H9, [ADR-004](adr-004-split-pr-policy-and-native-merge-gate.md)), và số lần bot đọc lại tài liệu.
3. **Luật đo:**
   - Mọi con số trong báo cáo và phân tích phiên bản do `pnpm factory report` sinh ra; số tính tay phải ghi rõ là tính tay.
   - Đổi công thức thì tính lại các phiên bản trước bằng công cụ mới trước khi so.
   - Giữ nguyên model của 3 bot giữa hai lần chạy đo, hoặc ghi model là biến thay đổi.
   - Ghi CPU steal và tải nền của VPS trong lần chạy, vì VPS là cố định.
   - Với `n = 1` game, viết "không quan sát thấy" thay vì "đã loại bỏ".
4. **Sửa công cụ đo trước khi chốt số liệu v0.2 (nhóm P0):**
   - `report-mausbot` đọc `cachedInput` và `botName`, ghi nguồn giá, và cảnh báo rõ khi `costUsd` rỗng.
   - `report-timeline` hợp nhất turn windows từ `usage.jsonl`.
   - `report-github` lọc theo nhánh game thay vì đọc toàn bộ lịch sử repo.
   - Thêm `pnpm factory export-log <slug>` xuất log đã che thông tin nhạy cảm bằng một lệnh.
5. **Ranh giới R&D:** KPI không nối với tiêu chí của cổng sản phẩm nào, và báo cáo phiên bản không ghi chỉ số factory như tiến độ của cổng sản phẩm.

## Lý do

- 4 KPI đo trực tiếp công người, tốc độ, chất lượng và chi phí; tỉ trọng Chief chỉ là triệu chứng.
- Token và hạn mức là ràng buộc thật trên gói thuê bao; USD quy đổi chỉ để tham khảo.
- Số sinh từ công cụ, tính lại khi đổi công thức và giữ cố định model là điều kiện để so sánh giữa các phiên bản có nghĩa.

## Đánh đổi

- KPI 1 và KPI 3 cần người ghi đều đặn; thiếu mẫu ghi thì dễ thiếu số.
- Tính lại baseline v0.1 và v0.2 tốn công trước khi chạy v0.3.
- Giữ cố định model nghĩa là chưa thử model tốt hơn trong cùng phiên bản.

## Kiểm chứng

1. `report` chạy lại trên log v0.1 và v0.2 cho baseline nhất quán: tách nguồn chi phí, trừ đúng `cachedInput`, không cắt thời gian bot chạy dài thành giờ nghỉ.
2. `pnpm factory export-log <slug>` xuất gói log không chứa IP, token hay đường dẫn máy.
3. `metrics.md` có 4 KPI và nhóm chẩn đoán, trong đó H3 nằm ở nhóm chẩn đoán.

## Điều kiện xem lại

- Factory chạy nhiều game song song: thêm KPI theo lô.
- Engine của Builder bắt đầu trả `costUsd`: chuyển chi phí Builder sang `reported`.
- Người quyết định đưa factory ra khỏi giai đoạn R&D: xét nối KPI với mục tiêu sản phẩm bằng một ADR mới.
