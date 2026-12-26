"Ở máy tôi chạy mà." Bạn viết ứng dụng bằng Python 3.12. Máy chủ có Python 3.8, vì một hệ thống khác trên đó cần đúng bản ấy. Bạn nâng Python lên, ứng dụng của bạn chạy, còn hệ thống kia chết. Bạn hạ xuống, và mọi chuyện đổi vai.

Mã nguồn chỉ là một phần của thứ đang chạy. Phần còn lại gồm thư viện, phiên bản, file cấu hình, và chúng nằm trên máy, không nằm trong kho Git.

## Những cách đã thử

Cách đầu tiên là viết tài liệu cài đặt: ba mươi bước, bước 17 đã cũ. Khá hơn là viết script cài đặt. Nhưng script chạy trên một máy đã có sẵn nhiều thứ, và hai máy thì hiếm khi có sẵn giống nhau.

Cách thứ hai là cho mỗi ứng dụng một máy ảo. Máy ảo giải quyết được chuyện đụng độ, vì mỗi ứng dụng có riêng một hệ điều hành. Cái giá là mỗi ứng dụng phải khởi động và nuôi cả một hệ điều hành, kể cả khi nó chỉ là một dịch vụ nhỏ.

Trong khi đó nhân Linux đã có sẵn những thứ nhẹ hơn. Namespace cho một tiến trình thấy danh sách tiến trình, mạng và cây thư mục riêng. Cgroup giới hạn CPU và bộ nhớ của nó. Đã có công cụ như LXC dùng các tính năng này, nhưng chúng dành cho người quản trị hệ thống, và chưa trả lời câu hỏi của lập trình viên: làm sao gói ứng dụng của tôi rồi gửi đi?

## Một buổi demo năm phút

Ngày 15 tháng 3 năm 2013, Solomon Hykes [trình diễn Docker lần đầu trước công chúng](https://www.docker.com/blog/docker-nine-years-young/) tại hội nghị PyCon, và nói rằng với lập trình viên, đưa phần mềm lên máy chủ là việc khó. Docker lúc đầu dựa vào LXC. Đến [bản 0.9](https://www.docker.com/blog/docker-0-9-introducing-execution-drivers-and-libcontainer/) tháng 3 năm 2014, nó có thư viện riêng để nói chuyện thẳng với nhân.

Điểm mới nằm ở cách đóng gói. Docker tách hai khái niệm. Image là gói đã đóng: ứng dụng, thư viện và mọi file nó cần, không đổi được nữa. Container là một lần chạy image đó.

Hãy nghĩ tới công thức và món ăn. Từ một công thức nấu được nhiều đĩa, và làm rơi một đĩa không làm hỏng công thức.

```demo docker-lifecycle
# Một image, một container. Dừng container không xóa nó, cũng không đụng tới image.
$ docker pull busybox:1.37.0
$ docker run -d --name demo busybox:1.37.0 sleep 600
$ docker stop demo
$ docker ps -a
$ docker rm demo
```

## Bên trong một container

Container không phải máy ảo nhỏ. Theo [tài liệu của Docker](https://docs.docker.com/get-started/docker-overview/), nó là một tiến trình bình thường trên máy, được cách ly và dùng chung nhân với máy đó. Vì vậy nó mở nhanh như mở một chương trình.

Image gồm nhiều lớp xếp chồng. Mỗi lớp ghi phần thay đổi so với lớp dưới, và các image khác nhau dùng chung được lớp giống nhau, nên tải lần hai thường nhanh. Khi container chạy, Docker đặt thêm một lớp mỏng cho phép ghi lên trên cùng. Mọi file ứng dụng tạo ra nằm ở lớp mỏng đó.

Điều này dẫn tới sự cố mà ai cũng gặp một lần: xóa container là mất lớp mỏng. Nếu database ghi dữ liệu vào đó, dữ liệu đi theo. Dữ liệu cần giữ phải nằm trong volume, một chỗ lưu trữ sống lâu hơn container.

## Nối container với nhau

Cách ly tốt quá cũng thành phiền. Hai container mặc định không gọi nhau được bằng tên. Bạn tạo một network, gắn cả hai vào, và Docker lo phần tra tên trong network đó.

Từ ngoài vào thì cần thêm một thứ: công bố cổng. `-p 8080:80` nghĩa là ai gõ cổng 8080 của máy thật thì được chuyển vào cổng 80 của container. Không có dòng này, ứng dụng vẫn chạy khỏe nhưng trình duyệt của bạn không tới được.

```demo docker-resources
# client chưa chung network với web nên gọi không được, dù cả hai đều đang chạy.
setup: docker network create lab
$ docker run -d --name web --network lab -p 127.0.0.1:8080:80 busybox:1.37.0 httpd -f -p 80
$ docker run -d --name client busybox:1.37.0 httpd -f -p 80
! probe container client web
$ docker network connect lab client
$ probe container client web
```

Để ý phần `127.0.0.1` trong lệnh đầu. Nếu bỏ nó đi, Docker mở cổng trên mọi card mạng của máy. Trên một máy chủ có địa chỉ công cộng, database của bạn có thể lộ ra Internet mà bạn không hay.

## Những vấn đề mới

Docker chuyển rắc rối từ lúc cài sang những chỗ khác. Image cũ mang theo thư viện cũ cùng lỗ hổng của nó, nên bạn phải dựng lại định kỳ chứ không chỉ sửa mã của mình. Thẻ `latest` hôm nay và tháng sau là hai thứ khác nhau, và bạn sẽ mất một buổi chiều để nhận ra điều đó. Hãy ghi rõ phiên bản.

Vì chung nhân, cách ly của container yếu hơn máy ảo. Chạy mã của người lạ thì cần thêm lớp bảo vệ khác. Ai điều khiển được Docker trên máy cũng gần như có toàn quyền trên máy đó, nên đừng đưa quyền ấy cho một ứng dụng web.

Có lúc bạn không cần Docker. Một file chương trình duy nhất chạy trên một máy, không đụng ai, thì cứ chạy thẳng. Ứng dụng có giao diện cửa sổ cũng không hợp. Database của một hệ thống lớn chạy được trong container, nhưng phần khó là sao lưu và chuyển máy khi hỏng, và Docker không làm hộ phần đó.

Còn nếu bạn có năm container phải bật đúng thứ tự, đúng network và đúng volume, gõ tay năm lệnh dài sẽ sớm sai. Đó là câu chuyện của [Docker Compose](/articles/compose).

## Đến lượt bạn làm hỏng

Ở bài [Từ image đến container](/workspace/docker-lifecycle), hãy dừng một container rồi tạo lại cái mới trùng tên, và đọc kỹ thông báo từ chối. Sau đó sang bài [Mạng, cổng và volume](/workspace/docker-resources), cho hai container đứng ở hai network khác nhau rồi gọi nhau. Khi nó thất bại, hãy tìm lệnh sửa mà không phải xóa container nào.
