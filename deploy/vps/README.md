# VPS chỉ chạy MausBot

VPS hiện chỉ chạy MausBot cho Chief of Staff.
MausBot là cửa giao tiếp duy nhất của người vận hành theo [ADR-010](../../factory/decisions/adr-010-mausbot-front-door.md).
Planner và Reviewer không còn chạy trên VPS.
Hai vai này chạy bằng workflow của GitHub Actions trong `.github/workflows/planner.yml` và `.github/workflows/reviewer.yml`.
Repo không còn dịch vụ webhook của factory, file môi trường của dịch vụ đó, đường Caddy cho webhook hay đăng nhập Codex cho Planner và Reviewer trên VPS.

## Tick hằng phút

Các unit `fanplay-tick.*` trong thư mục này vẫn là timer đối soát của factory.
Timer chạy `pnpm factory tick --all` mỗi 60 giây dưới người dùng `factory`.
Cài các unit này như `setup.sh` mô tả rồi bật `fanplay-tick.timer`.
