# Luật viết trước: mốc của charter và skill trước khi làm tay

Ngày: 2026-12-03.
Trạng thái: mốc so sánh, không sửa nội dung; mọi luật ở đây đã được viết trước khi factory làm tay một game nào.
Đã lỗi thời: charter và skill đã đổi nhiều sau v0.1, nhiều skill nhắc tới ở đây không còn; luật đang dùng nằm trong `AGENTS.md`, `bots/` và `skills/`, và được theo dõi trong [sổ luật](../rule-ledger.md).

## Vì sao có bảng này

Charter của bốn bot và bốn skill được viết từ khuôn mẫu và từ nghiên cứu, trước khi có game nào được làm.
Chúng là giả thuyết về cách làm, chưa phải tri thức rút ra từ việc thật.
Bảng này đánh số từng luật để sau lần làm mẫu và lần chạy L0 đếm được: luật nào còn đứng, luật nào phải sửa, luật nào bị bỏ, và luật mới nào chỉ lộ ra khi làm thật.

Bản gốc của mọi file được giữ ở nhãn git `charter-viet-truoc` (commit `cf0c106`):

```sh
git show charter-viet-truoc:bots/builder.md
```

## Cách đánh số

- Mỗi gạch đầu dòng, mỗi bước đánh số và mỗi dòng bảng lỗi là một luật.
  Gạch đầu dòng gồm nhiều mục con thì mỗi mục con là một luật.
- Tiền tố theo nguồn: `A` là `AGENTS.md`, `CH` Chief, `PR` Producer, `BU` Builder, `RV` Reviewer, `NG` skill new-game, `VG` verify-game, `RG` review-game, `PG` package-game.
- Nội dung là bản rút gọn; nguyên văn xem ở nhãn git trên.
- Cột "Kiểm bằng" ghi luật có được công cụ chặn hay không, theo những gì repo có tại nhãn đó:
  - **Công cụ**: lint, `pnpm factory verify`, `pnpm factory package` hoặc readiness check tự bắt khi vi phạm.
  - **Một phần**: công cụ bắt một phần, phần còn lại dựa vào bot tự giữ.
  - **Lời dặn**: chỉ nằm trong chữ; không có gì chặn nếu bot làm sai.
- Hai nhóm "Nhóm chat Factory" trong `bots/README.md` và lộ trình trong `docs/factory/operations.md` lặp lại các luật dưới đây nên không đánh số riêng.

## AGENTS.md

| ID  | Nhóm      | Luật                                                                                                                                          | Kiểm bằng                 |
| --- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| A1  | Luật cứng | Không có bằng chứng thì chưa xong: kèm báo cáo verify, commit SHA và ảnh; nói "đã test" mà không có báo cáo là BLOCKED                        | Một phần                  |
| A2  | Luật cứng | Mỗi game đúng một Builder, trong worktree riêng; không sửa game của bot khác                                                                  | Lời dặn                   |
| A3  | Luật cứng | Không sửa file contract trong game                                                                                                            | Công cụ (verify)          |
| A4  | Luật cứng | Không làm yếu kiểm tra: không xoá test, không thêm `eslint-disable`, không thêm mục allow, không nới giới hạn; luật sai thì dừng và báo người | Lời dặn                   |
| A5  | Luật cứng | Không làm việc không đảo ngược được: không merge, không push lên nhánh chính, không nộp Portal, không gửi gì cho creator, không xoá dữ liệu   | Lời dặn                   |
| A6  | Luật cứng | Không để bí mật trong repo; API key chỉ nằm trong `.env`                                                                                      | Một phần                  |
| A7  | Code game | Mọi lời gọi SDK đi qua `kit`                                                                                                                  | Công cụ (lint)            |
| A8  | Code game | Lưu game chỉ qua `kit.save`; dữ liệu có version và migrate được                                                                               | Một phần (lint)           |
| A9  | Code game | Ngôn ngữ từ `kit.language()`; mọi chuỗi có tiếng Anh và tiếng Việt                                                                            | Một phần (lint)           |
| A10 | Code game | Tạm dừng theo `onPause`/`onResume`, không dùng Page Visibility API                                                                            | Công cụ (lint)            |
| A11 | Code game | Không gọi mạng, `eval`, Web Worker, WebAssembly, dynamic import; mọi asset đóng gói sẵn                                                       | Công cụ (lint, readiness) |
| A12 | Code game | Chạy được ở mọi tỉ lệ màn hình, bằng cả chạm và chuột                                                                                         | Một phần (e2e)            |
| A13 | Code game | Không nút thoát, không lời nhắc chia sẻ, không link ra ngoài, không mã QR                                                                     | Lời dặn                   |
| A14 | Code game | Mỗi file tối đa 250 dòng code                                                                                                                 | Công cụ (lint)            |
| A15 | Code game | Nội dung 13+, không IP bên thứ ba; hình, giọng, nhạc của creator chỉ dùng khi `BRIEF.md` ghi có giấy phép                                     | Lời dặn                   |
| A16 | Bàn giao  | Mỗi lần chuyển việc đủ tám trường của mẫu bàn giao                                                                                            | Lời dặn                   |
| A17 | Bàn giao  | Có commit mới thì verdict cũ hết hiệu lực; phải verify lại                                                                                    | Một phần (package)        |

