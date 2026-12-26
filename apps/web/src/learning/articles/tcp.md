Bạn tải một file 2 GB qua wifi quán cà phê. Wifi chập chờn, có lúc rớt hẳn vài giây. Nửa tiếng sau file về đủ, mở ra không sai một byte nào. Trong nửa tiếng ấy, nhiều gói tin đã mất trên đường, và bạn không hề hay biết.

Có ai đó đã nhận ra từng gói bị mất và gửi lại. Người đó là TCP, và cách nó làm việc này từng suýt làm sập Internet.

## Mạng chỉ hứa cố gắng

Lớp IP bên dưới chỉ nhận gói và cố chuyển đi. Router đầy bộ nhớ thì bỏ gói. Hai gói có thể đi hai đường và tới ngược thứ tự. Không ai báo lại cho người gửi.

Cách thứ nhất để có sự tin cậy là bắt chính mạng lo. Theo [bài lịch sử do những người trong cuộc viết](https://www.internetsociety.org/internet/history-internet/brief-history-internet/), giao thức đời đầu NCP của ARPANET dựa vào mạng để bảo đảm truyền tới nơi, và nếu mất gói thì giao thức dừng. Điều này chấp nhận được khi chỉ có một mạng. Khi Bob Kahn muốn nối nhiều loại mạng với nhau, gồm cả vô tuyến và vệ tinh, không thể đòi mạng nào cũng hoàn hảo.

Kahn và Vint Cerf đi hướng ngược lại: để mạng đơn giản, và cho hai máy ở hai đầu tự lo việc gửi lại. Bản đặc tả quen thuộc [RFC 793](https://www.rfc-editor.org/rfc/rfc793.html) ra tháng 9 năm 1981, và ngày 1 tháng 1 năm 1983 cả ARPANET chuyển sang TCP/IP.

## Đánh số và xác nhận

Ý tưởng cốt lõi gói trong hai việc. Người gửi đánh số mọi thứ. Người nhận liên tục báo số kế tiếp mình đang chờ, gọi là ACK.

Trước khi gửi, hai bên bắt tay ba bước để thống nhất số bắt đầu. Sau đó ACK 3 nghĩa là "tôi đã có đủ 1 và 2, đang chờ 3". Số đó chỉ tiến lên khi không còn lỗ hổng.

Giờ giả sử gói số 2 mất, còn 3, 4, 5 vẫn tới. Người nhận giữ chúng lại, nhưng chưa thể đưa cho ứng dụng vì thiếu số 2. Mỗi gói đến, nó lại lặp cùng một câu: đang chờ 2. Người gửi nghe câu đó lặp lại ba lần thì hiểu: có một gói rơi, và các gói sau vẫn đi lọt. Nó gửi lại ngay.

```demo tcp-retransmission
# Gói số 2 rơi. Ba ACK lặp lại khiến bên gửi gửi lại ngay, không chờ hết giờ.
setup: nc -v 192.0.2.10 80
$ drop 2
$ send 5
```

Cách này gọi là gửi lại nhanh. Nó chỉ hoạt động khi còn gói phía sau để tạo ACK lặp. Nếu rơi đúng gói cuối cùng thì không có ai nhắc, và người gửi chỉ còn cách chờ hết giờ.

Chờ bao lâu? [RFC 6298](https://www.rfc-editor.org/rfc/rfc6298.html) quy định bắt đầu ở 1 giây khi chưa đo được gì, sau đó tính theo thời gian đi về thật. Mỗi lần hết giờ mà vẫn chưa có ACK, thời gian chờ tăng gấp đôi.

## Ngày Internet chậm đi một nghìn lần

Vì sao phải tăng gấp đôi? Bản TCP đầu tiên không cẩn thận như thế. Người gửi đổ hết những gì được phép vào mạng, và khi mất gói thì gửi lại.

Tháng 10 năm 1986, đường nối giữa phòng thí nghiệm Lawrence Berkeley và đại học UC Berkeley, cách nhau chưa đầy nửa cây số, tụt từ 32 nghìn bit mỗi giây xuống còn 40 bit mỗi giây. [Bài báo của Van Jacobson và Michael Karels](https://ee.lbl.gov/papers/congavoid.pdf) mở đầu bằng chính sự việc này. Router quá tải nên bỏ gói. Người gửi thấy mất nên gửi lại, và router càng quá tải. Mạng bận rộn suốt mà gần như không chở được gì mới.

Lời giải của họ là coi mất gói như một tín hiệu: đường đang nghẽn, hãy chậm lại. Người gửi bắt đầu với một lượng nhỏ, tăng dần khi thấy ACK về đều, và giảm mạnh khi mất gói. Lượng được phép bay trên đường cùng lúc gọi là cửa sổ nghẽn, `cwnd`. Chờ gấp đôi sau mỗi lần hết giờ cũng cùng tinh thần đó.

```demo tcp-retransmission
# Đứt mạng: chờ 1, 2, 4 giây, và cửa sổ nghẽn tụt về 1.
setup: nc -v 192.0.2.10 80
$ tc qdisc add dev eth0 root netem loss 100%
$ send 3
$ wait 7s
$ ss -ti
$ tc qdisc del dev eth0 root
$ wait 8s
```

Phần cuối của sơ đồ giải thích một điều khó chịu quen thuộc: wifi đã có lại mà trang vẫn đứng thêm vài giây. Người gửi đang ngủ trong một lần chờ dài và chưa biết mạng đã tốt.

## Đọc dấu hiệu khi đi làm

`Connection refused` xuất hiện tức thì. Máy đích có nhận SYN và trả lời rằng không có ai nghe ở cổng đó. Mạng tốt, dịch vụ chưa chạy.

`Connection timed out` xuất hiện sau rất lâu. SYN đi mà không có hồi âm: máy tắt, sai địa chỉ, hoặc tường lửa bỏ gói. Hai lỗi này cần hai cách sửa khác nhau, dù người dùng đều nói "không kết nối được".

Khi kết nối có nhưng chậm, `ss -ti` cho thấy số lần gửi lại và cửa sổ nghẽn. Nếu `retrans` tăng liên tục còn `cwnd` thấp, hãy nghi đường truyền, đừng vội tối ưu câu truy vấn.

## Khi nào TCP là lựa chọn sai

TCP trả giá cho thứ tự. Một gói rơi thì mọi gói sau phải đứng đợi, dù đã tới nơi. Với một cuộc gọi, chờ gói cũ còn tệ hơn bỏ nó: tiếng nói trễ một giây thì vô dụng. Chính những thử nghiệm truyền giọng nói thời đầu đã khiến người ta tách IP ra khỏi TCP và thêm UDP, giao thức không bảo đảm gì cả.

Trang web hiện đại cũng khổ vì điểm này. HTTP/2 chở nhiều file trên một kết nối TCP, nên một gói rơi làm tất cả cùng dừng, như [RFC 9114](https://www.rfc-editor.org/rfc/rfc9114.html) mô tả. QUIC, chuẩn hóa tháng 5 năm 2021 trong [RFC 9000](https://www.rfc-editor.org/rfc/rfc9000.html), chạy trên UDP và cho các luồng độc lập với nhau: file này chờ thì file kia vẫn đi.

Một hiểu lầm hay gặp khác: ACK chỉ nói máy bên kia đã nhận dữ liệu. Nó không nói ứng dụng đã xử lý xong. Nếu tiền phải được ghi vào sổ, ứng dụng cần tự trả lời "đã ghi".

## Đến lượt bạn làm hỏng

Ở bài [TCP mất gói và gửi lại](/workspace/tcp-retransmission), hãy làm rơi gói số 2 rồi làm rơi gói số 5 trong năm gói, và so thời gian phục hồi. Sau đó cắt hẳn mạng, chờ 7 giây, nối lại và đếm xem phải đợi thêm bao lâu. Cuối cùng, tắt máy chủ web để phân biệt bị từ chối với hết giờ.
