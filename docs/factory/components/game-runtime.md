# Runtime game (`game-runtime`)

Độ trưởng thành: **2 Có công cụ** (thang ở [README](README.md#thang-độ-trưởng-thành)).

## Mục đích và ranh giới

Mã chạy trong game: engine, lớp bọc SDK Playables, vỏ game và cấu trúc thư mục game.
Không gồm test (xem [verification](verification.md)).

## Bản đồ mã

- `packages/playables-kit/`: vòng đời, lưu, âm thanh, ngôn ngữ, `test-hooks`.
- `templates/game-shell/`: vỏ Phaser 4 tối giản.
- `games/<slug>/`, `eslint.config.js` (luật code game).

## Thiết kế hiện tại

Monorepo pnpm, Phaser 4, mọi lời gọi SDK qua `kit` ([ADR-001](../decisions/adr-001-monorepo-phaser-playables-kit.md)).
Vỏ tối giản không gameplay mẫu ([ADR-002](../decisions/adr-002-minimal-game-shell-and-shared-e2e-contract.md)); tối đa 250 dòng code mỗi file ([ADR-009](../decisions/adr-009-issue-size-and-file-line-limit.md)).

## Practice

- [P-002](../practices/p-002-deterministic-tests.md) Test tất định, không đồng hồ thật, không flaky (Áp dụng)
- [P-018](../practices/p-018-cheaper-test-layers.md) Đẩy kiểm tra xuống tầng rẻ hơn, output máy đọc được (Đánh giá)
- [P-019](../practices/p-019-sim-view-split.md) Tách mô phỏng khỏi phần vẽ trong game (Đánh giá)

## Chỉ số

Kết quả `readiness`, kích thước bản build, số lỗi monkey test.

## Vấn đề đã biết

- Logic game gắn với `window.innerWidth` trong scene, không unit test được hình học (F-047).

## Câu hỏi mở

Q-001 trong [questions.md](../research/questions.md).

## Giả định

Giả định: Builder tự giữ cấu trúc game tốt khi chỉ có vỏ tối giản.
Điều kiện xem lại: lỗi hình học lặp lại ở game đo kế tiếp.
