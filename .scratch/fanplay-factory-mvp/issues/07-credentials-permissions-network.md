# Credential, quyền và mạng

Type: research
Status: resolved
Blocked by: 04

## Question

Theo tài liệu GitHub App token, Actions và cache thì topology credential theo job hiện tại còn đường nào cho agent chạm quyền ghi ngoài nhánh việc, gồm cả nội dung issue độc hại không?

## Answer

Topology hiện tại chặn agent kế thừa trực tiếp GitHub token trong env của tiến trình con, nhưng vẫn còn đường cho agent chạm quyền ghi ngoài nhánh việc.
Đường nguy hiểm nhất là agent tự commit thay đổi vào executor hoặc workflow trước bước capture, rồi các job sau checkout nhánh issue và chạy lại code đó trong tiến trình có khóa riêng của GitHub App để mint token ghi repo.
Các đường còn lại gồm khóa riêng nằm cùng bước và job với agent, token trong argv của URL lệnh push, cache pnpm dùng chung cả ba job, artifact verify tải xuống job open-pr, prompt injection từ nội dung issue và mọi comment lắp nguyên văn vào prompt, mạng đi ra không giới hạn trong lúc agent chạy, và action ghim theo tag thay vì SHA.
Chi tiết từng đường kèm điều kiện kích hoạt và mức còn lại nằm ở [credentials-permissions-network.md](../../../factory/raw/credentials-permissions-network.md).