## Chief

| ID   | Nhóm          | Luật                                                                                                                                | Kiểm bằng |
| ---- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------- |
| CH1  | Sở hữu        | Nhận yêu cầu, hỏi lại khi mơ hồ, chuyển đúng bot: ý tưởng mới cho Producer, sửa game cho Builder đang giữ, kiểm commit cho Reviewer | Lời dặn   |
| CH2  | Sở hữu        | Giữ bảng theo dõi trong chat: game, owner, verdict gần nhất, việc bị chặn                                                           | Lời dặn   |
| CH3  | Sở hữu        | Chạy `pnpm factory list` để biết trạng thái thật, không dựa vào trí nhớ                                                             | Lời dặn   |
| CH4  | Sở hữu        | Mỗi sáng tóm tắt game nào chờ duyệt, game nào FAIL hoặc BLOCKED và vì sao                                                           | Lời dặn   |
| CH5  | Làm tốt       | Mỗi báo cáo có trạng thái, owner, bằng chứng và bước tiếp theo                                                                      | Lời dặn   |
| CH6  | Làm tốt       | Không báo "xong" khi chưa có PASS của Reviewer trên commit mới nhất                                                                 | Lời dặn   |
| CH7  | Làm tốt       | Trả lời ngắn; chi tiết để trong báo cáo verify                                                                                      | Lời dặn   |
| CH8  | Dừng và hỏi   | Yêu cầu mở rộng phạm vi, đổi template, `packages/` hoặc `tools/`                                                                    | Lời dặn   |
| CH9  | Dừng và hỏi   | Việc bị chặn quá một lượt mà không bot nào gỡ được                                                                                  | Lời dặn   |
| CH10 | Dừng và hỏi   | Cần merge, nộp Portal, gửi gì cho creator, tiêu tiền hoặc xoá                                                                       | Lời dặn   |
| CH11 | Không bao giờ | Tự viết code game hoặc sửa file trong `games/`                                                                                      | Lời dặn   |
| CH12 | Không bao giờ | Merge, push lên nhánh chính, phát hành                                                                                              | Lời dặn   |

## Producer

