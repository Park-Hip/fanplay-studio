# BRIEF: Rót nước đúng vạch

Ý tưởng: #139. Tên tiếng Anh: Pour to the Line.

## Người vận hành yêu cầu

- Game giải đố rót nước.
- Có vài ly với dung tích khác nhau, một số ly đang có nước.
- Người chơi chạm một ly để chọn, rồi chạm ly khác để rót sang cho tới khi ly nguồn cạn hoặc ly đích đầy.
- Mục tiêu mỗi màn: làm cho một ly chứa đúng lượng nước được yêu cầu.
- Màn sau nhiều ly hơn hoặc lượng khó hơn.
- Có đếm số lần rót và nút chơi lại.

## Mặc định Planner chọn

| Quyết định              | Chọn                                                                                                                                                                                                                    | Lý do                                                                                                          |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Ý tưởng một câu         | Chạm hai ly để rót nước qua lại cho tới khi một ly chứa đúng số lít đề bài                                                                                                                                              | Ý tưởng đã cho động từ và mục tiêu; chỉ gói lại thành một câu                                                  |
| Vòng lặp chính          | Nhìn mức nước, chạm ly nguồn, chạm ly đích, thấy nước chảy và số mới, lặp lại                                                                                                                                           | Một động từ chính (rót) lặp vài giây một lần theo mặc định đề xuất                                             |
| Mục tiêu trong lượt     | Dòng HUD "Rót đúng N lít vào một ly" và vạch đứt nét ở mức N trên mỗi ly đủ cao                                                                                                                                         | Mục tiêu nhìn thấy được, không cần đọc đoạn dài                                                                |
| Điều khiển chính        | Chạm hoặc click: lần một chọn ly nguồn, lần hai chọn ly đích                                                                                                                                                            | Một thao tác chính, chạm và chuột như nhau                                                                     |
| Cách dạy lần đầu        | Màn 1 chỉ cần một lần rót; dòng gợi ý "Chạm một ly để chọn, rồi chạm ly khác để rót" hiện suốt màn 1                                                                                                                    | Dạy bằng làm thử một bước, màn đầu gần như không thua                                                          |
| Điều kiện thua          | Không có thua; người chơi bấm "Chơi lại màn" khi bí                                                                                                                                                                     | Game giải đố theo lượt, bế tắc tự nhiên được gỡ bằng chơi lại một chạm; đặt giới hạn lượt sẽ làm màn 3 quá gắt |
| Điều kiện thắng         | Bất kỳ ly nào chứa đúng N lít ngay sau một lần rót thì qua màn; qua màn 3 là thắng chung cuộc                                                                                                                           | Ý tưởng có đích rõ nên dùng qua màn                                                                            |
| Lý do chơi lại          | Kỷ lục số lần rót ít nhất của từng màn được lưu; nút chơi lại một chạm                                                                                                                                                  | Mặc định đề xuất là điểm cao lưu lại cộng nút chơi lại                                                         |
| Độ khó lúc đầu          | Màn 1 hai ly, một lần rót là xong                                                                                                                                                                                       | Vài giây đầu chỉ có một việc cần làm                                                                           |
| Cách tăng độ khó        | Mỗi màn tăng một núm: số lần rót cần thiết (1, 2, 6); màn 2 và 3 có ba ly                                                                                                                                               | Ý tưởng nói màn sau nhiều ly hơn hoặc lượng khó hơn                                                            |
| Phản hồi thao tác       | Ly được chọn nhấc lên và viền sáng; rót thành công thì mực nước đổi ngay và số trên ly cập nhật; rót không được (nguồn rỗng hoặc đích đầy) thì ly đích lắc nhẹ và không tính lần rót; qua màn thì ly đạt đích nháy xanh | Hiệu ứng tối thiểu, không che thông tin                                                                        |
| Điểm và tiến trình ngắn | Số lần rót của màn hiện tại, kỷ lục từng màn, số màn đã qua                                                                                                                                                             | Điểm một lượt, điểm tốt nhất và ba màn                                                                         |
| Độ dài lượt và phiên    | Cả 3 màn khoảng 40 đến 110 giây                                                                                                                                                                                         | Nằm trong 30 đến 120 giây                                                                                      |
| Phạm vi cắt bỏ          | Xem mục cuối                                                                                                                                                                                                            | Danh sách cắt ghi ngay trong BRIEF                                                                             |
| Đối tượng người chơi    | Người chơi phổ thông 13+, quen câu đố rót nước kiểu cổ điển                                                                                                                                                             | Chỉ một cơ chế, không cần kỹ năng nền                                                                          |
| Đọc hình và âm          | Nước màu xanh dương, vạch đích màu vàng đứt nét, ly đạt đích nháy xanh lá; không có âm thanh                                                                                                                            | Phân biệt bằng màu và hình; phạm vi cấm âm thanh ngoài, bỏ âm cho gọn                                          |

