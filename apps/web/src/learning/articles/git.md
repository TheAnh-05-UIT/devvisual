Thư mục đồ án có `bao-cao.docx`, `bao-cao-cuoi.docx` và `bao-cao-cuoi-2-Lan-sua.docx`. Tối trước hạn nộp, bạn và Lan sửa cùng một đoạn trong hai bản khác nhau.

```scene git-branches 1 2
# Bạn và Lan cùng sửa giờ mở cửa, rồi gộp lại.
```

Không ai biết bản nào mới hơn. Hai người ngồi so từng dòng tới một giờ sáng.

## Những cách cũ

Cách tự nhiên nhất là chép cả thư mục và đặt tên theo ngày. Sách [Pro Git](https://git-scm.com/book/en/v2/Getting-Started-About-Version-Control) gọi cách này là cực kỳ dễ sai, vì bạn sẽ ghi đè nhầm vào bản cần giữ. Dùng một máy chủ giữ toàn bộ lịch sử thì đỡ hơn, nhưng máy đó hỏng là cả nhóm không lưu được gì.

```guess
? Với Git, máy chủ của nhóm cháy ổ đĩa. Lịch sử dự án còn không?
- Mất hết
+ Còn, trên máy của mỗi người
= Ai tải dự án về cũng có đủ lịch sử, nên bản nào cũng dựng lại được bản khác.
```

## Ba cái bàn

Trong Git, một thay đổi đi qua ba nơi: bàn bạn đang sửa, bàn chờ, rồi tủ cất. Mỗi lần cất vào tủ là một commit, tức ảnh chụp cả dự án lúc đó.

```scene git-staging 1
# Đưa một thay đổi qua ba nơi.
```

Vì sao cần bàn ở giữa? Vì bạn hay sửa hai việc cùng lúc và chỉ muốn cất một. Nó cũng gây ra lỗi hay gặp nhất của người mới.

```scene git-staging 2 3
# Sửa thêm sau khi đã đưa sang bàn chờ.
```

## Máy không đoán thay bạn

Nhánh chỉ là một cái nhãn gắn vào một commit, nên tạo nhánh gần như không tốn gì. Mỗi người làm trên nhánh của mình rồi gộp lại.

Khi hai nhánh sửa cùng một chỗ, Git dừng và đặt cả hai bản lên bàn. Đó là xung đột, và nó không phải là hỏng hóc. Máy không thể biết quán mở cửa lúc mấy giờ.

```scene git-branches 3 4
# Tự chọn dòng đúng, và một lần gộp không đụng nhau.
```

Nhánh để càng lâu càng dễ đụng. Hãy cất từng việc nhỏ, gộp sớm, và ghi rõ vì sao bạn sửa.

```guess
? Bạn lỡ cất mật khẩu vào một commit, rồi xóa nó ở commit sau. An toàn chưa?
- Rồi, file mới không còn mật khẩu
+ Chưa, nó vẫn nằm trong lịch sử
= Ai có bản sao đều đọc được commit cũ. Việc cần làm ngay là đổi mật khẩu đó.
```

## Khi nào không nên dùng

Video hay bản thiết kế lớn thay đổi mỗi ngày làm kho phình rất nhanh, mà Git không ghép được nội dung bên trong. Với một văn bản nhiều người gõ cùng lúc, trình soạn thảo trực tuyến tiện hơn.

Git cũng đòi bạn hiểu mô hình của nó. Học thuộc ba lệnh thì tới lúc có chuyện, bạn chỉ còn cách xóa thư mục và tải lại.

## Đọc thêm: vì sao Linux cần Git

Theo [lịch sử ngắn của Git](https://git-scm.com/book/en/v2/Getting-Started-A-Short-History-of-Git), tới năm 2002 các thay đổi của nhân Linux vẫn được chuyền tay dưới dạng bản vá. Năm đó dự án chuyển sang BitKeeper, một công cụ của một công ty.

Năm 2005, quyền dùng miễn phí bị rút lại. Linus Torvalds và cộng đồng tự viết công cụ của mình: nhanh, đơn giản, chịu được hàng nghìn nhánh và phân tán hoàn toàn.

Mỗi commit là một [ảnh chụp toàn bộ dự án](https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F), không phải danh sách sửa đổi. File nào không đổi thì ảnh mới chỉ trỏ lại bản cũ. Bàn chờ có tên thật là index, hay vùng staging.

## Đến lượt bạn làm hỏng

Mở [lab về commit thiếu phần vừa sửa](/workspace/git-staging) và đọc hai cột của `git status --short`. Sau đó sang [lab về hai người sửa một dòng](/workspace/git-branches), gây ra xung đột rồi tự gỡ nó.
