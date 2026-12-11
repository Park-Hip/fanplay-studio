# ADR-001: Nền tảng monorepo pnpm, Phaser 4 và Playables Kit

- **Trạng thái:** Accepted (người vận hành chốt 06/12/2026)
- **Ngày:** 06/12/2026
- **Phạm vi:** cấu trúc repo, `packages/playables-kit/`, `packages/readiness-check/`, `games/<slug>/`, `eslint.config.js`, worktree và tài khoản của bot
- **Liên quan:** [architecture.md](../../../docs/engineering/architecture.md) · [ADR-002](adr-002-minimal-game-shell-and-shared-e2e-contract.md) · [ADR-008](adr-008-simplify-factory-tooling.md) · [ADR-009](adr-009-issue-size-and-file-line-limit.md)

ADR này ghi lại hiện trạng đã dùng từ v0.1, không đưa thay đổi mới.
Phiên bản Node được chốt ở [ADR-008](adr-008-simplify-factory-tooling.md), giới hạn dòng mỗi file ở [ADR-009](adr-009-issue-size-and-file-line-limit.md).

## Bối cảnh

Factory làm game HTML5 2D nhẹ cho YouTube Playables: bot xây game theo brief, người duyệt và phát hành.
Các quyết định nền dưới đây được cài vào repo từ v0.1 nhưng chưa từng được ghi thành ADR.
Sau hai game (`tap-dot`, `color-slide`), chúng không gây sự cố nào trong số các sự cố đã ghi.

## Phương án đã cân nhắc

- **A. Giữ nền tảng hiện tại.**
  Được chọn.
- **B. Mỗi game một repo riêng.**
  Không chọn: nhân bản CI, Ruleset và ESLint, và không kiểm hồi quy đồng loạt được khi nâng gói dùng chung.
- **C. Đổi sang PixiJS hoặc Canvas thuần, hoặc bỏ giới hạn dòng mỗi file.**
  Không chọn: mất cấu trúc scene, input và tween mà LLM viết ổn định, và dễ dồn mã vào một scene khổng lồ.

## Quyết định

1. **Monorepo pnpm** gồm `packages/` (gói dùng chung), `tools/factory/` (CLI), `templates/` và `games/<slug>/` tự chứa; game không import chéo nhau.
2. **Stack game là TypeScript, Phaser 4 và Vite.**
   Game không dùng WebAssembly, không gọi mạng, và đóng gói sẵn mọi asset.
   E2E dùng Playwright với đồng hồ tất định.
3. **`@fanplay/playables-kit` là ranh giới duy nhất với YouTube Playables SDK,** và `@fanplay/readiness-check` kiểm mọi bản build.
4. **ESLint riêng cho mã game,** gồm giới hạn dòng mỗi file; mức cụ thể ở [ADR-009](adr-009-issue-size-and-file-line-limit.md).
5. **Mỗi bot làm trong worktree riêng,** mỗi nhánh `issue/*` chỉ có một người viết, và Reviewer khác họ model với Builder và dùng tài khoản GitHub riêng.

## Lý do

- Hai game đầu không có vi phạm SDK nào và không rò mã giữa các game.
- Các sự cố của v0.2 đến từ template, cổng PR, chuỗi kiểm chứng và điều phối, không từ stack nền.
- Giới hạn dòng mỗi file đã buộc Builder tách logic, view và scene ở `color-slide`.

## Đánh đổi

- Bundle Phaser 4 lớn hơn Canvas thuần, nhưng vẫn dưới xa giới hạn kích thước của Playables.
- Monorepo lớn dần theo số game; đổi lại có một CI, một bộ Ruleset và một lần nâng gói dùng chung cho mọi game.

## Kiểm chứng

1. `pnpm check` xanh.
2. ESLint chặn import chéo giữa các game và lời gọi `ytgame` trực tiếp.
3. Mọi bản build qua `readiness-check` ở chế độ strict.

## Điều kiện xem lại

- Số game vượt 30, hoặc `pnpm install` và CI vượt 5 phút vì kích thước monorepo.
- Một thể loại game mà Phaser 4 làm bundle vượt giới hạn Playables hoặc không đạt khung hình trên thiết bị tầm trung.
- YouTube Playables đổi SDK làm vỡ API của `@fanplay/playables-kit`.
