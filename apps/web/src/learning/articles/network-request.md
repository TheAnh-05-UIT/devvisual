Khách nhắn: "web chết rồi". Ảnh của họ ghi không tìm thấy máy chủ. Khách khác cũng nói web chết, nhưng ảnh lại ghi 404.

```scene network-request 2 4
# Hai kiểu "web chết". Xem mỗi kiểu dừng ở cửa nào.
```

Hai người dùng cùng một câu cho hai chuyện khác hẳn nhau. Muốn biết sửa ở đâu, bạn cần biết khách đã đi được tới đâu.

## Ba câu hỏi nối tiếp nhau

Trước khi thấy trang, trình duyệt phải hỏi ba câu: máy này ở đâu, máy đó có nghe không, và cho tôi trang này được không. Mỗi câu do một tầng lo. DNS đổi tên thành địa chỉ, TCP nối tới máy, còn HTTP xin đúng trang.

```scene network-request 1
# Một lượt đi khi mọi thứ còn tốt.
```

Mỗi tầng chỉ cần tầng ngay dưới nó. HTTP không cần biết gói đi qua mấy router. Nhờ vậy bạn đổi từ cáp sang wifi mà không phải sửa trình duyệt.

```guess
? Khách không tra được tên web. Bạn mở log của máy chủ web thì thấy gì?
- Một dòng lỗi 404
+ Không có gì cả
= Khách dừng ở cửa đầu tiên, nên chưa gửi gì tới máy chủ. Đọc log ở đó chỉ mất thời gian.
```

## Đọc lỗi theo thứ tự

Vì các câu hỏi nối tiếp nhau, lỗi ở một câu cho biết mọi câu trước đó đã ổn. Mã 404 nghe như chết, nhưng nó chứng minh DNS, đường truyền và ứng dụng đều đang sống.

Còn một kiểu ở giữa: tra được tên mà không nối được. Lỗi hiện ngay thường là máy sống nhưng không có chương trình nào nghe.

```scene network-request 3
# Đúng máy, sai cổng.
```

Nếu phải chờ rất lâu mới lỗi thì khác: có thể máy đã tắt, hoặc có gì đó trên đường lặng lẽ bỏ gói.

Ngoài đời bạn cũng hỏi từng câu một. `dig` hỏi riêng câu thứ nhất, `nc -v` hỏi câu thứ hai, `curl -v` hỏi cả ba. Đi theo thứ tự thì khỏi ngồi sửa ứng dụng khi lỗi nằm ở tên miền.

```guess
? "Máy tôi thì vào được", đồng nghiệp nói. Vì sao hai máy khác nhau?
+ Mỗi máy có thể nhớ một địa chỉ khác nhau
- Trang web chọn người để phục vụ
= Kết quả tra tên được nhớ lại cho nhanh. Bản nhớ cũ làm hai máy đi tới hai nơi.
```

## Cái giá, và khi nào không hợp

Mỗi câu hỏi tốn ít nhất một lượt đi về. Khách ở xa trả khoản đó vài lần trước khi thấy chữ đầu tiên. Vì vậy trình duyệt cố dùng lại kết nối cũ và nhớ kết quả tra tên.

Kiểu hỏi rồi đáp cũng không hợp với mọi việc. Trò chơi và cuộc gọi cần dữ liệu đi liên tục, và thà mất một mẩu còn hơn đứng chờ. Việc chậm giữa hai dịch vụ nội bộ thì nên đưa qua hàng đợi.

## Đọc thêm: Web ra đời ở CERN

Cuối những năm 1980, tài liệu ở CERN nằm rải trên nhiều máy, mỗi máy một cách đăng nhập. Tháng 3 năm 1989, Tim Berners-Lee viết bản đề xuất đầu tiên cho thứ sau này là World Wide Web.

Theo [lịch sử của CERN](https://home.cern/science/computing/the-birth-of-the-web/short-history-web/), máy chủ và trình duyệt đầu tiên chạy cuối năm 1990. Ngày 30 tháng 4 năm 1993, CERN cho mọi người dùng mã nguồn miễn phí. Cuối năm đó có hơn 500 máy chủ web được biết tới.

HTTP không nhớ ai với ai, nên trang web gửi kèm cookie để biết bạn đã đăng nhập. HTTP gốc cũng để nguyên chữ trên đường truyền, và [HTTPS](/articles/https) ra đời để vá chỗ này.

## Đến lượt bạn làm hỏng

Mở [lab về "web chết" ở đâu](/workspace/network-request), xin một tên không tồn tại rồi xin một trang không tồn tại. Đếm xem mỗi lần đã có bao nhiêu gói đi trước khi mọi thứ dừng. Sau đó đi sâu vào cửa đầu tiên với bài về [DNS](/articles/dns).
