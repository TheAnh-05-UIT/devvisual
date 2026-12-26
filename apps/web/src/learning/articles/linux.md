Bạn vào một máy chủ, gõ `cat README.txt` và nhận về "No such file or directory". Đồng nghiệp gõ đúng lệnh đó thì chạy.

```scene linux-paths 1 2
# Cùng một lệnh, gõ từ hai chỗ đứng.
```

File không mất. Bạn chỉ đang đứng ở chỗ khác, nên hãy gõ `pwd` để xem mình ở đâu.

## Một cái cây cho mọi thứ

Trên Linux, mọi thư mục nằm trong một cái cây bắt đầu từ `/`. Bạn luôn đứng ở một chỗ nào đó trong cây.

```scene linux-paths 3
# Hai cách chỉ đúng file mà không đổi chỗ đứng.
```

Tên bắt đầu bằng `/` tính từ gốc, nên đứng đâu cũng đúng. Tên không có `/` ở đầu tính từ chỗ bạn đứng.

Dòng lệnh làm đúng điều bạn gõ và không hỏi lại. Có lệnh biết từ chối, có lệnh thì không.

```scene linux-files 2 4
# Bỏ một ngăn còn đồ, rồi lỡ tay xóa một file.
```

## Nhiều người, một máy

Unix sinh ra khi nhiều người dùng chung một máy, nên file nào cũng có chủ. Quyền chia làm ba phần: cho chủ, cho nhóm, và cho người còn lại.

```scene linux-permissions 2
# Chủ file bị khóa khỏi file của chính mình.
```

Máy chỉ xét đúng một phần rồi dừng, như [tài liệu Linux](https://man7.org/linux/man-pages/man7/path_resolution.7.html) mô tả. Bạn là chủ thì chỉ phần của chủ được tính.

```guess
? File có quyền 640. Người ngoài nhóm đọc được không?
- Được, 4 là quyền đọc
+ Không, số cuối là 0
= Ba số lần lượt cho chủ, nhóm và người còn lại. Người ngoài nhận số 0, tức không có quyền gì.
```

## Nói chuyện với một chương trình

Chương trình đang chạy gọi là tiến trình. Bạn nói chuyện với nó bằng tín hiệu, và lệnh gửi tín hiệu có cái tên dễ nhầm: `kill`.

TERM là lời đề nghị tự tắt. Nếu chương trình đang bị tạm dừng, lời đó nằm chờ trong hộp thư.

```scene linux-processes 2 3
# Gửi TERM cho một chương trình đang đứng hình.
```

Còn KILL thì tắt ngay, không cần nó đọc. Chương trình không kịp lưu việc đang dở, nên hãy để dành cho lúc không còn cách nào khác.

```guess
? Bạn gõ rm nhầm file trên máy chủ. Lấy lại từ thùng rác được không?
- Được
+ Không, rm không có thùng rác
= File mất ngay. Chỉ còn bản sao lưu cứu được bạn, nên hãy có nó từ trước.
```

## Khi nào không nên tự quản

Dòng lệnh không gợi ý gì, và một dấu cách đặt sai có thể xóa nhầm chỗ. Ba phần quyền cũng không diễn tả nổi câu "chỉ hai người này được sửa".

Nếu chỉ cần đưa vài trang tĩnh lên mạng, hãy dùng dịch vụ lưu trữ sẵn. Một máy chủ do bạn dựng là một máy chủ bạn phải vá lỗi, sao lưu và canh ổ đĩa.

## Đọc thêm: từ một nhóm mất máy đến Linux

Cuối những năm 1960, Bell Labs rút khỏi dự án Multics. Trong bài [The Evolution of the Unix Time-sharing System](https://www.nokia.com/bell-labs/about/dennis-m-ritchie/hist.html), Dennis Ritchie kể rằng nhóm muốn giữ cách làm việc gần nhau trên cùng một máy. Ken Thompson tìm được một chiếc PDP-7 ít ai dùng và dựng hệ thống mới trên đó.

Bản đầu chưa có đường dẫn: muốn sang thư mục khác phải đi từng bước. Cái tên Unix có từ năm 1970, do Brian Kernighan gợi ý.

Ngày 25 tháng 8 năm 1991, Linus Torvalds [viết lên nhóm tin](https://www.cs.cmu.edu/~awb/linux.history.html) rằng mình đang làm một hệ điều hành miễn phí, "just a hobby". Linux được [viết lại từ đầu](https://www.kernel.org/category/about.html), nhưng giữ các ý tưởng của Unix.

## Đến lượt bạn làm hỏng

Có bốn lab theo thứ tự: [chỗ đứng và đường dẫn](/workspace/linux-paths), [thư mục không xóa được](/workspace/linux-files), [chủ file bị khóa](/workspace/linux-permissions) và [chương trình không chịu tắt](/workspace/linux-processes). Ở lab thứ ba, hãy tự khóa mình rồi tìm cách mở lại.
