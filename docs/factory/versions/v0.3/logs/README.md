# Log lần chạy Diều Giấy

Thu thập ngày 09/12/2026 cho game `paper-kite`, phục vụ vòng đo factory v0.3 và issue [#69](https://github.com/Park-Hip/fanplay-studio/issues/69).
Đây là snapshot trước khi đưa game vào `main`: [PR #98](https://github.com/Park-Hip/fanplay-studio/pull/98) còn mở lúc thu thập.

| Mục                      | Giá trị                                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------- |
| Thời điểm chụp MausBot   | 09/12/2026 01:20:01 UTC, tức 08:20:01 giờ Việt Nam                                                |
| Thời điểm chụp GitHub    | 09/12/2026 01:20:24 UTC                                                                           |
| Khoảng chat              | 08/12/2026 06:51:26 đến 13:54:15 UTC, tức 13:51:26 đến 20:54:15 giờ Việt Nam                      |
| Múi giờ trong `chat.md`  | UTC, toàn bộ tin thuộc ngày 08/12/2026                                                            |
| Thread MausBot           | `1e994310-506a-42ce-a76d-98dd81b98f0e`, `[paper-kite] Diều Giấy`                                  |
| Commit công cụ xuất      | `87043d510f3fc8ac7c0ab921c83ca2118c40ba96`                                                        |
| Commit game              | `9862d261e9d49c18ea3f7c2b99ec0af6ce30bab7`                                                        |
| Bằng chứng CI của game   | [`check` xanh trên đúng SHA](https://github.com/Park-Hip/fanplay-studio/actions/runs/48075205774) |
| Bot và model trong usage | Chief: `claude-sonnet-5-5`; Builder: `deepseek/deepseek-v4.1-flash`; Reviewer: `gpt-6.1-terra`    |

## Các file đã lưu

| File                                            | Nội dung                                                                                            |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| [chat.md](chat.md)                              | 24 tin vai trò `user`, 331 tin bot, 680 hoạt động công cụ; tổng 1.035 mục, gồm 15 hoạt động báo lỗi |
| [usage.jsonl](usage.jsonl)                      | 25 bản ghi usage: Chief 4, Builder 10, Reviewer 11                                                  |
| [spans.jsonl](spans.jsonl)                      | 1.244 bản ghi thời gian và hoạt động theo thread                                                    |
| [github.json](github.json)                      | Snapshot 4 issue, 5 PR, comment, review, commit và các lượt CI do công cụ báo cáo truy vấn          |
| [export-metadata.json](export-metadata.json)    | Thời điểm chụp, số bản ghi nguồn, kết quả xuất và SHA-256 của ba file MausBot                       |
| [export-source.py](export-source.py)            | Script đọc nguồn và chuẩn hóa trường trước khi gọi lệnh xuất có sẵn                                 |
| [incidents.md](incidents.md)                    | Chỉ mục sự cố có bằng chứng, chưa phải nhật ký can thiệp đầy đủ                                     |
| [report-paper-kite.md](../report-paper-kite.md) | Báo cáo tự sinh từ snapshot GitHub và `usage.jsonl`                                                 |

Kết quả kiểm tra số bản ghi, SHA-256, bộ lọc che dữ liệu và khả năng tái tạo báo cáo được lưu trong [validation.json](validation.json).

## Nguồn và cách xuất

Nguồn nằm trong thư mục dữ liệu `~/.openmausbot/` của tài khoản chạy MausBot trên VPS.
Script đọc bảng `messages` qua kết nối SQLite chỉ đọc, có hỗ trợ dữ liệu trong WAL, và lọc đúng `thread_id`.
Usage và span lấy từ `usage/*.jsonl` và `usage/spans/*.jsonl`, lọc đúng `threadId` trước khi đưa vào thư mục tạm riêng.

Cấu trúc bảng thực tế gồm `at`, `role`, `kind`, `text`, `json`.
Lệnh xuất trực tiếp không đọc tên trong `json.from.name` và không giải mã `json.tool`, nên hoạt động bị trống và tin bot mang nhãn `Người`.
Script chuẩn hóa tên bot, lệnh và lỗi sang JSONL rồi truyền qua `--chat`; không sửa dữ liệu gốc hay mã công cụ factory.

Chạy trên VPS, với các biến đường dẫn do người vận hành đặt:

```sh
python3 export-source.py \
  --repo "$FACTORY_REPO" \
  --data "$MAUSBOT_DATA_DIR" \
  --out "$EXPORT_DIR" \
  --thread 1e994310-506a-42ce-a76d-98dd81b98f0e
```

`EXPORT_DIR` phải là thư mục chưa tồn tại để tránh ghi đè snapshot cũ.
Script gọi `node tools/factory/src/cli.ts export-log paper-kite --thread ... --mausbot-dir ... --chat ... --out-dir ... --json`, tương đương `pnpm factory export-log`.

Snapshot GitHub sinh bằng `loadGameGitHubData("paper-kite")` trong `report-github.ts`.
Báo cáo sinh bằng `buildReportFromData(snapshot, usage, "docs/factory/versions/v0.3/logs/usage.jsonl")`, dùng cùng hàm tính toán của `pnpm factory report`.
Cả snapshot và báo cáo đi qua `redactJsonValue` hoặc `redactLogText`, rồi `assertNoRedactionLeaks` trước khi ghi file.

Các biến đổi khi xuất:

- Bỏ 24 tin `digest` vì chúng lặp nội dung trả lời.
- Giữ thứ tự `at, id`, giờ UTC và nội dung tin nhắn; tên của người gửi đổi thành `Người`.
- Hoạt động giữ lệnh tối đa 240 ký tự và dòng lỗi đầu tiên tối đa 160 ký tự; bỏ output còn lại.
- Usage bổ sung `role` từ tên bot và bỏ `section`; span rút `detail` còn tối đa 240 ký tự theo công cụ hiện có.
- Che IP, email, token có định dạng được nhận diện và đường dẫn máy bằng bộ lọc của factory; ba file MausBot ghi nhận 1.342 phép thay thế.
- Không sửa tay hoặc chạy formatter lên file log và báo cáo tự sinh.

## Giới hạn cần giữ khi phân tích

24 tin có vai trò `user` gồm hai tin đặt hàng/duyệt BRIEF và 22 tin mang nội dung điều phối `Action:`.
Không được tính 24 tin này thành 24 lần người can thiệp; vai trò lưu trong cơ sở dữ liệu không chứng minh ai trực tiếp gửi từng tin điều phối.

Cả 10 bản ghi Builder thiếu `costUsd`.
Báo cáo quy đổi chúng theo nguồn giá `estimated`; tổng USD gồm cả `reported` và `estimated`, không phải toàn bộ chi phí đã xác nhận.

PR #98 chưa merge, nên thời gian kết thúc trong báo cáo là mốc quan sát hiện có, chưa phải thời gian hoàn tất đưa game vào `main`.
Bảng verdict của báo cáo giữ `CHANGES_REQUESTED` ở ba PR từng bị yêu cầu sửa; xem `reviews` trong `github.json` để biết các lần `APPROVED` sau đó.

Chưa có số phút người can thiệp, kết quả playtest thủ công theo checklist hoặc hạn mức gói trước/sau trong gói dữ liệu này.
Chưa chốt KPI hay kết luận vòng đo v0.3 từ snapshot này.
