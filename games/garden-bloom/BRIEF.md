# BRIEF: Vườn hoa lật ô

Ý tưởng: #121. Tên tiếng Anh: Garden Bloom.

## Người vận hành yêu cầu

- Game giải đố theo lượt về khu vườn trên lưới ô đất nhỏ (ví dụ 4x4).
- Chạm một ô để gieo hạt: ô đó nở hoa, các ô kề trên, dưới, trái, phải đổi trạng thái (có hoa thành héo, héo thành có hoa).
- Mục tiêu: cả khu vườn nở hoa với số lần chạm ít nhất.
- Vài màn khó dần, mỗi màn có số lần chạm gợi ý; chạm ít hơn hoặc bằng số gợi ý thì được 3 sao.
- Có nút chơi lại màn và lưu điểm cao.
- Hình vẽ đơn giản, màu tươi; nhạc nhẹ nếu kịp.

## Mặc định Planner chọn

| Quyết định              | Chọn                                                                                                      | Lý do                                                                                                                 |
| ----------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Ý tưởng một câu         | Chạm ô đất để gieo hạt và đảo các ô kề cho đến khi cả vườn nở hoa                                         | Ý tưởng đã nói rõ; viết lại thành một câu                                                                             |
| Vòng lặp chính          | Nhìn lưới, chạm một ô, thấy ô đó nở và ô kề đảo, lặp lại đến khi vườn nở hết                              | Một động từ chính (chạm) lặp mỗi vài giây                                                                             |
| Mục tiêu trong lượt     | Mọi ô trên lưới đều có hoa; HUD hiện số lần chạm và số gợi ý                                              | Mục tiêu nhìn thấy ngay, không cần đọc đoạn dài                                                                       |
| Điều khiển chính        | Chạm hoặc click chuột trái lên một ô; nhả trong cùng ô mới tính                                           | Một thao tác có bản tương đương chuột; tránh chạm nhầm khi kéo                                                        |
| Cách dạy lần đầu        | Màn 1 chỉ cần một lần chạm; ô cần chạm nhấp nháy viền cho đến lần chạm đầu tiên của màn 1                 | Dạy bằng làm thử một bước, màn đầu gần như không thua                                                                 |
| Điều kiện thua          | Không có thua; chạm nhiều hơn gợi ý chỉ giảm số sao; nút Chơi lại đặt lại màn                             | Game theo lượt, ý tưởng không nêu thua; mặc định "hết lượt di chuyển" được thay bằng giảm sao để không phạt người mới |
| Điều kiện thắng         | Mọi ô có hoa thì qua màn, hiện bảng sao                                                                   | Mặc định "xóa bảng" cho game có đích                                                                                  |
| Lý do chơi lại          | Lưu số lần chạm ít nhất và số sao tốt nhất từng màn; tổng sao là điểm cao; nút Chơi lại một chạm          | Mặc định điểm cao lưu lại cộng nút chơi lại                                                                           |
| Độ khó lúc đầu          | Màn 1 lưới 3x3, một lần chạm là thắng                                                                     | Vài giây đầu chỉ có một việc cần làm                                                                                  |
| Cách tăng độ khó        | Mỗi màn tăng một núm: số lần chạm cần (1, 2, 3, 3) và cỡ lưới (3x3 rồi 4x4); màn 4 có ô kề bị đảo hai lần | Mỗi lượt chỉ tăng một núm                                                                                             |
| Phản hồi thao tác       | Ô chạm phóng to nhẹ rồi về cỡ cũ (150 ms); ô đổi trạng thái đổi màu ngay; thắng thì sao hiện lần lượt     | Hiệu ứng tối thiểu, không che lưới                                                                                    |
| Điểm và tiến trình ngắn | 4 màn mở tuần tự; điểm mỗi màn là sao 1 đến 3; điểm cao là tổng sao (tối đa 12)                           | Tối thiểu ba biến thể màn và điểm cao                                                                                 |
| Độ dài lượt và phiên    | Một ván (màn 1 đến 4) khoảng 40 đến 100 giây                                                              | Nằm trong 30 đến 120 giây                                                                                             |
| Phạm vi cắt bỏ          | Xem mục cuối                                                                                              | Danh sách cắt ghi ngay trong BRIEF                                                                                    |
| Đối tượng người chơi    | Người chơi casual phổ thông, quen kiểu đố lật đèn                                                         | Chỉ một cơ chế mới                                                                                                    |
| Đọc hình và âm          | Héo là đất nâu với mầm xám rủ; có hoa là đất xanh với bông hoa tròn nhiều màu; không âm thanh             | Phân biệt bằng hình và màu, không cần đọc chữ; âm thanh bị cắt                                                        |

