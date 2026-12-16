# Issue tracker: GitHub

Issues và specs nằm tại [Park-Hip/fanplay-studio](https://github.com/Park-Hip/fanplay-studio/issues).
Dùng `gh` với `--repo Park-Hip/fanplay-studio`; kiểm repo đích bằng `gh repo view --json nameWithOwner` trước khi tạo issue.

## Quy ước

- Đọc: `gh issue view <number> --repo Park-Hip/fanplay-studio --json number,title,body,labels,comments`.
- Liệt kê: `gh issue list --repo Park-Hip/fanplay-studio --state open --json number,title,body,labels`.
- Tạo: `gh issue create --repo Park-Hip/fanplay-studio --title "..." --body-file <file>`.
- Bình luận: `gh issue comment <number> --repo Park-Hip/fanplay-studio --body-file <file>`.
- Đổi nhãn: `gh issue edit <number> --repo Park-Hip/fanplay-studio --add-label <label>` hoặc `--remove-label <label>`.
- Đóng: đăng kết quả bằng comment trước, rồi dùng `gh issue close <number> --repo Park-Hip/fanplay-studio`.

Nội dung nhiều dòng dùng file UTF-8 và `--body-file`.
Xuất bản kế hoạch đã duyệt thành các issue theo thứ tự phụ thuộc; không sửa hoặc đóng issue cha khi chia ticket.
Liên kết ticket con bằng native sub-issues khi phù hợp, hoặc ghi `Part of #<parent>` khi tính năng không khả dụng.
Quan hệ chặn dùng native issue dependencies; nếu không khả dụng, ghi `Blocked by: #<number>` ở đầu ticket.
Agent chỉ bắt đầu ticket `ready-for-agent` khi mọi blocker đã đóng.
Khi skill yêu cầu publish hoặc fetch ticket, tạo hoặc đọc GitHub Issue theo quy ước trên.

## Pull requests as a triage surface

**PRs as a request surface: no.**
