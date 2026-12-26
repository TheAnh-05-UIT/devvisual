Máy bạn in được ra máy in trong phòng, nhưng không vào được trang nào. Biểu tượng wifi vẫn đầy vạch. Người ngồi cạnh vẫn xem video bình thường.

```scene network-routing 2
# Tờ chỉ đường mất một dòng. Gửi thử một gói ra ngoài.
```

Wifi không nói dối: máy bạn đã nối vào mạng. Nó chỉ không biết đường ra khỏi phòng.

## Không ai biết cả con đường

Không ai vẽ sẵn cả tuyến cho một gói đi sang nước khác. Mỗi máy trên đường chỉ tra một tờ chỉ đường, gọi là bảng định tuyến, để biết phải giao cho ai kế tiếp. Dòng nào khớp với đích và cụ thể nhất thì thắng, còn dòng `default` dành cho mọi nơi còn lại.

```scene network-routing 1
# Mỗi chặng xem tờ của mình, rồi đưa cho người kế tiếp.
```

Trong phòng thì khác: máy gửi thẳng cho nhau. Nó gọi to "ai giữ địa chỉ này?", và chỉ chủ của địa chỉ trả lời. Tiếng gọi đó dừng ở router, nên ra ngoài phải nhờ router.

```guess
? Bạn ping một số trong phòng mà máy đó đang tắt. Lỗi báo gì?
- Network is unreachable
+ Destination Host Unreachable
= Có đường đi, nhưng gọi to mà không ai đáp. "Network is unreachable" là khi máy bạn không có dòng nào để đi.
```

## Lỗi nào, dừng ở đâu

Thiếu dòng thì lỗi hiện ngay, vì gói chưa rời máy. Bị chặn thì khác: gói đã đi, có ai đó bỏ nó và không nói gì.

```scene network-routing 4
# Tờ chỉ đường vẫn đủ, nhưng router được lệnh chặn.
```

Vì vậy hãy kiểm tra từ gần ra xa. Xem địa chỉ của máy, xem bảng, ping router, ping một số bên ngoài, rồi mới thử tên miền. Mỗi bước loại bớt một đoạn đường.

```scene network-routing 3
# Viết lại dòng đã mất.
```

## Cả nhà chung một địa chỉ

Nhà bạn có mười thiết bị nhưng chỉ một địa chỉ công cộng. Router đổi địa chỉ người gửi khi gói đi ra, ghi vào sổ, rồi đổi ngược lại khi có trả lời. Việc đó gọi là NAT.

Cái giá là người ngoài không gọi vào được, vì trong sổ không có dòng nào cho họ. Muốn chạy máy chủ ở nhà, bạn phải mở cổng bằng tay.

```guess
? NAT chặn người lạ gọi vào. Vậy nó có thay được tường lửa không?
- Có
+ Không
= Đó chỉ là tác dụng phụ. Máy trong nhà nhiễm mã độc vẫn gọi ra thoải mái.
```

## Khi nào không nên viết tay

Viết đường đi bằng tay hợp với một văn phòng vài router. Có hàng chục router và nhiều đường dự phòng thì bạn không thể ngồi sửa bảng mỗi lần đứt cáp. Lúc đó người ta cho các router tự báo đường cho nhau.

## Đọc thêm: ARP, TTL và NAT

Lời gọi to trong phòng là ARP, do David Plummer viết trong [RFC 826](https://www.rfc-editor.org/rfc/rfc826.html) tháng 11 năm 1982. Nó tìm địa chỉ phần cứng, gọi là MAC. Trên cả đường đi, địa chỉ IP đích giữ nguyên, còn MAC đổi ở từng chặng.

Mỗi router trừ một vào con số TTL trong gói. Về 0 thì gói bị bỏ, nên nó không chạy vòng mãi khi có cấu hình sai.

NAT được Kjeld Egevang và Paul Francis mô tả tháng 5 năm 1994 trong [RFC 1631](https://www.rfc-editor.org/rfc/rfc1631.html), như một giải pháp ngắn hạn cho việc cạn địa chỉ. [RFC 1918](https://www.rfc-editor.org/rfc/rfc1918.html) năm 1996 dành ba dải cho mạng riêng, trong đó có `192.168.0.0/16`.

## Đến lượt bạn làm hỏng

Mở [lab về wifi không ra được Internet](/workspace/network-routing). Ping một máy không tồn tại, xóa dòng default, rồi chặn ở router. Đoán chỗ dừng từ câu lỗi trước khi nhìn hình.
