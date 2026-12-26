Một khách hàng nhắn: "web chết rồi". Bạn mở thử thì vẫn chạy. Khách gửi ảnh màn hình, trên đó ghi không tìm thấy máy chủ. Một khách khác cũng nói web chết, nhưng ảnh của họ ghi 404. Hai người dùng cùng một câu để nói về hai chuyện không liên quan gì nhau.

Để biết phải sửa ở đâu, bạn cần biết trình duyệt đã đi được tới đâu trước khi dừng.

## Trước khi có trang web

Ở CERN cuối những năm 1980, thông tin không thiếu. Nó nằm rải trên nhiều máy, nhiều loại phần mềm, và nhà khoa học ở các viện khác nhau phải tự tìm cách lấy của nhau. Biết tài liệu ở máy nào chưa đủ, bạn còn phải biết cách đăng nhập và biết chương trình trên máy đó.

Tháng 3 năm 1989, Tim Berners-Lee viết bản đề xuất đầu tiên cho thứ sau này thành World Wide Web. Theo [lịch sử của CERN](https://home.cern/science/computing/the-birth-of-the-web/short-history-web/), Web được nghĩ ra để đáp ứng nhu cầu tự động chia sẻ thông tin giữa các nhà khoa học ở nhiều trường và viện. Cuối năm 1990, máy chủ và trình duyệt đầu tiên đã chạy. Tháng 8 năm 1991, phần mềm được giới thiệu trên các nhóm tin Internet.

Ngày 30 tháng 4 năm 1993, CERN cho phép mọi người dùng mã nguồn miễn phí. Cuối năm đó có hơn 500 máy chủ web được biết tới.

Điều khéo là Web không làm lại từ đầu. Tên miền đã có, cách truyền dữ liệu tin cậy cũng đã có. Berners-Lee thêm một lớp mỏng lên trên: một cách ghi địa chỉ, gọi là URL, và một cách hỏi xin tài liệu, gọi là HTTP.

## Ba câu hỏi nối tiếp nhau

Khi bạn gõ `http://learn.test/`, trình duyệt phải trả lời ba câu, đúng thứ tự.

Câu thứ nhất: máy này ở đâu? `learn.test` là tên cho người đọc. Mạng chỉ chuyển gói tin theo số, ví dụ `192.0.2.10`, gọi là địa chỉ IP. Trình duyệt hỏi hệ thống DNS để đổi tên thành số.

Câu thứ hai: máy đó có nghe không? Một máy có thể chạy nhiều dịch vụ, mỗi dịch vụ đợi ở một số gọi là cổng. Web không mã hóa dùng cổng 80. Trình duyệt gửi một gói SYN, máy chủ đáp SYN-ACK, trình duyệt gửi ACK. Ba bước này gọi là bắt tay TCP, sau đó hai bên có một đường truyền giữ đúng thứ tự.

Câu thứ ba: cho tôi trang này. Lúc này HTTP mới xuất hiện. Trình duyệt gửi `GET /`, máy chủ trả một mã trạng thái cùng nội dung. Mã 200 là có, 404 là không tìm thấy tài nguyên đó.

```demo network-request
# Một yêu cầu thành công: tra tên, bắt tay, rồi mới tới HTTP.
$ request http://learn.test/
```

Mỗi tầng chỉ dùng tầng ngay dưới. HTTP không cần biết gói tin đi qua mấy router. TCP không biết nó đang chở một trang web hay một bức ảnh. Nhờ vậy người ta thay được từng phần: đổi cáp quang lấy wifi mà không phải sửa trình duyệt.

## Đọc lỗi theo thứ tự

Vì các câu hỏi nối tiếp nhau, lỗi ở một câu cho bạn biết mọi câu trước nó đã ổn. Khách thứ nhất dừng ở câu một: tên không đổi được thành số. Có thể họ gõ nhầm, có thể DNS của họ có vấn đề. Máy chủ của bạn chưa hề nhận được gì, nên đọc log ở đó sẽ không thấy gì cả.

Khách thứ hai đã đi hết ba câu. Mã 404 do chính máy chủ của bạn trả về, nghĩa là DNS đúng, đường truyền đúng, ứng dụng đang sống. Chỉ có đường dẫn là sai, hoặc trang đó đã bị xóa.

```demo network-request
# Hai kiểu "web chết": một kiểu dừng ở DNS, một kiểu đi tới tận máy chủ.
! request http://missing.test/
$ request http://learn.test/missing
```

Còn một kiểu ở giữa: tra được tên nhưng không kết nối được. Nếu lỗi hiện ra ngay, thường là máy chủ sống nhưng không có chương trình nào nghe ở cổng đó. Nếu phải chờ rất lâu, thường là có gì đó trên đường lặng lẽ bỏ gói tin.

Khi điều tra ngoài đời, bạn cũng đi theo thứ tự ấy. `dig` hỏi riêng câu thứ nhất. `nc -v máy cổng` hỏi riêng câu thứ hai. `curl -v` hỏi cả ba và in ra từng bước. Đi từ dưới lên giúp bạn không ngồi sửa ứng dụng khi lỗi nằm ở tên miền.

## Những vấn đề nó tạo ra

Cách xếp tầng này có giá của nó. Mỗi câu hỏi là ít nhất một lượt đi và về. Người dùng ở xa máy chủ phải trả khoản đó cho DNS, rồi cho TCP, rồi cho mã hóa, trước khi thấy chữ đầu tiên. Vì thế trình duyệt cố dùng lại kết nối cũ và nhớ kết quả DNS, và chính bộ nhớ đó lại đẻ ra kiểu lỗi "máy tôi thì vào được".

HTTP cũng không nhớ ai với ai. Mỗi yêu cầu đứng một mình, nên muốn biết bạn đã đăng nhập, trang web phải gửi kèm cookie mỗi lần. Và ở dạng gốc, HTTP để nguyên chữ trên đường truyền, ai ngồi giữa cũng đọc được. HTTPS ra đời để vá chỗ này.

Mô hình hỏi rồi đáp cũng không hợp với mọi việc. Trò chơi hay cuộc gọi cần dữ liệu đi liên tục hai chiều, và thà mất một mẩu còn hơn đứng chờ nó. Những việc đó dùng WebSocket, UDP hoặc các giao thức dựng trên UDP. Hai dịch vụ nội bộ trao đổi hàng loạt công việc chậm thì nên dùng hàng đợi, để bên nhận chết một lúc cũng không mất việc.

## Đến lượt bạn làm hỏng

Ở bài [Từ DNS đến HTTP](/workspace/network-request), hãy xin một tên không tồn tại rồi xin một trang không tồn tại. Hai lỗi dừng ở hai chỗ khác nhau trên sơ đồ. Đếm xem mỗi lần có bao nhiêu gói tin đã đi trước khi mọi thứ dừng.

Sau đó bạn có thể đi sâu vào từng tầng, bắt đầu với [DNS](/articles/dns).
