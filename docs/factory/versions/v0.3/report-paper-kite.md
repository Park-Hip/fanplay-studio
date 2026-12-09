# Báo cáo Factory: paper-kite

Repo: `Park-Hip/fanplay-studio`

## Theo số liệu

| Chỉ số | Giá trị | Chi tiết |
| --- | --- | --- |
| Tổng thời gian đồng hồ | 7g 3.6p (423.6 phút) | Từ 2026-12-08 06:53Z tới 2026-12-08 13:57Z (không trừ khoảng kẹt như giờ nghỉ) |
| Thời gian bot hoạt động | 5g 40.9p (340.9 phút) | Hợp nhất các cửa sổ lượt chạy từ `usage.jsonl` |
| Độ trễ bàn giao (p50 / p95) | p50: 33.9s · p95: 283.9s (4.7 phút) | 25 mẫu từ lúc CI/review xong tới đầu lượt bot kế tiếp (dài nhất 2526.5s (42.1 phút)) |
| Số issue | 4 | 4 kế hoạch, 0 phát sinh (4 đã đóng, 0 đang mở) |
| Số issue phát sinh | 0 | Mở sau khi đã bắt đầu làm hoặc gắn nhãn flaky/phát sinh |
| Tỉ lệ qua Reviewer lần đầu | 1/4 (25%) | PR việc nhận `VERDICT: PASS` / `APPROVED` ngay lượt đầu |
| Merge trước khi có VERDICT (H9) | 0 | PR issue gộp vào `game/paper-kite` thiếu verdict/approval hợp lệ trên head SHA (không tính `sync/*`) |
| Lượt chẩn đoán (DIAGNOSIS) | 2 | Comment `DIAGNOSIS:` trên issue/PR |
| Lượt chạy CI | 15 | 10 xanh, 0 đỏ, 5 khác (tổng 34.8 phút) |
| Khoảng đứng im (> 5 phút) | 2 lần (46.9 phút) | Dài nhất 41.3 phút (ngoài lúc CI/bot đang chạy hoặc tạm dừng chủ động) |

### Thời gian từng issue

| Issue | Loại | Trạng thái | Tác giả | Bắt đầu tính | Kết thúc | Thời gian | PR | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| #89 [paper-kite] 1. Dựng khung chơi được: menu, diều bay/rơi, thua, chơi lại | Kế hoạch | closed | parkhip-bot | 2026-12-08 06:53Z | 2026-12-08 07:41Z | 47.5 phút | #93 | — |
| #90 [paper-kite] 2. Dây chuông gió, khe và tính điểm | Kế hoạch | closed | parkhip-bot | 2026-12-08 07:41Z | 2026-12-08 09:35Z | 1g 54.3p (114.3 phút) | #94 | 1 DIAGNOSIS |
| #91 [paper-kite] 3. Va chạm dây, tăng tốc và ván dưới 30 giây | Kế hoạch | closed | parkhip-bot | 2026-12-08 09:35Z | 2026-12-08 13:21Z | 3g 45.9p (225.9 phút) | #96 | 1 DIAGNOSIS |
| #92 [paper-kite] 4. Điểm cao nhất, en/vi và ảnh chụp 3 tỉ lệ | Kế hoạch | closed | parkhip-bot | 2026-12-08 13:21Z | 2026-12-08 13:53Z | 32 phút | #97 | — |
| **Tổng (4 issue)** | 4 kế hoạch, 0 phát sinh | 4/4 closed | | | | **6g 59.7p (419.7 phút)** | | |

### PR và người merge

