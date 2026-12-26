Người mới hỏi cách chạy dự án. Bạn gửi một đoạn chat: tạo mạng, chạy database, chờ một chút, rồi chạy API. Họ hỏi một chút là bao lâu, và bạn chỉ biết đáp "tới khi hết lỗi".

```scene docker-compose 1
# Bật cả ba phần cùng lúc, không ai chờ ai.
```

Câu "chờ một chút" là một vấn đề thật. Database đã bật, nhưng chưa sẵn sàng trả lời.

## Từ đoạn chat đến một file

Bước cải tiến đầu tiên thường là một file `start.sh`, và nó chạy tốt đúng một lần. Lần thứ hai, mạng và container đã có sẵn nên lệnh nào cũng báo lỗi. Compose đi hướng khác: bạn không viết các bước, bạn viết kết quả mình muốn vào một file.

```guess
? Bạn chạy docker compose up -d hai lần liền. Lần hai làm gì?
- Báo lỗi vì đã có sẵn
- Tạo thêm một bộ nữa
+ Không làm gì, vì mọi thứ đã đúng
= Compose so file với những gì đang có. Thiếu thì tạo, khác thì tạo lại, đúng rồi thì để yên.
```

## Đã bật chưa chắc đã sẵn sàng

Compose có `depends_on` để xếp thứ tự. Nhưng [mặc định nó chỉ chờ container chạy](https://docs.docker.com/compose/how-tos/startup-order/), không chờ chương trình bên trong.

Muốn chờ thật, bạn dạy Docker cách hỏi thăm database, gọi là healthcheck. Rồi ghi ở API điều kiện `service_healthy`.

```scene docker-compose 2
# Sửa một dòng: api chờ đèn xanh của db.
```

Cách này có mặt trái. Nếu database không bao giờ khỏe thì API không bao giờ bật.

```scene docker-compose 3
# Một ngày xấu: đèn của db không chịu xanh.
```

Khi gặp `dependency failed to start`, hãy đọc tên container trong câu đó và xem log của chính nó. Log của API trống trơn, vì API chưa từng chạy.

```guess
? Trong container của API, gọi database bằng địa chỉ nào?
- localhost
+ db, tức tên của service
= Trong container, localhost là chính container đó. Compose cho các phần gọi nhau bằng tên.
```

Thứ tự này cũng chỉ đúng lúc khởi động. Nửa đêm database tự khởi động lại thì `depends_on` không giúp gì. Ứng dụng vẫn phải biết tự nối lại.

## Chỗ Compose dừng lại

Compose lo cho một máy. Máy đó chết thì cả nhóm chết, và không ai chuyển chúng sang máy khác. Lúc cập nhật cũng có một khoảng trống nhỏ khi khách nhận lỗi.

```guess
? Lệnh docker compose down có xóa dữ liệu trong volume không?
- Có
+ Không, trừ khi thêm -v
= down xóa container và mạng, còn volume được giữ. Thêm -v là xóa luôn volume, và lệnh không hỏi lại.
```

Với công cụ nội bộ hay trang ít khách, một máy là đủ, và [tài liệu của Docker](https://docs.docker.com/compose/how-tos/production/) cũng khuyên bắt đầu như vậy. Cần nhiều máy và cần người canh thì đó là chuyện của [Kubernetes](/articles/kubernetes).

Ngược lại, dự án chỉ có một container thì một lệnh `docker run` trong README là đủ. Đừng thêm file khi chưa cần.

## Đọc thêm: từ Fig tới Compose

Một công ty nhỏ ở London tên Orchard viết công cụ này và đặt tên là Fig. Tháng 7 năm 2014, [Docker mua lại Orchard](https://www.businesswire.com/news/home/20140723005443/en/Docker-Acquires-Orchard-to-Extend-Platform-Leadership). Tháng 2 năm 2015, bản 1.1.0 [đổi tên Fig thành Docker Compose](https://github.com/docker/compose/releases/tag/1.1.0).

Bản viết lại bằng Go sau đó biến nó thành lệnh `docker compose` ngày nay, theo [lịch sử trong tài liệu](https://docs.docker.com/compose/intro/history/).

Compose cũng cho chia các phần vào nhiều mạng. Web chung mạng với API, API chung mạng với database. Ai chiếm được web thì vẫn chưa chạm được vào dữ liệu.

## Đến lượt bạn làm hỏng

Mở [lab về API chết lúc khởi động](/workspace/docker-compose) rồi dán file `compose.yaml` của chính bạn. File được đọc ngay trong trình duyệt và không gửi đi đâu. Thử tắt database và xem ai hỏng theo.
