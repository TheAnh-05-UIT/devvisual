Bạn tải một file lớn qua wifi quán cà phê. Mạng chập chờn, có lúc rớt hẳn vài giây. Nửa tiếng sau file về đủ, không sai một byte.

```scene tcp-retransmission 2 3
# Gói số 2 rơi giữa đường. Xem ai phát hiện ra.
```

Trên đường đi, nhiều gói đã mất mà bạn không hề biết. Có một người đưa thư kiên nhẫn đã nhận ra và gửi lại từng gói.

## Mạng chỉ hứa cố gắng

Các máy chuyển tiếp trên mạng chỉ nhận gói rồi chuyển đi, đầy chỗ thì bỏ bớt mà không báo cho ai. Cách cũ là bắt mạng phải hoàn hảo, nhưng không thể đòi điều đó ở sóng vô tuyến hay vệ tinh. TCP đi hướng ngược lại: để mạng đơn giản, còn hai máy ở hai đầu tự lo.

```scene tcp-retransmission 1
# Khi mạng tốt: đánh số, xếp vào khay, báo số đang chờ.
```

Tất cả gói trong hai việc. Người gửi đánh số mọi gói. Người nhận luôn nhắc lại số mình đang chờ, gọi là ACK.

```guess
? Gửi 5 gói và chỉ gói cuối cùng rơi. Ai báo cho máy gửi?
- Máy nhận nhắc ba lần như lúc nãy
+ Không ai cả, máy gửi phải tự canh giờ
= Lời nhắc chỉ có khi còn gói phía sau đi tới. Sau gói cuối không còn gì, nên máy gửi chỉ biết khi hết giờ.
```

## Càng hỏng càng phải chờ

Khi mạng đứt hẳn, gửi lại dồn dập chỉ làm mọi thứ tệ hơn. Vì vậy sau mỗi lần thất bại, máy gửi đợi lâu gấp đôi lần trước.

```scene tcp-retransmission 4
# Rút dây mạng, rồi cắm lại. Để ý khoảng chờ.
```

Đây là lý do wifi đã có lại mà trang vẫn đứng thêm vài giây. Máy gửi đang ngủ trong một lần chờ dài và chưa biết mạng đã tốt.

Người ta học điều này theo cách đau đớn. Năm 1986, một đường truyền tụt từ 32 nghìn bit mỗi giây xuống còn 40, vì ai cũng gửi lại liên tục. [Bài báo của Jacobson và Karels](https://ee.lbl.gov/papers/congavoid.pdf) mở đầu bằng chính sự việc đó.

```guess
? Bạn kết nối tới một máy chủ và nhận "connection refused" ngay lập tức. Máy đó còn sống không?
+ Còn, nhưng không có chương trình nào nghe ở cổng đó
- Không, máy đã tắt
= Phải có người ở đó mới từ chối được. Máy tắt hoặc bị chặn thì bạn chờ rất lâu rồi nhận "timed out".
```

## Khi nào không nên dùng

TCP trả giá cho thứ tự: một gói rơi thì các gói sau phải đứng đợi, dù đã tới nơi. Với cuộc gọi, chờ một mẩu tiếng cũ còn tệ hơn bỏ nó. Những việc đó dùng UDP, thứ không bảo đảm gì cả.

ACK cũng chỉ nói máy bên kia đã nhận. Nó không nói ứng dụng đã xử lý xong. Nếu tiền phải vào sổ, ứng dụng cần tự trả lời "đã ghi".

## Đọc thêm: TCP ra đời và QUIC

Theo [lịch sử do người trong cuộc viết](https://www.internetsociety.org/internet/history-internet/brief-history-internet/), giao thức NCP đời đầu của ARPANET dựa vào mạng để bảo đảm truyền tới nơi. Bob Kahn và Vint Cerf chuyển việc đó về hai đầu. [RFC 793](https://www.rfc-editor.org/rfc/rfc793.html) ra tháng 9 năm 1981, và ngày 1 tháng 1 năm 1983 cả ARPANET chuyển sang TCP/IP.

[RFC 6298](https://www.rfc-editor.org/rfc/rfc6298.html) quy định lần chờ đầu là 1 giây khi chưa đo được gì, rồi tính theo thời gian đi về thật. Lượng được phép bay trên đường cùng lúc gọi là cửa sổ nghẽn, `cwnd`. Lệnh `ss -ti` cho thấy nó cùng số lần gửi lại.

HTTP/2 chở nhiều file trên một kết nối TCP, nên một gói rơi làm tất cả dừng, như [RFC 9114](https://www.rfc-editor.org/rfc/rfc9114.html) mô tả. QUIC, chuẩn hóa tháng 5 năm 2021 trong [RFC 9000](https://www.rfc-editor.org/rfc/rfc9000.html), chạy trên UDP và cho các luồng độc lập với nhau.

## Đến lượt bạn làm hỏng

Mở [lab về gói bị rơi](/workspace/tcp-retransmission), làm rơi gói số 2 rồi làm rơi gói cuối cùng. So xem lần nào phục hồi lâu hơn.
