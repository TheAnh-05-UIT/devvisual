Khách hàng là người đầu tiên báo trang bị chậm. Bạn đăng nhập vào máy thứ nhất, chạy `top`, thấy bình thường. Máy thứ hai cũng bình thường. Tới máy thứ bảy thì mọi thứ đã tự hết. Không ai biết chuyện gì vừa xảy ra, và chắc chắn nó sẽ quay lại.

Cái thiếu ở đây là trí nhớ. `top` chỉ nói về lúc này, còn câu hỏi của bạn là về hai mươi phút trước.

## Kiểm tra còn sống hay không

Cách giám sát lâu đời là hỏi từng máy một câu có hoặc không: còn sống không, đĩa đã đầy chưa. Công cụ như Nagios làm việc này tốt, và với một chục máy chủ có tên riêng thì đủ.

Cách kế tiếp là để ứng dụng tự gửi số đo về một nơi vẽ biểu đồ, như StatsD và Graphite. SoundCloud từng dùng bộ đó. Rồi họ tách hệ thống thành các dịch vụ nhỏ, và như [bài viết của Julius Volz và Björn Rabenstein](https://developers.soundcloud.com/blog/prometheus-monitoring-at-soundcloud) kể, họ có hàng trăm dịch vụ với hàng nghìn bản chạy, thay đổi liên tục. Bộ công cụ cũ bộc lộ nhiều giới hạn nghiêm trọng.

Khi các bản chạy sinh ra và mất đi mỗi giờ, câu hỏi cũng đổi. Bạn không còn hỏi "máy số 7 thế nào", bạn hỏi "dịch vụ thanh toán, tính trên mọi bản đang chạy, có bao nhiêu phần trăm lỗi".

## Đi hỏi, thay vì chờ báo

Dự án Prometheus bắt đầu ở SoundCloud năm 2012 và được giới thiệu rộng rãi tháng 1 năm 2015. Năm 2016 nó [vào Cloud Native Computing Foundation](https://prometheus.io/docs/introduction/overview/), là dự án thứ hai sau Kubernetes.

Nó có hai ý chính. Thứ nhất, mỗi số đo có tên và một bộ nhãn, ví dụ dịch vụ nào, máy nào, mã lỗi nào. Nhờ nhãn, bạn cộng gộp hay tách ra theo chiều nào cũng được lúc đặt câu hỏi, không phải nghĩ trước.

Thứ hai, Prometheus tự đi lấy số. Mỗi ứng dụng mở một trang chữ đơn giản, thường ở `/metrics`, và Prometheus ghé đọc theo chu kỳ. Với máy Linux, một chương trình nhỏ tên node_exporter mở trang đó thay cho máy.

Đi hỏi có một lợi điểm kín đáo: nếu hỏi mà không ai đáp, bạn biết ngay. Còn khi chỉ ngồi chờ báo cáo, sự im lặng có thể là bình yên, cũng có thể là máy đã chết.

```demo prometheus-alerts
# Từ lúc CPU tăng tới lúc điện thoại rung có nhiều chặng chờ.
$ load 95
$ wait 30s
$ wait 2m
```

## Hai phút đi đâu mất

Trong sơ đồ, CPU tăng mà không ai được báo ngay. Hãy cộng các chặng. Prometheus phải tới lượt đọc mới biết. Đọc xong nó xét quy tắc, và cảnh báo vào trạng thái chờ, gọi là pending, vì quy tắc có ghi `for: 1m`: phải quá tải liên tục một phút mới tính. Hết một phút, cảnh báo thành firing và sang Alertmanager. Nơi này [chờ thêm 30 giây](https://prometheus.io/docs/alerting/latest/configuration/) mặc định để gom các cảnh báo cùng nhóm vào một tin.

Từng khoảng chờ đều có lý do. Không có `for`, một đỉnh tải năm giây cũng đánh thức bạn. Không gom nhóm, một ổ cắm hỏng gửi bốn mươi tin nhắn. Nhưng chúng cộng lại, và bạn nên biết tổng số trước khi hứa với sếp rằng mình sẽ được báo "ngay lập tức".

Cũng có chỗ ngược lại: tải giảm trước khi đủ một phút thì cảnh báo biến mất và không ai được báo. Thường đó là điều bạn muốn.

## Sự im lặng nguy hiểm

Giờ tới kiểu hỏng khó chịu nhất. Quy tắc nói "báo khi CPU trên 80%". Máy chết hẳn, không còn số CPU nào cả. Không có số thì không có gì lớn hơn 80, và cảnh báo... tắt. Bảng theo dõi xanh trở lại đúng lúc mọi thứ tệ nhất.

```demo prometheus-alerts
# Đang báo động thì mất số đo: cảnh báo CPU tắt, dù chẳng có gì được sửa.
setup: load 95
setup: wait 2m
$ exporter stop
$ wait 5m
$ rule add InstanceDown
$ wait 2m
```

Prometheus tự ghi một số đo tên `up` cho mỗi lần đi hỏi: 1 là được, 0 là không. Vì vậy mọi hệ thống nên có một quy tắc riêng trên `up == 0`. Quy tắc đầu canh sự quá tải, quy tắc sau canh chính đôi mắt của bạn.

Còn một câu hỏi nữa: ai canh Prometheus? Nếu nó chết thì cũng chẳng có cảnh báo nào. Cách hay dùng là cho nó gửi một tín hiệu đều đặn ra một dịch vụ bên ngoài, và dịch vụ đó gọi bạn khi tín hiệu ngừng.

## Khi cảnh báo thành tiếng ồn

Công cụ này làm việc thêm cảnh báo trở nên quá dễ. Sau nửa năm, nhóm nhận hai trăm tin mỗi ngày, không ai đọc, và tin quan trọng nằm lẫn trong đó. Một cảnh báo đánh thức người chỉ nên có khi người đó phải làm gì ngay. Những thứ còn lại để trên biểu đồ.

Hãy ưu tiên báo theo điều khách cảm nhận được, như trang chậm hay lỗi nhiều. CPU 95% mà trang vẫn nhanh thì không đáng mất ngủ. Khi bảo trì, hãy tắt tiếng có thời hạn và có lý do, đừng xóa quy tắc rồi quên thêm lại.

Nhãn cũng có mặt trái. Mỗi tổ hợp nhãn là một dãy số riêng. Đưa mã khách hàng vào nhãn là tạo ra hàng triệu dãy, và Prometheus sẽ hết bộ nhớ.

[Tài liệu của Prometheus](https://prometheus.io/docs/introduction/overview/) nói rõ lúc không nên dùng: khi bạn cần chính xác tuyệt đối, ví dụ tính tiền theo từng yêu cầu. Nó đọc theo chu kỳ và chấp nhận bỏ sót. Nó cũng không cho biết vì sao một yêu cầu cụ thể bị chậm, việc đó cần log và trace. Còn với một trang cá nhân, một dịch vụ kiểm tra từ bên ngoài mỗi phút một lần là đủ.

## Đến lượt bạn làm hỏng

Ở bài [Từ quá tải đến tin nhắn](/workspace/prometheus-alerts), hãy đẩy CPU lên 95% và tua thời gian, đếm từng chặng cho tới khi điện thoại rung. Rồi tắt node_exporter giữa lúc đang báo động và xem cảnh báo tự biến mất. Thêm quy tắc InstanceDown, làm lại, và so hai lần.