| PR | Loại | Đích | Tác giả | CI | Verdict Reviewer | Người merge | Merge lúc | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| #93 | Issue #89 | `game/paper-kite` | parkhip-bot | 2 xanh, 1 khác | CHANGES_REQUESTED | parkhip-bot | 2026-12-08 07:41Z | — |
| #94 | Issue #90 | `game/paper-kite` | parkhip-bot | 3 xanh, 2 khác | CHANGES_REQUESTED | parkhip-bot | 2026-12-08 09:35Z | — |
| #96 | Issue #91 | `game/paper-kite` | parkhip-bot | 3 xanh, 2 khác | CHANGES_REQUESTED | parkhip-bot | 2026-12-08 13:21Z | — |
| #97 | Issue #92 | `game/paper-kite` | parkhip-bot | 1 xanh | APPROVED (lần đầu) | parkhip-bot | 2026-12-08 13:52Z | — |
| #98 | Ship → main | `main` | parkhip-bot | 1 xanh | — | (open) | — | — |

### Khoảng đứng im (> 5 phút, ngoài lúc CI/bot đang chạy)

| # | Từ lúc | Sự kiện trước | Tới lúc | Sự kiện sau | Thời lượng |
| ---: | --- | --- | --- | --- | ---: |
| 1 | 2026-12-08 06:54Z | Lượt Chief kết thúc | 2026-12-08 06:59Z | Lượt Builder bắt đầu | 5.6 phút |
| 2 | 2026-12-08 08:53Z | Lượt Builder kết thúc | 2026-12-08 09:34Z | Lượt Reviewer bắt đầu | 41.3 phút |

## Chi phí

> **Cảnh báo:** Có 10/25 lượt thiếu `costUsd` (Builder: 10/10 lượt (deepseek/deepseek-v4.1-flash, nguồn giá `estimated`)). Số USD của các lượt này chỉ là quy đổi tham khảo, không phải chi phí đã xác nhận từ engine.

Phân tách USD theo nguồn giá: `reported`: $0.39 · `estimated`: $4.53 · `fallback`: $0.00 _(chỉ số chính là token; các khoản `estimated`/`fallback` chỉ để tham khảo quy đổi, không phải chi phí đã xác nhận)_.

### Theo bot (token là chỉ số chính)

| Bot | Mô hình | Lượt làm | Chạy | Input chưa cache | Input đã cache | Output | Chi phí (USD) | Nguồn giá | Tỉ lệ USD |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: |
| Builder | deepseek/deepseek-v4.1-flash | 10 | 5g 26.6p (326.6 phút) | 2,122,200 | 219,366,912 | 1,749,924 | $3.86 | `estimated` | 78.4% |
| Reviewer | gpt-6.1-terra | 11 | 12.3 phút | 430,071 | 3,373,056 | 14,175 | $0.67 | `estimated` | 13.6% |
| Chief | claude-sonnet-5-5 | 4 | 2.1 phút | 64,558 | 386,420 | 9,436 | $0.39 | `reported` | 8% |
| **Tổng** | | **25** | **5g 40.9p (340.9 phút)** | **2,616,829** | **223,126,388** | **1,773,535** | **$4.92** | `reported` + `estimated` | **100%** |

### Theo giai đoạn

| Giai đoạn | Lượt làm | Input chưa cache | Input đã cache | Output | Chi phí (USD) | Nguồn giá | Tỉ lệ USD |
| --- | ---: | ---: | ---: | ---: | ---: | --- | ---: |
| Viết mô tả game và chia việc | 2 | 29,347 | 123,274 | 5,008 | $0.18 | `reported` | 3.7% |
| Issue #89 | 5 | 357,497 | 12,265,242 | 138,184 | $0.43 | `reported` + `estimated` | 8.8% |
| Issue #90 | 8 | 1,005,151 | 82,262,528 | 625,669 | $1.66 | `estimated` | 33.7% |
| Issue #91 | 7 | 835,326 | 80,158,848 | 715,276 | $1.63 | `estimated` | 33.2% |
| Issue #92 | 2 | 360,764 | 48,167,808 | 287,655 | $0.86 | `estimated` | 17.6% |
| Ship và đưa vào main | 1 | 28,744 | 148,688 | 1,743 | $0.15 | `reported` | 3% |
| **Tổng** | **25** | **2,616,829** | **223,126,388** | **1,773,535** | **$4.92** | `reported` + `estimated` | **100%** |