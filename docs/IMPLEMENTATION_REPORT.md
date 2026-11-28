# Báo cáo triển khai — 28/11/2026

Website giữ HTML5, CSS3, JavaScript thuần và localStorage, tương thích mô hình triển khai tĩnh GitHub Pages. Các thay đổi có sẵn trong working tree được tiếp tục sử dụng; không reset hoặc viết lại lịch sử Git.

## Phần đã triển khai trong mã nguồn

| Nhóm | Thay đổi |
|---|---|
| Gian hàng | Trang chủ ưu tiên danh mục, sản phẩm, combo và xuất xứ; header/footer dùng chung |
| Tìm kiếm | Có dấu/không dấu; tên, danh mục, xuất xứ cũ/mới; lọc giá/xuất xứ và sắp xếp tên/giá; URL và Back/Forward |
| Chi tiết | Trang `product.html?id=ID`, quy cách, xuất xứ, gợi ý sử dụng, số lượng và sản phẩm liên quan; trạng thái ID không tồn tại |
| Giỏ | Trang riêng, chọn từng món/chọn tất cả, xóa lựa chọn, tổng tiền và phí hiện có |
| Đặt hàng | Checkout và xác nhận riêng, chỉ đặt phần đã chọn; lưu snapshot và giỏ còn lại để khôi phục |
| Tài khoản | Đăng nhập demo giữ nguyên, hồ sơ, sổ địa chỉ và lịch sử cục bộ |
| Nội dung | Gỡ phản hồi mặc định, chứng nhận/cam kết thiếu căn cứ và thông tin liên hệ chưa được xác minh |
| Hành chính | 34 đơn vị cấp tỉnh, 3.321 cấp xã; thay đổi 2026 và 22 ánh xạ chính xác; bộ chọn hai cấp cục bộ |
| Bảo toàn dữ liệu | Giữ ID sản phẩm/tài khoản, giỏ và snapshot đơn; sao lưu trước migration địa chỉ, đánh dấu trường hợp cần xác nhận |
| Công cụ | Tạo lại dữ liệu trình duyệt từ JSON và kiểm tra cấu trúc/độ mới bằng Node.js |

## Danh sách tệp trong working tree

Danh sách dưới đây ghi trạng thái trước commit, bao gồm thay đổi và tệp chưa được Git theo dõi đã có từ phiên trước; không quy tất cả cho lần nâng cấp này. Không có tệp bị xóa được ghi nhận trong danh sách này. Trạng thái chốt lấy lại từ Git khi commit.

| Trạng thái | Tệp |
|---|---|
| Sửa | `README.md`, `about.html`, `change-password.html`, `contact.html`, `feedback.html`, `index.html`, `login.html`, `manage.html`, `products.html`, `register.html` |
| Sửa | `css/identity.css`, `css/style.css`, `js/data.js`, `js/main.js` |
| Thêm/chưa theo dõi | `CHANGELOG.md`, `account.html`, `cart.html`, `checkout.html`, `order-success.html`, `product.html`, `suggest.html` |
| Thêm/chưa theo dõi | `js/address.js`, `js/administrative-data.js`, `js/state.js`, `js/storefront.js` |
| Thêm/chưa theo dõi | `data/administrative-metadata.json`, `data/legacy-addresses.json`, `data/provinces.json`, `data/wards.json` |
| Thêm/chưa theo dõi | `docs/ADMINISTRATIVE_DATA.md`, `docs/DESIGN_SYSTEM.md`, `docs/IMPLEMENTATION_REPORT.md`, `docs/TEST_REPORT.md`, `docs/VERIFICATION.md` |
| Thêm/chưa theo dõi | `scripts/build-administrative-data.cjs`, `scripts/rewrite_commit_messages.py` |
| Thêm/chưa theo dõi | `tests/address.test.cjs`, `tests/checkout.test.cjs`, `tests/order-success.test.cjs`, `tests/state.test.cjs`, `tests/structure.test.cjs` |
| Thêm/chưa theo dõi | `images/SOURCES.md`, `images/placeholder.svg` |
| Thêm/chưa theo dõi | `images/products/bap-nep.webp`, `images/products/bi-do-ho-lo-cat-doi.webp`, `images/products/bi-do-ho-lo.webp`, `images/products/buoi-da-xanh.webp`, `images/products/ca-chua-bi.webp`, `images/products/cai-thia.webp`, `images/products/cam-sanh.webp` |
| Thêm/chưa theo dõi | `images/products/dau-den-xanh-long.webp`, `images/products/gao-lut-do.webp`, `images/products/hat-sen-say.webp`, `images/products/khoai-lang-mat-ruot-vang.webp`, `images/products/khoai-lang-mat.webp`, `images/products/nam-huong-kho.webp` |

## Quyết định kỹ thuật