## Vòng lặp chính

Người chơi nhìn lưới ô đất, một số ô héo, một số ô có hoa.
Người chơi chạm một ô; ô đó luôn thành có hoa (dù trước đó héo hay có hoa), bốn ô kề trên, dưới, trái, phải (nếu nằm trong lưới) đảo trạng thái.
Bộ đếm lần chạm tăng 1. Khi mọi ô có hoa, màn kết thúc, bảng thắng hiện số sao và nút sang màn tiếp.
Mỗi màn 5 đến 25 giây; một ván từ màn 1 đến màn 4 khoảng 40 đến 100 giây.

## Luật chơi

- Tọa độ ô ghi là `[hàng, cột]`, đếm từ 0, hàng 0 ở trên cùng, cột 0 ở bên trái.
- Trạng thái mỗi ô: `0` là héo, `1` là có hoa.
- Thao tác chính: chạm hoặc click một ô. Kết quả theo đúng thứ tự:
  1. Ô được chạm đặt thành `1` (không đảo, luôn thành có hoa).
  2. Mỗi ô kề cạnh (trên, dưới, trái, phải) trong lưới đảo `0` thành `1`, `1` thành `0`. Ô chéo không đổi.
  3. Số lần chạm của màn tăng 1.
- Chạm ô đang có hoa vẫn hợp lệ, vẫn tính lần chạm và vẫn đảo ô kề.
- Thắng màn: ngay sau một lần chạm, mọi ô đều là `1`. Khi đó lưới khóa, không nhận chạm cho đến khi rời bảng thắng.
- Sao: số lần chạm nhỏ hơn hoặc bằng gợi ý thì 3 sao; bằng gợi ý cộng 1 hoặc cộng 2 thì 2 sao; nhiều hơn thì 1 sao.
- Không có thua và không có đồng hồ.
- Nút Chơi lại: đưa màn hiện tại về trạng thái đầu và số lần chạm về 0; không đổi dữ liệu đã lưu.
- Bảng thắng có nút Màn tiếp (màn 1 đến 3) hoặc nút Chơi từ đầu (màn 4, quay về màn 1).
- Lưu qua `kit` (không dùng kho lưu nào khác): `SaveData` gồm `unlocked` (màn cao nhất đã mở, 1 đến 4) và `best` (mảng 4 phần tử, số lần chạm ít nhất từng màn, `null` nếu chưa qua). `SAVE_VERSION = 1`.
- Điểm cao hiển thị là tổng sao tính từ `best` theo luật sao ở trên (0 đến 12).
- Khi mở game: vào màn có số nhỏ nhất chưa qua; nếu đã qua cả 4 màn thì vào màn 1.
- HUD có hai nút mũi tên Màn trước và Màn sau để chuyển giữa các màn đã mở; mũi tên tới màn chưa mở thì mờ và không nhận chạm.
- `onPause` và `onResume` của `kit` không cần dừng gì vì không có thứ tự chạy; chỉ không ghi lưu trong lúc tạm dừng.

## Màn chơi