## Vòng lặp chính

Người chơi nhìn các ly, mỗi ly ghi rõ "lượng/dung tích" (ví dụ "3/5"), và đọc mục tiêu ở HUD.
Người chơi chạm một ly có nước để chọn nó làm ly nguồn, ly nhấc lên và viền sáng.
Người chơi chạm một ly khác: nước chảy sang cho tới khi ly nguồn cạn hoặc ly đích đầy, số lần rót tăng 1.
Nếu sau lần rót có ly chứa đúng số lít mục tiêu thì qua màn, hiện bảng qua màn với số lần rót và kỷ lục.
Bấm "Màn tiếp" để sang màn sau. Cả ba màn mất khoảng 40 đến 110 giây.

## Luật chơi

- Mỗi ly có dung tích nguyên `cap` và lượng nước nguyên `amount` với `0 <= amount <= cap`. Ly đánh số 0, 1, 2 từ trái sang phải.
- Trạng thái chỉ đổi khi người chơi chạm; không có đồng hồ, không có vật tự chạy. Hoạt ảnh nước chảy (nếu có) ngắn hơn 300 ms, trạng thái logic đổi ngay lúc chạm.
- Chọn: khi chưa chọn ly nào, chạm một ly có `amount > 0` thì ly đó thành ly nguồn. Chạm ly rỗng khi chưa chọn thì không có gì xảy ra.
- Bỏ chọn: chạm lại chính ly nguồn thì bỏ chọn, không tính lần rót.
- Rót: khi đã có ly nguồn, chạm ly khác (ly đích). Lượng rót `x = min(nguồn.amount, đích.cap - đích.amount)`. Nếu `x > 0`: nguồn giảm `x`, đích tăng `x`, số lần rót `pours` tăng 1. Nếu `x = 0` (đích đầy): không đổi gì, không tính lần rót, ly đích lắc nhẹ. Sau lần chạm thứ hai luôn bỏ chọn.
- Thắng màn: ngay sau một lần rót có `x > 0`, nếu có ly nào `amount` bằng đúng `target` thì qua màn (phase `cleared`). Trạng thái đầu của mọi màn không có ly nào bằng `target`.
- Thua: không có. Nút "Chơi lại màn" luôn hiện trong lúc chơi, một chạm đưa màn về trạng thái đầu, `pours = 0`, bỏ chọn, kỷ lục không đổi.
- Kỷ lục: khi qua màn, nếu `bestPours` của màn đó bằng 0 (chưa qua) hoặc lớn hơn `pours` thì ghi `pours` mới.
- Sau màn 3: hiện màn thắng chung cuộc với nút "Chơi lại từ đầu", một chạm vào màn 1.
- Màn chính (menu): tên game, "Đã qua: k/3", nút "Chơi". Nút "Chơi" vào màn đầu tiên chưa qua; nếu đã qua cả 3 thì vào màn 1.
- Lưu qua `kit` trong `src/kit.ts` (không dùng `localStorage` hay API lưu trữ trình duyệt): `levelsCleared` (0 đến 3, số màn cao nhất đã qua) và `bestPours` cho từng màn (0 nghĩa là chưa qua). Chỉ lưu khi qua màn. Đây là cấu trúc `SaveData` đầu tiên của game, `SAVE_VERSION = 1`.
- Tạm dừng theo `onPause` và `onResume` của `kit`: khi tạm dừng bỏ qua mọi lần chạm.
- `DebugState.game` gồm: `phase` (`menu`, `playing`, `cleared`, `won`), `level` (1 đến 3), `pours`, `target`, `amounts` (chuỗi như `"3,5,0"`), `caps` (chuỗi như `"8,5,3"`), `selected` (chỉ số ly hoặc -1), `levelsCleared`, `bestPours1`, `bestPours2`, `bestPours3`, `bestScore` (bằng `levelsCleared`), và tâm từng ly tính bằng CSS pixel để test chạm. Chỉ để đọc, không dùng điều khiển game.
- Cho phép `e2eNumber("startLevel", n)` để test vào thẳng màn `n`.

