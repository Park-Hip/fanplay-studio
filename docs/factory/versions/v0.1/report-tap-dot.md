# Báo cáo Factory: tap-dot

Repo: `Park-Hip/fanplay-studio`

## Theo số liệu

| Chỉ số                     | Giá trị                         | Chi tiết                                                                                                                    |
| -------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Tổng thời gian             | 12g 57.6p (777.6 phút)          | Từ 2026-12-03 13:09Z tới 2026-12-04 02:07Z; hoạt động 5g 6.1p (306.1 phút) (trừ 1 khoảng nghỉ ≥ 60p: 7g 51.5p (471.5 phút)) |
| Số issue                   | 6                               | 4 kế hoạch, 2 phát sinh (6 đã đóng, 0 đang mở)                                                                              |
| Số issue phát sinh         | 2                               | Mở sau khi đã bắt đầu làm hoặc gắn nhãn flaky/phát sinh                                                                     |
| Tỉ lệ qua Reviewer lần đầu | 5/6 (83.3%)                     | PR việc nhận `VERDICT: PASS` ngay lượt đầu                                                                                  |
| Merge trước khi có VERDICT | 1                               | PR việc được merge trước `VERDICT: PASS`                                                                                    |
| Lượt chẩn đoán (DIAGNOSIS) | 0                               | Comment `DIAGNOSIS:` trên issue/PR                                                                                          |
| Lượt chạy CI               | 13                              | 10 xanh, 2 đỏ, 1 khác (tổng 1g 24.5p (84.5 phút))                                                                           |
| Khoảng đứng im (> 5 phút)  | 10 lần (10g 31.6p (631.6 phút)) | Dài nhất 7g 51.5p (471.5 phút); trong ca (< 60p): 9 lần, 2g 40.1p (160.1 phút)                                              |

### Thời gian từng issue

| Issue                                                                               | Loại                    | Trạng thái | Tác giả            | Bắt đầu tính      | Kết thúc          | Thời gian                  | PR  | Ghi chú                        |
| ----------------------------------------------------------------------------------- | ----------------------- | ---------- | ------------------ | ----------------- | ----------------- | -------------------------- | --- | ------------------------------ |
| #4 [tap-dot] 1. Khung chơi được: ván 30 giây chạm chấm tính điểm                    | Kế hoạch                | closed     | Park-Hip           | 2026-12-03 13:09Z | 2026-12-03 14:28Z | 1g 19p (79 phút)           | #8  | Reviewer trả lại 1 lần         |
| #5 [tap-dot] 2. Menu gọn ở màn dọc, ngang và vuông                                  | Kế hoạch                | closed     | Park-Hip           | 2026-12-03 14:28Z | 2026-12-03 14:41Z | 13.2 phút                  | #11 | —                              |
| #6 [tap-dot] 3. Mở lại game vẫn giữ điểm cao nhất                                   | Kế hoạch                | closed     | Park-Hip           | 2026-12-03 14:41Z | 2026-12-03 14:57Z | 15.8 phút                  | #12 | Merge trước VERDICT            |
| #7 [tap-dot] 4. YouTube tạm dừng thì đồng hồ và chấm đứng yên                       | Kế hoạch                | closed     | Park-Hip           | 2026-12-03 14:57Z | 2026-12-03 15:44Z | 46.3 phút                  | #14 | —                              |
| #15 [tap-dot] 5. Test "restores progress" không còn flaky sau reload                | Phát sinh               | closed     | parkhip-bot-junior | 2026-12-03 15:44Z | 2026-12-03 16:15Z | 31.9 phút                  | #16 | —                              |
| #17 [tap-dot] 6. Test "restores progress" vẫn flaky: hitTarget hết hạn trước reload | Phát sinh               | closed     | parkhip-bot-junior | 2026-12-03 16:17Z | 2026-12-04 01:35Z | 9g 17.6p (557.6 phút)      | #19 | Hoạt động 1g 26.1p (86.1 phút) |
| **Tổng (6 issue)**                                                                  | 4 kế hoạch, 2 phát sinh | 6/6 closed |                    |                   |                   | **12g 23.8p (743.8 phút)** |     |                                |

### PR và người merge

| PR  | Loại        | Đích           | Tác giả            | CI             | Verdict Reviewer | Người merge        | Merge lúc         | Ghi chú             |
| --- | ----------- | -------------- | ------------------ | -------------- | ---------------- | ------------------ | ----------------- | ------------------- |
| #8  | Issue #4    | `game/tap-dot` | Park-Hip           | 2 xanh, 2 đỏ   | FAIL → PASS      | Park-Hip           | 2026-12-03 14:25Z | 2 lượt chấm         |
| #11 | Issue #5    | `game/tap-dot` | Park-Hip           | 1 xanh         | PASS (lần đầu)   | Park-Hip           | 2026-12-03 14:41Z | —                   |
| #12 | Issue #6    | `game/tap-dot` | Park-Hip           | 1 xanh         | PASS (lần đầu)   | Park-Hip           | 2026-12-03 14:54Z | Merge trước VERDICT |
| #14 | Issue #7    | `game/tap-dot` | Park-Hip           | 1 xanh         | PASS (lần đầu)   | Park-Hip           | 2026-12-03 15:42Z | —                   |
| #16 | Issue #15   | `game/tap-dot` | Park-Hip           | 1 xanh         | PASS (lần đầu)   | parkhip-bot        | 2026-12-03 16:15Z | —                   |
| #19 | Issue #17   | `game/tap-dot` | Park-Hip           | 1 xanh, 1 khác | PASS (lần đầu)   | parkhip-bot-junior | 2026-12-04 01:35Z | —                   |
| #20 | Ship → main | `main`         | parkhip-bot-junior | 2 xanh         | —                | Park-Hip           | 2026-12-04 02:07Z | —                   |
| #21 | Sync        | `game/tap-dot` | Park-Hip           | 1 xanh         | —                | Park-Hip           | 2026-12-04 01:58Z | —                   |

