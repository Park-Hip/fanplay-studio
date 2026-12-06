# Log lần chạy Tap Dot

> Log · v0.1 · xuất ngày 05/12/2026 từ MausBot trên máy cá nhân của người vận hành

| Mục                      | Giá trị                                                                                             |
| ------------------------ | --------------------------------------------------------------------------------------------------- |
| Khoảng thời gian         | 03/12/2026 20:06:30 → 04/12/2026 09:08:13, giờ Việt Nam                                             |
| Thread MausBot           | `c359d0b9-f2eb-466a-9d10-982c756e5e2b`, group "Factory"                                             |
| Bot                      | `Tí` = Chief (Claude Opus 5.5) · `Tèo` = Builder (GPT-6-Luna) · `Ti` = Reviewer (Claude Sonnet 5.5) |
| Phiên bản MausBot        | Không ghi lại                                                                                       |
| Hạn mức gói sau khi chạy | Không ghi lại; case study ước lượng Builder khoảng 2% hạn mức tuần                                  |

## Các file

| File                         | Nội dung                                                                        | Số dòng dữ liệu                                  |
| ---------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------ |
| [chat.md](chat.md)           | Tin nhắn của người và bot, cùng hoạt động công cụ của bot theo thứ tự thời gian | 16 tin của người, 124 tin của bot, 371 hoạt động |
| [usage.jsonl](usage.jsonl)   | Một dòng mỗi lượt bot: model, token, chi phí, thời gian                         | 46 lượt, tổng 8,45 USD                           |
| [spans.jsonl](spans.jsonl)   | Thời gian từng bước và từng lệnh trong mỗi lượt                                 | 399 bước, 357 lệnh                               |
| [incidents.md](incidents.md) | Danh sách sự cố, dựng lại sau khi chạy                                          | 16 sự cố                                         |

## Nguồn và cách xuất

| File          | Nguồn trong thư mục dữ liệu MausBot (`~/.openmausbot/`) | Lọc                      |
| ------------- | ------------------------------------------------------- | ------------------------ |
| `chat.md`     | Bảng `messages` trong `messages.db`                     | `thread_id` của lần chạy |
| `usage.jsonl` | `usage/<tháng>.jsonl`                                   | `threadId` của lần chạy  |
| `spans.jsonl` | `usage/spans/<ngày>.jsonl`                              | `threadId` của lần chạy  |

Biến đổi khi xuất:

- `chat.md` chỉ giữ giờ, người gửi và nội dung chữ.
  Hoạt động công cụ giữ lệnh (tối đa 240 ký tự) và dòng lỗi đầu tiên nếu lệnh lỗi; bỏ toàn bộ output.
  Bỏ 46 tin `digest` vì lặp lại nội dung tin trả lời; tệp đính kèm (21) chỉ ghi số lượng.
- `usage.jsonl` thêm trường `role` (Chief, Builder, Reviewer) để `pnpm factory report` nhận ra bot, và bỏ trường `section`.
- Che trong cả ba file: đường dẫn worktree thành `<worktree:chief|builder|review>`, thư mục người dùng thành `<home>`, tên người vận hành thành `<operator>`, email thành `<email>`, token GitHub hay API thành `<token>`.
  Lần xuất này che 238 chỗ, tất cả là đường dẫn; không có email hay token.
- Đã quét lại sau khi xuất: không còn tên người dùng máy, email, token, mật khẩu hay địa chỉ IP.

Script xuất hiện chưa nằm trong repo.
Đề xuất đưa vào `pnpm factory export-log <slug>` để v0.2 và các bản sau xuất cùng một cách.