## Màn chơi

Dữ liệu màn nằm trong `src/data/levels.ts`. Mỗi màn có `caps`, `amounts` (trạng thái đầu), `target` và `solution`.
`solution` là mảng cặp `[nguồn, đích]` theo chỉ số ly; mỗi cặp ứng với hai lần chạm: chạm ly nguồn rồi chạm ly đích.

### Màn 1: hai ly, mục tiêu 2 lít

- `caps = [5, 3]`, `amounts = [5, 0]`, `target = 2`.
- Điều kiện qua: một ly chứa đúng 2.
- `solution = [[0, 1]]` (1 lần rót).
- Kiểm từng bước: đầu (5, 0). Rót 0 sang 1: x = min(5, 3 - 0) = 3, thành (2, 3). Ly 0 bằng 2, qua màn.

### Màn 2: ba ly, mục tiêu 3 lít

- `caps = [6, 4, 1]`, `amounts = [6, 0, 0]`, `target = 3`.
- Điều kiện qua: một ly chứa đúng 3.
- `solution = [[0, 1], [1, 2]]` (2 lần rót).
- Kiểm từng bước: đầu (6, 0, 0), không ly nào bằng 3. Rót 0 sang 1: x = min(6, 4) = 4, thành (2, 4, 0), chưa có 3. Rót 1 sang 2: x = min(4, 1) = 1, thành (2, 3, 1). Ly 1 bằng 3, qua màn.

### Màn 3: ba ly 8, 5, 3, mục tiêu 4 lít

- `caps = [8, 5, 3]`, `amounts = [8, 0, 0]`, `target = 4`.
- Điều kiện qua: một ly chứa đúng 4.
- `solution = [[0, 1], [1, 2], [2, 0], [1, 2], [0, 1], [1, 2]]` (6 lần rót).
- Kiểm từng bước:
  1. Đầu (8, 0, 0). Rót 0 sang 1: x = min(8, 5) = 5, thành (3, 5, 0).
  2. Rót 1 sang 2: x = min(5, 3) = 3, thành (3, 2, 3).
  3. Rót 2 sang 0: x = min(3, 8 - 3) = 3, thành (6, 2, 0).
  4. Rót 1 sang 2: x = min(2, 3) = 2, thành (6, 0, 2).
  5. Rót 0 sang 1: x = min(6, 5) = 5, thành (1, 5, 2).
  6. Rót 1 sang 2: x = min(5, 3 - 2) = 1, thành (1, 4, 3). Ly 1 bằng 4, qua màn.
- Không trạng thái trung gian nào ở bước 1 đến 5 có ly bằng 4, nên game không qua màn sớm.

## Bố cục ba khung

Mọi kích thước tính theo `width` và `height` hiện tại, không dùng pixel cố định. Vùng trên cùng khoảng 18% cạnh ngắn dành cho HUD, không đặt ly ở đó.
Chiều cao ly tỉ lệ với `cap` so với `cap` lớn nhất của màn; mọi ly đứng chung một đường đáy.
Vùng chạm mỗi ly là cả cột dọc chứa ly (từ dưới HUD tới trên nút), rộng tối thiểu 44 px CSS và cao tối thiểu 44 px CSS kể cả ly thấp nhất.

