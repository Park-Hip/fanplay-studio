# Factory Fanplay

Ngày: 2026-12-14. Trạng thái: thuật ngữ dùng trong tài liệu factory từ v0.4; thêm Critic và Giai đoạn theo ADR-011.

Hệ thống biến một ý tưởng game của người vận hành thành bản chơi thử cho YouTube Playables mà người vận hành không phải điều phối.
Thuật ngữ sản phẩm game nằm ở `docs/`, không ở đây.

## Người và vai

**Người vận hành**:
Người đưa ý tưởng, chơi thử bản chơi thử và quyết định phát hành.
_Tránh_: chủ, user, khách

**Chief of Staff**:
Bot chat trên MausBot, là cửa vào và cửa ra duy nhất giữa người vận hành và factory; không giữ trạng thái và không giao việc.
_Tránh_: Chief, trợ lý

**Planner**:
Vai viết BRIEF cho một lượt và sửa BRIEF khi Critic gắn lỗi cho mình.
_Tránh_: Chief, PM

**Builder**:
Vai làm game theo BRIEF trong một lượt và sửa lỗi verify hoặc lỗi Critic gắn cho mình.
_Tránh_: dev, coder

**Reviewer**:
Vai approve PR của một lượt thay người vận hành, dùng model khác họ với Builder.
_Tránh_: QA, người duyệt

**Critic**:
Vai chấm game trong lượt sau khi verify PASS, so game thật với BRIEF qua ảnh ba khung hình và gắn mỗi lỗi cho Planner hoặc Builder.
_Tránh_: QA, judge

## Luồng

**Ý tưởng**:
Vài câu mô tả game người vận hành muốn, được ghi thành một issue nhãn `idea`.
_Tránh_: đề bài, request

**Lượt**:
Một lần factory chạy cho một ý tưởng từ BRIEF tới bản chơi thử, là lượt đầu hoặc một lượt trả lại.
_Tránh_: run, vòng (vòng là phiên bản R&D của factory)

**Giai đoạn**:
Một bước của lượt do code điều phối gọi: Plan, Scaffold, Build, Verify, Critique, Repair, Deliver.
_Tránh_: stage, phase

**BRIEF**:
Bản thiết kế một trang của một game do Planner viết, gồm các quyết định thiết kế và mọi giả định Planner đã tự chọn.
_Tránh_: GDD, spec

**Việc**:
Một phần nhỏ của lượt, đủ để Builder làm trong một PR; không còn dùng từ khi một lượt chạy trọn trong một job ([ADR-011](decisions/adr-011-one-job-pipeline.md)).
_Tránh_: task, ticket

**Bản chơi thử**:
Bản build đã qua mọi cổng kiểm, có link chơi được, chờ người vận hành chơi.
_Tránh_: preview, demo

**PR phát hành**:
PR đưa một game từ nhánh `game/<slug>` vào `main`, chỉ người vận hành được merge.

**Lần chạm**:
Một lần người vận hành phải làm gì đó để một lượt đi tiếp.
_Tránh_: can thiệp, gỡ kẹt

**Trần**:
Giới hạn cứng khiến một lượt dừng và báo người vận hành.
_Tránh_: quota, budget

**Trả lại**:
Người vận hành gửi góp ý sau khi chơi thử, mở một lượt mới trên cùng game bằng nhãn `revise`.
_Tránh_: reject, làm lại

## Game

**Game theo lượt**:
Game mà trạng thái chỉ đổi khi người chơi thao tác, như giải đố, xếp khối hay kéo thả, nên máy tự chứng minh được game qua màn.
_Tránh_: puzzle game

**Game phản xạ**:
Game mà trạng thái tự đổi theo thời gian thực, như đua xe hay né vật cản.
_Tránh_: action game

**Vòng lặp chính**:
Chuỗi hành động người chơi lặp lại liên tục trong một ván.
_Tránh_: core loop, gameplay loop

**Ván**:
Một lần chơi từ lúc bắt đầu tới khi thắng hoặc thua.
_Tránh_: lượt chơi, round

**Màn**:
Một thử thách có điểm bắt đầu và điều kiện qua riêng trong một game.
_Tránh_: level, stage