Lưới ghi theo từng hàng từ trên xuống, mỗi hàng đọc từ trái sang phải. Trường `solution` trong `src/data/levels.ts` là mảng các `[hàng, cột]` chạm theo thứ tự. Trường `par` là số lần chạm gợi ý.

### Màn 1: Mầm đầu tiên (3x3, par 1)

Trạng thái đầu:

```
1 0 1
0 0 0
1 0 1
```

Lời giải: `[[1, 1]]`.
Kiểm từng bước: chạm `[1,1]` đặt `[1,1]` thành 1; đảo `[0,1]` 0 thành 1, `[2,1]` 0 thành 1, `[1,0]` 0 thành 1, `[1,2]` 0 thành 1. Lưới toàn 1. Qua.
Ô nhấp nháy dạy chơi: `[1,1]`.

### Màn 2: Hai góc (3x3, par 2)

Trạng thái đầu:

```
0 0 1
0 1 0
1 0 0
```

Lời giải: `[[0, 0], [2, 2]]`.
Kiểm từng bước:

- Chạm `[0,0]`: `[0,0]` thành 1; đảo `[0,1]` 0 thành 1, `[1,0]` 0 thành 1. Lưới: `1 1 1 / 1 1 0 / 1 0 0`.
- Chạm `[2,2]`: `[2,2]` thành 1; đảo `[1,2]` 0 thành 1, `[2,1]` 0 thành 1. Lưới toàn 1. Qua.

Có 6 ô héo và một lần chạm sửa tối đa 5 ô, nên không thể qua bằng 1 lần chạm; par 2 là tối thiểu.

### Màn 3: Vườn rộng (4x4, par 3)

Trạng thái đầu:

```
0 0 0 1
1 0 0 1
0 0 0 0
0 0 0 1
```

Lời giải: `[[0, 1], [2, 2], [3, 0]]`.
Kiểm từng bước:

- Chạm `[0,1]`: `[0,1]` thành 1; đảo `[0,0]` 0 thành 1, `[0,2]` 0 thành 1, `[1,1]` 0 thành 1. Lưới: `1 1 1 1 / 1 1 0 1 / 0 0 0 0 / 0 0 0 1`.
- Chạm `[2,2]`: `[2,2]` thành 1; đảo `[1,2]` 0 thành 1, `[3,2]` 0 thành 1, `[2,1]` 0 thành 1, `[2,3]` 0 thành 1. Lưới: `1 1 1 1 / 1 1 1 1 / 0 1 1 1 / 0 0 1 1`.
- Chạm `[3,0]`: `[3,0]` thành 1; đảo `[2,0]` 0 thành 1, `[3,1]` 0 thành 1. Lưới toàn 1. Qua.

Có 12 ô héo và một lần chạm sửa tối đa 5 ô, nên cần ít nhất 3 lần chạm; par 3 là tối thiểu.

### Màn 4: Đường chéo (4x4, par 3)

Trạng thái đầu:

```
0 1 1 1
1 0 1 1
1 1 0 1
1 1 1 0
```

Lời giải: `[[0, 1], [2, 3], [0, 3]]`.
Kiểm từng bước:

- Chạm `[0,1]`: `[0,1]` thành 1 (vốn là 1); đảo `[0,0]` 0 thành 1, `[0,2]` 1 thành 0, `[1,1]` 0 thành 1. Lưới: `1 1 0 1 / 1 1 1 1 / 1 1 0 1 / 1 1 1 0`.
- Chạm `[2,3]`: `[2,3]` thành 1 (vốn là 1); đảo `[1,3]` 1 thành 0, `[3,3]` 0 thành 1, `[2,2]` 0 thành 1. Lưới: `1 1 0 1 / 1 1 1 0 / 1 1 1 1 / 1 1 1 1`.
- Chạm `[0,3]`: `[0,3]` thành 1 (vốn là 1); đảo `[0,2]` 0 thành 1, `[1,3]` 0 thành 1. Lưới toàn 1. Qua.

