# game-shell và gói e2e

Type: prototype
Status: resolved
Blocked by: 12

## Question

Prototype cài mới từ game-shell trong môi trường sạch cho thấy bước nào không tái lập được, và fake SDK cùng fixture che mất lỗi SDK thật nào mà test trên trình duyệt thật bắt được?

## Answer

Bản sao nguyên vẹn của templates/game-shell đứng một mình không cài đặt được vì thiếu pnpm-lock.yaml, pnpm-workspace.yaml, ba gói workspace và tsconfig gốc.
Khi khôi phục ngữ cảnh workspace tối thiểu thì cài đặt, build, readiness, typecheck và contract một khung hình đều đạt với 8 test gồm 7 contract và 1 monkey, nên code mẫu không hỏng mà đóng gói của template mới là điểm không tái lập.
Fake SDK che mất các hành vi thật gồm promise bị từ chối bằng SdkError, requestRewardedAd trả false, giới hạn 3 MiB và UTF-16 hợp lệ của saveData, cửa sổ pause ngắn không bảo đảm resume, sendScore từ chối số vượt MAX_SAFE_INTEGER, thuộc tính ContentType, getLanguage bị từ chối, và tải script SDK chậm hoặc lỗi mạng.
Chi tiết từng bước cài mới kèm thời lượng và bảng hành vi bị che nằm ở [game-shell-fresh-install.md](../../../factory/raw/game-shell-fresh-install.md).
