# Chốt ADR cho playables-kit

Type: grilling
Status: resolved
Blocked by: 13

## Question

Dựa trên findings playables-kit, ADR chốt giữ lõi API nào cho MVP, đóng băng hay bỏ các bề mặt không ai dùng gồm ads và nhiều getter, và sửa các điểm thiếu xuyên tầng như flush khi pause, fallback ngôn ngữ và hợp đồng sendScore khớp save ra sao?

## Answer

Đóng ở dạng đặc tả bề mặt API theo brief thay vì thành ADR, vì mọi mục đều là hợp đồng công khai của gói sửa được trong code và test mà không đổi kiến trúc factory.
Lõi giữ cho MVP gồm firstFrameReady, gameReady, pause onPause và onResume, audio.subscribe, save.load và save.save, language, sendScore, health.logError, dispose, findPlayablesSdk, createLocalHost, KitError và subpath test-hooks.
Ads, openVideo, openPlayable và nhiều getter không ai dùng bị xóa khỏi bề mặt công khai của MVP trong khi phase, paused, audioEnabled, save.current và đường flush khi pause giữ nội bộ package.
Flush khi pause phải serialize lại save.current sau khi thông báo listener và chỉ ghi khi chuỗi khác chuỗi đã xếp hàng hoặc đã ghi gần nhất.
Điểm gửi đi là bestScore trong save sau save.save cùng milestone với kit giữ passthrough và sửa mẫu tap-dot đang gửi điểm ván hiện tại.
Fallback ngôn ngữ ép về thẻ en đã khai báo, chuẩn hóa gạch dưới thành gạch ngang và khớp bằng cách cắt dần subtag từ phải sang trái, còn đo dung lượng save đổi sang byte UTF-8 thật bằng TextEncoder thay vì length nhân hai.
Hằng mềm 500 KiB giữ làm cảnh báo nội bộ của factory và bỏ khẳng định chứng nhận khỏi chú thích mà không dùng để chặn save.
Ranh giới trách nhiệm ghi hai cột là kit bảo đảm thứ tự vòng đời, chặn ghi trước tải, envelope, thông báo pause và âm thanh, khớp ngôn ngữ và chuẩn hóa lỗi, còn game-shell và game chịu trách nhiệm nạp SDK, gọi gameReady đúng lúc tương tác được, lưu tại milestone, dừng thật loop và render, áp mute lên engine, và gửi bestScore khớp save.
Chi tiết từng quyết định nằm ở [adr-kit-brief.md](../../../factory/raw/adr-kit-brief.md).
