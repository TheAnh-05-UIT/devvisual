Sáng Chủ nhật, trang bán hàng mở ra một màn hình cảnh báo đỏ: kết nối không riêng tư. Không ai đụng vào máy chủ cả tuần. Ứng dụng chạy tốt, database chạy tốt. Chứng chỉ hết hạn lúc nửa đêm.

Người trực nói chứng chỉ đã được gia hạn tự động từ tháng trước, có log làm chứng. Cả hai điều đều đúng. Hãy xem vì sao.

## Bưu thiếp đi qua tay người lạ

HTTP gốc giống một tấm bưu thiếp. Router, wifi quán cà phê, nhà mạng, ai cầm nó cũng đọc được. Mật khẩu của bạn nằm ngay trên đó.

Người ta từng tự mã hóa trong từng ứng dụng, nhưng gặp ngay câu hỏi khó hơn chuyện mã hóa: làm sao biết đầu bên kia đúng là cửa hàng, chứ không phải người ngồi giữa đang giả làm cửa hàng? Mã hóa hoàn hảo với một kẻ mạo danh thì cũng vô ích.

Năm 1996, Alan Freier, Philip Karlton ở Netscape và Paul Kocher viết đặc tả SSL 3.0, nay lưu lại trong [RFC 6101](https://www.rfc-editor.org/rfc/rfc6101.html). SSL sau đó thành TLS, và bản 1.3 ra tháng 8 năm 2018 trong [RFC 8446](https://www.rfc-editor.org/rfc/rfc8446.html), do Eric Rescorla biên soạn. HTTPS là HTTP chạy bên trong đường ống đó.

TLS hứa ba điều. Bên kia đúng là người họ nhận. Người ở giữa không đọc được. Và nếu ai sửa một bit, hai bên sẽ biết.

## Ai làm chứng cho ai

Điều thứ nhất cần một người làm chứng. Trình duyệt mang sẵn danh sách những tổ chức nó tin, gọi là CA. Cửa hàng chứng minh với CA rằng mình đang quản lý tên miền, và nhận một chứng chỉ có chữ ký của CA. Khi bạn kết nối, máy chủ đưa chứng chỉ ra. Trình duyệt kiểm tra chữ ký, tên miền và ngày hết hạn. Sai một thứ là dừng, trước khi gửi đi bất cứ dữ liệu nào.

Chứng chỉ từng tốn tiền và phải làm tay, nên nhiều trang nhỏ bỏ qua. Let's Encrypt, do tổ chức phi lợi nhuận ISRG vận hành, [mở cho mọi người dùng thử](https://letsencrypt.org/2015/12/03/entering-public-beta.html) ngày 3 tháng 12 năm 2015: miễn phí và làm bằng máy. Chứng chỉ của họ mặc định sống [90 ngày](https://letsencrypt.org/docs/faq/), ngắn để giảm thiệt hại khi khóa bị lộ và để buộc mọi người tự động hóa.

Đó là nguồn gốc sự cố sáng Chủ nhật. Công cụ gia hạn đã ghi file mới xuống đĩa đúng hạn. Nhưng nginx đọc chứng chỉ vào bộ nhớ lúc khởi động và tiếp tục dùng bản cũ, cho tới khi có ai bảo nó nạp lại.

```demo https-load-balancer
# File mới đã nằm trên đĩa, nginx vẫn đưa ra bản cũ cho tới khi nạp lại.
$ cert expire
! curl https://shop.test/
$ certbot renew
! curl https://shop.test/
$ nginx -s reload
$ curl https://shop.test/
```

Cách phòng là gắn lệnh nạp lại vào bước gia hạn, và đặt cảnh báo dựa trên chứng chỉ mà người dùng thật sự nhận được. Đừng canh ngày trên file.

## Người gác cửa

Trong sơ đồ, nginx đứng giữa khách và các máy web. Vì sao cần nó?

Đầu những năm 2000, cách phổ biến là mỗi kết nối chiếm riêng một tiến trình của máy chủ. Theo [bài viết về kiến trúc nginx](https://aosabook.org/en/v2/nginx.html), một kết nối kiểu đó có thể ngốn hơn 1 MB bộ nhớ, kể cả khi khách chỉ đang chậm rãi tải trang qua đường truyền kém. Mười nghìn khách cùng lúc là một bài toán nổi tiếng, gọi là C10K.

Igor Sysoev viết những dòng đầu của nginx năm 2002 và phát hành năm 2004. Nginx dùng vài tiến trình, mỗi tiến trình trông nhiều kết nối và chỉ làm việc khi có dữ liệu đến. Nhờ rẻ như vậy, nó hợp để đứng ở cửa: giữ kết nối với mọi khách, lo phần TLS, rồi chia yêu cầu cho các máy phía sau.

Khi đứng ở cửa, nó làm được thêm một việc nữa. Một máy phía sau chết, nó chuyển yêu cầu sang máy khác. Khách không biết gì.

```demo https-load-balancer
# web2 tắt. Yêu cầu chạm phải nó được chuyển ngay sang máy còn sống.
$ docker stop web2
$ curl https://shop.test/
$ curl https://shop.test/
$ docker logs nginx
$ docker stop web1
$ curl https://shop.test/
```

Mặc định, [nginx](https://nginx.org/en/docs/http/ngx_http_upstream_module.html) gạt máy hỏng ra 10 giây sau một lần lỗi, rồi thử lại bằng yêu cầu của một khách thật. Bản mã nguồn mở không tự đi hỏi thăm sức khỏe các máy phía sau.

Khi không còn máy nào, khách nhận 502 Bad Gateway. Câu này có nghĩa rất cụ thể: người gác cửa còn sống, phía sau thì không. Đừng khởi động lại nginx. Hãy đọc log của nó để xem nó đã gọi ai và bị trả lời thế nào.

## Cái giá của cánh cửa chung

Mọi thứ đi qua một cửa thì cửa đó hỏng là hỏng tất cả. Hệ thống quan trọng cần ít nhất hai bộ cân bằng tải và một cách chuyển giữa chúng.

TLS kết thúc ở nginx cũng nghĩa là đoạn từ nginx tới ứng dụng có thể không mã hóa. Trong cùng một máy thì ổn. Qua mạng của người khác thì cần mã hóa tiếp.

Cơ chế thử lại cũng có mặt nguy hiểm. Với việc xem trang, gửi lại vô hại. Với việc trừ tiền, gửi lại có thể trừ hai lần. Vì thế nginx mặc định không thử lại một yêu cầu POST đã gửi đi.

Và HTTPS không nói gì về độ tử tế của trang web. Ổ khóa chỉ cho biết bạn đang nói chuyện riêng với đúng tên miền đó. Trang lừa đảo cũng xin được chứng chỉ cho tên miền của nó.

Bao giờ thì không cần tự dựng? Với một trang tĩnh hay một ứng dụng nhỏ trên nền tảng có sẵn HTTPS và cân bằng tải, dùng luôn của họ. Dựng thêm nginx ở trước chỉ khiến bạn có thêm một chứng chỉ để quên.

## Đến lượt bạn làm hỏng

Ở bài [HTTPS và cân bằng tải](/workspace/https-load-balancer), hãy làm chứng chỉ hết hạn, gia hạn mà không nạp lại, và nhận cùng một lỗi lần nữa. Rồi tắt lần lượt từng máy web. Khi nhận 502, đọc `docker logs nginx` trước khi sửa. Sau khi bật lại web2, đếm xem bao lâu nó mới được giao việc.
