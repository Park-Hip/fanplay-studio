# Phát hành (`release`)

Độ trưởng thành: **1 Thủ công** (thang ở [README](README.md#thang-độ-trưởng-thành)).

## Mục đích và ranh giới

Đưa bản đã kiểm lên trang chơi thử và đóng gói nộp; không gồm nộp Developer Portal (việc của người).

## Bản đồ mã

- `tools/factory/src/preview.ts`, `package-game.ts`, `verified-build.ts`, `hash.ts`.
- [`skills/ship-game.md`](../../../skills/ship-game.md), [`skills/package-game.md`](../../../skills/package-game.md); `deploy/vps/Caddyfile`.

## Thiết kế hiện tại

`preview` và `package` chỉ nhận bản khớp `distHash` của lần `verify` đã PASS ([ADR-003](../decisions/adr-003-build-once-and-evidence-review.md)).
Release artifact theo định danh đầu vào dời sang v0.4.

## Practice

- [P-006](../practices/p-006-build-once-ci-evidence.md) Build một lần trên CI, bằng chứng gắn đúng SHA (Thử)

## Chỉ số

Thời gian từ PR cuối tới bản preview, số lần build lại khi ship.

## Vấn đề đã biết

- `hashSources` chỉ băm `games/<slug>/`, bỏ sót gói dùng chung (R13).
- Chưa có chứng thực nguồn gốc artifact (F-039).

## Câu hỏi mở

Chưa có.

## Giả định

Giả định: build ở máy cộng `distHash` đủ tin cho giai đoạn R&D.
