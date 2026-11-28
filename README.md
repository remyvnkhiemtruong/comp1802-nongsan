# VƯỜN SỚM — Website mua nông sản sạch

Kiểm thử trình duyệt và chụp ảnh có thể chạy bằng `node scripts/verify-browser.cjs` khi máy đã có Playwright và Chrome, đồng thời cho phép máy chủ HTTP local. Script dùng ngữ cảnh trình duyệt riêng, kiểm tra các chiều rộng 320–2560 px và lưu ảnh vào `docs/screenshots/`. Phiên triển khai hiện tại chưa chạy được bước này; xem `docs/TEST_REPORT.md`.

Dự án học phần Thiết kế Web COMP1802, xây dựng bằng HTML5, CSS3 và JavaScript thuần. Website gồm 12 sản phẩm và 6 combo, tìm kiếm, lọc, giỏ hàng riêng, đặt hàng và tài khoản cục bộ. Không có backend hoặc thanh toán thật.

## Chạy local

```sh
python -m http.server 8000
```

Mở `http://localhost:8000`. Dùng localhost hoặc HTTPS; đăng ký và đổi mật khẩu cần Web Crypto. Không cần cài npm package để sử dụng website. Node.js chỉ dùng cho các công cụ phát triển và kiểm thử.

## Luồng sử dụng

1. Tìm bằng tên, danh mục hoặc xuất xứ, có dấu hoặc không dấu. Trang sản phẩm hỗ trợ bộ lọc giá, xuất xứ và sắp xếp theo tên/giá; trạng thái lọc được lưu trong URL.
2. Mở trang chi tiết, thêm từng sản phẩm hoặc một combo vào giỏ. Số lượng mỗi loại từ 1 đến 50; giá combo bằng tổng các món thành phần.
3. Trong `cart.html`, chọn các món muốn đặt, điều chỉnh số lượng hoặc xóa. Đơn dưới 200.000 ₫ có phí 25.000 ₫; từ 200.000 ₫ miễn phí.
4. Đăng nhập bằng tên/email bất kỳ và mật khẩu không rỗng. Không cần tài khoản thật; mật khẩu nhập khi đăng nhập demo không được lưu. Cùng tên được chuẩn hóa sẽ mở lại cùng hồ sơ cục bộ.
5. Điền người nhận và địa chỉ hai cấp tại `checkout.html`, kiểm tra đơn rồi xác nhận. Chỉ các món được đặt bị lấy khỏi giỏ; các món khác được giữ lại. Xem xác nhận và lịch sử trong tài khoản.
6. Tài khoản hỗ trợ đổi họ tên, lưu địa chỉ và xem đơn. Tài khoản đăng ký theo luồng cũ vẫn có chức năng đổi mật khẩu. Góp ý, liên hệ và đề xuất được lưu cục bộ.

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `index.html` | Danh mục nhanh, sản phẩm, combo và xuất xứ |
| `products.html` | Tìm kiếm, bộ lọc và sắp xếp sản phẩm |
| `combos.html` | Danh sách combo và thêm trọn bộ vào giỏ |
| `product.html?id=ID` | Chi tiết và sản phẩm liên quan |
| `cart.html` | Giỏ hàng và lựa chọn món đặt |
| `checkout.html` | Giao hàng, phương thức và xác nhận |
| `order-success.html?id=ID` | Đơn đã lưu của tài khoản hiện tại |
| `account.html` | Hồ sơ, sổ địa chỉ và lịch sử đơn |
| `login.html`, `register.html`, `change-password.html` | Các luồng tài khoản |
| `about.html`, `contact.html`, `feedback.html`, `suggest.html` | Các trang thông tin và biểu mẫu |
| `manage.html` | Liên kết cũ chuyển sang đề xuất nông sản |
| `js/data.js` | Danh mục sản phẩm và combo |
| `js/state.js` | Giỏ, phiên, lưu trữ và khôi phục |
| `js/main.js`, `js/storefront.js` | Render và thao tác các trang |
| `js/address.js` | Địa chỉ hai cấp và migration |
| `data/`, `js/administrative-data.js` | Dữ liệu hành chính nguồn và bản dùng trên trình duyệt |
| `css/`, `images/`, `fonts/` | Giao diện và tài nguyên cục bộ |
| `scripts/`, `tests/`, `docs/` | Công cụ, kiểm thử và tài liệu bàn giao |

## Lưu trữ và khôi phục

Các khóa có tiền tố `comp1802:organic:`. Không gọi `localStorage.clear()` để nâng cấp.

