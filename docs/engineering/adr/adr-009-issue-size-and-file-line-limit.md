# ADR-009: Cỡ issue và giới hạn dòng mỗi file

- **Trạng thái:** Accepted (người vận hành chốt 06/12/2026)
- **Ngày:** 06/12/2026
- **Phạm vi:** `skills/plan-issues.md`, `eslint.config.js`
- **Liên quan:** [ADR-001](adr-001-monorepo-phaser-playables-kit.md) · [ADR-002](adr-002-minimal-game-shell-and-shared-e2e-contract.md) · [ADR-007](adr-007-factory-kpis.md) · [Phân tích v0.2, D7](../../factory/versions/v0.2/analysis.md#d7-template-game-shell-contract-e2e-và-nhịp-chia-issue-adr-002-adr-009)

## Bối cảnh

- `skills/plan-issues.md` đặt mỗi issue dưới khoảng 300 dòng thay đổi, nên một game cỡ `color-slide` chia thành 4 issue và 1 PR ship.
- Đề xuất ban đầu cho v0.3 là chia theo 2-3 mốc chơi được, và nới `max-lines` lên 300-350 dòng.
- Phần lớn chi phí mỗi issue ở v0.2 đến từ bẫy công cụ và điều phối, là thứ [ADR-004](adr-004-split-pr-policy-and-native-merge-gate.md) và [ADR-005](adr-005-deterministic-state-coordinator.md) cắt trực tiếp; một issue không vướng bẫy đã đi trọn vòng trong 21 phút, không cần người can thiệp.
- `max-lines: 250` (bỏ dòng trống và comment) chưa bị file nào chạm: file mã dài nhất của `color-slide` có 227 dòng.

## Phương án đã cân nhắc

- **A. Thử mốc chơi được ở v0.3, nới trần lên 300-350 dòng, miễn dữ liệu và `i18n`.**
  Không chọn: đổi cỡ issue cùng lúc với ADR-004 và ADR-005 sẽ trộn nhân quả, còn nới trần khi chưa có file chạm trần là nới không có bằng chứng.
- **B. Giữ nguyên hoàn toàn.**
  Không chọn nguyên dạng: dữ liệu tĩnh dài (màn chơi, câu hỏi) không nên bị tách giả tạo.
- **C. Giữ nhịp issue ở v0.3, thử mốc ở v0.4, giữ trần 250 và chỉ miễn `src/data/**`.**
  Được chọn.

## Quyết định

1. **v0.3 giữ nhịp khoảng 4 issue mỗi game,** mỗi issue dưới khoảng 300 dòng thay đổi, làm biến kiểm soát.
2. **Thử chia theo 2-3 mốc chơi được ở v0.4,** khi v0.3 đã đo được tác động của ADR-004 và ADR-005; so ở đơn vị mỗi game.
3. **Giữ `max-lines: 250` cho mã trong `games/*/src/`,** và chỉ miễn `src/data/**` cho dữ liệu tĩnh như màn chơi, câu hỏi và bảng cấu hình.
   File `.json` vốn không bị lint.

## Lý do

- Mỗi phiên bản đổi ít biến thì mới biết thay đổi nào có tác dụng.
- Trần 250 dòng đang làm đúng việc (buộc tách logic, view và scene) và chưa gây ma sát đo được.
- Dữ liệu tĩnh không có rủi ro "God Scene", nên không cần chung trần với mã.

## Đánh đổi

- Chi phí bàn giao theo số issue giữ thêm một phiên bản.
- `src/data/**` có thể bị lạm dụng để giấu logic; Reviewer từ chối hàm và logic trong thư mục này.

## Kiểm chứng

1. Một file `src/data/*.ts` dài hơn 250 dòng qua lint, trong khi một file scene hơn 250 dòng mã vẫn bị chặn.
2. Báo cáo v0.3 ghi số issue, số PR và số dòng thay đổi mỗi issue.

## Điều kiện xem lại

- Một file mã trong game chạm trần 250 và việc tách thêm làm xấu cấu trúc (ví dụ đẻ file `*-helpers.ts` giả tạo).
- Sau ADR-004 và ADR-005, chi phí mỗi issue ở v0.3 vẫn cao: đưa thí nghiệm mốc chơi được lên sớm hơn.
