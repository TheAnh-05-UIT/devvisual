Người mới vào nhóm hỏi cách chạy dự án trên máy mình. Bạn gửi một đoạn chat: tạo hai network, tạo volume, chạy database, chờ một chút, chạy API với sáu biến môi trường, rồi chạy web. "Chờ một chút là bao lâu?" "Tới khi hết lỗi."

Buổi chiều người đó vẫn chưa chạy được, vì bạn quên nói tới một biến môi trường mà máy bạn đã đặt sẵn từ năm ngoái.

## Từ lịch sử lệnh đến một file

[Docker](/articles/docker) cho phép đóng gói từng phần. Nhưng một ứng dụng thật thường là vài phần nối với nhau, và cách nối chỉ nằm trong đầu người gõ lệnh hoặc trong lịch sử của terminal.

Bước cải tiến đầu tiên của mọi nhóm là một file `start.sh`. Nó khá hơn lời nhắn, cho tới lần chạy thứ hai: network đã tồn tại nên lệnh báo lỗi, container trùng tên nên lệnh báo lỗi. Bạn thêm các câu kiểm tra, rồi viết `stop.sh`, rồi sửa một biến và không biết phải tạo lại những container nào.

Script mô tả các bước. Thứ bạn muốn mô tả lại là kết quả: có ba service này, nối như thế này.

Một công ty nhỏ ở London tên Orchard viết công cụ theo hướng đó và đặt tên là Fig. Tháng 7 năm 2014, [Docker mua lại Orchard](https://www.businesswire.com/news/home/20140723005443/en/Docker-Acquires-Orchard-to-Extend-Platform-Leadership). Tháng 2 năm 2015, bản 1.1.0 [đổi tên Fig thành Docker Compose](https://github.com/docker/compose/releases/tag/1.1.0), và `fig.yml` thành `docker-compose.yml`. Bản viết lại bằng Go ra mắt sau đó biến nó thành lệnh `docker compose` ngày nay, theo [lịch sử trong tài liệu của Docker](https://docs.docker.com/compose/intro/history/).

## Mô tả thay vì ra lệnh

File `compose.yaml` liệt kê các service. Mỗi service ghi image, cổng, biến môi trường, network và volume của nó. Bạn chạy một lệnh, `docker compose up -d`, và Compose so điều bạn viết với những gì đang có trên máy. Thiếu thì tạo. Khác thì tạo lại. Đúng rồi thì để yên.

Nhờ vậy bạn chạy lệnh đó mười lần cũng không sao, và đó chính là chỗ script chịu thua.

```demo docker-compose
# Một lệnh dựng cả nhóm, theo đúng thứ tự phụ thuộc.
$ docker compose up -d
$ docker compose ps -a
```

Trong sơ đồ, mỗi mảng màu là một network. Web và API chung một network. API và database chung một network khác. Web và database không chung network nào nên không gọi nhau được, và đó là chủ ý: nếu ai chiếm được web, họ chưa chạm được vào dữ liệu.

Tên service cũng là tên để gọi. Trong API, địa chỉ của database là `db`, không phải `localhost`. Đây là lỗi hay gặp nhất khi chuyển một ứng dụng vào Compose: trong container, `localhost` là chính container đó.

## "Đã bật" khác "đã sẵn sàng"

Câu "chờ một chút" trong lời nhắn ở đầu bài là một vấn đề thật. PostgreSQL mất vài giây từ lúc container chạy tới lúc nhận kết nối. API khởi động trong lúc ấy sẽ lỗi rồi thoát.

Compose có `depends_on` để xếp thứ tự, nhưng [mặc định nó chỉ chờ container chạy](https://docs.docker.com/compose/how-tos/startup-order/), không chờ dịch vụ bên trong sẵn sàng. Muốn chờ thật, bạn viết healthcheck cho database, ví dụ chạy `pg_isready`, và ghi điều kiện `service_healthy` ở API.

Điều kiện đó cũng tạo ra một kiểu hỏng mới. Healthcheck không đạt thì API không bao giờ được bật, và lỗi hiện ra ở chỗ API trong khi nguyên nhân nằm ở database.

```demo docker-compose
# db không khỏe thì api không được bật. Tìm nguyên nhân ở đâu?
$ health fail db
! docker compose up -d
$ docker compose ps -a
$ health pass db
$ docker compose up -d
```

Khi gặp `dependency failed to start`, hãy đọc tên container nằm trong câu đó, rồi xem log của chính nó. Log của API trống trơn vì API chưa từng chạy.

Thứ tự khởi động cũng chỉ đúng lúc khởi động. Hai giờ sáng database khởi động lại một mình, và `depends_on` không giúp gì. Ứng dụng vẫn phải biết tự kết nối lại.

## Dừng, xóa, và dữ liệu

`docker compose stop` dừng container và giữ chúng lại. `docker compose down` xóa container và network. Volume thì được giữ, nên dữ liệu còn nguyên ở lần chạy sau.

Thêm `-v` vào `down` là xóa luôn volume đã đặt tên. Trên máy cá nhân, đó là cách làm sạch nhanh. Gõ nhầm trên máy có dữ liệu thật thì chỉ còn bản sao lưu cứu được bạn. Lệnh này không hỏi lại.

## Chỗ Compose dừng lại

Compose làm việc với một máy. Máy đó chết thì cả nhóm chết, và không ai chuyển chúng sang máy khác. Nó tạo container theo lệnh của bạn rồi ra về, không đứng canh. Bạn có thể đặt `restart: unless-stopped` để Docker tự bật lại container vừa thoát, nhưng một container treo mà không thoát thì vẫn nằm đó.

Cập nhật phiên bản cũng có một khoảng trống: container cũ dừng, container mới bật, và khách ghé đúng lúc ấy nhận lỗi.

Với một công cụ nội bộ hay một trang ít khách, những điều đó chấp nhận được. [Tài liệu chính thức](https://docs.docker.com/compose/how-tos/production/) cũng nói cách dễ nhất để dùng Compose khi chạy thật là đặt mọi thứ trên một máy chủ. Khi bạn cần nhiều máy, cần cập nhật không gián đoạn và cần có người canh, bạn đã bước sang câu chuyện của [Kubernetes](/articles/kubernetes). Đừng bước sang trước khi cần.

Ngược lại, nếu dự án chỉ có một container và không cần volume hay network riêng, một lệnh `docker run` ghi trong README là đủ.

## Đến lượt bạn làm hỏng

Ở bài [Docker Compose](/workspace/docker-compose), hãy bật cả nhóm rồi tắt `db`, và xem lời gọi từ web còn đi được tới đâu. Sau đó cho healthcheck của `db` hỏng và chạy lại từ đầu. Bài cũng nhận file `compose.yaml` của chính bạn. File được đọc ngay trong trình duyệt và không gửi đi đâu, nên bạn có thể tìm thử xem dự án của mình có service nào đang đứng ở network không cần thiết.
