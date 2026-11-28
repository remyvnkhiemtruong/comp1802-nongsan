# Báo cáo kiểm thử

Ngày chạy: **28/11/2026**. Môi trường: Windows, Node.js **v26.13.0**; kiểm thử trực tiếp mã nguồn trong repository. Các bài kiểm thử không bổ sung dependency cho website.

## Kết quả đã chạy

| Lệnh | Kết quả | Phạm vi |
|---|---|---|
| `node tests/state.test.cjs` | Đạt 18 bài | Migration tài khoản/giỏ cũ, tách giỏ theo tài khoản, hợp nhất giỏ khách và lựa chọn từng món, lỗi ghi bộ nhớ, đăng nhập demo, khôi phục đơn, giữ món chưa đặt, ngưỡng phí giao hàng, đường dẫn quay lại, hash mật khẩu cũ |
| `node tests/address.test.cjs` | Đạt 10 bài | Mã hành chính dạng chuỗi, không trùng mã, quan hệ tỉnh–xã, đồng nhất JSON/bundle, 22 chuyển đổi năm 2026, kiểm tra địa chỉ, tìm không dấu, migration và bản sao lưu |
| `node tests/checkout.test.cjs` | Đạt 6 bài | Thực thi handler checkout: mua một phần giỏ, tổng tiền, chống lặp, snapshot giá, địa chỉ sai, lỗi lưu, khôi phục đơn gián đoạn; escape nội dung khi xem lại đơn |
| `node tests/structure.test.cjs` | Đạt | 15 trang HTML: liên kết/tài nguyên cục bộ tồn tại, thứ tự script, menu hiện tại; 12 đường dẫn ảnh sản phẩm và 6 combo hợp lệ |
| `node tests/order-success.test.cjs` | Đạt | Hàm xác nhận kế thừa: escape dữ liệu người nhận, thông tin xác nhận, liên kết và chuyển focus |

Các bài cấu trúc chỉ kiểm tra mã nguồn và đường dẫn. Chúng không thay thế kiểm thử trình duyệt.

## Các tình huống dữ liệu đã kiểm tra

- 34 mã cấp tỉnh và 3.321 mã cấp xã là chuỗi có đúng độ dài; mã không trùng và xã có tỉnh quản lý hợp lệ.
- `data/*.json` và `js/administrative-data.js` chứa cùng dữ liệu.
- 10 chuyển đổi xã thành phường tại Đồng Nai và 12 tại Bắc Ninh giữ mã đơn vị và mã tỉnh; các mã tỉnh 22, 24, 75 có loại thành phố.
- Địa chỉ có mã xã thuộc tỉnh khác bị từ chối; mã số bị ép sang number, địa chỉ cụ thể trống hoặc quá dài bị từ chối.
- Tìm kiếm chuẩn hóa được dấu tiếng Việt và chữ `đ`.
- Chỉ ánh xạ địa chỉ cũ khi có một kết quả chính xác; địa chỉ chưa đủ thông tin được giữ lại và đánh dấu cần xác nhận.
- Migration sao lưu dữ liệu thô trước khi ghi, không sửa đơn hàng lịch sử và chạy lại không làm thay đổi kết quả.
- Khi ghi chuyển đổi thất bại, bản sao lưu ban đầu vẫn được giữ để thử lại; JSON lỗi vẫn có trong bản sao lưu.
- Đơn hàng mua một phần giỏ giữ lại các sản phẩm chưa đặt. Khôi phục chạy lại không xóa các thay đổi giỏ sau khi đã hoàn tất.
- Nếu ghi dấu hoàn tất đơn thất bại, lần khôi phục sau giữ đúng giỏ còn lại.
- Đơn 199.000 ₫ chịu phí 25.000 ₫; đơn 200.000 ₫ và 201.000 ₫ miễn phí; giỏ rỗng không có phí.
- Đăng nhập demo không lưu mật khẩu thuần, đồng thời khôi phục được giỏ của cùng tài khoản cục bộ.
- Lựa chọn một phần giỏ khách được chuyển sang tài khoản sau đăng nhập, không tự chọn thêm những món có sẵn trong giỏ tài khoản.
- Handler checkout thực tế được thực thi với FormData và localStorage giả lập trong VM: từ chối địa chỉ sai, giữ giỏ khi ghi đơn thất bại và điều hướng lại đúng đơn đã lưu sau khi gián đoạn.
- Gửi lại cùng biểu mẫu không tạo thêm đơn khi các món đã chọn đã được xử lý. Guard `busy` chặn submit trong lúc xử lý.
- Trang xem lại đơn escape tên người nhận/địa chỉ có ký tự HTML và giữ tổng tiền lịch sử khi giá danh mục thay đổi.