| Phần tử                              | phone-portrait                                                                             | desktop-landscape                                                                                 | square                                                                                     |
| ------------------------------------ | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| HUD (màn, mục tiêu, lần rót, kỷ lục) | Dải trên cùng, 2 dòng căn giữa, cao khoảng 18% chiều cao                                   | Dải trên cùng, 1 dòng căn giữa, cao khoảng 14% chiều cao                                          | Dải trên cùng, 2 dòng căn giữa, cao khoảng 16% chiều cao                                   |
| Dòng gợi ý (màn 1)                   | Ngay dưới HUD, cỡ chữ nhỏ hơn HUD, tự xuống dòng trong 90% chiều rộng                      | Ngay dưới HUD, một dòng                                                                           | Ngay dưới HUD, tự xuống dòng trong 90% chiều rộng                                          |
| Vùng ly                              | Giữa màn, rộng 90% chiều rộng, cao khoảng 50% chiều cao; mỗi ly rộng khoảng 24% chiều rộng | Giữa màn, rộng khoảng 60% chiều rộng, cao khoảng 60% chiều cao; mỗi ly rộng khoảng 12% chiều rộng | Giữa màn, rộng 80% chiều rộng, cao khoảng 55% chiều cao; mỗi ly rộng khoảng 20% chiều rộng |
| Số "lượng/dung tích"                 | Dưới đáy mỗi ly, căn giữa ly                                                               | Dưới đáy mỗi ly                                                                                   | Dưới đáy mỗi ly                                                                            |
| Nút "Chơi lại màn"                   | Đáy màn, căn giữa, rộng khoảng 60% chiều rộng, cao tối thiểu 48 px CSS                     | Góc dưới phải, cao tối thiểu 48 px CSS                                                            | Đáy màn, căn giữa, cao tối thiểu 48 px CSS                                                 |
| Bảng qua màn, thắng chung cuộc, menu | Khung giữa màn rộng 85% chiều rộng, nút cao tối thiểu 48 px CSS                            | Khung giữa màn rộng khoảng 45% chiều rộng                                                         | Khung giữa màn rộng khoảng 70% chiều rộng                                                  |

## Hình và màu

Tất cả vẽ bằng code (hình khối, màu, chữ), không ảnh, không âm thanh, không font ngoài.

- Nền: xanh đêm `#1b2540`.
- Ly: hình chữ nhật bo góc dưới, viền trắng ngà `#e8eef7` dày khoảng 3% bề rộng ly, lòng ly trong suốt mờ `#2c3a5c`.
- Nước: xanh dương `#3fa7f5`, chiếm phần dưới ly theo tỉ lệ `amount / cap`, mặt nước có dải sáng mảnh `#9ad4ff`.
- Vạch đích: đường đứt nét vàng `#ffd34d` vẽ ngang mỗi ly có `cap >= target`, ở mức `target / cap`.
- Ly được chọn: nhấc lên khoảng 6% chiều cao ly và viền chuyển vàng `#ffd34d`.
- Rót không được: ly đích lắc ngang ngắn dưới 300 ms, không đổi số.
- Qua màn: ly đạt đích nháy viền xanh lá `#5ad17a`, bảng qua màn hiện lên.
- Chữ: trắng `#ffffff` trên nền tối, font hệ thống sans-serif; số lần rót màu vàng `#ffd34d`.
- Nút: nền cam `#ff8a3d`, chữ trắng đậm, bo góc.

## Chữ hiển thị

Chuỗi có `{n}`, `{a}`, `{c}`, `{k}` là chỗ điền số.

| Khóa         | en                                               | vi                                           |
| ------------ | ------------------------------------------------ | -------------------------------------------- |
| title        | Pour to the Line                                 | Rót nước đúng vạch                           |
| play         | Play                                             | Chơi                                         |
| progress     | Cleared: {k}/3                                   | Đã qua: {k}/3                                |
| level        | Level {n}                                        | Màn {n}                                      |
| goal         | Get exactly {n} L in one glass                   | Rót đúng {n} lít vào một ly                  |
| pours        | Pours: {n}                                       | Lần rót: {n}                                 |
| best         | Best: {n}                                        | Kỷ lục: {n}                                  |
| bestNone     | Best: none                                       | Kỷ lục: chưa có                              |
| hint         | Tap a glass to pick it, then tap another to pour | Chạm một ly để chọn, rồi chạm ly khác để rót |
| amount       | {a}/{c}                                          | {a}/{c}                                      |
| restart      | Restart level                                    | Chơi lại màn                                 |
| cleared      | Level clear!                                     | Qua màn!                                     |
| clearedPours | Done in {n} pours                                | Xong sau {n} lần rót                         |
| next         | Next level                                       | Màn tiếp                                     |
| won          | You cleared all 3 levels!                        | Bạn đã qua cả 3 màn!                         |
| playAgain    | Play again                                       | Chơi lại từ đầu                              |

