Khách đặt hàng, màn hình báo thành công, và email xác nhận đã gửi. Mười giây sau máy database cháy nguồn. Bạn chuyển sang máy dự phòng trong vòng một phút, cả nhóm thở phào. Sáng hôm sau, khách gọi hỏi đơn hàng, và trong hệ thống không có đơn nào như vậy.

Máy dự phòng chạy đúng. Chuyển đổi đúng. Chỉ có lời hứa "đã lưu" là nói sớm quá.

## Một chỗ để giữ sự thật

Người ta từng lưu dữ liệu vào file, mỗi ứng dụng một kiểu. Hai người cùng ghi thì đè lên nhau. Mất điện giữa chừng thì file còn một nửa. Hệ quản trị cơ sở dữ liệu ra đời để nhận lấy các việc đó, và lời hứa quan trọng nhất của nó là: khi tôi trả lời đã lưu, dữ liệu sẽ sống qua một lần mất điện.

PostgreSQL có gốc từ dự án POSTGRES ở đại học California tại Berkeley, do Michael Stonebraker dẫn dắt, [bắt đầu viết năm 1986](https://www.postgresql.org/docs/current/history.html). Năm 1994, Andrew Yu và Jolly Chen thêm ngôn ngữ SQL vào, thành Postgres95. Cái tên PostgreSQL có từ năm 1996.

Để giữ lời hứa, nó ghi mọi thay đổi vào một cuốn nhật ký gọi là WAL trước khi sửa dữ liệu thật. Mất điện thì lúc bật lại, nó đọc nhật ký và làm nốt. Cách này cứu bạn khỏi mất điện. Nó không cứu bạn khỏi mất cả ổ đĩa.

## Giữ thêm một bản

Cách đầu tiên là sao lưu mỗi đêm. Rất cần, nhưng khi ổ đĩa chết lúc bốn giờ chiều, bạn mất mười sáu giờ đơn hàng và thêm vài giờ để khôi phục.

Cách tiếp theo là chuyển nhật ký sang máy thứ hai để nó làm theo. Ban đầu nhật ký được chuyển theo từng file đầy, nên máy sau luôn chậm hơn một đoạn. [Bản 9.0](https://www.postgresql.org/about/news/postgresql-90-final-release-available-now-1235/) tháng 9 năm 2010 thêm sao chép dòng: thay đổi được gửi ngay khi vừa ghi, và máy sau cho đọc luôn trong lúc chép.

Máy nhận ghi gọi là primary, máy chép theo gọi là replica. Trong sơ đồ có một primary và hai replica.

```demo postgres-failover
# Mỗi đơn hàng đi qua primary, rồi tới hai bản sao.
$ psql -c "INSERT INTO orders DEFAULT VALUES"
$ patronictl list
```

## Khi nào thì được nói "đã lưu"?

Mặc định, primary trả lời khách ngay khi chính nó đã ghi xong, và gửi cho replica sau. Đây là sao chép bất đồng bộ. Thường khoảng trễ chỉ là một phần nhỏ của giây, nên không ai để ý. Nhưng nếu mạng chậm và primary chết đúng lúc ấy, đơn hàng vừa được xác nhận chỉ nằm trên cái máy đã chết.

```demo postgres-failover
# Đơn được xác nhận khi replica chưa kịp nhận. Sau khi chuyển máy, nó biến mất.
setup: psql -c "INSERT INTO orders DEFAULT VALUES"
$ lag on
$ psql -c "INSERT INTO orders DEFAULT VALUES"
$ poweroff db1
$ psql -c "SELECT id FROM orders"
```

Cách còn lại là đồng bộ: chỉ trả lời khách khi ít nhất một replica cũng đã ghi. Đơn hàng không mất khi một máy chết. Đổi lại, mỗi lần ghi phải chờ thêm một lượt đi về qua mạng, và nếu không còn replica nào trả lời, việc ghi đứng lại.

Không có lựa chọn nào đúng cho mọi trường hợp. Lượt xem trang thì mất vài dòng cũng được. Tiền thì không. PostgreSQL cho chọn theo từng giao dịch, nên bạn không phải quyết định một lần cho cả hệ thống.

## Ai quyết định đổi máy chính

PostgreSQL biết sao chép, nhưng [tài liệu của nó nói thẳng](https://www.postgresql.org/docs/current/warm-standby-failover.html) rằng nó không kèm phần mềm phát hiện primary đã chết và báo cho replica. Việc đó khó hơn vẻ ngoài. Replica không thấy primary trả lời: máy kia chết, hay chỉ đứt mạng giữa hai bên?

Đoán sai thì có hai máy cùng nhận ghi. Nửa số đơn nằm ở máy này, nửa ở máy kia, và không có cách tự động nào ghép chúng lại. Tình trạng này gọi là split-brain, và nó tệ hơn ngừng phục vụ.

[Patroni](https://github.com/patroni/patroni), do Zalando phát triển từ một dự án tên Governor của Compose, giải bằng bầu chọn. Primary giữ một chiếc khóa có hạn trong một kho chung và phải gia hạn liên tục. Mặc định khóa sống 30 giây. Hết hạn mà không gia hạn, một replica được lấy khóa. Kho chung đó chỉ hoạt động khi đa số thành viên còn liên lạc được, nên hai nửa bị chia cắt không bao giờ cùng thắng.

Quy tắc đa số cũng giải thích vì sao các cụm thường có ba máy. Hai máy thì mất một là còn một nửa, chưa phải đa số. Nó cũng dẫn tới cảnh khó hiểu lúc trực: một máy database còn sống, khỏe mạnh, mà từ chối ghi. Nó không hỏng. Nó không chắc mình có còn là máy chính hay không, nên chọn cách an toàn.

## Những thứ bản sao không làm được

Replica không phải là sao lưu. Bạn gõ nhầm `DROP TABLE`, và nó chép lại sai lầm ấy trong chưa đầy một giây. Vẫn cần bản sao lưu ở chỗ khác, và cần thử khôi phục thật. Bản sao lưu chưa từng được khôi phục chỉ là một hy vọng.

Đọc từ replica để giảm tải cũng có bẫy: khách vừa đổi địa chỉ, tải lại trang và thấy địa chỉ cũ, vì replica chưa kịp chép.

Và tự dựng một cụm như vậy là một công việc thật sự. Nếu trang của bạn chịu được một giờ ngừng, một máy cộng với sao lưu tốt là lựa chọn hợp lý và ít thứ để hỏng hơn. Nếu không chịu được mà nhóm không có ai chuyên về database, hãy thuê dịch vụ quản lý sẵn. Nhiều sự cố nặng đến từ chính hệ thống chuyển máy tự động mà không ai trong nhóm hiểu.

## Đến lượt bạn làm hỏng

Ở bài [PostgreSQL khi primary chết](/workspace/postgres-failover), hãy tự làm mất một đơn hàng: bật độ trễ, đặt hàng, rồi rút điện primary. Bật chế độ đồng bộ và lặp lại y như vậy để so. Cuối cùng, rút điện hai trong ba máy và thử đặt thêm một đơn. Máy còn lại vẫn sống. Hãy giải thích vì sao nó không nhận.
