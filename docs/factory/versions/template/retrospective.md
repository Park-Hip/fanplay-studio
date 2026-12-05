# Hồi cứu Factory vX.Y: <tên game>

> Hồi cứu · <ngày>
> Dữ liệu: [kế hoạch](plan.md), [nhật ký](intervention-log.md), [báo cáo](report-<slug>.md), issue và PR trên GitHub.

<!-- Chép file này sang docs/factory/versions/vX.Y/retrospective.md rồi điền. -->

**<Một câu kết luận quan trọng nhất của lần chạy.>**

## Tóm tắt

1. <3-5 ý, mỗi ý một dòng, có số.>

## 1. Chỉ số

Chép cột của phiên bản này vào [`metrics.md`](../metrics.md) cùng lúc.

| Chỉ số | vX.Y-1 | Đích vX.Y | Thực tế vX.Y | Đạt? |
| ------ | ------ | --------- | ------------ | ---- |
|        |        |           |              |      |

## 2. Giả thuyết

Mỗi giả thuyết trong kế hoạch một dòng; không bỏ dòng nào, kể cả khi chưa đo được.

| #   | Giả thuyết | Kết quả: đúng / sai / chưa đo được | Bằng chứng |
| --- | ---------- | ---------------------------------- | ---------- |
| H1  |            |                                    |            |

## 3. Điểm nghẽn, xếp theo tác động

### Nghẽn 1: <tên>

- Triệu chứng: <dòng nhật ký, issue, PR>
- Nguyên nhân gốc:
- Tốn: <phút, USD, số lần người chen vào>
- Đường khoá đề xuất: <công cụ, eval, skill, charter, cổng người>

## 4. Luật

| Luật (mã `R<số>` trong `rule-ledger.md`) | Lần chạy này: đứng được / bị vượt / mới lộ ra | Bằng chứng | Đổi gì |
| ---------------------------------------- | --------------------------------------------- | ---------- | ------ |
|                                          |                                               |            |        |

## 5. Đã làm đúng, phải giữ

- <Hành vi tốt của bot hoặc công cụ mà phiên bản sau không được phá.>

## 6. Quyết định

| Quyết định | Lý do | Thành issue hoặc mục nào ở vX.Y+1 |
| ---------- | ----- | --------------------------------- |
|            |       |                                   |

### Ý tưởng đã cân nhắc và loại

| Ý tưởng | Vì sao loại lúc này | Xem lại khi |
| ------- | ------------------- | ----------- |
|         |                     |             |

## 7. Ca eval mới

- <Lỗi nào trong lần chạy này cần thành một ca trong `tools/factory/src/gate-eval-cases.ts` để không quay lại.>

## 8. Chưa đo được

- <Chỉ số hoặc giả thuyết thiếu dữ liệu, thiếu vì sao, và lần sau đo thế nào.>

## Nguồn

- <Log chat MausBot (khung giờ), log token, issue và PR trên GitHub, nguồn bên ngoài.>