| Khóa | Mục đích |
|---|---|
| `users`, `session` | Hồ sơ có ID ổn định và phiên hiện tại |
| `cart:guest`, `cart:user:<ID>` | Giỏ khách và giỏ từng tài khoản |
| `cart:legacy`, `migration-v5` | Giữ giỏ cũ và đánh dấu chuyển đổi |
| `merge-pending` | Khôi phục việc hợp nhất giỏ khách |
| `selection:cart:guest`, `selection:cart:user:<ID>` | Các ID được chọn đặt hàng |
| `orders` | Snapshot tên, giá, số lượng, địa chỉ và tiền tại lúc đặt |
| `delivery`, `addresses:user:<ID>` | Nơi giao hàng và sổ địa chỉ |
| `address-backup-v1`, `address-migration-v1` | Bản sao dữ liệu địa chỉ trước chuyển đổi và phiên bản migration |
| `suggestions`, `contact`, `feedback` | Đề xuất và nội dung biểu mẫu |

Giỏ cũ không rõ chủ được lưu lại, không tự gán cho tài khoản đang đăng nhập. Đơn đã lưu nhưng chưa dọn giỏ được khôi phục từ `cartAfter`; đơn cũ chưa có trường này giữ cơ chế khôi phục tương thích. Migration địa chỉ chỉ áp dụng ánh xạ duy nhất, đánh dấu thông tin chưa đủ để người dùng xác nhận và giữ nguyên địa chỉ lịch sử trong đơn hàng. Xem [dữ liệu hành chính](docs/ADMINISTRATIVE_DATA.md).

## Cập nhật dữ liệu hành chính

Rà soát văn bản có hiệu lực, sửa JSON trong `data/`, cập nhật nguồn/ngày kiểm tra trong metadata, rồi chạy:

```sh
node scripts/build-administrative-data.cjs
node scripts/build-administrative-data.cjs --check
```

Bản dữ liệu hiện có 34 đơn vị cấp tỉnh và 3.321 đơn vị cấp xã, bao gồm 22 chuyển đổi xã thành phường năm 2026. Ngày đối chiếu nguồn: 28/11/2026. Đây không phải cam kết đã kiểm toán pháp lý đầy đủ mọi thay đổi phát sinh sau 20/09/2026. Không tự tạo mã hoặc dùng đề án chưa có hiệu lực.

## Kiểm thử

```sh
node --check js/data.js
node --check js/state.js
node --check js/address.js
node --check js/main.js
node --check js/storefront.js
node scripts/build-administrative-data.cjs --check
node --test tests/*.test.cjs
```

Kết quả lần nâng cấp hiện tại nằm trong [TEST_REPORT.md](docs/TEST_REPORT.md). [VERIFICATION.md](docs/VERIFICATION.md) là báo cáo phiên bản trước, không xác nhận giao diện hoặc tính năng mới. Kiểm tra trình duyệt, screenshot, responsive và Lighthouse phải thực hiện riêng trên bản mã mới.

## GitHub Pages

Giữ workflow `.github/workflows/jekyll-gh-pages.yml`. Trong Settings → Pages chọn GitHub Actions. Các đường dẫn trang và tài nguyên là tương đối để hỗ trợ `/comp1802-nongsan/`. Không có bước build bắt buộc. Kiểm thử trước khi push nhánh được workflow theo dõi; push có thể kích hoạt triển khai.

## Giới hạn và tài nguyên

- Dữ liệu chỉ thuộc trình duyệt và origin đang mở; không đồng bộ giữa thiết bị hoặc tên miền. Người dùng có thể sửa dữ liệu bằng DevTools; đây không phải xác thực hay phân quyền máy chủ.
- Không dùng mật khẩu thật hoặc dữ liệu nhạy cảm để demo. Luồng đăng ký cũ lưu PBKDF2 có phiên bản, không lưu mật khẩu thuần.
- Đơn hàng không gửi tới đơn vị bán hàng; liên hệ và đề xuất không được gửi ra ngoài. Chọn COD hoặc QR mô phỏng không phát sinh giao dịch tài chính.
- `localStorage` không hỗ trợ giao dịch nhiều tab; thao tác ghi đồng thời vẫn có thể xung đột. Dung lượng hoặc quyền lưu trữ bị chặn sẽ làm thao tác lưu thất bại.
- Xuất xứ được chuẩn hóa tới cấp tỉnh khi nguồn không đủ căn cứ xác định xã. Tên đặc sản truyền thống có thể được giữ để tìm kiếm.
- Nguồn và giấy phép ảnh xem [images/SOURCES.md](images/SOURCES.md); ảnh sản phẩm không chứng minh nguồn gốc lô hàng hoặc chứng nhận. Các tài nguyên kế thừa chưa đủ hồ sơ quyền sử dụng được ghi tại đó. Giấy phép mã nguồn không thay giấy phép ảnh/font.