- Không thêm framework, backend hoặc dependency chạy production. Dữ liệu hành chính được gộp thành script tĩnh từ JSON để trình duyệt không cần gọi dịch vụ địa chỉ.
- Dùng các `select` HTML gốc cùng ô tìm kiếm có dấu/không dấu cho bộ chọn địa chỉ. Bộ lọc mobile mở rộng ngay trong trang để giảm độ phức tạp quản lý focus.
- Không thêm carousel tự động, danh sách theo mùa hoặc nhãn phổ biến khi dữ liệu chưa hỗ trợ. Dùng font hệ thống hỗ trợ tiếng Việt; ảnh thật lưu cục bộ thay cho hình được tạo mới.
- Giữ tên đặc sản truyền thống, chuẩn hóa trường xuất xứ tới tỉnh hiện hành khi thiếu căn cứ xác định xã. Không đổi huyện cũ thành xã mới chỉ vì trùng tên.
- Chỉ dùng ánh xạ địa chỉ có đích duy nhất. Chuỗi địa chỉ cũ được giữ để xác nhận; lịch sử đơn không bị viết lại theo địa giới mới.
- Giữ quy tắc phí 25.000 ₫ dưới 200.000 ₫ và miễn phí từ 200.000 ₫. Combo bằng tổng thành phần, không tạo mức giảm chưa có dữ liệu.
- Giữ giỏ khách và giỏ tài khoản riêng. Các giới hạn localStorage, xung đột nhiều tab và tính chất đăng nhập demo được nêu trong README.

## Kết quả xác minh và giới hạn

`node scripts/build-administrative-data.cjs --check` đã chạy thành công với **34 cấp tỉnh, 3.321 cấp xã và 22 ánh xạ**. Lệnh kiểm tra định dạng chuỗi/mã, tính duy nhất, liên kết tỉnh quản lý, ngày hiệu lực, đích ánh xạ và dữ liệu JS khớp JSON. Các bộ kiểm tra trạng thái, địa chỉ, checkout, xác nhận đơn và cấu trúc HTML cũng đã được chạy trong nhóm thực hiện; kết quả chi tiết và danh sách lệnh thực tế do [TEST_REPORT.md](TEST_REPORT.md) ghi nhận.

Máy chủ local và truy cập socket bị môi trường hạn chế (`WinError 10013`); truy cập file local bằng trình duyệt cũng bị chính sách URL chặn. Vì vậy phiên này chưa kiểm tra được giao diện mới bằng browser, chưa có bộ screenshot trước/sau, chưa chạy kiểm thử responsive đa viewport/đa trình duyệt, chưa có số Lighthouse hoặc Core Web Vitals. Không dùng số đo hoặc ảnh của phiên bản trước để thay thế. `VERIFICATION.md` được giữ như tài liệu lịch sử.

Dữ liệu hành chính được đối chiếu nguồn ngày 28/11/2026, nhưng chưa kiểm toán đầy đủ mọi văn bản có hiệu lực sau 20/09/2026 hoặc mọi hàng trích xuất PDF. Chi tiết nguồn và phạm vi chưa xác minh tại [ADMINISTRATIVE_DATA.md](ADMINISTRATIVE_DATA.md).

Cần tiếp tục kiểm tra trực quan, toàn bộ luồng checkout bằng browser, keyboard/screen reader/zoom, nguồn ảnh kế thừa và dữ liệu hành chính mới phát sinh trước khi nghiệm thu hoàn tất. Bản này không được mô tả là đã đạt toàn bộ tiêu chí chất lượng hoặc hoàn thành 100%.

Ảnh mật ong kế thừa `images/product-05.jpg` chưa có hồ sơ giấy phép đầy đủ. Banner trang chủ dùng ảnh cà chua cục bộ, trang tài khoản dùng ảnh cải thìa cục bộ có nguồn ghi trong `images/SOURCES.md`; không tạo thêm ảnh bằng công cụ sinh hình.

## Git và bàn giao

Kết quả chốt phiên 28/11/2026: branch `main`, commit nền `1a2ebe2`. Đã thử tạo commit cục bộ với thông điệp `feat: upgrade responsive storefront and two-level checkout`, nhưng Git không thể tạo `.git/index.lock` vì thư mục `.git` không có quyền ghi. Không có commit mới, không rewrite lịch sử và chưa push. Tất cả chỉnh sửa mã nguồn vẫn còn trong working tree để xem xét và commit khi môi trường cho phép.

Bổ sung `scripts/verify-browser.cjs` để tái chạy kiểm thử trình duyệt và chụp ảnh trong môi trường cho phép; script mới chỉ được kiểm tra cú pháp. Kết quả kiểm thử mã nguồn cuối: 18 bài trạng thái, 10 bài dữ liệu/địa chỉ/migration, 6 bài checkout; 15 trang HTML đạt kiểm tra cấu trúc. Migration có hàm khôi phục bản sao gốc `Address.restoreBackup()` và kiểm thử bảo toàn đơn hàng lịch sử.

Xem README để chạy local, cập nhật dữ liệu và triển khai bằng workflow GitHub Pages hiện có.
