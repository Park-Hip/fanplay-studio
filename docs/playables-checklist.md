# Checklist kỹ thuật Playables

Tóm tắt từ [yêu cầu chứng nhận chính thức](https://developers.google.com/youtube/gaming/playables/certification/requirements), kiểm tra ngày 30/11/2026.
Tài liệu tiếng Việt của Playables là bản dịch máy; bản tiếng Anh là bản chuẩn.
Cột "Repo kiểm ở đâu" cho biết yêu cầu nào đã được tự động hoá và yêu cầu nào còn cần critic-agent hoặc người duyệt xem.

## Yêu cầu và nơi kiểm

| Nhóm              | Yêu cầu                                                                                                                  | Mức           | Repo kiểm ở đâu                                                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Công nghệ         | Single-page app HTML5/JS; không làm rối mã (obfuscate), được minify                                                      | MUST          | Vite build; readiness `entry`                                                                                                                             |
| Công nghệ         | Có thể bị từ chối nếu dùng WebAssembly, eval() hoặc Web Worker                                                           | MAY           | Lint luật game; readiness `no-webassembly`, `no-eval`, `no-web-worker`                                                                                    |
| Dung lượng        | Tải ban đầu dưới 30 MiB (nên dưới 15 MiB); tổng dưới 250 MiB; mỗi file dưới 30 MiB (nên dưới 512 KiB); tối đa 8.000 file | MUST / SHOULD | readiness `max-total-size`, `max-file-size`, `max-files`, `initial-bundle`                                                                                |
| Dung lượng        | Tên file chỉ gồm `A-Z a-z 0-9 _ . -`; tham chiếu file bằng đường dẫn tương đối                                           | MUST          | readiness `file-name`, `relative-paths`                                                                                                                   |
| Hiệu năng         | Tương tác được trong 5 giây; heap JS tối đa 512 MB                                                                       | SHOULD / MUST | Chưa tự động; Test Suite chính thức và thử trên máy thật                                                                                                  |
| Vòng đời          | Gọi firstFrameReady khi hiện màn loading, gameReady khi chơi được                                                        | MUST          | Playables Kit (tự gọi đúng thứ tự); e2e contract "boots with the Playables lifecycle in order"                                                            |
| Vòng đời          | onPause dừng mọi thứ, chỉ chạy lại khi onResume                                                                          | MUST          | `playables-bridge.ts`; e2e contract "stops all execution while YouTube pauses"                                                                            |
| Vòng đời          | Không dùng Page Visibility API để tạm dừng                                                                               | MUST          | Lint; readiness `no-page-visibility`; e2e contract "ignores the Page Visibility API"                                                                      |
| SDK               | Thẻ script SDK nằm đầu tiên, tải đồng bộ                                                                                 | MUST          | readiness `sdk-script`                                                                                                                                    |
| Âm thanh          | Tuân theo trạng thái tắt tiếng của YouTube và thiết bị; không nên có nút tắt tiếng tổng riêng                            | MUST / SHOULD | Playables Kit; e2e contract "follows YouTube's mute state"                                                                                                |
| Lưu game          | Chỉ qua saveData và loadData; dưới 3 MiB; đọc được dữ liệu của phiên bản cũ                                              | MUST          | Playables Kit (`kit.save`: giới hạn kích thước, version, migrate); lint cấm `localStorage`; e2e contract "does not save before the player makes progress" |
| Mạng và riêng tư  | Không gọi ra ngoài, trừ API của Google và YouTube; không analytics bên thứ ba                                            | MUST          | Lint cấm `fetch`, `XMLHttpRequest`, `WebSocket`; readiness `no-external-resource`, `no-external-network`; e2e chặn và báo lỗi mọi request ra ngoài        |
| Mạng và riêng tư  | Không thu thập thông tin cá nhân; không mã QR                                                                            | MUST          | critic-agent, người duyệt                                                                                                                                 |
| Màn hình và input | Chạy được ở mọi tỉ lệ màn hình; không khoá xoay; touch và chuột cho mọi thao tác                                         | MUST          | e2e chạy ở khung dọc (cảm ứng), ngang và vuông (chuột); canvas phải phủ đúng màn hình                                                                     |
| Giao diện         | Không nút thoát, không lời nhắc chia sẻ, không link ra ngoài (trừ link kênh), không logo trong tiêu đề hay thumbnail     | MUST          | critic-agent và người duyệt, dựa trên ảnh chụp                                                                                                            |
| Ngôn ngữ          | Bắt buộc hỗ trợ tiếng Anh; lấy ngôn ngữ qua getLanguage(), không dùng navigator.language                                 | MUST          | Playables Kit (bắt buộc có `en`); lint; e2e contract về ngôn ngữ và ngôn ngữ dự phòng                                                                     |
| Nội dung          | Không "made for kids"; phù hợp khán giả 13+; xử lý xong bản quyền, nhạc, quyền nhân thân; không trùng lặp game khác      | MUST          | design-agent khi viết GDD; critic-agent; người duyệt                                                                                                      |
| Kiếm tiền         | Chỉ quảng cáo qua SDK; không mua bán trong game; không thưởng bằng tiền thật                                             | MUST          | Playables Kit chỉ mở quảng cáo qua SDK; người duyệt                                                                                                       |
| Phát hành         | Có xếp hạng IARC; tối đa 10 game chờ duyệt và 200 game mỗi kênh; mọi cập nhật đều duyệt lại                              | MUST          | Người nộp                                                                                                                                                 |

## Các hàm chính của Playables SDK

| Namespace         | Hàm                                                                            | Dùng để                                           | Trong Playables Kit                                        |
| ----------------- | ------------------------------------------------------------------------------ | ------------------------------------------------- | ---------------------------------------------------------- |
| ytgame.game       | firstFrameReady(), gameReady(), loadData(), saveData()                         | Vòng đời game, lưu tiến trình                     | `kit.lifecycle`, `kit.save`                                |
| ytgame.system     | isAudioEnabled(), onAudioEnabledChange(), onPause(), onResume(), getLanguage() | Âm thanh, tạm dừng, ngôn ngữ                      | `kit.audio`, `kit.lifecycle`, `kit.language()`             |
| ytgame.engagement | sendScore(), openYTContent()                                                   | Điểm cao nhất; mở video hoặc Playable của creator | `kit.sendScore()`, `kit.openVideo()`, `kit.openPlayable()` |
| ytgame.health     | logError(), logWarning()                                                       | Ghi log lỗi                                       | `kit.health`                                               |
| ytgame.ads        | requestInterstitialAd(), requestRewardedAd()                                   | Quảng cáo xen kẽ và quảng cáo có thưởng           | `kit.ads`                                                  |

## Ngoại lệ đã chấp nhận

`templates/game/readiness.allow.json` (file khóa, mọi game giống hệt) liệt kê các cảnh báo đã xem xét và chấp nhận, mỗi mục có lý do.
Hiện chỉ có các cảnh báo từ chính thư viện Phaser (file lớn hơn 512 KiB, và Phaser có code cho localStorage, Page Visibility, tải file qua mạng mà game không dùng).
Lỗi mức MUST không bao giờ được chấp nhận qua file này.
Agent không được thêm mục mới; mục mới cần người duyệt.

## Nguồn

- [YouTube Playables, trang cho nhà phát triển](https://developers.google.com/youtube/gaming/playables)
- [Yêu cầu chứng nhận Playables](https://developers.google.com/youtube/gaming/playables/certification/requirements)
- [Playables SDK reference](https://developers.google.com/youtube/gaming/playables/reference/sdk)
- [Playables FAQ](https://developers.google.com/youtube/gaming/playables/support/faq)
- [Playables Developer Portal](https://developers.google.com/youtube/gaming/playables/developer_portal)