### Khoảng đứng im (> 5 phút, ngoài lúc CI đang chạy)

|   # | Từ lúc            | Sự kiện trước                           | Tới lúc           | Sự kiện sau                          |            Thời lượng | Ghi chú          |
| --: | ----------------- | --------------------------------------- | ----------------- | ------------------------------------ | --------------------: | ---------------- |
|   1 | 2026-12-03 13:10Z | Issue #7 mở                             | 2026-12-03 13:29Z | Commit ddc7ca1 (PR #8)               |             19.5 phút | Trong ca         |
|   2 | 2026-12-03 13:30Z | CI failure (issue/4-tap-dot @ ddc7ca1)  | 2026-12-03 13:43Z | Commit 7f4f5e1 (PR #8)               |             12.6 phút | Trong ca         |
|   3 | 2026-12-03 14:02Z | CI failure (issue/4-tap-dot @ 143023a)  | 2026-12-03 14:17Z | Commit 05a653f (PR #8)               |             14.8 phút | Trong ca         |
|   4 | 2026-12-03 14:57Z | Issue #6 đóng                           | 2026-12-03 15:26Z | Commit b63f338 (PR #14)              |             28.7 phút | Trong ca         |
|   5 | 2026-12-03 15:44Z | Issue #15 mở                            | 2026-12-03 15:57Z | Commit 06ffd50 (PR #16)              |             13.4 phút | Trong ca         |
|   6 | 2026-12-03 16:04Z | CI success (issue/15-tap-dot @ 06ffd50) | 2026-12-03 16:12Z | VERDICT PASS PR #16 (parkhip-bot)    |              8.6 phút | Trong ca         |
|   7 | 2026-12-03 16:17Z | Issue #17 mở                            | 2026-12-03 16:55Z | Commit 8715ec5 (PR #19)              |             37.2 phút | Trong ca         |
|   8 | 2026-12-03 16:55Z | Commit 8715ec5 (PR #19)                 | 2026-12-04 00:46Z | Comment #17 (parkhip-bot-junior)     | 7g 51.5p (471.5 phút) | Nghỉ dài (≥ 60p) |
|   9 | 2026-12-04 00:46Z | Comment #17 (parkhip-bot-junior)        | 2026-12-04 01:02Z | Commit fd3ccbb (PR #19)              |             15.5 phút | Trong ca         |
|  10 | 2026-12-04 01:06Z | PR #19 mở                               | 2026-12-04 01:15Z | CI chạy (issue/17-tap-dot @ fd3ccbb) |              9.8 phút | Trong ca         |

## Chi phí

### Theo bot

| Bot      | Mô hình           | Lượt làm |          Input | Cache read |      Output | Chi phí (USD) |    Tỉ lệ |
| -------- | ----------------- | -------: | -------------: | ---------: | ----------: | ------------: | -------: |
| Chief    | claude-opus-5-5   |       23 |      5,080,343 |          0 |      46,592 |         $6.22 |    73.6% |
| Reviewer | claude-sonnet-5-5 |       11 |      2,931,852 |          0 |      24,255 |         $1.83 |    21.6% |
| Builder  | gpt-6-luna        |       12 |     25,300,553 |          0 |     118,328 |         $0.40 |     4.8% |
| **Tổng** |                   |   **46** | **33,312,748** |      **0** | **189,175** |     **$8.45** | **100%** |

### Theo giai đoạn

| Giai đoạn                    | Lượt làm |          Input | Cache read |      Output | Chi phí (USD) |    Tỉ lệ |
| ---------------------------- | -------: | -------------: | ---------: | ----------: | ------------: | -------: |
| Viết mô tả game và chia việc |        3 |        295,597 |          0 |       4,375 |         $0.46 |     5.4% |
| Issue #4                     |       13 |      9,171,288 |          0 |      57,563 |         $2.01 |    23.8% |
| Issue #5                     |        4 |      2,403,341 |          0 |      15,436 |         $0.61 |     7.2% |
| Issue #6                     |        4 |      2,197,512 |          0 |      11,531 |         $0.64 |     7.6% |
| Issue #7                     |        6 |      3,212,481 |          0 |      21,538 |         $0.87 |    10.3% |
| Issue #15                    |        4 |      2,989,477 |          0 |      14,517 |         $0.73 |     8.7% |
| Issue #17                    |       10 |     12,406,452 |          0 |      59,317 |         $2.40 |    28.4% |
| Ship và đưa vào main         |        2 |        636,600 |          0 |       4,898 |         $0.73 |     8.7% |
| **Tổng**                     |   **46** | **33,312,748** |      **0** | **189,175** |     **$8.45** | **100%** |