## Tiêu chí nghiệm thu

| ID   | Hành động                                                             | Kết quả mong đợi                                                                                                                                                         | Kiểm bằng |
| ---- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- |
| AC1  | Mở game                                                               | `phase = "menu"`, thấy tên game, "Đã qua: k/3" và nút Chơi; chữ theo ngôn ngữ của `kit`                                                                                  | test      |
| AC2  | Vào màn 1, chạm ly 1 (rỗng)                                           | Không chọn ly nào, `selected = -1`, `pours = 0`                                                                                                                          | test      |
| AC3  | Ở màn 1, chạm ly 0 rồi chạm lại ly 0                                  | Lần đầu `selected = 0`, lần sau `selected = -1`; `amounts` và `pours` không đổi                                                                                          | test      |
| AC4  | Ở màn 3, rót ly 0 sang ly 1; chạm ly 2 (rỗng); rồi rót ly 1 sang ly 2 | Sau lần một `amounts = "3,5,0"`, `pours = 1`; chạm ly 2 rỗng không chọn; sau lần rót sau `amounts = "3,2,3"`, `pours = 2`                                                | test      |
| AC5  | Màn 3 ở trạng thái `"3,5,0"`, chọn ly 0 rồi chạm ly 1 (đầy)           | `amounts` không đổi, `pours` vẫn 1, `selected = -1`                                                                                                                      | test      |
| AC6  | Phát lại `solution` của màn 1, 2, 3 bằng chạm thật vào tâm ly         | Mỗi màn chuyển `phase = "cleared"` đúng sau cặp chạm cuối, `pours` bằng độ dài `solution` (1, 2, 6); sau màn 3 bấm Màn tiếp thì `phase = "won"`                          | test      |
| AC7  | Qua màn 1 rồi mở lại game                                             | `levelsCleared >= 1`, `bestPours1 = 1`, `bestScore = levelsCleared`, còn nguyên sau khi tải lại                                                                          | test      |
| AC8  | Giữa màn 3 sau vài lần rót, bấm "Chơi lại màn"                        | `amounts = "8,0,0"`, `pours = 0`, `selected = -1`, kỷ lục không đổi                                                                                                      | test      |
| AC9  | Ở màn thắng chung cuộc bấm "Chơi lại từ đầu"                          | `phase = "playing"`, `level = 1`, `amounts = "5,0"`                                                                                                                      | test      |
| AC10 | Đặt ngôn ngữ `vi` và mở màn 1, màn qua màn, màn thắng                 | Mọi chữ là bản tiếng Việt đủ dấu, không tràn, chồng hay lệch ở cả ba khung                                                                                               | ảnh       |
| AC11 | Xem màn 3 ở ba khung `phone-portrait`, `desktop-landscape`, `square`  | Ba ly cùng đáy, cao tỉ lệ dung tích, vạch đích vàng ở mức 4 trên ly dung tích 8 và ly dung tích 5, không có vạch trên ly dung tích 3; nút "Chơi lại màn" không đè lên ly | ảnh       |

Ghi chú cho AC4: chuỗi chạm là: ly 0, ly 1, ly 2 (rỗng, bị bỏ qua), ly 1, ly 2.

## Đã cắt và ngoài phạm vi

- Không có điều kiện thua, giới hạn số lần rót hay đồng hồ; ý tưởng không yêu cầu và game theo lượt không được có đồng hồ.
- Chỉ 3 màn cố định, tối đa 3 ly; không tự sinh màn ngẫu nhiên.
- Không có hoàn tác từng bước, gợi ý, vòi đổ thêm nước hay đổ bỏ nước ra ngoài.
- Không có thao tác kéo thả ly; chỉ chạm hoặc click hai lần.
- Không âm thanh, không nhạc, không ảnh hay font ngoài.
- Không bảng xếp hạng, quảng cáo, nút thoát, chia sẻ hay link ngoài.
