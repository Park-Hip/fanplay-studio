# Đo lường và học (`measurement`)

Độ trưởng thành: **2 Có công cụ** (thang ở [README](README.md#thang-độ-trưởng-thành)).

## Mục đích và ranh giới

Ghi lại, đo và học từ mỗi lần chạy: log, báo cáo, chỉ số, sổ luật, nghiên cứu và kho tri thức này.

## Bản đồ mã

- `tools/factory/src/report*.ts`, `export-log*.ts`, `docs-check.ts`.
- [`metrics.md`](../metrics.md), [`rule-ledger.md`](../rule-ledger.md), [`versions/`](../versions/README.md), [`research/`](../research/README.md), [`practices/`](../practices/README.md).

## Thiết kế hiện tại

Bộ KPI một nguồn ([ADR-007](../decisions/adr-007-factory-kpis.md)); mỗi phiên bản: kế hoạch, log, báo cáo, phân tích.
Vòng học: câu hỏi, study, phát hiện, practice, ADR, giả thuyết, phân tích (xem [README](../README.md)).

## Practice

- [P-008](../practices/p-008-machine-checked-knowledge-base.md) Máy kiểm kho tri thức và hướng dẫn cho agent (Thử)
- [P-021](../practices/p-021-harness-assumptions-with-exit.md) Ghi giả định của từng cổng kèm điều kiện gỡ (Đánh giá)
- [P-022](../practices/p-022-frozen-factory-benchmark.md) Benchmark factory đóng băng, có test ẩn (Đánh giá)

## Chỉ số

Bốn KPI trong [metrics.md](../metrics.md).

## Vấn đề đã biết

- Mỗi phiên bản đo trên một game mới nên khó so (F-041).
- Chưa có benchmark đóng băng (P-022).

## Câu hỏi mở

Q-003, Q-007 trong [questions.md](../research/questions.md).

## Giả định

Giả định: một game đo mỗi phiên bản đủ để thấy xu hướng; cần benchmark để kiểm.
