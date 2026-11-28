# Dữ liệu hành chính Việt Nam

Khôi phục dữ liệu địa chỉ trước chuyển đổi: gọi `Address.restoreBackup()` trong console của website, sau đó tải lại trang. Thao tác khôi phục các chuỗi gốc trong bản sao lưu đầu tiên, giữ nguyên đơn hàng và không tự chạy lại migration ngay sau khôi phục. Chỉ dùng khi cần quay lại dữ liệu trước chuyển đổi; các chỉnh sửa địa chỉ sau bản sao lưu sẽ được thay bằng bản gốc.

Ngày đối chiếu nguồn: **28/11/2026**. Phiên bản dữ liệu: `2026-11-28`.

## Phạm vi và nguồn

Bộ dữ liệu lưu 34 đơn vị cấp tỉnh và 3.321 đơn vị cấp xã. Mã tỉnh là chuỗi hai chữ số, mã xã là chuỗi năm chữ số; không đổi thành số để tránh mất số 0 đầu. Bộ chọn địa chỉ không có trường cấp huyện.

| Căn cứ | Vai trò |
|---|---|
| [Nghị quyết 202/2025/QH15](https://vanban.chinhphu.vn/?classid=1&docid=213930&orggroupid=1&pageid=27160) | Sắp xếp đơn vị cấp tỉnh năm 2025 |
| [Luật 72/2025/QH15](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-so-72-2025-qh15-to-chuc-chinh-quyen-dia-phuong-119250618161434371.htm) | Mô hình chính quyền địa phương hai cấp |
| [Quyết định 19/2025/QĐ-TTg và phụ lục ký số](https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/19ttg.signed.pdf) | Danh mục, mã số 34 cấp tỉnh và 3.321 cấp xã từ 01/07/2025 |
| [Phụ lục đăng Công báo](https://congbao.cdnchinhphu.vn/CongBaoCP/CongBao/2025/7/45431/57440-1-921-922.pdf) | Đối chiếu phần Tây Ninh thiếu trong bản trích xuất PDF đầu tiên |
| [Danh mục Cục Thống kê](https://danhmuchanhchinh.nso.gov.vn/) | Đối chiếu tên và loại đơn vị cấp tỉnh hiện hành |
| [Danh sách nghị định/nghị quyết tại Cục Thống kê](https://danhmuchanhchinh.nso.gov.vn/NghiDinh.aspx) | Phát hiện thay đổi có hiệu lực năm 2026 |
| [Nghị quyết 237/NQ-UBTVQH16](https://vanban.chinhphu.vn/?docid=217876&pageid=27160) | 10 xã Đồng Nai thành phường, hiệu lực 30/04/2026 |
| [Nghị quyết 388/NQ-UBTVQH16](https://vanban.chinhphu.vn/?docid=219223&pageid=27160) | 12 xã Bắc Ninh thành phường, hiệu lực 20/09/2026 |

Nguồn của bộ danh mục là văn bản và cổng cơ quan nhà nước. Không dùng bộ dữ liệu GitHub làm căn cứ duy nhất. Việc đủ số lượng và mã không tự chứng minh mọi hàng đã được kiểm tra pháp lý độc lập.

## Các điều chỉnh năm 2026 đã áp dụng

| Mã cấp tỉnh | Tên hiện tại | Căn cứ | Hiệu lực |
|---|---|---|---|
| `75` | Thành phố Đồng Nai | 30/2026/QH16; đối chiếu danh mục Cục Thống kê | 30/04/2026 |
| `22` | Thành phố Quảng Ninh | 36/2026/QH16; đối chiếu danh mục Cục Thống kê | 01/09/2026 |
| `24` | Thành phố Bắc Ninh | 39/2026/QH16; đối chiếu danh mục Cục Thống kê | 20/09/2026 |

10 xã Đồng Nai được chuyển loại, giữ mã: Trảng Bom, Long Thành, Trị An, Nhơn Trạch, Tân Khai, Xuân Lộc, Tân Phú, Lộc Ninh, Dầu Giây, Đồng Phú.

12 xã Bắc Ninh được chuyển loại, giữ mã: Bố Hạ, Chi Lăng, Gia Bình, Hiệp Hòa, Kép, Lạng Giang, Lục Nam, Lương Tài, Nhân Thắng, Phù Lãng, Tiên Du, Yên Phong.

Các chuyển đổi này không làm tăng số đơn vị. Các đề án chưa có nghị quyết có hiệu lực không được áp dụng. Chưa thực hiện kiểm toán đầy đủ mọi văn bản mới sau 20/09/2026; ngày kiểm tra 28/11/2026 không đồng nghĩa chứng nhận bộ dữ liệu mới nhất tuyệt đối.

## Tệp và quy trình cập nhật

| Tệp | Nội dung |
|---|---|
| `data/provinces.json` | Mã, tên chính thức, loại, ngày hiệu lực và nguồn cấp tỉnh |
| `data/wards.json` | Mã xã, tên, loại, mã tỉnh quản lý, ngày hiệu lực và nguồn |
| `data/legacy-addresses.json` | 22 ánh xạ chính xác từ tên xã năm 2025 sang cùng mã phường năm 2026 |
| `data/administrative-metadata.json` | Phiên bản, ngày đối chiếu, số lượng, nguồn và giới hạn |
| `js/administrative-data.js` | Bản gộp cho trình duyệt, không gọi API bên ngoài |

Khi cập nhật, đọc nghị quyết và ngày có hiệu lực; xác định mã từ nguồn có thẩm quyền; cập nhật JSON, nguồn và metadata. Không tạo mã để điền thiếu. Chạy:

```sh
node scripts/build-administrative-data.cjs
node scripts/build-administrative-data.cjs --check
node --test tests/*.test.cjs
```

Công cụ tạo lại dữ liệu kiểm tra mã dạng chuỗi, trùng mã, tỉnh quản lý, ngày hiệu lực và đích ánh xạ. Nó không tra cứu mạng hoặc tự chứng nhận hiệu lực văn bản.

## Biểu mẫu và địa danh sản phẩm

Địa chỉ mới có cấu trúc **số nhà/đường/ấp/thôn/tổ dân phố → xã/phường/đặc khu → tỉnh/thành phố**. Đổi tỉnh sẽ bỏ lựa chọn xã không còn phù hợp. Tìm tên có dấu/không dấu; khi lưu phải kiểm tra cả mã tỉnh, mã xã và địa chỉ cụ thể.

Xuất xứ sản phẩm chỉ chuẩn hóa tới cấp tỉnh nếu dữ liệu ban đầu chỉ đủ căn cứ xác định tỉnh. Ví dụ, tỉnh Tiền Giang cũ được trình bày dưới Đồng Tháp, Bến Tre dưới Vĩnh Long và Hòa Bình dưới Phú Thọ. Không suy ra xã mới từ tên huyện cũ. Tên thương mại như cam sành Tiền Giang hoặc bưởi da xanh Bến Tre vẫn có thể giữ; `legacyOrigin` hỗ trợ tìm tên cũ. Danh mục này không xác minh nhà cung cấp, vùng trồng thực tế hoặc chứng nhận sản phẩm.

## Migration localStorage

`Address.migrate()` dùng phiên bản `address-migration-v1`. Trước khi sửa các khóa `users`, `delivery`, `addresses` và `addresses:*`, cơ chế lưu giá trị chuỗi gốc trong `address-backup-v1`. Bản sao đầu tiên không bị ghi đè khi chạy lại sau lỗi.

Địa chỉ hợp lệ được giữ. Địa chỉ có mã tỉnh và tên xã khớp duy nhất với ánh xạ chính xác được chuyển sang mã phường tương ứng. Chuỗi địa chỉ cũ hoặc trường hợp không đủ căn cứ được giữ và gắn `needsConfirmation`; không tự chọn một xã mới. Đánh dấu phiên bản chỉ sau khi hoàn tất các lần ghi.

Migration không sửa `orders` hay snapshot địa chỉ lịch sử. Các trường hợp gián đoạn và dữ liệu sai được kiểm tra bằng fixture, không truy cập dữ liệu thật trên trình duyệt người dùng. Khi cần khôi phục thủ công, sao lưu trạng thái hiện tại trước, lấy đúng chuỗi gốc từ `address-backup-v1` để phục hồi từng khóa bị ảnh hưởng; không xóa toàn bộ localStorage và không ghi đè lịch sử đơn hàng. Bản sao chỉ bảo vệ lần chuyển đổi này, không thay thế cơ chế sao lưu thiết bị.

## Phần cần tiếp tục xác minh

- Đối chiếu mọi thay đổi hành chính sau 20/09/2026 với nghị quyết có hiệu lực và danh mục cấp mã mới nhất.
- Kiểm tra từng hàng được trích xuất từ PDF, đặc biệt dấu tiếng Việt và tên có dấu gạch nối; kiểm tra toàn bộ bản đồ xã cũ trước 01/07/2025 nếu muốn mở rộng migration.
- Kiểm tra thực tế bộ chọn địa chỉ bằng bàn phím, screen reader và điện thoại. Phiên làm việc này chưa có kết quả browser/screenshot cho bản mới.
