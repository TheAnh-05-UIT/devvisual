Sáng Chủ nhật, trang bán hàng hiện cảnh báo đỏ: kết nối không riêng tư. Người trực nói chứng chỉ đã gia hạn từ tháng trước, có log làm chứng. Cả hai đều đúng.

```scene https-load-balancer 2 3
# Thẻ hết hạn, bạn xin thẻ mới, và khách vẫn thấy lỗi.
```

Thẻ mới nằm trên đĩa. Tấm mà khách nhìn thấy lại là tấm nginx đang cầm trong tay.

## Bưu thiếp qua tay người lạ

HTTP gốc giống một tấm bưu thiếp: wifi quán cà phê, nhà mạng, ai cầm nó cũng đọc được mật khẩu của bạn. Mã hóa che được chữ, nhưng vẫn thiếu một điều: bên kia có đúng là cửa hàng không? Giữ bí mật thật kỹ với một kẻ mạo danh cũng vô ích.

```scene https-load-balancer 1
# Trước khi gửi gì, trình duyệt xem thẻ.
```

Vì vậy cần người làm chứng. Trình duyệt mang sẵn danh sách tổ chức nó tin, và cửa hàng nhận một tấm thẻ có chữ ký của họ. Trình duyệt kiểm tra chữ ký, tên miền và ngày hết hạn, sai một thứ là dừng.

```guess
? Trang có ổ khóa trên trình duyệt. Trang đó có đáng tin không?
- Có, đã được chứng nhận
+ Chưa chắc
= Ổ khóa chỉ nói bạn đang nói chuyện riêng với đúng tên miền đó. Trang lừa đảo cũng xin được thẻ cho tên miền của nó.
```

## Gia hạn là hai việc

Thẻ của Let's Encrypt mặc định sống [90 ngày](https://letsencrypt.org/docs/faq/), ngắn để giảm thiệt hại khi lộ khóa. Vì vậy ai cũng gia hạn bằng máy.

Nhưng nginx chỉ đọc thẻ lúc khởi động hoặc khi được bảo nạp lại. Hãy gắn lệnh nạp lại vào bước gia hạn, và canh tấm thẻ mà khách thật sự nhận được. Đừng canh ngày trên file.

```scene https-load-balancer 4
# Bảo nginx cầm tấm thẻ mới lên.
```

## Người gác cửa

nginx đứng trước các máy web để lo phần mã hóa và chia khách cho từng máy. Một máy phía sau chết, nó chuyển yêu cầu sang máy khác.

Mặc định, [nginx](https://nginx.org/en/docs/http/ngx_http_upstream_module.html) gạt máy hỏng ra 10 giây rồi thử lại bằng yêu cầu của một khách thật. Khách thường không nhận ra gì.

```guess
? Khách nhận "502 Bad Gateway". Có nên khởi động lại nginx không?
- Nên, nginx đang hỏng
+ Không, nginx còn sống, phía sau mới hỏng
= Chính nginx trả câu 502. Hãy đọc log của nó để biết nó đã gọi máy nào và bị trả lời ra sao.
```

## Cái giá, và khi nào không nên tự dựng

Mọi thứ đi qua một cửa thì cửa đó hỏng là hỏng tất cả. Hệ thống quan trọng cần ít nhất hai cửa.

Với một trang tĩnh hay ứng dụng nhỏ trên nền tảng đã có HTTPS, hãy dùng luôn của họ. Dựng thêm nginx phía trước chỉ cho bạn thêm một tấm thẻ để quên.

## Đọc thêm: SSL, Let's Encrypt và nginx

Năm 1996, Alan Freier, Philip Karlton ở Netscape và Paul Kocher viết đặc tả SSL 3.0, nay lưu trong [RFC 6101](https://www.rfc-editor.org/rfc/rfc6101.html). SSL sau thành TLS, và bản 1.3 ra tháng 8 năm 2018 trong [RFC 8446](https://www.rfc-editor.org/rfc/rfc8446.html). Let's Encrypt [mở cho mọi người dùng thử](https://letsencrypt.org/2015/12/03/entering-public-beta.html) ngày 3 tháng 12 năm 2015.

Igor Sysoev viết những dòng đầu của nginx năm 2002 và phát hành năm 2004. Theo [bài về kiến trúc nginx](https://aosabook.org/en/v2/nginx.html), kiểu máy chủ cũ có thể tốn hơn 1 MB bộ nhớ cho mỗi kết nối. Nginx cho mỗi tiến trình trông nhiều kết nối.

Gửi lại một yêu cầu xem trang thì vô hại, gửi lại một yêu cầu trừ tiền thì có thể trừ hai lần. Vì thế nginx mặc định không thử lại yêu cầu POST đã gửi đi.

## Đến lượt bạn làm hỏng

Mở [lab về chứng chỉ đã gia hạn](/workspace/https-load-balancer) và tắt lần lượt từng máy web. Khi nhận 502, đọc `docker logs nginx` trước khi sửa.