Cách dễ thấy là chạm 4 ô chéo `[0,0]`, `[1,1]`, `[2,2]`, `[3,3]` (mỗi ô kề bị đảo đúng hai lần nên vẫn có hoa), được 2 sao. Lời giải 3 chạm ở trên cho 3 sao bằng cách chạm ô đang có hoa. Planner chưa chứng minh 3 là số chạm ít nhất của màn này; par chỉ là gợi ý.

## Bố cục ba khung

| Phần tử                                       | phone-portrait                                                     | desktop-landscape                                     | square                                    |
| --------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------- | ----------------------------------------- |
| HUD trên (tên màn, số chạm / gợi ý, tổng sao) | Dải trên cùng, cao khoảng 12% màn hình, ba mục xếp ngang           | Cột trái rộng khoảng 28% chiều ngang, các mục xếp dọc | Dải trên cùng, cao khoảng 12%             |
| Vùng lưới                                     | Hình vuông giữa màn, cạnh bằng 92% chiều ngang                     | Hình vuông bên phải cột HUD, cạnh bằng 82% chiều cao  | Hình vuông giữa, cạnh bằng 70% cạnh khung |
| Ô đất                                         | Cạnh ô = cạnh lưới chia số cột, khe 6% cạnh ô; tối thiểu 44 px CSS | Như phone-portrait                                    | Như phone-portrait                        |
| Nút Chơi lại, Màn trước, Màn sau              | Dải dưới cùng, cao khoảng 12%, ba nút ngang                        | Dưới cùng cột HUD, ba nút                             | Dải dưới cùng, cao khoảng 12%             |
| Bảng thắng                                    | Phủ giữa màn, rộng 85%, che lưới bằng lớp mờ                       | Phủ giữa, rộng 45%                                    | Phủ giữa, rộng 75%                        |

Mọi nút và ô đất có vùng chạm tối thiểu 44 x 44 px CSS. Chữ tự co để không tràn ở cả ba khung, kể cả chuỗi tiếng Việt dài nhất. Lưới và nút luôn nằm trọn trong khung, không bị cắt.

## Hình và màu

Tất cả vẽ bằng code (canvas hoặc DOM có CSS), không ảnh, không font ngoài, không âm thanh.

- Nền: xanh trời nhạt `#E8F6FF`, viền vườn gỗ `#A9744F`.
- Ô héo: hình vuông bo góc nền đất nâu `#8D6E63`, một mầm xám `#9E9E9E` rủ (đường cong ngắn và một chấm tròn nhỏ ở đầu).
- Ô có hoa: hình vuông bo góc nền cỏ `#7CCB5E`, một bông hoa gồm 5 cánh tròn màu tươi và nhụy vàng `#FFD54F`; màu cánh xoay vòng theo vị trí ô từ bảng `#FF6F91`, `#FF9671`, `#C17CFF`, `#4FC3F7`.
- Phản hồi chạm: ô được chạm phóng lên 108% rồi về 100% trong 150 ms; ô kề đổi màu ngay.
- Dạy chơi màn 1: viền vàng `#FFD54F` dày quanh ô `[1,1]` nhấp nháy cho đến lần chạm đầu tiên.
- Thắng: lớp mờ trắng 70%, bảng nền `#FFFFFF` bo góc, 3 ngôi sao vẽ bằng đa giác; sao đạt màu `#FFC107`, sao chưa đạt màu `#CFD8DC`; sao hiện lần lượt.
- Nút: nền `#4CAF50`, chữ trắng; nút bị khóa có độ mờ 40%.

## Chữ hiển thị

