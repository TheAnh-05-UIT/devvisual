Máy web gọi được cache mà không gọi được database. Dây tốt, tường lửa không chặn, database vẫn chạy. Sau hai tiếng, bạn thấy một con số: máy web ghi `/24`, đáng lẽ là `/26`.

```scene subnet-planning 2 3
# Khai nhầm một con số, rồi gọi sang db.
```

Con số đó nói cho máy biết ai là hàng xóm. Sai nó, máy tưởng người ở xa đang ở ngay bên cạnh.

## Vì sao phải chia mạng

Một mạng chung cho cả tổ chức chạy ổn lúc còn nhỏ, lớn lên thì vài máy bận rộn chiếm hết đường, như [RFC 950](https://www.rfc-editor.org/rfc/rfc950.html) năm 1985 kể. Xin thêm một mạng cho mỗi tòa nhà thì cả Internet phải nhớ đường tới từng tòa nhà của bạn. Cách tốt hơn là bên ngoài vẫn thấy một mạng, còn bên trong tự chia.

```scene subnet-planning 1
# Gọi hàng xóm thì đi thẳng. Gọi mạng khác thì nhờ router.
```

## Đọc con số sau dấu gạch chéo

Địa chỉ IPv4 có 32 bit. `/26` nghĩa là 26 bit đầu là tên mạng, còn 6 bit cho máy, tức 64 địa chỉ. Thêm một vào con số thì mạng nhỏ đi một nửa.

```guess
? Dải 10.0.0.0/24 có 256 địa chỉ. Chia thành các dải /26 thì được mấy dải?
- 2
+ 4
- 26
= Mỗi dải /26 có 64 địa chỉ, nên 256 chia được 4: bắt đầu ở 0, 64, 128 và 192.
```

Trong mỗi dải, địa chỉ đầu là tên của mạng và địa chỉ cuối để gửi cho mọi máy. Vậy `/26` còn 62 chỗ, và router lấy một chỗ.

Điều đáng nhớ nhất là máy gửi tự quyết định. Nó lấy mask của chính nó để so hai địa chỉ, rồi chọn gửi thẳng hay nhờ router. Không ai kiểm tra giúp nó.

```scene subnet-planning 4
# Trả con số về đúng cỡ.
```

Khó tìm hơn là khi database mới là máy khai sai. Gói của web tới nơi, nhưng câu trả lời đi lạc. Từ phía web chỉ có im lặng, nên hãy luôn kiểm tra cả hai đầu.

```guess
? Chia web và database ra hai subnet. Database đã an toàn trước web chưa?
- Rồi, vì chúng ở hai mạng khác nhau
+ Chưa, router vẫn nối hai mạng
= Subnet cho bạn chỗ để đặt quy tắc chặn. Quy tắc thì phải tự viết.
```

## Cái giá, và khi nào không nên chia

Chia nhỏ thì phải đoán trước. Một dải `/28` hôm nay vừa đủ, năm sau hết chỗ, và đổi cỡ khi đã có máy bên trong rất phiền. Trên AWS còn chật hơn, vì họ [giữ lại năm địa chỉ](https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html) trong mỗi subnet.

Văn phòng nhỏ có năm máy thì một mạng `/24` là đủ. Chia thêm chỉ có thêm thứ để hỏng.

## Đọc thêm: khi cả Internet hết chỗ

Trước đây số mạng chia theo lớp cứng. Lớp C chứa 254 máy, lớp B chứa hơn 65 nghìn, nên một công ty 500 người phải xin lớp B rồi bỏ trống gần hết.

[RFC 4632](https://www.rfc-editor.org/rfc/rfc4632.html) kể lại nỗi lo lúc đó: lớp B sắp cạn và bảng định tuyến lớn quá nhanh, dự kiến nguy cấp trong khoảng 1993 đến 1995. Lời giải là CIDR: cắt ở bất kỳ bit nào, và viết vị trí cắt sau dấu gạch chéo.

Một lỗi hay gặp là hai công ty cùng chọn `10.0.0.0/16`. Tới ngày cần nối mạng với nhau, một bên phải đánh số lại toàn bộ.

## Đến lượt bạn làm hỏng

Mở [lab về nửa số máy không gọi được](/workspace/subnet-planning), khai sai mask cho `web`, rồi khai sai cho `db`. Hai lỗi trông khác hẳn nhau. Hãy giải thích vì sao.
