Thư mục đồ án của bạn có `bao-cao.docx`, `bao-cao-cuoi.docx` và `bao-cao-cuoi-2-Lan-sua.docx`. Tối trước hạn nộp, Lan và Minh cùng sửa một đoạn trong hai bản khác nhau. Không ai biết bản nào mới hơn, và để ghép lại, hai người ngồi so từng dòng tới một giờ sáng.

Nhóm lập trình nào cũng từng ở trong tình cảnh ấy, chỉ khác là mỗi "báo cáo" của họ gồm hàng nghìn tệp và mỗi tuần có hàng trăm lần sửa.

## Những cách đã thử

Cách tự nhiên nhất là chép cả thư mục sang chỗ khác và đặt tên theo ngày. Sách [Pro Git](https://git-scm.com/book/en/v2/Getting-Started-About-Version-Control) thừa nhận nhiều người vẫn làm thế vì nó dễ, và gọi cách này là cực kỳ dễ sai: bạn quên mình đang đứng ở thư mục nào rồi ghi đè lên bản cần giữ.

Bước kế tiếp là để máy nhớ giúp. Công cụ RCS lưu trên đĩa phần khác nhau giữa các phiên bản, nhờ đó dựng lại được một tệp ở bất kỳ thời điểm nào. Nhưng nó chạy trên một máy, không giúp hai người làm chung.

Rồi đến các hệ thống tập trung như Subversion: một máy chủ giữ toàn bộ lịch sử, mọi người lấy tệp về và gửi thay đổi lên. Ai cũng biết người khác đang làm gì. Đổi lại, máy chủ hỏng một giờ thì cả nhóm không lưu được gì trong một giờ. Ổ đĩa của nó hỏng mà không có bản sao lưu thì mất hết lịch sử.

## Khi cả cộng đồng phải tự viết công cụ

Dự án nhân Linux lớn tới mức các cách trên không kham nổi. Theo [lịch sử ngắn của Git](https://git-scm.com/book/en/v2/Getting-Started-A-Short-History-of-Git), tới năm 2002 các thay đổi vẫn được chuyền tay dưới dạng bản vá và tệp nén. Năm đó dự án chuyển sang BitKeeper, một công cụ phân tán nhưng thuộc sở hữu của một công ty.

Năm 2005, quan hệ giữa cộng đồng và công ty đổ vỡ, quyền dùng miễn phí bị rút lại. Linus Torvalds và cộng đồng tự viết công cụ của mình, dựa trên những gì học được từ BitKeeper. Họ đặt ra vài mục tiêu rõ ràng: nhanh, thiết kế đơn giản, chịu được hàng nghìn nhánh song song, phân tán hoàn toàn và đủ sức cho một dự án cỡ nhân Linux.

Chữ "phân tán" giải quyết đúng nỗi sợ máy chủ hỏng. Mỗi người khi lấy dự án về đều có đủ toàn bộ lịch sử, nên bản nào cũng có thể dùng để dựng lại bản khác.

## Ảnh chụp, không phải danh sách sửa đổi

Ý tưởng cốt lõi của Git là mỗi lần lưu tạo ra một [ảnh chụp toàn bộ dự án](https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F). Lần lưu đó gọi là commit. Tệp nào không đổi thì ảnh mới chỉ trỏ lại bản cũ, nên không tốn thêm chỗ.

Trước khi thành ảnh chụp, một thay đổi đi qua ba nơi. Thư mục làm việc là tệp bạn đang sửa. Index, còn gọi là vùng staging, là những gì sẽ vào ảnh kế tiếp. Commit là ảnh đã lưu. Lệnh `git add` đưa nội dung từ nơi thứ nhất sang nơi thứ hai, `git commit` đưa từ nơi thứ hai sang nơi thứ ba.

Vì sao phải có nơi ở giữa? Vì bạn thường sửa hai việc cùng lúc và chỉ muốn lưu một. Nó cũng gây ra lỗi hay gặp nhất của người mới: add xong, sửa tiếp, rồi commit, và phần sửa sau không có trong commit.

```demo git-staging
# Sửa thêm sau khi add: commit chỉ mang theo bản đã nằm trong index.
$ edit README.md "Bản đã chọn"
$ git add README.md
$ edit README.md "Bản mới hơn"
$ git status --short
$ git commit -m "Lưu bản đã chọn"
```

## Nhánh chỉ là một cái nhãn

Mỗi commit nhớ commit đứng trước nó, gọi là cha. Các commit nối nhau thành một chuỗi, và nhánh là một cái nhãn dán vào một commit. Tạo nhánh vì thế gần như không tốn gì: Git chỉ viết thêm một cái nhãn. Khi bạn commit, nhãn của nhánh đang chọn tiến lên một bước.

Hợp nhất hai nhánh có hai trường hợp. Nếu một nhánh chưa đi đâu cả, nhãn của nó chỉ việc chạy tới chỗ nhánh kia, gọi là fast-forward. Nếu cả hai đều đã có commit riêng, Git tìm tổ tiên chung, so hai bên với tổ tiên đó rồi tạo một commit có hai cha.

Khi hai bên sửa cùng một chỗ, Git dừng lại và hỏi bạn. Đó là xung đột. Nó không phải là hỏng hóc: máy không thể biết câu của Lan hay của Minh mới đúng, nên nó để cả hai bản cạnh nhau trong tệp và chờ người quyết định.

```demo git-branches
# Hai nhánh sửa cùng một dòng. Git dừng lại thay vì đoán.
setup: git branch topic
setup: git switch topic
setup: edit README.md "Bản của Lan"
setup: git add README.md
$ git commit -m "Lan sửa"
$ git switch main
$ edit README.md "Bản của Minh"
$ git add README.md
$ git commit -m "Minh sửa"
! git merge topic
$ git status --short
```

## Vấn đề mới

Git trả lại cho bạn sự an toàn, nhưng đòi bạn hiểu mô hình của nó. Người mới hay học thuộc ba lệnh, và khi có chuyện thì xóa cả thư mục để tải lại. Bạn cũng cần thói quen: commit nhỏ, thông điệp nói rõ vì sao. Một nhánh sống ba tuần vẫn sẽ xung đột như hai bản báo cáo ngày trước.

Lịch sử không quên cũng là con dao hai lưỡi. Mật khẩu lỡ đưa vào một commit vẫn nằm trong lịch sử dù commit sau đã xóa, và ai có bản sao cũng đọc được. Cách xử lý đúng là đổi mật khẩu đó ngay.

Git không hợp với mọi thứ. Tệp nhị phân lớn như video hay bản thiết kế thay đổi mỗi ngày làm kho phình nhanh, và Git không so sánh hay ghép được nội dung bên trong. Với một văn bản nhiều người gõ cùng lúc, trình soạn thảo trực tuyến tiện hơn nhiều.

## Đến lượt bạn làm hỏng

Ở bài [Từ thay đổi đến commit](/workspace/git-staging), hãy cố tình commit thiếu phần sửa mới nhất, rồi đọc hai cột của `git status --short` để biết mình thiếu gì. Sau đó sang bài [Nhánh và hợp nhất](/workspace/git-branches), sửa cùng một dòng trên hai nhánh, gây ra xung đột và tự tay gỡ nó. Lịch sử sau khi gỡ có một commit mang hai cha. Hãy tìm xem đó là commit nào.
