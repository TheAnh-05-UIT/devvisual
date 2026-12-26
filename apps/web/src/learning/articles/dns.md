Chiều thứ Sáu, bạn chuyển web sang máy mới. Bạn sửa địa chỉ, mở thử thấy đúng, tắt máy cũ và về nhà. Mười phút sau điện thoại đổ chuông: nửa số khách vẫn vào chiếc máy vừa tắt.

```scene dns-resolution 2
# Đổi địa chỉ, rồi để khách mở lại trang.
```

Bạn không làm sai bước nào. Chỉ là không ai đi báo cho cả Internet rằng địa chỉ đã đổi.

## Một cuốn danh bạ cho cả mạng

Thời mạng còn nhỏ, một trung tâm giữ một file ghi địa chỉ của mọi máy, và ai cũng tải file đó về. Mạng lớn lên thì file dài ra cùng lúc với số máy tải nó, nên cách này gãy, như [RFC 1034](https://www.rfc-editor.org/rfc/rfc1034.html) kể lại. Vấn đề thật sự là một nơi phải biết hết mọi thứ.

```scene dns-resolution 1
# Không ai biết hết. Mỗi nơi chỉ sang nơi kế tiếp.
```

DNS chia danh bạ theo dấu chấm. Với `www.example.com`, máy gốc chỉ biết ai quản lý `.com`, còn `.com` chỉ biết ai quản lý `example.com`. Chủ tên miền tự sửa phần của mình mà không phải xin ai.

## Nhớ để khỏi hỏi lại

Nếu lượt mở trang nào cũng hỏi đủ ba nơi thì quá chậm. Vì vậy máy tra hộ, gọi là resolver, được chép lại câu trả lời trong một thời hạn. Thời hạn đó là TTL.

```guess
? Bạn mở shop.example.com trước khi tạo tên đó, và nhận lỗi. Tạo xong mở lại ngay thì sao?
- Vào được ngay
+ Có thể vẫn lỗi thêm một lúc
= Resolver nhớ cả câu "không có tên này". Hãy tạo bản ghi trước, rồi mới thử.
```

Đây là chỗ buổi chiều thứ Sáu của bạn hỏng. Hàng nghìn resolver đã chép địa chỉ cũ và chỉ hỏi lại khi hết hạn. Máy bạn vào đúng vì resolver của bạn tình cờ chưa nhớ gì.

```scene dns-resolution 3
# Bạn hỏi thẳng sổ gốc, khách thì không.
```

Mẹo kiểm tra là hỏi thẳng máy chủ của tên miền, như lệnh trong hình. Nếu ở đó đã đúng thì việc còn lại chỉ là chờ.

## Chuyển máy cho êm

Hãy hạ TTL từ trước, ít nhất bằng một lần TTL cũ. Khi các bản chép dài đã hết hạn thì mới đổi địa chỉ. Máy cũ cứ để chạy thêm một thời gian.

```scene dns-resolution 4
# Làm lại, lần này hạ hạn nhớ trước.
```

## Khi nào không nên dùng

Bản chép giúp trang của bạn sống qua lúc máy chủ tên gặp sự cố ngắn. Cũng chính nó làm thay đổi lan chậm, và không có nút nào xóa sổ chép của cả thế giới.

Vì vậy đừng dùng DNS cho việc cần đổi trong vài giây. Muốn rút một máy hỏng ra ngay, hãy đặt một [bộ cân bằng tải](/articles/https) phía trước và giữ nguyên địa chỉ.

## Đọc thêm: nguồn gốc và hai câu lỗi

File chung ngày đó tên là `HOSTS.TXT`, do trung tâm NIC giữ. Paul Mockapetris mô tả DNS lần đầu trong RFC 882 và 883, rồi chỉnh lại năm 1987 trong RFC 1034 và 1035.

NXDOMAIN là lời khẳng định: không có tên này. SERVFAIL chỉ nói resolver không lấy được câu trả lời, còn tên có thể vẫn tồn tại. [RFC 2308](https://www.rfc-editor.org/rfc/rfc2308.html) quy định thời gian nhớ câu phủ định, và khuyên đặt từ một đến ba giờ.

DNS gốc không mã hóa và không tự chứng minh câu trả lời là thật. DNSSEC và DNS qua HTTPS được thêm sau để vá hai chỗ đó.

## Đến lượt bạn làm hỏng

Mở [lab về khách vào nhầm máy cũ](/workspace/dns-resolution) và tắt máy chủ tên miền bằng `ns1 stop`. Lúc đầu mọi thứ vẫn chạy. Hãy tìm xem khi nào nó mới thật sự hỏng.
