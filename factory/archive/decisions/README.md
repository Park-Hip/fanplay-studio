# Quyết định kiến trúc (ADR)

> Bộ ADR của factory R&D: đội bot, công cụ, quy trình và các gói mà game của factory dùng.
> Factory độc lập với các cổng Gate 0-2 và tài liệu sản phẩm trong [docs/product/](../../../docs/product/).
> ADR-001 đến ADR-009 được người vận hành chốt ngày 06/12/2026, sau [Phân tích v0.2](../versions/v0.2/analysis.md); bằng chứng chi tiết nằm ở phân tích đó.
> Tổng quan repo hiện tại: [architecture.md](../../../docs/engineering/architecture.md).
> ADR là bước "quyết" trong vòng học của factory ([bản đồ](../../README.md)): các ADR cũ trích mã practice (`P-NNN`), phát hiện (`F-NNN`) và câu hỏi (`Q-NNN`) của lớp tri thức đã gỡ ngày 2026-12-10.

## 1. Năm tầng của factory

Năm tầng là cách chia lúc chốt các ADR dưới đây, giữ để đọc ADR.

1. **Runtime và monorepo:** `packages/playables-kit`, `packages/readiness-check`, `eslint.config.js`, `games/<slug>/` ([ADR-001](adr-001-monorepo-phaser-playables-kit.md), [ADR-009](adr-009-issue-size-and-file-line-limit.md)).
2. **Vỏ game và contract kiểm thử:** `templates/`, `@fanplay/playables-e2e` ([ADR-002](adr-002-minimal-game-shell-and-shared-e2e-contract.md)).
3. **Build, kiểm chứng và phát hành:** `verify`, CI, `preview`, `package` ([ADR-003](adr-003-build-once-and-evidence-review.md)).
4. **Cổng PR và công cụ:** `pr-policy`, Ruleset, `CODEOWNERS`, `tools/factory/` ([ADR-004](adr-004-split-pr-policy-and-native-merge-gate.md), [ADR-008](adr-008-simplify-factory-tooling.md)).
5. **Điều phối, hướng dẫn và đo lường:** `tick`, `bots/`, `skills/`, `pnpm factory report` ([ADR-005](adr-005-deterministic-state-coordinator.md), [ADR-006](adr-006-engine-agnostic-gates-and-single-source-instructions.md), [ADR-007](adr-007-factory-kpis.md)).

## 2. Danh mục ADR

| Mã                                                                         | Quyết định                                                | Trạng thái   | Quyết định ở v0.2 | Áp dụng                            |
| -------------------------------------------------------------------------- | --------------------------------------------------------- | ------------ | ----------------- | ---------------------------------- |
| [ADR-001](adr-001-monorepo-phaser-playables-kit.md)                        | Nền tảng monorepo pnpm, Phaser 4 và Playables Kit         | **Accepted** | Giữ nguyên        | Từ v0.1 (ghi lại hiện trạng)       |
| [ADR-002](adr-002-minimal-game-shell-and-shared-e2e-contract.md)           | Vỏ game tối giản `game-shell` và contract E2E một nguồn   | **Accepted** | D7                | v0.3                               |
| [ADR-003](adr-003-build-once-and-evidence-review.md)                       | Build một lần và Reviewer duyệt bằng bằng chứng CI        | **Accepted** | D1                | v0.3; release artifact từ v0.4     |
| [ADR-004](adr-004-split-pr-policy-and-native-merge-gate.md)                | Đưa `pr-policy` vào CI và dùng cổng merge gốc của GitHub  | **Accepted** | D2                | v0.3                               |
| [ADR-005](adr-005-deterministic-state-coordinator.md)                      | Điều phối tất định bằng `tick` thay cho Chief chuyển JSON | **Accepted** | D3                | v0.3, sau spike MausBot            |
| [ADR-006](adr-006-engine-agnostic-gates-and-single-source-instructions.md) | Cổng độc lập engine và hướng dẫn một nguồn                | **Accepted** | D5                | v0.3, sau nhóm P0                  |
| [ADR-007](adr-007-factory-kpis.md)                                         | Bộ KPI của factory R&D                                    | **Accepted** | KPI               | v0.3; sửa công cụ đo trong nhóm P0 |
| [ADR-008](adr-008-simplify-factory-tooling.md)                             | Quét test bằng Playwright, gỡ quarantine, chốt Node 24    | **Accepted** | D4                | v0.3                               |
| [ADR-009](adr-009-issue-size-and-file-line-limit.md)                       | Cỡ issue và giới hạn dòng mỗi file                        | **Accepted** | D7                | v0.3; thử mốc chơi được từ v0.4    |
| [ADR-010](adr-010-base-sourced-policy-gate.md)                             | Cổng chính sách chạy từ code của nhánh đích               | **Proposed** | -                 | v0.4, sau khi áp ruleset           |

`D6` (hạ tầng VPS) không có ADR vì VPS là cố định.
Sửa lỗi `umask 077` trong `deploy/vps/setup.sh` nằm trong nhóm P0, còn tải trên VPS giảm nhờ [ADR-003](adr-003-build-once-and-evidence-review.md).
Ý thử vỏ nền tảng cộng bộ khung theo thể loại có test không được chọn; xem phương án C của [ADR-002](adr-002-minimal-game-shell-and-shared-e2e-contract.md).

## 3. Quy ước

- **Tên file:** tiếng Anh, viết thường, nối bằng gạch ngang: `adr-NNN-short-slug.md`.
  Nội dung viết tiếng Việt, mỗi câu một dòng.
- **Một ADR một quyết định.**
  Quyết định gộp nhiều trục thì tách thành nhiều ADR để duyệt và thay thế được từng phần.
- **Trạng thái:**
  - `Proposed`: chờ người vận hành chốt.
  - `Accepted`: chỉ đặt khi có ngày người vận hành chốt, ghi ngay trong dòng trạng thái.
  - `Superseded by ADR-XXX`: không xóa ADR đã `Accepted`; ghi ADR thay thế để giữ lịch sử.
- **Cấu trúc:** Bối cảnh, Phương án đã cân nhắc, Quyết định, Lý do, Đánh đổi, Kiểm chứng, Điều kiện xem lại.
- **Không chứa chi tiết sớm lỗi thời:** không số dòng mã, không số liệu từng sự cố; bằng chứng nằm ở phân tích phiên bản.
- **Repo công khai:** không đường dẫn máy cục bộ, IP VPS hay thông tin nhạy cảm.