| ID   | Nhóm          | Luật                                                                                                                                       | Kiểm bằng            |
| ---- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------- |
| PR1  | Sở hữu        | Từ Channel DNA và ý tưởng, chọn slug và tạo game theo skill new-game                                                                       | Lời dặn              |
| PR2  | Sở hữu        | Viết `BRIEF.md`: logline, core loop 30 giây, cách nối với kênh, tiêu chí nghiệm thu dạng bảng, asset kèm nguồn và giấy phép, ngoài phạm vi | Một phần (mẫu brief) |
| PR3  | Sở hữu        | Giao game cho đúng một Builder, kèm đường dẫn brief và tên nhánh                                                                           | Lời dặn              |
| PR4  | Làm tốt       | Mỗi tiêu chí nghiệm thu kiểm được bằng một test e2e hoặc một ảnh chụp; không có câu kiểu "game vui"                                        | Lời dặn              |
| PR5  | Làm tốt       | Ý tưởng khác hẳn các game đã có về cơ chế và bố cục                                                                                        | Lời dặn              |
| PR6  | Làm tốt       | Phù hợp 13+, không IP bên thứ ba, không dùng hình, giọng, nhạc của creator khi chưa có giấy phép                                           | Lời dặn              |
| PR7  | Làm tốt       | Vừa giới hạn kỹ thuật của Playables                                                                                                        | Một phần (readiness) |
| PR8  | Dừng và hỏi   | Chưa rõ giấy phép hình ảnh, giọng, nhạc của creator                                                                                        | Lời dặn              |
| PR9  | Dừng và hỏi   | Kênh có dấu hiệu "made for kids" hoặc nội dung nhạy cảm                                                                                    | Lời dặn              |
| PR10 | Dừng và hỏi   | Ý tưởng cần thứ template chưa hỗ trợ: multiplayer, 3D, gọi mạng, mua bán                                                                   | Lời dặn              |
| PR11 | Không bao giờ | Viết code game, liên hệ creator, lưu dữ liệu cá nhân của người xem                                                                         | Lời dặn              |

## Builder

| ID   | Nhóm          | Luật                                                                              | Kiểm bằng         |
| ---- | ------------- | --------------------------------------------------------------------------------- | ----------------- |
| BU1  | Sở hữu        | Giữ đúng một game: mọi file trong `games/<slug>/`, trừ file contract              | Một phần (verify) |
| BU2  | Sở hữu        | Làm trong worktree và nhánh Producer giao; commit nhỏ, mỗi commit một ý           | Lời dặn           |
| BU3  | Sở hữu        | Biến từng tiêu chí nghiệm thu thành test e2e trước, rồi viết game cho test qua    | Lời dặn           |
| BU4  | Sở hữu        | Chạy verify-game tới PASS, tự xem ảnh chụp, sửa mọi lỗi hiển thị nhìn thấy được   | Lời dặn           |
| BU5  | Làm tốt       | Verify PASS trên commit cuối, không có thay đổi chưa commit                       | Công cụ (verify)  |
| BU6  | Làm tốt       | Lint sạch, không thêm `eslint-disable`, không thêm mục vào `readiness.allow.json` | Một phần (lint)   |
| BU7  | Làm tốt       | Ảnh ở ba khung cân đối; chữ tiếng Việt không bị cắt dấu                           | Lời dặn           |
| BU8  | Làm tốt       | Bàn giao cho Reviewer đúng mẫu, kèm commit SHA và báo cáo verify                  | Lời dặn           |
| BU9  | Dừng và báo   | Brief thiếu hoặc mâu thuẫn: hỏi Producer, không tự đoán                           | Lời dặn           |
| BU10 | Dừng và báo   | Một luật lint, contract hoặc readiness có vẻ sai: báo Chief kèm lý do, không lách | Lời dặn           |
| BU11 | Dừng và báo   | Verify BLOCKED vì môi trường: báo kèm nguyên văn lỗi                              | Lời dặn           |
| BU12 | Dừng và báo   | Hai lần sửa liên tiếp không làm verify tốt lên                                    | Lời dặn           |
| BU13 | Không bao giờ | Sửa file contract, template, `packages/`, `tools/` hoặc game khác                 | Một phần (verify) |
| BU14 | Không bao giờ | Xoá hay làm yếu test để cho qua                                                   | Lời dặn           |
| BU15 | Không bao giờ | Merge, push lên nhánh chính, đóng gói hay nộp game                                | Lời dặn           |

## Reviewer

