# ADR-005: Điều phối tất định bằng `tick` thay cho Chief chuyển JSON

- **Trạng thái:** Accepted (người vận hành chốt 06/12/2026)
- **Ngày:** 06/12/2026
- **Phạm vi:** `decideNextStep` và lệnh mới `tick` trong `tools/factory/`, systemd timer trên VPS, `bots/chief.md`, `skills/wait-ci.md`
- **Liên quan:** [ADR-004](adr-004-split-pr-policy-and-native-merge-gate.md) · [ADR-007](adr-007-factory-kpis.md) · [Phân tích v0.2, D3](../../factory/versions/v0.2/analysis.md#d3-điều-phối-tất-định-bền-vững-thay-vì-dùng-llm-chuyển-json-adr-005)

## Bối cảnh

- Chief vừa lập kế hoạch vừa làm "keo": sau mỗi lượt của bot khác, Chief chạy `pnpm factory next` rồi dán JSON vào `coordinate_bots`.
  Phần lớn lượt của Chief ở v0.2 là chuyển tiếp cơ học.
- Khi không ai đánh thức, cả đội đứng im; không có vòng đối soát nào phát hiện việc đang chờ.
- `decideNextStep` có lỗi: `rework` sai khi giao lại, `FIX_CI` lặp không đếm nên `DIAGNOSE` gần như không kích hoạt, và Builder không có tín hiệu `BLOCKED:` để dừng.
- Trên gói thuê bao, tiền chuyển tiếp nhỏ; vấn đề chính là độ trễ và độ tin cậy.

## Phương án đã cân nhắc

- **A. Đổi Chief sang model rẻ hơn, giữ LLM chuyển JSON.**
  Không chọn: LLM vẫn nằm trên đường chuyển trạng thái.
- **B. Viết lại nền tảng bot, bỏ MausBot.**
  Chưa chọn; spike ở mục Quyết định trả lời câu này.
- **C. Bộ điều phối có ledger đầy đủ, webhook cộng heartbeat, và bot LLM nhẹ làm cầu nối nếu MausBot thiếu API.**
  Không chọn: GitHub đã là kho trạng thái bền, webhook cần endpoint công khai, còn cầu nối LLM giữ nguyên vấn đề gốc.
- **D. `tick` không trạng thái cộng khóa chống giao trùng, vòng đối soát 60 giây, không có nhánh LLM.**
  Được chọn.

## Quyết định

1. **Sửa `decideNextStep`:**
   - Thêm `FIX_PR` ([ADR-004](adr-004-split-pr-policy-and-native-merge-gate.md)).
   - `FIX_CI` thất bại 2 lần liên tiếp thì chuyển `DIAGNOSE`.
   - Nhận comment `BLOCKED:` có cấu trúc của Builder.
   - Suy `rework` từ lịch sử giao việc.
   - Đọc review gốc theo `commit_id` bằng head SHA.
2. **`pnpm factory tick <slug>`** đọc trạng thái từ GitHub, gọi `decideNextStep`, giao việc nếu cần rồi thoát; lệnh không chờ CI.
3. **Chống giao trùng bằng khóa `(action, pr hoặc issue, headSha, id sự kiện cuối)`** lưu một file mỗi game, cộng `flock` để mỗi lúc chỉ một `tick` chạy cho một game.
   Không có ledger hay cơ sở dữ liệu riêng.
4. **Kích hoạt bằng systemd timer 60 giây** chạy `tick` cho các game đang mở.
   Không dùng webhook ở v0.3.
5. **Spike OpenMausBot `0.1.195` trước khi viết mã giao việc.**
   - Nếu có API hoặc CLI cục bộ giao lượt cho bot vào đúng thread, `tick` gọi nó.
   - Nếu không có, `tick` chạy Builder và Reviewer headless bằng chế độ không tương tác của engine.
   - Không dùng bot LLM làm cầu nối trong mọi trường hợp.
   - Biên bản spike trả lời luôn câu "giữ MausBot để làm gì", dựa trên các ma sát runtime ở v0.2 và việc thiếu `costUsd`; nếu câu trả lời là không cần, mở một ADR mới.
6. **Chief chỉ chạy cho việc cần phán đoán:** viết `BRIEF.md`, chia issue, và xử lý `DIAGNOSE` hoặc `ESCALATE_HUMAN`.

## Lý do

- `decideNextStep` đọc lại toàn bộ trạng thái từ GitHub mỗi lần, nên một lượt `tick` lặp lại an toàn, trừ bước giao việc; khóa chống trùng đủ cho bước đó.
- Vòng đối soát 60 giây cho độ trễ tối đa khoảng 60 giây và tự phục hồi sau restart hay sự kiện mất, không cần endpoint công khai, HMAC hay reverse proxy.
- Đưa LLM ra khỏi đường chuyển trạng thái làm mọi đường lỗi kiểm được bằng test tự động.

## Đánh đổi

- Mỗi bước chịu độ trễ tới 60 giây, chậm hơn webhook.
- Mỗi phút gọi GitHub API cho mỗi game đang mở, chấp nhận được ở quy mô vài game.
- Nếu phải chạy engine headless, người mất khung chat MausBot cho lượt đó, nên log phải đủ để theo dõi.

## Kiểm chứng

1. Có biên bản spike MausBot, chốt đường giao việc chính hoặc headless.
2. Test tự động cho 4 ca:
   - Cùng một sự kiện được thấy 2 lần: chỉ giao việc 1 lần.
   - Sự kiện bị bỏ lỡ: lượt kế tiếp thấy trạng thái mới trên GitHub và giao việc.
   - Dừng đột ngột giữa chừng rồi chạy lại: không giao trùng và không bỏ sót.
   - `FIX_CI` thất bại 2 lần liên tiếp: chuyển `DIAGNOSE`.
3. Báo cáo v0.3 có độ trễ bàn giao p50 và p95, tính từ lúc CI hoặc review xong đến lúc bot kế tiếp bắt đầu lượt.

## Điều kiện xem lại

- Chạy song song quá 5-10 game, hoặc giới hạn GitHub API thành nút thắt: xét webhook hoặc hàng đợi.
- MausBot có cơ chế workflow gốc thay được `tick`.
