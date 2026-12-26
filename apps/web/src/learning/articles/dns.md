Chiều thứ Sáu, bạn chuyển trang bán hàng sang máy chủ mới. Bạn sửa bản ghi DNS, mở trang trên máy mình, thấy giao diện mới, tắt máy cũ và về nhà. Mười phút sau điện thoại đổ chuông liên tục: một nửa khách vẫn đang vào chiếc máy vừa bị tắt.

Bạn không làm sai bước nào. Bạn chỉ quên rằng không ai đi báo cho cả Internet là địa chỉ đã đổi.

## Một file cho cả mạng

Thời mạng còn nhỏ, chuyện này đơn giản. Trung tâm thông tin mạng NIC giữ một file tên `HOSTS.TXT`, ghi tên và địa chỉ của mọi máy. Các máy khác tải file đó về qua FTP. Muốn có tên mới thì gửi yêu cầu cho NIC và chờ.

[RFC 1034](https://www.rfc-editor.org/rfc/rfc1034.html), viết năm 1987, kể vì sao cách đó hỏng. Số máy tăng thì file dài ra, mà số máy tải file cũng tăng, nên tổng băng thông phải trả tăng theo bình phương số máy. Các tổ chức tự quản máy của mình nhưng phải chờ NIC sửa file thì bên ngoài mới thấy. Họ cũng muốn tự đặt tên theo cách của mình.

Chia nhỏ việc tải qua vài tầng chỉ đỡ được một lúc. Vấn đề thật sự là một nơi phải biết hết mọi thứ.

## Chia việc theo dấu chấm

Lời giải được Paul Mockapetris mô tả lần đầu trong RFC 882 và 883, rồi chỉnh lại trong RFC 1034 và 1035. Ý tưởng cốt lõi nằm ngay ở dấu chấm: tên được chia thành cây, và mỗi nhánh giao cho một người quản lý riêng.

Đọc `www.example.com` từ phải sang trái. Ở gốc, có các máy chủ chỉ biết ai quản lý `.com`. Máy chủ của `.com` chỉ biết ai quản lý `example.com`. Máy chủ của `example.com` do chính chủ tên miền trông coi, và chỉ nó mới giữ địa chỉ của `www`. Không ai phải biết tất cả, và ai cũng sửa được phần của mình mà không xin phép.

Máy của bạn không tự đi hỏi ba nơi. Nó hỏi một máy trung gian gọi là resolver, thường nằm ở nhà mạng hoặc là một dịch vụ công cộng. Resolver chạy đi hỏi rồi mang câu trả lời về.

```demo dns-resolution
# Lần đầu, resolver phải hỏi đủ ba tầng.
$ dig www.example.com
```

Để ý hai câu trả lời đầu. Máy chủ gốc và máy chủ `.com` không đưa địa chỉ, chúng chỉ sang người khác. Cách làm này gọi là ủy quyền, và nó giữ cho các tầng trên cùng nhẹ việc.

## Nhớ để khỏi hỏi lại

Nếu lượt mở trang nào cũng đi đủ ba tầng thì máy chủ gốc sẽ quá tải và người dùng phải chờ. Vì vậy mỗi câu trả lời kèm một con số gọi là TTL, tính bằng giây. Trong khoảng đó, resolver được phép nhớ và trả lời ngay mà không hỏi ai.

Đây là chỗ buổi chiều thứ Sáu của bạn hỏng. Bản ghi cũ có TTL dài, và hàng nghìn resolver đã nhớ địa chỉ cũ. Bạn sửa bản ghi gốc, nhưng chúng chỉ hỏi lại khi bản nhớ hết hạn. Máy bạn vào đúng vì resolver của bạn tình cờ chưa nhớ gì.

```demo dns-resolution
# Đổi địa chỉ xong, resolver vẫn trả lời bằng bản cũ cho tới khi hết hạn.
setup: dig www.example.com
$ zone set www 203.0.113.20
$ dig www.example.com
$ dig @ns1.example.com www.example.com
$ wait 5m
$ dig www.example.com
```

Lệnh thứ ba trong sơ đồ là mẹo chẩn đoán đáng nhớ. Dấu `@` bảo `dig` bỏ qua resolver và hỏi thẳng máy chủ của miền. Nếu máy chủ gốc của miền nói số mới còn resolver nói số cũ, bản ghi của bạn đã đúng và việc còn lại là chờ.

Cách chuyển máy êm hơn là hạ TTL xuống vài chục giây từ trước, ít nhất bằng một lần TTL cũ. Chờ các bản nhớ dài hết hạn, rồi mới đổi địa chỉ, và để máy cũ chạy thêm một thời gian.

## Nhớ cả điều không có

Có một cái bẫy tinh vi hơn. Bạn mở `shop.example.com` để kiểm tra trước khi tạo bản ghi, nhận về lỗi, rồi mới đi tạo. Tạo xong mà vẫn lỗi. Lý do là resolver nhớ cả câu trả lời "tên này không tồn tại", gọi là NXDOMAIN.

[RFC 2308](https://www.rfc-editor.org/rfc/rfc2308.html) quy định thời gian nhớ câu phủ định đó, lấy từ bản ghi SOA của miền, và khuyên đặt từ một đến ba giờ. Bài học thực tế: tạo bản ghi trước, thử sau.

Cũng cần phân biệt NXDOMAIN với SERVFAIL. Câu đầu là lời khẳng định của người có thẩm quyền: không có tên này. Câu sau chỉ nói resolver không lấy được câu trả lời, ví dụ vì máy chủ của miền đã tắt. Tên có thể vẫn tồn tại.

## Vấn đề mới, và khi nào không nên dùng

DNS đổi sự chính xác tức thì lấy tốc độ và sức chịu đựng. Bản nhớ giúp trang của bạn sống qua lúc máy chủ tên gặp sự cố ngắn, và cũng chính nó làm thay đổi lan chậm. Không có nút nào xóa bộ nhớ đệm của cả thế giới.

Vì vậy đừng dùng DNS cho việc cần đổi trong vài giây. Muốn rút một máy hỏng ra khỏi vòng phục vụ ngay lập tức, hãy đặt một bộ cân bằng tải phía trước. Địa chỉ trong DNS giữ nguyên, còn phía sau đổi lúc nào cũng được.

DNS gốc cũng không mã hóa và không tự chứng minh câu trả lời là thật. DNSSEC và DNS qua HTTPS được thêm vào sau để vá hai chỗ đó, và bài này không đi vào chúng.

## Đến lượt bạn làm hỏng

Ở bài [DNS nhiều tầng và bộ nhớ đệm](/workspace/dns-resolution), hãy đổi địa chỉ của `www` ngay sau khi vừa tra nó, và xem người dùng vào nhầm máy trong bao lâu. Sau đó tắt máy chủ tên miền bằng `ns1 stop`. Lúc đầu mọi thứ vẫn chạy như không có gì. Hãy tìm xem khi nào nó mới thật sự hỏng, và vì sao.
