Bạn nhận tài khoản trên một máy chủ. Không có màn hình nền, không có biểu tượng ổ C, chỉ có một dòng chữ kết thúc bằng dấu đô la. Bạn gõ `cat config.txt` và nhận về `No such file or directory`. Đồng nghiệp gõ đúng lệnh đó ở máy của họ thì chạy được. Hai người không hiểu nhau, vì một người đang đứng ở chỗ khác.

Chuyện "đứng ở chỗ nào" nghe lạ với người quen bấm chuột. Muốn hiểu vì sao Linux lại bắt bạn nghĩ như vậy, phải quay về một nhóm người vừa bị lấy mất chiếc máy họ thích.

## Một nhóm mất chỗ làm việc

Cuối những năm 1960, Bell Labs tham gia dự án Multics, một hệ điều hành cho nhiều người dùng chung một máy lớn. Dự án chậm và đắt. Phòng thí nghiệm dần rút khỏi đó trong giai đoạn 1968 đến 1969, và nhóm của Ken Thompson, Dennis Ritchie, Doug McIlroy và Joe Ossanna là những người cuối cùng còn dùng nó.

Họ tiếc. Trong bài [The Evolution of the Unix Time-sharing System](https://www.nokia.com/bell-labs/about/dennis-m-ritchie/hist.html), Ritchie kể rằng thứ họ muốn giữ là cách làm việc gần nhau trên cùng một máy, chứ không riêng gì chỗ để gõ chương trình. Trước đó, cách phổ biến là đục lỗ chương trình lên bìa, nộp cho phòng máy rồi chờ kết quả.

Cách thứ nhất họ thử là xin tiền. Suốt năm 1969, nhóm vận động mua một máy cỡ vừa để tự viết hệ điều hành. Không ai duyệt, một phần vì ban quản lý sợ lặp lại Multics.

Cách thứ hai là dùng đồ bỏ. Thompson viết một trò chơi tên Space Travel, và mỗi ván trên máy lớn tốn khoảng 75 đô la tiền máy. Thompson tìm được một chiếc PDP-7 ít ai dùng, chuyển trò chơi sang đó, rồi nhân tiện hiện thực luôn hệ thống tệp mà cả nhóm đã vẽ trên bảng. Cái tên Unix đến năm 1970, do Brian Kernighan gợi ý, chơi chữ từ Multics.

## Tất cả là một cái cây

Bản đầu tiên trên PDP-7 chưa có đường dẫn. Mỗi tên tệp chỉ được hiểu theo thư mục hiện tại, muốn sang chỗ khác thì phải đi từng bước. Thứ ta dùng ngày nay là kết quả của việc sửa điều bất tiện đó: mọi thứ nằm trong một cái cây duy nhất, bắt đầu từ gốc `/`.

Từ đó có hai cách gọi tên. Đường dẫn tuyệt đối như `/home/learner/README.txt` bắt đầu từ gốc, nên đúng ở mọi nơi. Đường dẫn tương đối như `README.txt` bắt đầu từ thư mục bạn đang đứng, nên cùng một tên có thể trỏ tới hai tệp khác nhau.

```demo linux-paths
# Cùng tên README.txt: đứng trong projects thì không thấy, thêm ../ thì thấy.
$ cat README.txt
$ cd projects
! cat README.txt
$ cat ../README.txt
$ cd ..
```

Lỗi của bạn và đồng nghiệp ở đầu bài là như thế. Tệp không mất. Người gõ lệnh đứng sai chỗ. Khi gặp `No such file or directory`, việc đầu tiên là chạy `pwd` để xem mình đang ở đâu.

## Nhiều người, một máy

Một máy cho nhiều người thì phải trả lời câu hỏi ai được làm gì. Unix chọn cách đơn giản: mỗi tệp có một chủ sở hữu và một nhóm, và có ba bộ quyền dành cho chủ, cho nhóm và cho người còn lại. Mỗi bộ gồm đọc, ghi và thực thi, viết gọn thành một chữ số từ 0 đến 7. Vì vậy bạn thấy những con số như 644 hay 600.

Điểm dễ nhầm là hệ thống chỉ xét đúng một bộ quyền. Nếu bạn là chủ tệp, chỉ chữ số đầu được dùng, dù hai chữ số sau có rộng rãi hơn. Tài liệu [path_resolution](https://man7.org/linux/man-pages/man7/path_resolution.7.html) mô tả đúng thứ tự đó.

```demo linux-permissions
# Quyền 044 cho mọi người đọc, trừ chính chủ sở hữu.
$ cat private.txt
$ chmod 044 private.txt
! cat private.txt
$ chmod 600 private.txt
$ cat private.txt
```

Chương trình đang chạy cũng có chủ. Mỗi chương trình là một tiến trình mang một số gọi là PID, và bạn nói chuyện với nó bằng tín hiệu. Tên lệnh `kill` gây hiểu lầm: nó chỉ gửi tín hiệu. TERM là lời đề nghị kết thúc, và một tiến trình đang bị tạm dừng sẽ chưa đọc được lời đó cho tới khi chạy tiếp.

Còn một ý nữa làm nên tính cách của Unix. Năm 1972, theo đề nghị kiên trì của McIlroy, hệ thống có thêm ống dẫn: dấu `|` nối đầu ra của chương trình này vào đầu vào của chương trình kia. Từ đó người ta viết nhiều công cụ nhỏ, mỗi cái làm một việc, rồi ghép lại.

## Từ Unix đến Linux

Unix là phần mềm của một công ty. Ngày 25 tháng 8 năm 1991, Linus Torvalds viết lên nhóm tin comp.os.minix rằng mình đang làm một hệ điều hành miễn phí, "just a hobby, won't be big and professional like gnu", cho máy 386. [Bức thư đó](https://www.cs.cmu.edu/~awb/linux.history.html) vẫn còn đọc được.

Linux không chép mã của Unix. Trang [kernel.org](https://www.kernel.org/category/about.html) mô tả nó là một bản sao của Unix được viết lại từ đầu, bởi Torvalds cùng những người góp sức qua mạng. Nhưng các ý tưởng thì giữ nguyên: một cái cây, ba bộ quyền, tiến trình và tín hiệu. Học chúng một lần, bạn dùng được trên máy chủ, trong container và trên nhiều thiết bị khác.

## Cái giá phải trả

Sự đơn giản này có mặt trái. Lệnh `rm` không có thùng rác. Ba bộ quyền không diễn tả nổi câu "chỉ hai người này được sửa", nên về sau phải thêm danh sách quyền ACL. Dòng lệnh thì không gợi ý gì, bạn phải biết trước tên lệnh, và một dấu cách đặt sai có thể xóa nhầm chỗ.

Cũng có lúc bạn không nên tự quản một máy Linux. Nếu chỉ cần đưa vài trang tĩnh lên mạng, một dịch vụ lưu trữ sẵn đỡ cho bạn việc vá lỗi, sao lưu và canh ổ đĩa đầy. Một máy chủ do bạn dựng là một máy chủ bạn phải chăm.

## Đến lượt bạn làm hỏng

Có bốn bài để thử theo thứ tự. Ở bài [Đường dẫn và vị trí](/workspace/linux-paths), hãy đọc một tệp từ sai thư mục. Ở bài [Tệp và thư mục](/workspace/linux-files), thử xóa một thư mục còn đồ bên trong và xem `rmdir` từ chối ra sao. Ở bài [Quyền tệp](/workspace/linux-permissions), tự khóa mình khỏi tệp của chính mình. Cuối cùng, ở bài [Tiến trình và tín hiệu](/workspace/linux-processes), tạm dừng một tiến trình rồi gửi TERM, và tìm cách khiến nó chịu kết thúc.
