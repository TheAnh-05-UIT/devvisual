Môi trường thử chạy tốt. Production thì không, dù "cấu hình y hệt". Hai người mở hai trang quản trị cạnh nhau và so từng ô trong một buổi chiều. Cuối cùng họ thấy một luật tường lửa mà ai đó đã bấm thêm bảy tháng trước, trong một đêm sự cố, và quên ghi lại. Người đó đã nghỉ việc.

Hạ tầng của họ nằm trong một chuỗi cú bấm chuột mà không ai còn nhớ hết.

## Từ bấm chuột đến script

Bấm trên trang quản trị rất hợp để tìm hiểu một dịch vụ. Nó không để lại dấu vết dùng lại được. Muốn dựng thêm một môi trường, bạn phải bấm lại từ đầu, và lần này sẽ khác lần trước ở một ô nào đó.

Cách thứ hai là viết script gọi API của nhà cung cấp cloud: tạo mạng, tạo máy, gắn địa chỉ. Lần đầu chạy tốt. Lần thứ hai, script tạo thêm một mạng và một máy nữa. Muốn nó chạy lại được, bạn phải tự kiểm tra từng thứ đã có hay chưa, có giống không, khác thì sửa hay tạo lại. Phần kiểm tra ấy sớm dài hơn phần tạo.

Các nhà cung cấp cũng có công cụ mô tả hạ tầng của riêng họ. Nhưng nhiều hệ thống đứng trên vài nhà cung cấp cùng lúc: máy ở một nơi, tên miền ở nơi khác.

## Mô tả, so sánh, rồi mới làm

Ngày 28 tháng 7 năm 2014, HashiCorp [công bố Terraform](https://www.hashicorp.com/en/blog/terraform-announcement), qua bài viết của Mitchell Hashimoto. Bạn viết file mô tả những tài nguyên mình muốn. Terraform so với những gì đang có, tính ra phần chênh lệch, rồi gọi đúng các API cần thiết. Mỗi nhà cung cấp là một phần cắm thêm, nên một bộ file dùng được cho nhiều nơi.

Điểm làm nên tên tuổi của nó là bước ở giữa. Trước khi đụng vào bất cứ thứ gì, Terraform in ra bản kế hoạch: sẽ tạo gì, sửa gì, xóa gì. Bài công bố gọi đây là tính năng cần thiết, vì hạ tầng phức tạp tới mức con người khó đoán hết tác động của một thay đổi.

```demo terraform-plan
# Xem kế hoạch trước, rồi mới tạo. Chạy lại lần nữa thì không có gì để làm.
$ terraform plan
$ terraform apply -auto-approve
$ terraform plan
```

Terraform cũng tự tìm ra thứ tự. Máy chủ nằm trong mạng, nên mạng phải có trước. Bạn không viết điều đó ra; bạn chỉ để máy chủ tham chiếu tới mạng, và công cụ suy ra phần còn lại.

## Ba phiên bản của sự thật

Để hiểu các lỗi của Terraform, hãy nhớ rằng có ba nơi cùng nói về hạ tầng. File cấu hình nói bạn muốn gì. Cloud là thứ đang có thật. Ở giữa là state, một file ghi rằng `server` trong cấu hình chính là máy `i-0abc` trên cloud.

[State cần thiết](https://developer.hashicorp.com/terraform/language/state/purpose) vì cloud không biết tên bạn đặt trong file. Mất state, Terraform coi như chưa từng tạo gì, và lần chạy sau sẽ tạo thêm một bộ mới bên cạnh bộ cũ. State còn có thể chứa mật khẩu ở dạng đọc được, nên đừng đưa nó vào Git. Nhóm từ hai người trở lên nên để nó ở kho chung có khóa, tránh hai người cùng áp dụng một lúc.

Chuyện luật tường lửa bảy tháng trước là lúc cloud và state lệch nhau. Từ này gọi là drift. Mỗi lần lập kế hoạch, Terraform đọc lại thực tế và báo phần bị đổi sau lưng nó.

```demo terraform-plan
# Ai đó xóa máy chủ trên trang quản trị. Kế hoạch sau phát hiện ra.
setup: terraform apply -auto-approve
$ console delete server
$ terraform plan
$ terraform apply -auto-approve
```

## Dấu cộng, dấu ngã, và dấu trừ cộng

Phần đáng tiền nhất của kế hoạch là vài ký hiệu nhỏ ở đầu dòng. `+` là tạo. `~` là sửa tại chỗ. `-` là xóa. Ký hiệu cần dừng tay là `-/+`: xóa cái cũ rồi tạo cái mới.

Đổi loại máy thường là sửa tại chỗ. Đổi image gốc của máy thì không thể sửa trên máy đang chạy, nên nó bị thay cả máy, cùng với mọi thứ nằm trên ổ đĩa của nó. Trong file cấu hình, hai thay đổi trông giống hệt nhau: một dòng chữ.

```demo terraform-plan
# Cùng là sửa một dòng, nhưng dòng thứ hai làm máy chủ bị thay.
setup: terraform apply -auto-approve
$ edit server.instance_type=t3.small
$ terraform plan
$ edit server.ami=ami-v2
$ terraform plan
```

Vì thế thói quen quan trọng nhất là đọc dòng tổng kết cuối kế hoạch. Nếu bạn chỉ đổi một cái nhãn mà thấy "1 to destroy", hãy dừng lại và tìm dòng có chữ `forces replacement`.

Với database, đừng chỉ trông vào con mắt. Đặt `prevent_destroy` để Terraform từ chối kế hoạch nào định xóa nó, và bật thêm chế độ chống xóa ở phía nhà cung cấp.

## Rắc rối đi kèm

Terraform đòi kỷ luật. Đã dùng nó thì mọi thay đổi phải đi qua nó. Một người sửa nhanh trên trang quản trị, và lần áp dụng sau sẽ lặng lẽ trả về như cũ, có khi đúng vào thứ vừa cứu hệ thống.

Nó cũng không có nút quay lui. Áp dụng hỏng giữa chừng thì phần đã tạo vẫn ở đó. Bạn sửa nguyên nhân rồi chạy tiếp, hoặc đưa file về bản cũ và áp dụng lại. Dữ liệu đã xóa thì không quay lại theo file.

Tháng 8 năm 2023, HashiCorp [đổi giấy phép](https://www.hashicorp.com/en/blog/hashicorp-adopts-business-source-license) của các sản phẩm sang loại hạn chế dùng để cạnh tranh. Một nhóm công ty tách ra bản riêng tên OpenTofu, [phát hành bản ổn định đầu tiên](https://opentofu.org/blog/opentofu-is-going-ga/) tháng 1 năm 2024 dưới Linux Foundation. Những gì trong bài đúng với cả hai.

Khi nào không cần? Khi bạn có một máy chủ và không định dựng cái thứ hai. Khi bạn đang mò mẫm một dịch vụ lần đầu: hãy bấm cho hiểu, rồi viết lại thành file. Và đừng dùng nó để cài phần mềm bên trong máy. Nó giỏi tạo ra máy, còn việc bên trong nên để cho image dựng sẵn hoặc công cụ quản lý cấu hình.

## Đến lượt bạn làm hỏng

Ở bài [Terraform lập kế hoạch](/workspace/terraform-plan), hãy đổi `server.instance_type`, rồi đổi `server.ami`, và chỉ nhìn kế hoạch để đoán lần nào máy bị thay. Sau đó đóng vai người bấm chuột: xóa máy chủ bằng `console delete server` và xem Terraform phản ứng. Cuối cùng, đổi dải địa chỉ của `network` và đếm xem bao nhiêu thứ đổ theo.
