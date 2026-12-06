# Báo cáo Factory: tap-dot

Repo: `Park-Hip/fanplay-studio`

## Theo số liệu

| Chỉ số                          | Giá trị                                         | Chi tiết                                                                                          |
| ------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Tổng thời gian đồng hồ          | 12g 57.6p (777.6 phút)                          | Từ 2026-12-03 13:09Z tới 2026-12-04 02:07Z (không trừ khoảng kẹt như giờ nghỉ)                    |
| Thời gian bot hoạt động         | 3g 19.2p (199.2 phút)                           | Hợp nhất các cửa sổ lượt chạy từ `usage.jsonl`                                                    |
| Độ trễ bàn giao (p50 / p95)     | p50: 81.8s (1.4 phút) · p95: 640.9s (10.7 phút) | 17 mẫu từ lúc CI/review xong tới đầu lượt bot kế tiếp (dài nhất 651.2s (10.9 phút))               |
| Số issue                        | 6                                               | 4 kế hoạch, 2 phát sinh (6 đã đóng, 0 đang mở)                                                    |
| Số issue phát sinh              | 2                                               | Mở sau khi đã bắt đầu làm hoặc gắn nhãn flaky/phát sinh                                           |
| Tỉ lệ qua Reviewer lần đầu      | 5/6 (83.3%)                                     | PR việc nhận `VERDICT: PASS` / `APPROVED` ngay lượt đầu                                           |
| Merge trước khi có VERDICT (H9) | 1                                               | PR issue gộp vào `game/tap-dot` thiếu verdict/approval hợp lệ trên head SHA (không tính `sync/*`) |
| Lượt chẩn đoán (DIAGNOSIS)      | 0                                               | Comment `DIAGNOSIS:` trên issue/PR                                                                |
| Lượt chạy CI                    | 13                                              | 10 xanh, 2 đỏ, 1 khác (tổng 1g 24.5p (84.5 phút))                                                 |
| Khoảng đứng im (> 5 phút)       | 5 lần (8g 37.7p (517.7 phút))                   | Dài nhất 7g 46.2p (466.2 phút) (ngoài lúc CI/bot đang chạy hoặc tạm dừng chủ động)                |

### Thời gian từng issue

| Issue                                                                               | Loại                    | Trạng thái | Tác giả            | Bắt đầu tính      | Kết thúc          | Thời gian                  | PR  | Ghi chú                      |
| ----------------------------------------------------------------------------------- | ----------------------- | ---------- | ------------------ | ----------------- | ----------------- | -------------------------- | --- | ---------------------------- |
| #4 [tap-dot] 1. Khung chơi được: ván 30 giây chạm chấm tính điểm                    | Kế hoạch                | closed     | Park-Hip           | 2026-12-03 13:09Z | 2026-12-03 14:28Z | 1g 19p (79 phút)           | #8  | Reviewer trả lại 1 lần       |
| #5 [tap-dot] 2. Menu gọn ở màn dọc, ngang và vuông                                  | Kế hoạch                | closed     | Park-Hip           | 2026-12-03 14:28Z | 2026-12-03 14:41Z | 13.2 phút                  | #11 | —                            |
| #6 [tap-dot] 3. Mở lại game vẫn giữ điểm cao nhất                                   | Kế hoạch                | closed     | Park-Hip           | 2026-12-03 14:41Z | 2026-12-03 14:57Z | 15.8 phút                  | #12 | Merge trước VERDICT / bypass |
| #7 [tap-dot] 4. YouTube tạm dừng thì đồng hồ và chấm đứng yên                       | Kế hoạch                | closed     | Park-Hip           | 2026-12-03 14:57Z | 2026-12-03 15:44Z | 46.3 phút                  | #14 | —                            |
| #15 [tap-dot] 5. Test "restores progress" không còn flaky sau reload                | Phát sinh               | closed     | parkhip-bot-junior | 2026-12-03 15:44Z | 2026-12-03 16:15Z | 31.9 phút                  | #16 | —                            |
| #17 [tap-dot] 6. Test "restores progress" vẫn flaky: hitTarget hết hạn trước reload | Phát sinh               | closed     | parkhip-bot-junior | 2026-12-03 16:17Z | 2026-12-04 01:35Z | 9g 17.6p (557.6 phút)      | #19 | —                            |
| **Tổng (6 issue)**                                                                  | 4 kế hoạch, 2 phát sinh | 6/6 closed |                    |                   |                   | **12g 23.8p (743.8 phút)** |     |                              |

### PR và người merge