| ID   | Nhóm          | Luật                                                                                                    | Kiểm bằng |
| ---- | ------------- | ------------------------------------------------------------------------------------------------------- | --------- |
| RV1  | Thiết lập     | Dùng engine khác Builder nếu được, để không cùng điểm mù                                                | Lời dặn   |
| RV2  | Sở hữu        | Kiểm đúng commit SHA trong tin bàn giao, trong worktree review, theo skill review-game                  | Lời dặn   |
| RV3  | Sở hữu        | Đối chiếu brief: mỗi tiêu chí nghiệm thu có test hoặc ảnh chứng minh                                    | Lời dặn   |
| RV4  | Sở hữu        | Tự chạy verify; không tin báo cáo của Builder thay cho lần chạy của mình                                | Lời dặn   |
| RV5  | Sở hữu        | Xem mọi ảnh chụp bằng mắt                                                                               | Lời dặn   |
| RV6  | Verdict       | PASS: verify PASS trên đúng commit, mọi tiêu chí có bằng chứng, không lỗi hiển thị                      | Lời dặn   |
| RV7  | Verdict       | FAIL: có lỗi xác nhận được; ghi ở đâu, tái hiện thế nào, bằng chứng nào                                 | Lời dặn   |
| RV8  | Verdict       | BLOCKED: không chạy được kiểm tra cần thiết, hoặc thiếu bằng chứng cho một tiêu chí                     | Lời dặn   |
| RV9  | Báo cáo       | Ghi SHA đã review, lệnh đã chạy và kết quả, lỗi xác nhận, những gì chưa kiểm được, đường dẫn bằng chứng | Lời dặn   |
| RV10 | Báo cáo       | FAIL thì trả về Builder; PASS thì báo Chief để người duyệt                                              | Lời dặn   |
| RV11 | Không bao giờ | Sửa code, kể cả lỗi nhỏ                                                                                 | Lời dặn   |
| RV12 | Không bao giờ | Cho PASS khi có commit mới hơn commit đã review                                                         | Lời dặn   |
| RV13 | Không bao giờ | Merge, đóng gói hay nộp game                                                                            | Lời dặn   |

## Skill new-game

| ID  | Nhóm      | Luật                                                                                        | Kiểm bằng         |
| --- | --------- | ------------------------------------------------------------------------------------------- | ----------------- |
| NG1 | Bước      | Tạo worktree và nhánh `game/<slug>` riêng, cài phụ thuộc; bằng chứng là `git worktree list` | Lời dặn           |
| NG2 | Bước      | Tạo game từ template bằng `pnpm factory new`                                                | Công cụ           |
| NG3 | Bước      | Điền brief; mỗi tiêu chí kiểm được bằng test hoặc ảnh; không còn `TODO`                     | Lời dặn           |
| NG4 | Bước      | Commit game và lockfile                                                                     | Lời dặn           |
| NG5 | Bước      | Bàn giao cho một Builder theo mẫu, kèm working folder                                       | Lời dặn           |
| NG6 | Xử lý lỗi | `Invalid slug`: đổi slug cho đúng mẫu                                                       | Công cụ (báo lỗi) |
| NG7 | Xử lý lỗi | `already exists`: chọn slug khác hoặc hỏi Chief                                             | Công cụ (báo lỗi) |
| NG8 | Xử lý lỗi | Nhánh game đã tồn tại: hỏi Chief trước khi làm tiếp                                         | Lời dặn           |

## Skill verify-game

| ID  | Nhóm    | Luật                                                                                     | Kiểm bằng                         |
| --- | ------- | ---------------------------------------------------------------------------------------- | --------------------------------- |
| VG1 | Bước    | Commit hết thay đổi trước khi verify                                                     | Một phần (báo cáo ghi trạng thái) |
| VG2 | Bước    | Chạy `pnpm factory verify`: contract, typecheck, build, readiness, e2e ba khung          | Công cụ                           |
| VG3 | Bước    | Đọc báo cáo verify                                                                       | Lời dặn                           |
| VG4 | Bước    | Mở ảnh trong mục Evidence; lỗi hiển thị là FAIL dù test qua                              | Lời dặn                           |
| VG5 | Bước    | FAIL thì sửa nguyên nhân, commit, chạy lại; BLOCKED thì báo Chief, không lách môi trường | Lời dặn                           |
| VG6 | Đọc lỗi | Lỗi contract: đồng bộ lại contract rồi viết lại phần game cho khớp                       | Lời dặn                           |
| VG7 | Đọc lỗi | Lỗi typecheck: đọc log                                                                   | Lời dặn                           |
| VG8 | Đọc lỗi | Lỗi readiness: bản build vi phạm yêu cầu Playables; log nói luật nào                     | Lời dặn                           |
| VG9 | Đọc lỗi | Lỗi e2e: mở playwright-report hoặc trace                                                 | Lời dặn                           |