Số lượng dữ liệu và tính nhất quán không tự chứng minh toàn bộ nội dung pháp lý còn hiệu lực. Xem `ADMINISTRATIVE_DATA.md` để biết nguồn đối chiếu và giới hạn xác minh.

## Chưa kiểm tra được trong môi trường hiện tại

Kết nối máy chủ HTTP local bị chặn (`WinError 10013`); trình duyệt báo không kết nối được. Chính sách trình duyệt cũng không cho mở URL `file:`. Không thực hiện cách vòng qua các hạn chế này.

Vì vậy, các mục sau **chưa có kết quả nghiệm thu**:

- Luồng mua hàng, biểu mẫu và hành vi Back/Forward trong trình duyệt thực.
- Screenshot trước/sau; kiểm tra trực quan trang chủ, danh sách, chi tiết, giỏ, checkout, tài khoản và trang phụ.
- Ma trận viewport 320–2560 px, xoay ngang và zoom 200%; kiểm tra tràn ngang/chồng lấn.
- Kiểm tra Chrome, Edge, Firefox và WebKit.
- Điều hướng bàn phím, screen reader, focus trong dialog, độ tương phản và WCAG 2.2 AA thủ công.
- Lighthouse và các chỉ số LCP/CLS/INP. Không có điểm số hoặc kết quả Core Web Vitals nào được tuyên bố.

## Chạy lại

Chạy các lệnh trong bảng tại thư mục gốc repository. Để kiểm tra trình duyệt trên máy cho phép kết nối local:

```sh
python -m http.server 8000
```

Mở `http://localhost:8000`, kiểm tra luồng: tìm kiếm → lọc → chi tiết → thêm giỏ → chọn một phần → đăng nhập demo → checkout → chọn tỉnh/xã → xác nhận → xem lại đơn và giỏ còn lại. Kiểm tra cả bộ nhớ mới, dữ liệu cũ và trường hợp bộ nhớ bị chặn.

Đã bổ sung `scripts/verify-browser.cjs` để chạy lại kiểm thử trình duyệt khi môi trường cho phép. Script này **chưa được chạy** trong phiên hiện tại. Nó dùng Playwright phục vụ phát triển, tự mở máy chủ cục bộ cổng 4173 và tạo browser context riêng. Nó kiểm tra 15 chiều rộng cho trang chủ/danh sách/chi tiết, tìm kiếm, giỏ chọn từng món, đăng nhập demo, checkout, reset xã khi đổi tỉnh, đơn hàng và giỏ còn lại; lưu screenshot thực tế vào `docs/screenshots/` và kết quả vào `artifacts/browser-verification.json`.

```sh
node scripts/verify-browser.cjs
```

Mặc định dùng Chrome đã cài. Có thể đặt `BROWSER_CHANNEL=msedge` cho Edge; hoặc `BROWSER_ENGINE=firefox` / `webkit` nếu đã cài browser tương ứng qua Playwright. Việc tồn tại script không đồng nghĩa các bài trình duyệt đã đạt. Kiểm tra screenshot và kiểm thử accessibility thủ công vẫn cần người thực hiện đọc kết quả.