| Khóa         | en                         | vi                              |
| ------------ | -------------------------- | ------------------------------- |
| `title`      | Garden Bloom               | Vườn hoa lật ô                  |
| `level`      | Level {n}/{total}          | Màn {n}/{total}                 |
| `taps`       | Taps: {taps} / Goal: {par} | Lần chạm: {taps} / Gợi ý: {par} |
| `totalStars` | Stars: {stars}/12          | Sao: {stars}/12                 |
| `restart`    | Restart                    | Chơi lại                        |
| `prev`       | Previous                   | Màn trước                       |
| `next`       | Next                       | Màn sau                         |
| `hint`       | Tap the glowing plot       | Chạm vào ô đang sáng            |
| `goal`       | Make every plot bloom      | Làm cả vườn nở hoa              |
| `winTitle`   | Garden in bloom!           | Vườn đã nở hoa!                 |
| `winTaps`    | Solved in {taps} taps      | Xong sau {taps} lần chạm        |
| `best`       | Best: {best}               | Tốt nhất: {best}                |
| `nextLevel`  | Next level                 | Màn tiếp                        |
| `playAgain`  | Play from start            | Chơi từ đầu                     |

## Tiêu chí nghiệm thu

| ID   | Hành động                                                                  | Kết quả mong đợi                                                                                             | Kiểm bằng |
| ---- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------- |
| AC1  | Mở game lần đầu                                                            | Vào màn 1, lưới 3x3 đúng trạng thái đầu, ô `[1,1]` có viền nhấp nháy, HUD hiện `Lần chạm: 0 / Gợi ý: 1` (vi) | test      |
| AC2  | Chạm một ô bất kỳ                                                          | Ô đó thành có hoa, đúng các ô kề cạnh đảo, ô chéo không đổi, số lần chạm tăng 1                              | test      |
| AC3  | Chạy `solution` của màn 1, 2, 3, 4 theo thứ tự                             | Mỗi màn hiện bảng thắng với 3 sao                                                                            | test      |
| AC4  | Qua màn với số lần chạm bằng par + 1, par + 2 và par + 3                   | Lần lượt được 2, 2 và 1 sao                                                                                  | test      |
| AC5  | Chạm vài ô rồi bấm Chơi lại                                                | Lưới về trạng thái đầu, số lần chạm về 0, dữ liệu lưu không đổi                                              | test      |
| AC6  | Qua màn 1 rồi tải lại trang                                                | Game mở ở màn 2, màn 2 đã mở, tổng sao giữ nguyên                                                            | test      |
| AC7  | Qua màn 4, bấm Chơi từ đầu                                                 | Quay về màn 1 trạng thái đầu, điểm cao không đổi                                                             | test      |
| AC8  | Bấm Màn sau khi màn kế chưa mở                                             | Không chuyển màn                                                                                             | test      |
| AC9  | Chơi cả 4 màn bằng chuột ở desktop-landscape và bằng chạm ở phone-portrait | Mọi thao tác có hiệu lực như nhau                                                                            | test      |
| AC10 | Chụp màn 3 và bảng thắng ở ba khung, cả `en` và `vi`                       | Lưới vuông nằm trọn, chữ đủ dấu, không tràn, chồng hay lệch; ô và nút không nhỏ hơn 44 px                    | ảnh       |
| AC11 | Monkey test có seed                                                        | Không lỗi console, số lần chạm không âm, mọi ô luôn là 0 hoặc 1                                              | test      |

## Đã cắt và ngoài phạm vi

- Nhạc nhẹ và mọi âm thanh: cắt vì luật lượt này không dùng âm thanh ngoài; hẹn lần sau.
- Màn lưới 5x5 và hơn 4 màn: cắt để giữ ván dưới 120 giây.
- Màn chọn màn dạng lưới riêng: thay bằng mũi tên Màn trước, Màn sau trong HUD.
- Nút gợi ý lời giải và hoàn tác từng bước: cắt; chỉ có Chơi lại cả màn.
- Hiệu ứng hạt, cánh hoa bay: cắt, chỉ giữ phóng ô và sao hiện lần lượt.
