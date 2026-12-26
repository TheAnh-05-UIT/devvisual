Hai giờ sáng, một máy chủ chết. Người trực tỉnh dậy, mở sổ tay xem thứ gì từng chạy ở đâu, rồi chạy lại từng cái. Bốn mươi phút.

```scene kubernetes-self-healing 1 2
# Một bản duy nhất, và máy của nó mất điện.
```

Tuần sau, máy khác chết. Vẫn quyển sổ ấy, vẫn người ấy. Bản duy nhất chết thì trang web chết, và phải có ai đó dựng lại.

## Ra lệnh một lần thì chưa đủ

Cách đỡ hơn sổ tay là script: đăng nhập từng máy và chạy lệnh. Nó chạy tốt khi mọi máy đều sống, và dừng giữa chừng khi máy thứ ba không trả lời. Cả hai đều ra lệnh một lần rồi thôi, còn máy móc thì cứ thay đổi.

```guess
? Bạn nói với cụm "tôi muốn ba bản", rồi tay xóa mất một bản. Chuyện gì xảy ra?
- Còn hai bản, vì bạn vừa xóa
+ Cụm tạo ngay một bản khác
= Bạn đã khai báo muốn ba. Cụm thấy thiếu là bù, và không cần biết vì sao thiếu.
```

Ý tưởng của Kubernetes là đừng ra lệnh, hãy nói điều bạn muốn. Nó ghi lại, rồi liên tục so với thực tế: thiếu thì tạo, thừa thì bớt.

```scene kubernetes-self-healing 3
# Cùng sự cố, nhưng lần này khai báo ba bản.
```

Khách không cần biết bản nào đang sống. Họ gọi vào một địa chỉ đứng yên phía trước, gọi là Service, và nó chỉ dẫn tới những bản sẵn sàng.

## Tự phục hồi không có nghĩa là tức thì

Khi một máy im lặng, cụm không biết nó chết hay chỉ đứt mạng. [Theo mặc định](https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/), nó chờ năm phút rồi mới dựng bản thay thế ở chỗ khác. Trong lúc đó các bản còn lại phải gánh hết khách.

```scene kubernetes-self-healing 4
# Sáng ra, máy hỏng được bật lại.
```

Có một cái bẫy nữa: bản nào được coi là "sẵn sàng" do bạn định nghĩa. Nếu không khai báo cách kiểm tra, bản vừa bật là được đón khách, kể cả khi nó trả lỗi cho mọi người.

```guess
? Bạn đổi sang phiên bản mới nhưng gõ nhầm số, nên không tải được. Trang web có chết không?
- Có, bản cũ đã bị thay
+ Không, bản cũ vẫn phục vụ
= Cụm chỉ bớt bản cũ khi bản mới đã sẵn sàng. Lần cập nhật kẹt lại và chờ bạn xử lý.
```

## Khi nào không nên dùng

Mỗi bộ phận của Kubernetes là thêm một thứ phải học và có thể hỏng. Nó cũng [không kèm sẵn](https://kubernetes.io/docs/concepts/overview/) database, và không dựng ứng dụng từ mã nguồn cho bạn.

Có một máy và vài container thì [Compose](/articles/compose) là đủ. Ứng dụng lưu file trên ổ đĩa của chính nó thì hãy sửa trước, vì ba bản sẽ cho ba bộ file khác nhau. Kubernetes bắt đầu đáng công khi bạn có nhiều máy và nhiều người cùng triển khai.

## Đọc thêm: Borg và phần bên trong

Theo [nhóm Kubernetes](https://kubernetes.io/blog/2015/04/borg-predecessor-to-kubernetes/), Google đã chạy công việc trong container hơn một thập kỷ bằng một hệ thống nội bộ tên Borg. [Commit đầu tiên](https://kubernetes.io/blog/2024/06/06/10-years-of-kubernetes/) của Kubernetes ra ngày 6 tháng 6 năm 2014. Trong nhóm đầu có Joe Beda, Brendan Burns và Craig McLuckie.

Một máy trong cụm gọi là node. Đơn vị nhỏ nhất được xếp lên node là Pod, thường chứa một container. Bản khai báo "ba bản của web" gọi là Deployment.

Bên trong có nhiều chương trình nhỏ: một cái đếm Pod, một cái chọn node, và kubelet trên mỗi node lo chạy container. Khi triển khai hỏng, hãy đọc phần Events của `kubectl describe pod`, rồi dùng `kubectl rollout undo` để quay lại.

## Đến lượt bạn làm hỏng

Mở [lab về máy chủ chết lúc 2 giờ sáng](/workspace/kubernetes-self-healing) và triển khai một phiên bản không tồn tại. Thử tìm nguyên nhân trước khi quay lui.