| PR  | Loại        | Đích           | Tác giả            | CI             | Verdict Reviewer | Người merge        | Merge lúc         | Ghi chú                      |
| --- | ----------- | -------------- | ------------------ | -------------- | ---------------- | ------------------ | ----------------- | ---------------------------- |
| #8  | Issue #4    | `game/tap-dot` | Park-Hip           | 2 xanh, 2 đỏ   | FAIL → PASS      | Park-Hip           | 2026-12-03 14:25Z | 2 lượt chấm                  |
| #11 | Issue #5    | `game/tap-dot` | Park-Hip           | 1 xanh         | PASS (lần đầu)   | Park-Hip           | 2026-12-03 14:41Z | —                            |
| #12 | Issue #6    | `game/tap-dot` | Park-Hip           | 1 xanh         | PASS (lần đầu)   | Park-Hip           | 2026-12-03 14:54Z | Merge trước VERDICT / bypass |
| #14 | Issue #7    | `game/tap-dot` | Park-Hip           | 1 xanh         | PASS (lần đầu)   | Park-Hip           | 2026-12-03 15:42Z | —                            |
| #16 | Issue #15   | `game/tap-dot` | Park-Hip           | 1 xanh         | PASS (lần đầu)   | parkhip-bot        | 2026-12-03 16:15Z | —                            |
| #19 | Issue #17   | `game/tap-dot` | Park-Hip           | 1 xanh, 1 khác | PASS (lần đầu)   | parkhip-bot-junior | 2026-12-04 01:35Z | —                            |
| #20 | Ship → main | `main`         | parkhip-bot-junior | 2 xanh         | —                | Park-Hip           | 2026-12-04 02:07Z | —                            |
| #21 | Sync        | `game/tap-dot` | Park-Hip           | 1 xanh         | —                | Park-Hip           | 2026-12-04 01:58Z | —                            |

### Khoảng đứng im (> 5 phút, ngoài lúc CI/bot đang chạy)

|   # | Từ lúc            | Sự kiện trước                          | Tới lúc           | Sự kiện sau          |            Thời lượng |
| --: | ----------------- | -------------------------------------- | ----------------- | -------------------- | --------------------: |
|   1 | 2026-12-03 13:30Z | Lượt Reviewer kết thúc                 | 2026-12-03 13:41Z | Lượt Builder bắt đầu |             10.8 phút |
|   2 | 2026-12-03 14:02Z | CI failure (issue/4-tap-dot @ 143023a) | 2026-12-03 14:12Z | Lượt Builder bắt đầu |             10.6 phút |
|   3 | 2026-12-03 15:06Z | Lượt Builder kết thúc                  | 2026-12-03 15:24Z | Lượt Chief bắt đầu   |             18.6 phút |
|   4 | 2026-12-03 16:59Z | Lượt Builder kết thúc                  | 2026-12-04 00:46Z | Lượt Chief bắt đầu   | 7g 46.2p (466.2 phút) |
|   5 | 2026-12-04 00:46Z | Lượt Chief kết thúc                    | 2026-12-04 00:58Z | Lượt Chief bắt đầu   |             11.5 phút |

## Chi phí

Phân tách USD theo nguồn giá: `reported`: $8.05 · `estimated`: $0.40 · `fallback`: $0.00 _(chỉ số chính là token; các khoản `estimated`/`fallback` chỉ để tham khảo quy đổi, không phải chi phí đã xác nhận)_.

### Theo bot (token là chỉ số chính)

| Bot      | Mô hình           | Lượt làm |                      Chạy | Input chưa cache | Input đã cache |      Output | Chi phí (USD) | Nguồn giá                | Tỉ lệ USD |
| -------- | ----------------- | -------: | ------------------------: | ---------------: | -------------: | ----------: | ------------: | ------------------------ | --------: |
| Builder  | gpt-6-luna        |       12 |     1g 58.2p (118.2 phút) |        1,007,689 |     24,292,864 |     118,328 |         $0.40 | `estimated`              |      4.8% |
| Chief    | claude-opus-5-5   |       23 |                 57.3 phút |          547,714 |      4,532,629 |      46,592 |         $6.22 | `reported`               |     73.6% |
| Reviewer | claude-sonnet-5-5 |       11 |                 23.7 phút |          331,839 |      2,600,013 |      24,255 |         $1.83 | `reported`               |     21.6% |
| **Tổng** |                   |   **46** | **3g 19.2p (199.2 phút)** |    **1,887,242** | **31,425,506** | **189,175** |     **$8.45** | `reported` + `estimated` |  **100%** |

### Theo giai đoạn

| Giai đoạn                    | Lượt làm | Input chưa cache | Input đã cache |      Output | Chi phí (USD) | Nguồn giá                | Tỉ lệ USD |
| ---------------------------- | -------: | ---------------: | -------------: | ----------: | ------------: | ------------------------ | --------: |
| Viết mô tả game và chia việc |        3 |           67,101 |        228,496 |       4,375 |         $0.46 | `reported` + `estimated` |      5.4% |
| Issue #4                     |       13 |          598,094 |      8,573,194 |      57,563 |         $2.01 | `reported` + `estimated` |     23.8% |
| Issue #5                     |        4 |          158,595 |      2,244,746 |      15,436 |         $0.61 | `reported` + `estimated` |      7.2% |
| Issue #6                     |        4 |          138,737 |      2,058,775 |      11,531 |         $0.64 | `reported` + `estimated` |      7.6% |
| Issue #7                     |        6 |          251,372 |      2,961,109 |      21,538 |         $0.87 | `reported` + `estimated` |     10.3% |
| Issue #15                    |        4 |          201,202 |      2,788,275 |      14,517 |         $0.73 | `reported` + `estimated` |      8.7% |
| Issue #17                    |       10 |          406,790 |     11,999,662 |      59,317 |         $2.40 | `reported` + `estimated` |     28.4% |
| Ship và đưa vào main         |        2 |           65,351 |        571,249 |       4,898 |         $0.73 | `reported`               |      8.7% |
| **Tổng**                     |   **46** |    **1,887,242** | **31,425,506** | **189,175** |     **$8.45** | `reported` + `estimated` |  **100%** |
