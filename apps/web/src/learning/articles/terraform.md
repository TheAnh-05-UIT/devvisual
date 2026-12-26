Môi trường thử chạy tốt, máy thật thì không, dù "cấu hình y hệt". Hai người so từng ô cả buổi chiều. Cuối cùng họ thấy một luật tường lửa ai đó bấm thêm bảy tháng trước rồi quên ghi lại.

```scene terraform-plan 1
# Vẽ ra trước, rồi mới dựng.
```

Hạ tầng của họ nằm trong một chuỗi cú bấm chuột mà không ai nhớ hết. Cách khác là viết nó ra thành một bản vẽ.

## Vì sao không viết script

Script tạo mạng, tạo máy chạy tốt lần đầu, rồi lần thứ hai nó tạo thêm một bộ nữa. Muốn chạy lại được, bạn phải tự hỏi từng thứ đã có chưa, có giống không, khác thì sửa hay làm lại. Terraform làm đúng phần đó: so bản vẽ với đồ thật, rồi chỉ làm phần chênh lệch.

```guess
? Bản vẽ không đổi, đồ thật cũng không đổi. Chạy terraform apply lần nữa thì sao?
- Tạo thêm một bộ máy
+ Không có gì xảy ra
= Không có chênh lệch thì không có việc để làm. Đó là điều script không tự làm được.
```

## Xem trước khi đụng tay

Trước khi sửa gì, Terraform cho xem bản kế hoạch: sẽ dựng gì, sửa gì, dỡ gì. Phần lớn thay đổi là sửa tại chỗ.

```scene terraform-plan 2
# Đổi cỡ máy: sửa tại chỗ được.
```

Nhưng có những dòng không sửa được trên máy đang chạy. Trong file, chúng trông y hệt nhau: một dòng chữ.

```scene terraform-plan 3
# Đổi bộ cài: cũng một dòng, mà cả máy bị thay.
```

Trong kế hoạch, ký hiệu cần dừng tay là `-/+`: dỡ cái cũ rồi dựng cái mới. Bạn chỉ đổi cái nhãn mà thấy "1 to destroy" thì hãy dừng lại và tìm chữ `forces replacement`.

```scene terraform-plan 4
# Một dòng kéo theo cả mạng, và lúc còn dừng được.
```

## Cuốn sổ ở giữa

Cloud không biết tên bạn đặt trong bản vẽ. Vì vậy Terraform giữ một cuốn sổ ghi "máy chủ này chính là máy i-3", gọi là state.

Ai đó sửa bằng tay trên trang quản trị thì sổ và đồ thật lệch nhau. Lần xem trước kế tiếp sẽ chỉ ra. Nếu bạn cứ áp dụng, phần sửa tay bị trả về như cũ.

```guess
? Bạn lỡ xóa cuốn sổ state. Lần chạy sau Terraform làm gì?
- Tự nhận ra các máy đang có
+ Định dựng thêm một bộ mới
= Không còn sổ, nó coi như chưa từng dựng gì. Hãy để sổ ở kho chung có khóa, và đừng đưa vào Git vì sổ có thể chứa mật khẩu.
```

## Cái giá, và khi nào không cần

Đã dùng thì mọi thay đổi phải đi qua nó. Nó cũng không có nút quay lui: dữ liệu đã xóa không trở lại theo file. Với database, hãy đặt thêm `prevent_destroy`.

Có một máy và không định dựng cái thứ hai thì chưa cần. Đang mò mẫm một dịch vụ lần đầu thì cứ bấm cho hiểu, rồi viết lại sau. Cũng đừng dùng nó để cài phần mềm bên trong máy.

## Đọc thêm: HashiCorp và OpenTofu

HashiCorp [công bố Terraform](https://www.hashicorp.com/en/blog/terraform-announcement) ngày 28 tháng 7 năm 2014. Mỗi nhà cung cấp là một phần cắm thêm, nên một bộ file dùng được cho nhiều nơi. Tài liệu giải thích [vì sao cần state](https://developer.hashicorp.com/terraform/language/state/purpose).

Terraform tự tìm ra thứ tự: máy chủ tham chiếu tới mạng, nên mạng được dựng trước. Việc cloud và state lệch nhau gọi là drift.

Tháng 8 năm 2023, HashiCorp [đổi giấy phép](https://www.hashicorp.com/en/blog/hashicorp-adopts-business-source-license). Một nhóm tách ra bản riêng tên OpenTofu, [phát hành bản ổn định đầu tiên](https://opentofu.org/blog/opentofu-is-going-ga/) tháng 1 năm 2024. Những gì trong bài đúng với cả hai.

## Đến lượt bạn làm hỏng

Mở [lab về một dòng thay cả máy](/workspace/terraform-plan) và đóng vai người bấm chuột: xóa máy bằng `console delete server`. Chạy `terraform plan` và xem nó phát hiện ra điều gì.
