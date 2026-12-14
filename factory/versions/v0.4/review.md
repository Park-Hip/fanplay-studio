# Tổng kết v0.4

Ngày: 2026-12-14. Trạng thái: xong trước hạn 2026-12-16; lượt nghiệm thu #139 chạy từ issue `idea` tới issue tự đóng trong 33 phút mà không ai đụng tay.

## Đọc nhanh

- Ba điều kiện xong của [kế hoạch](plan.md) đều đạt: lượt nghiệm thu tự chạy hết, mọi lượt kết thúc bằng một comment kết lượt, và mọi lỗi gặp trên đường được ghi ở dưới.
- Lượt nghiệm thu: ý tưởng [#139](https://github.com/Park-Hip/fanplay-studio/issues/139) "Rót nước đúng vạch" ra game `pour-line`, [bản chơi thử](https://park-hip.github.io/fanplay-studio/pour-line/) và PR [#140](https://github.com/Park-Hip/fanplay-studio/pull/140) tự gộp vào `game/pour-line`.
- Cả 7 vấn đề của vòng đều nằm ở chỗ code chạm môi trường thật (Actions, git, quyền token), không lỗi nào ở máy trạng thái của lượt.
- Bài học chính: executor giả kiểm được logic của lượt nhưng không kiểm được môi trường; từ PR #135, mỗi bản sửa factory được thử bằng một lượt thật trên nhánh PR trước khi merge.
- Chất lượng game chưa đạt: Critic cho qua cả hai game dù ảnh chụp còn lỗi bố cục dễ thấy; việc này chuyển sang vòng sau.

## Quyết định đã đổi

| ADR                                                    | Từ                                                                           | Sang                                                                   | Vì sao                                                            |
| ------------------------------------------------------ | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------- |
| [ADR-011](../../decisions/adr-011-one-job-pipeline.md) | Một lượt chia thành nhiều việc, mỗi việc một PR, nối bằng nhãn và auto-merge | Một lượt chạy trọn trong một job, code giữ trạng thái, lỗi về đúng vai | 6 lỗi hạ tầng của lượt chạy thử #121 đều ở khớp nối giữa các việc |

## Đã làm và đã đo

Các lần chạy thật của workflow `Idea`, theo thứ tự:

| Lần chạy                                                                           | Ý tưởng | Kết quả                                                                | Nguyên nhân và cách sửa                                                                                                                      |
| ---------------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| [49241408626](https://github.com/Park-Hip/fanplay-studio/actions/runs/49241408626) | #121    | Dừng ở Scaffold                                                        | `pnpm install` mặc định khóa lockfile khi `CI=true`, mà game mới luôn đổi lockfile; `pnpm factory new` dùng `--no-frozen-lockfile` (PR #135) |
| [49242126383](https://github.com/Park-Hip/fanplay-studio/actions/runs/49242126383) | #121    | Dừng ở Plan, báo Planner sửa `npm-lock.yaml`                           | Hàm chạy lệnh cắt khoảng trắng đầu dòng của `git status`; đọc `git status -z` và có test cho trường hợp này (PR #135)                        |
| [49244624133](https://github.com/Park-Hip/fanplay-studio/actions/runs/49244624133) | #121    | Ra bản chơi thử `garden-bloom` và PR #136; 45,3 phút agent, 0 vòng sửa | PR không gộp được vì Reviewer không đăng được review, xem dòng PAT ở dưới                                                                    |
| [49279380268](https://github.com/Park-Hip/fanplay-studio/actions/runs/49279380268) | #137    | Ngoài phạm vi, đúng như mong đợi; Planner dừng sau 8 giây              | Issue thử để kiểm preflight và nhánh ngoài phạm vi trên Actions, chạy trên nhánh của PR #138                                                 |
| [49293134082](https://github.com/Park-Hip/fanplay-studio/actions/runs/49293134082) | #139    | Lượt nghiệm thu: bản chơi thử, PR #140 tự gộp, issue tự đóng           | 26,6 phút agent, 1 lần verify, 0 vòng sửa; từ lúc mở issue tới lúc issue đóng là 33 phút                                                     |

Lỗi không gắn với một lần chạy:

- PR body cần `gh repo view` nhưng bước chạy lượt không có `GH_TOKEN`; thêm `GITHUB_TOKEN` chỉ đọc trước khi merge PR #134.
- Ban đầu nhánh `game/<slug>` được tạo từ `main`, nên PR của lượt mang cả `pnpm-lock.yaml`, file CODEOWNERS giao cho người, và bot không approve được; nhánh game giờ bắt đầu ở commit dựng khung.
- Reviewer báo `Resource not accessible by personal access token`: PAT fine-grained không ghi được vào repo mà chủ token chỉ là collaborator; người vận hành thay bằng PAT classic có `public_repo`, và PR #136 tự gộp ngay sau đó.
- GitHub chỉ hiểu `Closes #n` khi gộp vào nhánh mặc định, nên issue #121 không tự đóng; job `close-issue` của workflow Reviewer đóng issue sau khi PR gộp (PR #135), và đã chạy thật với #139.
- Lỗi token chỉ lộ ra ở bước cuối của lượt; preflight thử thật mọi token trước khi gọi agent (PR #138).

Chưa có bằng chứng chạy thật:

- Vòng sửa theo vai: cả hai lượt ra bản chơi thử đều qua ngay vòng đầu, nên việc gửi lỗi về Planner hay Builder mới chỉ được kiểm bằng executor giả.
- Một lượt dừng ở giữa vì lỗi game; comment báo dừng mới thấy với lỗi hạ tầng.

## Chuyển sang vòng sau

- Critic chấm bố cục quá dễ.
  Với `garden-bloom`, Critic cho qua khoảng trống lớn ở khung dọc, mầm cây lệch tâm và chữ nút bị tắt khó đọc.
  Với `pour-line`, Critic có nêu bảng qua màn che ly đạt đích và khoảng trống ở khung dọc, nhưng chỉ ghi là góp ý rồi vẫn cho qua.
  Cần siết thang chấm để lỗi bố cục nhìn thấy được thì gửi về Builder thay vì để lại.
- `AGENTS.md`, `bots/`, `skills/` và `factory.md` vẫn mô tả luồng MausBot với `tick`.
- Ngoại lệ (b) của luật cứng 5 cho agent chạy `gh pr merge` vào `main` mà không dùng `--admin`, nhưng ruleset `Fanplay main maintainer merge` khiến lệnh đó luôn bị chặn; cần bỏ ngoại lệ hoặc sửa cho khớp.
- Vòng sửa theo vai và comment dừng vì lỗi game cần một lượt thật làm bằng chứng.

## Sửa vòng R&D

- Vòng mất nhiều lượt thật nhất vì bản sửa chỉ thử được sau khi merge; workflow `Idea` giờ chạy tay được trên nhánh PR, và mỗi PR đổi factory nên kèm một lượt thật trên nhánh đó.
- Test với executor giả cần đi cùng một lần chạy executor thật trong môi trường giống CI trước khi merge, vì cả 7 vấn đề của vòng đều nằm ngoài phần executor giả che được.
