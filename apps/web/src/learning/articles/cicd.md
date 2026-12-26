Sáu người, mỗi người một nhánh, làm riêng trong hai tháng. Lịch ghi "gộp code: 2 ngày". Hai tuần sau vẫn chưa xong.

```scene cicd-pipeline 2
# Một bản có lỗi được đẩy lên. Xem nó đi được tới đâu.
```

Không ai làm sai việc của mình. Cái sai là họ chờ hai tháng mới biết các phần không khớp nhau. Hình trên là cách khác: lỗi bị chặn sau vài phút.

## Để dành đau đớn

Việc gì đau thì ta hay làm ít đi, nên các nhóm gộp code mỗi quý và lần nào cũng đau hơn. Cách ngược lại nghe kỳ lạ: gộp ít nhất mỗi ngày một lần, và máy kiểm tra ngay từng lần. Đó là CI, viết tắt của continuous integration.

```guess
? Vì sao gộp mỗi ngày lại dễ tìm lỗi hơn?
+ Lỗi chỉ có thể nằm trong vài chục dòng vừa viết
- Máy kiểm tra chạy nhanh hơn
= Gộp ít thì ít chỗ để nghi, và người viết còn nhớ mình vừa nghĩ gì.
```

## Một dây chuyền có cửa

Các bước kiểm tra nối nhau thành một dây chuyền, gọi là pipeline. Cửa sau chỉ mở khi cửa trước đạt. Đi hết các cửa thì tới tay khách, và phần đó gọi là CD.

```scene cicd-pipeline 1
# Một bản tốt đi qua đủ các cửa.
```

Để ý gói hàng chỉ đóng một lần. Thứ đã chạy ở máy thử chính là thứ tới tay khách. Dựng lại lần nữa thì bạn đưa cho khách một thứ chưa ai thử.

```scene cicd-pipeline 3
# Cửa đóng. Nhiều người bấm chạy lại cho chắc.
```

Có hai loại đỏ. Code sai thì chạy lại một trăm lần vẫn đỏ. Còn kiểm tra chập chờn thì lúc đỏ lúc xanh với cùng một bản code.

Loại sau nguy hiểm hơn vẻ ngoài. Khi cả nhóm quen bấm chạy lại cho xanh, họ sẽ bấm cả vào ngày có lỗi thật.

```scene cicd-pipeline 4
# Đọc lỗi, sửa thật, rồi đẩy bản mới.
```

## Cái giá

Dây chuyền chậm thì mọi người ngồi chờ, rồi gom nhiều thay đổi vào một lần. Thế là quay lại thói quen cũ. Martin Fowler [khuyên](https://martinfowler.com/articles/continuousIntegration.html) giữ lần kiểm tra chính ở khoảng mười phút.

Nó cũng cầm chìa khóa vào máy thật. Hãy cho nó ít quyền nhất có thể, và đừng in khóa ra log.

```guess
? Mọi cửa đều xanh. Phần mềm đã đúng chưa?
- Đúng rồi
+ Chưa chắc
= Màu xanh chỉ nói những gì bạn nghĩ tới đã được kiểm tra. Không có bài kiểm tra thì lỗi chỉ tới tay khách nhanh hơn.
```

## Khi nào chưa cần

Một script chạy một lần, hay một bản thử tuần sau bỏ, thì chưa cần dây chuyền. Sản phẩm phải qua kiểm định bên ngoài, như thiết bị y tế, vẫn nên có phần kiểm tra tự động. Bước cuối thì để cho quy trình riêng.

## Đọc thêm: từ XP tới GitHub Actions

Fowler mở đầu bài viết bằng một dự án kẹt ở giai đoạn tích hợp nhiều tháng. Bản đầu của bài ra ngày 10 tháng 9 năm 2000. Ý tưởng đến từ lập trình cực hạn, với lời của Kent Beck: không đoạn code nào nằm yên chưa tích hợp quá vài giờ.

Năm 2010, Jez Humble và David Farley xuất bản cuốn Continuous Delivery. Fowler [tóm tắt](https://martinfowler.com/bliki/ContinuousDelivery.html): phần mềm luôn ở trạng thái có thể đưa ra dùng bất cứ lúc nào.

Trước đây mỗi nhóm tự nuôi máy chủ CI, và CruiseControl là phần mềm đầu tiên thuộc loại này. GitHub [thêm CI/CD vào Actions](https://github.blog/news-insights/product-news/github-actions-now-supports-ci-cd/) tháng 8 năm 2019. Mỗi lần đẩy code có một máy sạch được bật lên, nên thiếu gì sẽ lộ ra ngay.

## Đến lượt bạn làm hỏng

Mở [lab về code lỗi bị chặn](/workspace/cicd-pipeline), cài lỗi bằng `bug add lint` và xem dây chuyền dừng ở đâu. Rồi so với `bug add test`.
