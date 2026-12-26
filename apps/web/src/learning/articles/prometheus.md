Khách là người đầu tiên báo trang bị chậm. Bạn đăng nhập từng máy, chạy `top`, máy nào cũng bình thường. Tới máy thứ bảy thì mọi thứ đã tự hết.

```scene prometheus-alerts 1
# Một màn hình ghi lại số đo, và một cái chuông canh nó.
```

Cái thiếu ở đây là trí nhớ. `top` chỉ nói về lúc này, còn câu hỏi của bạn là về hai mươi phút trước.

## Đi hỏi, thay vì chờ báo

Cách lâu đời là hỏi từng máy còn sống không, đĩa đầy chưa, và với chục máy thì đủ. Prometheus thì cứ vài giây lại ghé từng nơi, đọc số đo rồi ghi vào sổ. Số nào cũng kèm nhãn, nên bạn hỏi được "cả dịch vụ thanh toán có bao nhiêu phần trăm lỗi".

```guess
? Máy quá tải lúc 2 giờ đúng. Điện thoại có rung lúc 2 giờ đúng không?
- Có, cảnh báo là tức thì
+ Không, trễ một đến hai phút
= Màn hình phải tới lượt hỏi, chuông đợi đủ một phút, rồi nơi gửi tin chờ thêm để gom. Khoảng nào cũng có lý do.
```

Không chờ đủ một phút thì một đỉnh tải năm giây cũng đánh thức bạn. Không gom tin thì một ổ cắm hỏng gửi bốn mươi tin nhắn. Hãy biết tổng số trước khi hứa với sếp rằng mình sẽ được báo ngay.

## Sự im lặng nguy hiểm

Chuông được dặn: kêu khi CPU trên 80%. Giờ thử để máy chết hẳn.

```scene prometheus-alerts 2
# Đang báo động thì máy đứng hẳn.
```

Không có số thì không có gì lớn hơn 80. Màn hình yên trở lại đúng lúc mọi thứ tệ nhất.

Mỗi lần đi hỏi, Prometheus tự ghi một số tên `up`: 1 là có trả lời, 0 là không. Vì vậy hệ thống nào cũng nên có một chuông riêng canh `up == 0`.

```scene prometheus-alerts 3
# Thêm một chuông canh sự im lặng.
```

```guess
? Vậy ai canh chính Prometheus?
- Nó tự canh mình
+ Một dịch vụ khác ở bên ngoài
= Nó chết thì không chuông nào kêu. Người ta cho nó gửi tín hiệu đều đặn ra ngoài, và bên ngoài gọi bạn khi tín hiệu ngừng.
```

## Khi chuông thành tiếng ồn

Thêm chuông quá dễ, nên nửa năm sau nhóm nhận hai trăm tin mỗi ngày và không ai đọc nữa. Chỉ nên đánh thức người khi họ phải làm gì ngay.

```scene prometheus-alerts 4
# Máy chỉ khởi động lại. Có đáng gọi ai dậy không?
```

Hãy ưu tiên thứ khách cảm nhận được, như trang chậm hay nhiều lỗi. CPU 95% mà trang vẫn nhanh thì không đáng mất ngủ.

## Khi nào không nên dùng

Đừng dùng Prometheus để tính tiền: [tài liệu của nó](https://prometheus.io/docs/introduction/overview/) nói rõ nó đọc theo chu kỳ và chấp nhận bỏ sót. Nó cũng không cho biết vì sao một yêu cầu cụ thể bị chậm. Còn với trang cá nhân, một dịch vụ kiểm tra từ bên ngoài mỗi phút một lần là đủ.

## Đọc thêm: SoundCloud và nhãn

Prometheus bắt đầu ở SoundCloud năm 2012 và được giới thiệu rộng rãi tháng 1 năm 2015. [Bài viết của Julius Volz và Björn Rabenstein](https://developers.soundcloud.com/blog/prometheus-monitoring-at-soundcloud) kể rằng họ có hàng trăm dịch vụ với hàng nghìn bản chạy, và bộ StatsD cùng Graphite không còn kham nổi. Năm 2016 nó vào Cloud Native Computing Foundation, là dự án thứ hai sau Kubernetes.

Cảnh báo đang đếm giờ gọi là pending, kêu rồi gọi là firing. Alertmanager nhận nó và [chờ 30 giây](https://prometheus.io/docs/alerting/latest/configuration/) mặc định để gom tin.

Mỗi tổ hợp nhãn là một dãy số riêng. Đưa mã khách hàng vào nhãn là tạo ra hàng triệu dãy, và Prometheus sẽ hết bộ nhớ.

## Đến lượt bạn làm hỏng

Mở [lab về cảnh báo tắt đúng lúc máy chết](/workspace/prometheus-alerts), đẩy tải lên 95% và đếm từng khoảng chờ cho tới khi điện thoại rung.
