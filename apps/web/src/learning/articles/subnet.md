Máy web gọi được máy cache. Nó không gọi được database. Đồng nghiệp ngồi bên cạnh thì gọi được database bình thường. Dây mạng tốt, tường lửa không chặn, database đang chạy. Bạn kiểm tra hai tiếng, và cuối cùng thấy một con số: máy web ghi `/24`, đáng lẽ phải là `/26`.

Vì sao một con số sau dấu gạch chéo lại làm hỏng đúng một đích và để yên đích khác?

## Khi một mạng phình to

Địa chỉ IP ban đầu chỉ có hai phần: mạng nào, và máy nào trong mạng đó. Mỗi tổ chức nhận một số mạng rồi cắm mọi máy vào. Khi tổ chức lớn lên, một mạng duy nhất bắt đầu gây khổ.

[RFC 950](https://www.rfc-editor.org/rfc/rfc950.html), do Jeffrey Mogul và Jon Postel viết tháng 8 năm 1985, liệt kê các lý do. Một nhóm nhỏ máy có thể chiếm gần hết băng thông chung. Mỗi tòa nhà có thể dùng một loại cáp khác nhau. Công nghệ mạng nội bộ có giới hạn về số máy và độ dài dây.

Người ta thử xin thêm số mạng, mỗi tòa nhà một số. Nhưng như vậy cả Internet phải biết đường tới từng tòa nhà của bạn, và bảng định tuyến ở khắp nơi dài thêm vì chuyện nội bộ của một trường đại học.

RFC 950 đề ra cách khác: bên ngoài vẫn thấy một mạng, bên trong tự chia. Phần "máy" của địa chỉ được cắt làm hai, một đoạn dành cho số subnet. Cần thêm một thông tin để biết cắt ở đâu, và đó là mask.

## Khi cả Internet phình to

Vài năm sau, vấn đề lặp lại ở cỡ lớn hơn. Số mạng khi đó chia theo lớp cứng. Lớp C chứa được 254 máy, lớp B chứa hơn 65 nghìn. Một công ty 500 người thấy C quá nhỏ, đành xin B rồi bỏ trống gần hết.

[RFC 4632](https://www.rfc-editor.org/rfc/rfc4632.html) kể lại nỗi lo lúc đó: địa chỉ lớp B sắp cạn, và bảng định tuyến lớn nhanh hơn khả năng của phần mềm lẫn con người. Người ta tính hai chuyện này sẽ trở nên nguy cấp trong khoảng 1993 đến 1995. Lời giải là CIDR: bỏ hẳn các lớp, cho phép cắt ở bất kỳ bit nào, và viết rõ vị trí cắt sau dấu gạch chéo.

Đó là lý do bạn thấy `/24` hay `/26` ở khắp nơi, từ router gia đình đến trang quản lý cloud.

## Đọc con số sau dấu gạch chéo

Một địa chỉ IPv4 có 32 bit. `/26` nghĩa là 26 bit đầu là tên mạng, 6 bit còn lại là số máy. Sáu bit cho 64 giá trị. Giá trị đầu là tên của chính mạng, giá trị cuối để gửi cho mọi máy trong mạng, gọi là broadcast. Còn 62 địa chỉ cho máy, và router lấy một trong số đó.

Tăng số sau dấu gạch chéo thêm một thì mạng nhỏ đi một nửa. Dải `10.0.0.0/24` có 256 địa chỉ, chia được thành bốn dải `/26`: bắt đầu ở 0, 64, 128 và 192. Dải `/26` không thể bắt đầu ở 10 hay 100, vì 6 bit cuối của địa chỉ mạng phải bằng 0.

Hai dải cũng không được chồng nhau. Nếu một địa chỉ thuộc cả hai, router không biết phải gửi đi đâu. Hãy xem điều gì xảy ra khi ai đó cố nhét thêm một dải vào giữa phần đã cấp.

```demo subnet-planning
# Dải thứ nhất nằm ở chỗ trống. Dải thứ hai chồng lên app nên bị từ chối.
$ ipcalc -nb 10.0.0.128/27
$ subnet create dev 10.0.0.128/27
! subnet create test 10.0.0.32/27
```

## Người quyết định là máy gửi

Đây là chìa khóa của câu chuyện mở đầu. Trước khi gửi gói tin, mỗi máy tự hỏi: đích có cùng mạng với mình không? Nó lấy mask của chính nó, áp lên hai địa chỉ rồi so phần mạng. Giống thì gửi thẳng. Khác thì gửi cho cổng ra, tức địa chỉ của router trong mạng mình.

```demo subnet-planning
# Hai đích, hai cách đi. web tự chọn bằng mask của nó.
$ ping web cache
$ ping web db
```

Giờ khai nhầm web thành `/24`. Theo mask đó, mọi địa chỉ `10.0.0.x` đều là hàng xóm. Cache đúng là hàng xóm nên vẫn chạy. Database nằm ở subnet khác, nhưng web không nghĩ vậy. Nó gọi to trong mạng của mình "ai là 10.0.0.70?" và không ai trả lời, vì database ở phía bên kia router.

```demo subnet-planning
# Sai mask chỉ làm hỏng những đích bị hiểu nhầm là hàng xóm.
$ host web 10.0.0.10/24
$ ping web cache
! ping web db
$ host web 10.0.0.10/26
$ ping web db
```

Khó tìm hơn nữa là khi database mới là máy khai sai. Gói của web tới nơi an toàn. Database nhận được, nhưng gửi câu trả lời vào sai chỗ. Từ phía web, mọi thứ chỉ là im lặng, trong khi máy web chẳng có gì sai. Vì vậy hãy luôn chạy `ip addr` và `ip route` ở cả hai đầu.

## Cái giá của việc chia

Chia nhỏ thì phải đoán trước. Subnet `/28` hôm nay vừa đủ, năm sau hết chỗ, và đổi kích thước khi đã có máy bên trong rất phiền. Các nhà cung cấp cloud còn giữ lại vài địa chỉ: [AWS giữ năm](https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html) trong mỗi subnet, nên một dải `/28` chỉ còn 11 chỗ.

Một lỗi hay gặp khác là chọn trùng dải. Công ty A dùng `10.0.0.0/16`, công ty B cũng vậy, vì ví dụ nào trên mạng cũng ghi thế. Tới ngày hai bên cần nối mạng với nhau, một trong hai phải đánh số lại toàn bộ.

Và chia subnet không phải là bảo mật. Router nối các subnet lại với nhau, nên nếu không có quy tắc chặn thì máy ở `app` vẫn vào được `data`. Subnet cho bạn chỗ để đặt quy tắc, còn quy tắc thì phải tự viết. Nếu bạn chỉ có năm máy trong một văn phòng nhỏ, một mạng `/24` duy nhất là đủ. Chia ra chỉ thêm thứ để hỏng.

## Đến lượt bạn làm hỏng

Ở bài [Chia mạng thành subnet](/workspace/subnet-planning), hãy tự khai sai mask cho `web`, rồi khai sai cho `db`, và so hai thông báo lỗi. Một cái nói rõ là không tới được, cái kia chỉ im lặng. Sau đó thử đặt web thành `10.0.0.10/29` để thấy kiểu hỏng thứ ba: chính cổng ra cũng nằm ngoài tầm với.
