Hai giờ sáng, máy chủ số 2 chết. Trên đó có một nửa số container của trang bán hàng. Người trực tỉnh dậy, mở sổ tay xem container nào từng chạy ở đâu, chọn một máy còn chỗ, chạy lại từng cái, rồi sửa cấu hình cân bằng tải. Bốn mươi phút.

Tuần sau, máy số 5 chết. Vẫn quyển sổ ấy, vẫn người ấy.

## Khi một máy không còn đủ

[Docker](/articles/docker) giúp một container chạy giống nhau ở mọi máy. Nó không trả lời câu hỏi container nên chạy ở máy nào, và ai để ý khi nó biến mất.

Cách đầu tiên là sổ tay hoặc bảng tính. Cách tiếp theo là script: đọc danh sách máy, đăng nhập từng cái, chạy lệnh. Script chạy tốt khi mọi máy đều sống. Nó dừng giữa chừng khi máy thứ ba không trả lời, và để lại một hệ thống nửa mới nửa cũ mà không ai biết chắc đang ở trạng thái nào.

Điểm yếu chung là cả hai đều ra lệnh một lần rồi thôi. Sau đó thế giới thay đổi, và không ai so lại.

## Bài học từ Google

Google gặp vấn đề này sớm hơn hầu hết mọi người. Theo [bài viết năm 2015 của nhóm Kubernetes](https://kubernetes.io/blog/2015/04/borg-predecessor-to-kubernetes/), công ty đã chạy công việc trong container hơn một thập kỷ, bằng một hệ thống nội bộ tên Borg. Nhiều người viết Kubernetes từng làm Borg.

[Commit đầu tiên của Kubernetes](https://kubernetes.io/blog/2024/06/06/10-years-of-kubernetes/) ra ngày 6 tháng 6 năm 2014, và vài ngày sau Eric Brewer giới thiệu dự án tại DockerCon. Trong nhóm đầu có Joe Beda, Brendan Burns và Craig McLuckie. Lần này nó là mã nguồn mở.

Ý tưởng cốt lõi nghe rất đơn giản: đừng ra lệnh, hãy nói điều bạn muốn. Bạn viết "tôi muốn ba bản của web". Kubernetes ghi lại, rồi liên tục so điều đó với thực tế. Thiếu một bản thì tạo thêm. Thừa thì xóa bớt. Nó không cần biết vì sao thiếu.

```demo kubernetes-self-healing
# Khai báo ba bản. Xóa một bản, và cụm tự bù lại.
$ kubectl apply -f web.yaml
$ kubectl get pods -o wide
$ kubectl delete pod web-5c8d-k2v9x
$ kubectl get pods -o wide
```

## Vòng lặp không ngủ

Vài cái tên cần biết. Một máy trong cụm gọi là node. Đơn vị nhỏ nhất được xếp lên node là Pod, thường chứa một container. Bản mô tả "ba bản của web" gọi là Deployment.

Phía sau có nhiều chương trình nhỏ, mỗi cái canh một việc. Một cái đếm Pod và tạo thêm khi thiếu. Một cái, gọi là scheduler, chọn node còn chỗ cho Pod mới. Trên mỗi node có kubelet, lo chạy container thật và báo tình hình về. Chúng không gọi nhau trực tiếp. Tất cả cùng đọc và ghi vào một nơi chung, nên một chương trình khởi động lại cũng không làm mất kế hoạch.

Pod mới có tên mới và địa chỉ mới. Vậy khách gọi vào đâu? Vào Service, một địa chỉ đứng yên phía trước, luôn biết Pod nào đang sẵn sàng. Đây là phần thay cho việc sửa cấu hình cân bằng tải lúc hai giờ sáng.

Khi cả một node mất, câu chuyện có thêm một khoảng chờ. Cụm không phân biệt được máy chết với máy chỉ mất mạng tạm thời. [Theo mặc định](https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/), Pod được chờ năm phút trước khi bị thay ở chỗ khác. "Tự phục hồi" vì thế không có nghĩa là tức thì. Trong năm phút ấy, các bản còn lại phải gánh hết tải.

```demo kubernetes-self-healing
# Mất một node: Service tránh Pod chết ngay, còn bản thay thế đến sau.
setup: kubectl apply -f web.yaml
$ node stop node-2
$ curl http://web
$ kubectl get pods -o wide
```

## Khi bản mới là bản hỏng

Vòng lặp này cũng lo việc nâng cấp. Bạn đổi phiên bản image trong bản mô tả, và cụm thay từng Pod: tạo bản mới, chờ nó sẵn sàng, mới bớt bản cũ.

Giả sử bạn gõ nhầm số phiên bản. Pod mới không tải được image và kẹt ở `ImagePullBackOff`. Vì nó không bao giờ sẵn sàng, cụm dừng thay tiếp, và các Pod cũ vẫn phục vụ khách. Việc triển khai hỏng nhưng trang web thì không.

Cụm không tự quay lui. Nó chờ bạn xem `kubectl describe pod`, đọc phần Events để biết lý do, rồi quyết định. `kubectl rollout undo` đưa bản mô tả về như cũ.

```demo kubernetes-self-healing
# Image 9.9 không tồn tại. Bản cũ vẫn phục vụ, lần triển khai thì kẹt.
setup: kubectl apply -f web.yaml
$ kubectl set image deployment/web web=shop:9.9
$ kubectl get pods
$ curl http://web
$ kubectl rollout undo deployment/web
```

Có một cái bẫy ở đây. Kubernetes chỉ biết Pod "sẵn sàng" theo định nghĩa của bạn. Nếu không viết readiness probe, container vừa bật là được coi như sẵn sàng, kể cả khi ứng dụng bên trong đang trả lỗi cho mọi khách. Khi đó nó sẽ rất chăm chỉ thay hết bản tốt bằng bản hỏng.

## Cái giá, và khi nào không nên dùng

Kubernetes nhiều bộ phận, và mỗi bộ phận là một thứ có thể hỏng. Để chạy một trang web nhỏ, bạn phải học Deployment, Service, Ingress, Secret, giới hạn tài nguyên, và cách đọc lỗi của từng thứ. Bản thân cụm cũng cần nâng cấp đều đặn.

[Tài liệu chính thức](https://kubernetes.io/docs/concepts/overview/) nói rõ những gì nó không làm: không dựng ứng dụng từ mã nguồn, không kèm sẵn database hay hàng đợi, không ép bạn dùng công cụ ghi log nào. Nó là nền để dựng hệ thống lên, chưa phải hệ thống hoàn chỉnh.

Vậy nên đừng dùng khi bạn có một máy và vài container. [Compose](/articles/compose) làm việc đó với một file ngắn. Cũng đừng dùng chỉ vì sợ máy chết, nếu ứng dụng của bạn lưu file trên ổ đĩa của chính nó: chạy ba bản sẽ cho ba bộ file khác nhau. Hãy sửa ứng dụng trước.

Nó bắt đầu đáng công khi bạn có nhiều máy, nhiều dịch vụ, nhiều người cùng triển khai, và cái giá của bốn mươi phút lúc hai giờ sáng đã trở nên quá đắt.

## Đến lượt bạn làm hỏng

Ở bài [Kubernetes tự phục hồi](/workspace/kubernetes-self-healing), hãy tắt một node trong lúc đang có khách, rồi bật lại và xem các Pod có quay về chỗ cũ không. Sau đó triển khai một phiên bản không tồn tại. Trước khi quay lui, thử tìm nguyên nhân chỉ bằng `kubectl get pods` và `kubectl describe pod`.
