# Tách bằng chứng nghiệm thu khỏi agent tạo game

Fanplay tách agent tạo game khỏi bên giữ và đánh giá bằng chứng, vì code có vẻ đúng hoặc kết quả do game tự khai chưa chứng minh người chơi nhận được hành vi đúng.
Pipeline giữ kiểm thử dùng thao tác UI và ảnh của đúng bản build, còn critic bị chặn đọc source để đánh giá đầu ra quan sát được; tiêu chí chưa có bằng chứng phải chặn bàn giao.
Chấp nhận critic có ít ngữ cảnh chẩn đoán hơn và phải kiểm lại khi build đổi để giữ việc nghiệm thu độc lập với bên tạo game.
