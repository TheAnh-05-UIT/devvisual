Máy tính của bạn in được ra máy in trong phòng, nhưng không vào được trang nào trên Internet. Biểu tượng mạng vẫn báo đã kết nối. Người bên cạnh, chung bộ router, vẫn xem video bình thường.

Mạng "đã kết nối" thật. Chỉ là máy bạn không biết đường ra khỏi phòng.

## Địa chỉ không nói được đường đi

Một gói tin đi từ phòng bạn tới một máy chủ ở nước khác, và không ai vẽ sẵn cho nó cả tuyến đường. Từng máy trên đường chỉ biết một điều: với đích này thì giao cho ai kế tiếp.

Trước hết là chuyện trong phòng. Card mạng không hiểu địa chỉ IP. Nó gửi khung dữ liệu tới một địa chỉ khác, gọi là MAC, gắn với phần cứng. Vậy phải có cách biết `192.168.1.20` ứng với MAC nào.

Cách dễ nghĩ nhất là ghi một bảng bằng tay trên mỗi máy. Bảng đó sai ngay khi ai đó thay card mạng hay mang thêm máy tới. Tháng 11 năm 1982, David Plummer viết [RFC 826](https://www.rfc-editor.org/rfc/rfc826.html) với một lời giải gọn: cứ hỏi to. Máy gửi phát một câu cho mọi máy trong mạng, "ai giữ địa chỉ này?", và chỉ chủ của nó trả lời. Giao thức đó là ARP, và câu trả lời được nhớ lại để lần sau khỏi hỏi.

```demo network-routing
# Đích cùng mạng: hỏi MAC, rồi gửi thẳng, không qua router.
$ ping 192.168.1.20
$ ip neigh
```

## Ra khỏi phòng

Tiếng hỏi to đó dừng ở router. Nếu không, mỗi máy trên thế giới sẽ phải nghe câu hỏi của mọi máy khác. Vì vậy, khi đích nằm ngoài mạng của mình, máy bạn không tìm MAC của đích nữa. Nó giao gói tin cho router.

Ai là router? Bảng định tuyến trả lời. Mỗi dòng trong bảng nói: với dải địa chỉ này, đi lối này. Khi nhiều dòng cùng khớp, dòng cụ thể nhất thắng. Dòng rộng nhất là `default`, dành cho mọi đích mà không dòng nào khác nhận.

Điểm đáng chú ý là trên cả đường đi, địa chỉ IP đích giữ nguyên, còn địa chỉ MAC đổi ở từng chặng. IP nói gói tin muốn tới đâu. MAC nói ai cầm nó tiếp theo.

Mỗi router còn trừ một vào con số TTL trong gói. Về tới 0 thì gói bị bỏ. Nhờ vậy, nếu hai router cứ chuyền gói qua lại vì cấu hình sai, gói đó không chạy vòng mãi.

## Khi địa chỉ không đủ cho mọi người

Đầu những năm 1990, địa chỉ IPv4 bắt đầu cạn. Người ta tính tới một lời giải lâu dài là thiết kế địa chỉ mới dài hơn, sau này thành IPv6, nhưng nó cần nhiều năm. Trong lúc chờ, tháng 5 năm 1994, Kjeld Egevang và Paul Francis mô tả một giải pháp ngắn hạn trong [RFC 1631](https://www.rfc-editor.org/rfc/rfc1631.html), tên là NAT.

Ý tưởng: máy bên trong dùng địa chỉ riêng, và router đổi địa chỉ nguồn thành địa chỉ công cộng của nó khi gói đi ra. Router ghi lại lần đổi đó. Khi câu trả lời về, nó tra sổ rồi đổi ngược lại và chuyển vào đúng máy.

Tháng 2 năm 1996, [RFC 1918](https://www.rfc-editor.org/rfc/rfc1918.html) dành hẳn ba dải cho mạng riêng, trong đó có `192.168.0.0/16` mà bạn thấy ở hầu hết router gia đình. Hàng triệu nhà dùng trùng địa chỉ mà không đụng nhau, vì các địa chỉ đó không bao giờ xuất hiện ngoài Internet.

```demo network-routing
# Đích ở ngoài: giao cho router, và địa chỉ nguồn được đổi trên đường ra.
$ ping 203.0.113.80
```

Giải pháp "ngắn hạn" này vẫn chạy ở gần như mọi nhà sau hơn ba mươi năm.

## Bốn kiểu hỏng, bốn dấu hiệu

Khi `ping` không được, câu chữ của lỗi cho biết gói tin dừng ở đâu.

`Network is unreachable` hiện ra tức thì. Máy bạn tra bảng định tuyến và không có dòng nào hợp, nên gói chưa hề rời máy. Đây chính là chiếc máy ở đầu bài: thiếu dòng `default`. Nó vẫn in được vì máy in nằm cùng mạng, có một dòng riêng.

`Destination Host Unreachable` nghĩa là có đường, nhưng hỏi MAC mà không ai đáp. Máy đích tắt, hoặc bạn gõ nhầm số cuối.

Không có gì cả, mất 100% gói, là kiểu khó nhất. Gói tin đã đi và có ai đó trên đường bỏ nó. Thường là một tường lửa được đặt để bỏ gói trong im lặng.

Kiểu cuối là mạng tốt mà vẫn không vào được web vì tên miền không tra ra địa chỉ. Hãy ping một con số trước. Nếu số thì được mà tên thì không, lỗi nằm ở DNS.

```demo network-routing
# Mất tuyến mặc định: máy in vẫn được, Internet thì không.
$ ip route del default
$ ping 192.168.1.20
! ping 203.0.113.80
$ ip route
$ ip route add default via 192.168.1.1
$ ping 203.0.113.80
```

Thứ tự kiểm tra ngoài đời cũng vậy: xem địa chỉ bằng `ip addr`, xem bảng bằng `ip route`, ping router, ping một địa chỉ ngoài, rồi mới thử tên miền. Mỗi bước loại bớt một đoạn đường.

## Những rắc rối đi kèm

NAT tiết kiệm địa chỉ nhưng làm mạng mất cân bằng. Máy bên trong gọi ra được, máy bên ngoài không gọi vào được vì router không có dòng nào trong sổ cho nó. Muốn chạy máy chủ ở nhà, bạn phải mở cổng bằng tay. Trò chơi và cuộc gọi trực tiếp giữa hai người phải dùng nhiều mẹo để đi xuyên qua.

Cũng đừng coi NAT là tường lửa. Nó chặn người lạ như một tác dụng phụ, còn máy trong nhà bị nhiễm mã độc thì vẫn gọi ra thoải mái.

Viết đường đi bằng tay hợp với một văn phòng vài router. Khi có hàng chục router và nhiều đường dự phòng, bạn không thể ngồi sửa bảng mỗi lần đứt cáp. Lúc đó người ta dùng giao thức để các router tự báo đường cho nhau, như OSPF trong một tổ chức và BGP giữa các nhà mạng. Hai giao thức này nằm ngoài bài.

## Đến lượt bạn làm hỏng

Ở bài [Gói tin tìm đường](/workspace/network-routing), hãy ping một máy không tồn tại, xóa tuyến mặc định, rồi chặn chuyển tiếp trên router bằng `iptables -P FORWARD DROP`. Ba lần đều "không ping được", nhưng gói tin dừng ở ba chỗ khác nhau. Thử đoán chỗ dừng từ câu lỗi trước khi nhìn sơ đồ.
