"Ở máy tôi chạy mà." Bạn viết ứng dụng bằng Python 3.12, còn máy chủ có 3.8 vì một hệ thống khác cần đúng bản đó. Nâng lên thì hệ thống kia chết, hạ xuống thì ứng dụng của bạn chết.

```scene docker-lifecycle 1
# Lấy khuôn về, rồi đúc ra một cái hộp.
```

Mã nguồn chỉ là một phần của thứ đang chạy. Thư viện, phiên bản và file cấu hình nằm trên máy, không nằm trong kho Git.

## Những cách cũ

Tài liệu cài đặt có ba mươi bước, và bước 17 đã cũ. Script cài đặt đỡ hơn, nhưng nó chạy trên những máy vốn đã khác nhau. Cho mỗi ứng dụng một máy ảo thì hết đụng độ, đổi lại ứng dụng nhỏ nào cũng phải nuôi cả một hệ điều hành.

```guess
? Container có phải là một máy ảo thu nhỏ không?
- Phải, nó có hệ điều hành riêng
+ Không, nó là một chương trình được ngăn riêng
= Nó dùng chung nhân với máy bên ngoài, nên mở nhanh như mở một chương trình.
```

Docker gói ứng dụng cùng mọi file nó cần thành một cái khuôn không đổi, gọi là image. Mỗi lần chạy là một cái hộp đúc ra từ khuôn, gọi là container.

```scene docker-lifecycle 2 3
# Nhiều hộp từ một khuôn, rồi xóa bớt một hộp.
```

## Đồ trong hộp mất theo hộp

Hộp được xóa và tạo lại thường xuyên, mỗi lần có bản mới. Đây là chỗ ai cũng vấp một lần.

```scene docker-resources 1 2
# Ghi một dòng vào hộp, rồi thay hộp mới.
```

Mọi file ứng dụng ghi ra đều nằm trong hộp. Muốn giữ thì phải để ở một ổ bên ngoài, gọi là volume.

```scene docker-resources 3 4
# Cùng việc đó, nhưng dữ liệu nằm ngoài hộp.
```

Hộp cũng kín với bên ngoài. Muốn trình duyệt vào được, bạn phải mở cổng, ví dụ `-p 127.0.0.1:8080:80`. Bỏ phần `127.0.0.1` là máy khác trong mạng cũng vào được, kể cả database bạn chỉ định dùng một mình.

```guess
? Bạn chạy image có thẻ "latest" hôm nay và tháng sau. Có giống nhau không?
- Giống, cùng một tên
+ Có thể khác
= "latest" chỉ là một cái nhãn, và người ta dán nó sang bản mới. Hãy ghi rõ phiên bản.
```

## Cái giá, và khi nào không cần

Khuôn cũ mang theo thư viện cũ cùng lỗ hổng của nó, nên phải dựng lại định kỳ. Vì dùng chung nhân, container ngăn cách yếu hơn máy ảo. Ai điều khiển được Docker cũng gần như có toàn quyền trên máy đó.

Một chương trình chạy một mình trên một máy thì cứ chạy thẳng. Còn nếu có năm container phải bật đúng thứ tự, gõ tay sẽ sớm sai. Đó là chuyện của [Docker Compose](/articles/compose).

## Đọc thêm: buổi demo năm 2013 và phần bên trong

Nhân Linux vốn có sẵn hai thứ. Namespace cho mỗi chương trình thấy một danh sách tiến trình, mạng và cây thư mục riêng, còn cgroup giới hạn CPU và bộ nhớ. Docker dựa vào chúng, theo [tài liệu chính thức](https://docs.docker.com/get-started/docker-overview/).

Ngày 15 tháng 3 năm 2013, Solomon Hykes [trình diễn Docker lần đầu trước công chúng](https://www.docker.com/blog/docker-nine-years-young/) tại PyCon. Lúc đầu nó dựa vào LXC. [Bản 0.9](https://www.docker.com/blog/docker-0-9-introducing-execution-drivers-and-libcontainer/) tháng 3 năm 2014 có thư viện riêng để nói chuyện thẳng với nhân.

Image gồm nhiều lớp xếp chồng, và các image dùng chung được lớp giống nhau. Khi chạy, Docker đặt thêm một lớp mỏng cho phép ghi ở trên cùng. Xóa container là xóa lớp mỏng đó.

## Đến lượt bạn làm hỏng

Mở [lab về khuôn và hộp](/workspace/docker-lifecycle), tạo hai container trùng tên và đọc câu từ chối. Sau đó sang [lab về dữ liệu khi xóa container](/workspace/docker-resources), đặt hai container ở hai mạng khác nhau rồi cho chúng gọi nhau.