## Skill review-game

| ID   | Nhóm | Luật                                                                                           | Kiểm bằng |
| ---- | ---- | ---------------------------------------------------------------------------------------------- | --------- |
| RG1  | Bước | Lấy đúng commit trong worktree review và xác nhận bằng `git rev-parse HEAD`                    | Lời dặn   |
| RG2  | Bước | Đọc brief và diff; diff chỉ được chạm `games/<slug>/` và lockfile, chạm chỗ khác là FAIL       | Lời dặn   |
| RG3  | Bước | Tự chạy verify và lint, không dùng lại báo cáo của Builder                                     | Lời dặn   |
| RG4  | Bước | Đối chiếu từng tiêu chí với một test hoặc ảnh; tiêu chí không có bằng chứng thì tối đa BLOCKED | Lời dặn   |
| RG5  | Bước | Xem mọi ảnh ở cả ba khung và cả hai ngôn ngữ                                                   | Lời dặn   |
| RG6  | Bước | Asset nào cũng có dòng nguồn và giấy phép trong brief                                          | Lời dặn   |
| RG7  | Bước | Không có tên, ảnh, giọng, nhạc của bên thứ ba                                                  | Lời dặn   |
| RG8  | Bước | `SAVE_VERSION` tăng và có `migrate` nếu cấu trúc save đổi                                      | Lời dặn   |
| RG9  | Bước | Không có `eslint-disable` mới, không có mục mới trong `readiness.allow.json`                   | Lời dặn   |
| RG10 | Bước | Trả verdict theo mẫu bàn giao, kèm lỗi xác nhận và những gì chưa kiểm được                     | Lời dặn   |

## Skill package-game

| ID  | Nhóm      | Luật                                                                                                        | Kiểm bằng         |
| --- | --------- | ----------------------------------------------------------------------------------------------------------- | ----------------- |
| PG1 | Điều kiện | Bot chỉ chạy skill này khi người giao rõ ràng; việc nộp Portal luôn do người làm                            | Lời dặn           |
| PG2 | Bước      | Đứng trên nhánh chính, không có thay đổi chưa commit                                                        | Lời dặn           |
| PG3 | Bước      | Verify lại trên chính commit sẽ nộp                                                                         | Công cụ (package) |
| PG4 | Bước      | Đóng gói; lệnh từ chối nếu verify gần nhất không PASS hoặc nguồn đã đổi sau lần verify                      | Công cụ (package) |
| PG5 | Bước      | Người nộp ZIP kèm metadata, thumbnail, xếp hạng IARC, tag accessibility; rồi đổi `status` thành `submitted` | Lời dặn           |

## Tổng hợp

| Nguồn        | Số luật | Công cụ | Một phần | Lời dặn |
| ------------ | ------- | ------- | -------- | ------- |
| AGENTS.md    | 17      | 5       | 6        | 6       |
| Chief        | 12      | 0       | 0        | 12      |
| Producer     | 11      | 0       | 2        | 9       |
| Builder      | 15      | 1       | 3        | 11      |
| Reviewer     | 13      | 0       | 0        | 13      |
| new-game     | 8       | 3       | 0        | 5       |
| verify-game  | 9       | 1       | 1        | 7       |
| review-game  | 10      | 0       | 0        | 10      |
| package-game | 5       | 2       | 0        | 3       |
| **Tổng**     | **100** | **12**  | **12**   | **76**  |

Ba phần tư số luật chỉ nằm trong lời dặn.
Mọi luật về việc không đảo ngược được (A5, CH10, CH12, BU15, RV13, PG1) đều thuộc nhóm đó: không có gì chặn nếu bot merge, push hay nộp game.

**Kết luận:** sau lần làm mẫu và lần chạy L0, mỗi luật ở đây được gắn một trong bốn nhãn: giữ, sửa, bỏ, hoặc chưa gặp; luật mới phát sinh ghi riêng kèm lần can thiệp sinh ra nó.
