Khách đặt hàng, màn hình báo thành công. Mười giây sau máy database cháy nguồn, và bạn chuyển sang máy dự phòng. Sáng hôm sau, khách hỏi đơn hàng mà không ai tìm thấy.

```scene postgres-failover 2 3
# Đặt một đơn lúc mạng nghẽn, rồi rút điện máy chính.
```

Máy dự phòng chạy đúng, việc chuyển máy cũng đúng. Chỉ có chữ "đã lưu" là nói sớm quá.

## Một máy giữ thì chưa đủ

Database ghi mọi thay đổi vào một cuốn nhật ký trước khi sửa dữ liệu thật. Mất điện rồi bật lại, nó đọc nhật ký và làm nốt. Cách này cứu bạn khỏi mất điện, nhưng không cứu được một ổ đĩa đã cháy.

```guess
? Nhóm sao lưu lúc nửa đêm. Ổ đĩa chết lúc 4 giờ chiều. Mất bao nhiêu?
- Không mất gì, vì đã có bản sao lưu
+ Mọi đơn từ nửa đêm tới lúc đó
= Bản sao lưu dừng ở nửa đêm. Mười sáu giờ đơn hàng sau đó chỉ nằm trên ổ đĩa đã chết.
```

Sao lưu vẫn cần, nhưng luôn chậm một nhịp. Vì vậy người ta cho máy thứ hai chép theo liên tục, đơn nào tới là chép đơn đó. Máy nhận đơn gọi là primary, máy chép theo gọi là replica.

```scene postgres-failover 1
# Đơn đi vào máy chính, rồi được chép sang hai máy dự phòng.
```

## Báo sớm hay báo chắc

Mặc định, máy chính báo xong rồi mới chép. Khoảng hở thường rất ngắn nên không ai để ý, cho tới ngày mạng chậm và máy chết cùng lúc. Kiểu này gọi là sao chép bất đồng bộ.

Kiểu còn lại là đồng bộ: có thêm một máy giữ đơn rồi mới báo. Đơn không mất khi một máy chết. Đổi lại, lần ghi nào cũng phải chờ thêm một lượt đi về.

```scene postgres-failover 4
# Cùng sự cố đó, với chế độ đồng bộ.
```

Không có kiểu nào đúng cho mọi thứ. Lượt xem trang mất vài dòng cũng được, tiền thì không. PostgreSQL cho chọn theo từng giao dịch, nên bạn không phải chọn một lần cho tất cả.

Còn ai quyết định đổi máy chính? PostgreSQL [không tự làm việc đó](https://www.postgresql.org/docs/current/warm-standby-failover.html), nên cần một công cụ đi kèm như Patroni. Nó chỉ cho đổi khi đa số máy còn liên lạc được với nhau.

```guess
? Cụm có ba máy, hai máy mất điện. Máy còn lại có nhận đơn không?
- Có, vì nó vẫn sống
+ Không, vì nó không còn đa số
= Nó không biết hai máy kia chết hay chỉ đứt mạng. Nếu cứ nhận, có thể hai nơi cùng ghi hai sổ khác nhau.
```

## Khi nào không nên dùng

Bản sao không thay được sao lưu. Bạn gõ nhầm lệnh xóa bảng, các máy kia chép theo ngay. Vẫn cần một bản để ở chỗ khác, và cần thử khôi phục thật.

Nếu trang của bạn chịu được một giờ ngừng, một máy cùng sao lưu tốt là đủ, lại ít thứ để hỏng. Nếu không chịu được mà nhóm không có người rành database, hãy thuê dịch vụ quản lý sẵn.

## Đọc thêm: từ Berkeley tới Patroni

PostgreSQL có gốc từ dự án POSTGRES ở Berkeley do Michael Stonebraker dẫn dắt, [bắt đầu viết năm 1986](https://www.postgresql.org/docs/current/history.html). Năm 1994, Andrew Yu và Jolly Chen thêm ngôn ngữ SQL. Cái tên PostgreSQL có từ năm 1996.

Lúc đầu nhật ký được chuyển theo từng file đầy, nên máy sau luôn chậm một đoạn. [Bản 9.0](https://www.postgresql.org/about/news/postgresql-90-final-release-available-now-1235/) tháng 9 năm 2010 thêm sao chép dòng: thay đổi được gửi ngay khi vừa ghi.

[Patroni](https://github.com/patroni/patroni) do Zalando phát triển từ dự án Governor của Compose. Máy chính giữ một chiếc khóa có hạn, mặc định 30 giây, và phải gia hạn liên tục. Hết hạn thì máy khác được lấy khóa.

## Đến lượt bạn làm hỏng

Mở [lab về đơn hàng biến mất](/workspace/postgres-failover) và rút điện hai trong ba máy. Máy còn lại vẫn sống mà từ chối nhận đơn. Hãy tìm câu nó báo.
