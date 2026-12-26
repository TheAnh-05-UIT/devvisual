Nhóm sáu người, mỗi người một nhánh, làm việc riêng trong hai tháng. Ngày gộp lại được ghi trong lịch là "tích hợp: 2 ngày". Hai tuần sau vẫn chưa xong. Mỗi phần chạy tốt một mình, nhưng hàm của Hà đã đổi tên từ tháng trước, còn bảng dữ liệu của Tuấn thì có thêm một cột không ai biết.

Không ai làm sai việc của mình. Cái sai nằm ở chỗ họ chờ hai tháng mới biết.

## Để dành đau đớn

Martin Fowler mở đầu [bài viết về tích hợp liên tục](https://martinfowler.com/articles/continuousIntegration.html) bằng một ký ức như thế: một dự án đã làm xong từ lâu, đang ở giai đoạn tích hợp kéo dài nhiều tháng, và không ai biết bao giờ mới kết thúc.

Phản xạ tự nhiên khi việc gì đau là làm nó ít đi. Các nhóm gộp code mỗi quý thay vì mỗi tháng, viết thêm quy trình duyệt, cử riêng một người lo việc gộp. Kết quả là mỗi lần gộp càng lớn, càng khó đoán lỗi đến từ đâu.

Cách nhẹ hơn là chạy bản dựng mỗi đêm. Sáng ra nhóm biết có gì đó hỏng trong mấy chục thay đổi của hôm qua. Tốt hơn hai tháng, nhưng vẫn phải truy tìm.

## Làm việc đau thường xuyên hơn

Lập trình cực hạn, tên tiếng Anh là Extreme Programming, đi ngược phản xạ đó. Fowler dẫn lời Kent Beck: không đoạn code nào nằm yên chưa tích hợp quá vài giờ. Bản đầu của bài viết trên ra ngày 10 tháng 9 năm 2000. Ý chính: mỗi người gộp vào nhánh chung ít nhất mỗi ngày một lần, và mỗi lần gộp được một bản dựng tự động kiểm tra ngay.

Gộp nhỏ thì xung đột nhỏ. Quan trọng hơn, khi kiểm tra báo hỏng, thủ phạm nằm trong vài chục dòng vừa viết, và người viết vẫn còn nhớ mình đã nghĩ gì. Đó là CI, viết tắt của continuous integration.

CD đi thêm một bước. Năm 2010, Jez Humble và David Farley xuất bản cuốn Continuous Delivery. Fowler [tóm tắt](https://martinfowler.com/bliki/ContinuousDelivery.html) ý của nó: phần mềm luôn ở trạng thái có thể đưa lên production bất cứ lúc nào. Muốn vậy, đường đi từ commit tới máy chủ cũng phải tự động, và ai cũng nhìn thấy nó đang ở đâu.

## Một dây chuyền có cửa chặn

Dây chuyền đó gọi là pipeline. Nó gồm các job nối nhau, và job sau chỉ chạy khi job trước đạt. Trong sơ đồ dưới đây, một lần `git push` kích hoạt kiểm tra cú pháp và kiểm thử. Cả hai đạt mới đóng gói. Gói đó lên môi trường thử, rồi dừng lại chờ một người bấm duyệt.

```demo cicd-pipeline
# Đường đi trọn vẹn: tự động tới trước cửa production, rồi chờ người duyệt.
$ git push
$ approve production
```

Có một chi tiết hay bị bỏ qua: gói chỉ được đóng một lần. Thứ đã chạy ở môi trường thử chính là thứ lên production, không dựng lại. Nếu dựng lại, một thư viện vừa ra bản mới có thể lẻn vào giữa hai lần, và bạn đưa cho khách thứ chưa ai thử.

Trước đây một nhóm phải tự nuôi máy chủ CI. CruiseControl là phần mềm đầu tiên thuộc loại này, theo Fowler. Ngày nay nó thường đi kèm kho code: GitHub [thêm CI/CD vào Actions](https://github.blog/news-insights/product-news/github-actions-now-supports-ci-cd/) tháng 8 năm 2019. Bạn viết một file YAML trong kho, và mỗi lần đẩy code có một máy sạch được bật lên để chạy nó.

Chữ "sạch" giải quyết một nửa câu "ở máy tôi chạy mà". Máy đó không có biến môi trường bạn đặt năm ngoái, và nếu ứng dụng cần nó, bạn sẽ biết sau vài phút.

## Đọc một lần chạy hỏng

Dây chuyền đỏ thì việc đầu tiên là hỏi job nào đỏ. Các job phía sau bị bỏ qua, nên đừng mất công đọc chúng.

```demo cicd-pipeline
# Kiểm thử hỏng: các bước sau bị bỏ qua, production vẫn chạy bản cũ.
$ bug add test
$ git push
$ gh run view
$ gh run view --log-failed
```

Tiếp theo hãy phân biệt hai loại. Loại thứ nhất là code sai: chạy lại một trăm lần vẫn đỏ, và cách sửa là một commit mới. Nút chạy lại dùng đúng commit cũ, nên nó không thấy phần bạn vừa sửa trên máy.

Loại thứ hai là kiểm thử chập chờn: lúc đỏ lúc xanh với cùng một commit, vì phụ thuộc giờ giấc, thứ tự chạy hoặc một dịch vụ bên ngoài. Loại này nguy hiểm hơn vẻ ngoài của nó. Khi cả nhóm quen bấm chạy lại cho xanh, họ sẽ bấm chạy lại cả vào ngày kiểm thử báo một lỗi thật.

Điều đáng mừng trong sơ đồ là production không hề hấn gì. Pipeline hỏng nghĩa là nó đang làm đúng việc: chặn lại trước khi khách thấy.

## Vấn đề mới

Pipeline trở thành một phần của sản phẩm. Khi nó chậm, mọi người ngồi chờ hoặc gom nhiều thay đổi vào một lần, tức là quay lại đúng thói quen ban đầu. Fowler khuyên giữ bản dựng chính ở khoảng mười phút.

Nó cũng cầm chìa khóa vào production. Ai sửa được file cấu hình pipeline, hoặc cài được một action độc hại vào đó, có thể lấy được các khóa ấy. Hãy cấp cho nó ít quyền nhất có thể, và đừng in khóa ra log.

Và pipeline chỉ chặn những lỗi có kiểm thử. Màu xanh không nói phần mềm đúng, nó nói những gì bạn nghĩ tới đã được kiểm tra. Một dự án không có kiểm thử mà dựng CD thì chỉ đưa lỗi tới khách nhanh hơn.

Khi nào chưa cần? Một script chạy một lần, hay một bản thử nghiệm tuần sau bỏ. Và CD tới tận production không hợp khi mỗi bản phát hành phải qua kiểm định bên ngoài, ví dụ thiết bị y tế. Ở đó bạn vẫn nên giữ phần CI, và để bước cuối cho quy trình riêng.

## Đến lượt bạn làm hỏng

Ở bài [Từ commit đến người dùng](/workspace/cicd-pipeline), hãy cài một lỗi bằng `bug add test`, đẩy lên, rồi sửa và bấm chạy lại job hỏng. Nó vẫn đỏ. Hãy giải thích vì sao trước khi đẩy commit sửa. Rồi thử `bug add lint` để xem dây chuyền dừng sớm hơn ở đâu.
