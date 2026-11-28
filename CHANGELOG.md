# Changelog

- Tách danh sách combo sang `combos.html`. Liên kết combo cũ tự chuyển sang trang mới.

## 2026-11-28 — Nâng cấp gian hàng

### Bổ sung

- Trang chi tiết `product.html`, checkout riêng và trang xác nhận đơn đã lưu.
- Chọn từng món/chọn tất cả trong giỏ; đặt một phần và giữ các món còn lại.
- Hồ sơ cá nhân, sổ địa chỉ, bộ chọn tỉnh và xã/phường/đặc khu có tìm kiếm.
- Bộ dữ liệu hành chính cục bộ gồm 34 cấp tỉnh, 3.321 cấp xã và 22 ánh xạ chuyển đổi xã thành phường năm 2026.
- Migration địa chỉ có bản sao lưu, dấu phiên bản và cờ yêu cầu xác nhận với dữ liệu chưa đủ căn cứ.
- Bộ lọc xuất xứ/khoảng giá, sắp xếp tên và đồng bộ trạng thái với URL.
- Tài liệu thiết kế, dữ liệu hành chính, triển khai và công cụ tạo lại dữ liệu trình duyệt từ JSON.

### Điều chỉnh

- Trang chủ tập trung danh mục, sản phẩm, combo và lựa chọn theo xuất xứ; dùng nhận diện chung cho các trang.
- Gỡ chứng nhận, phản hồi mặc định và cam kết thương mại thiếu căn cứ; giữ tên đặc sản truyền thống khi cần.
- Chuẩn hóa xuất xứ sản phẩm theo đơn vị cấp tỉnh hiện hành, giữ tên cũ phục vụ tìm kiếm.
- Khôi phục đơn sử dụng snapshot giỏ còn lại, giữ nguyên giá và địa chỉ lịch sử.
- Giữ phí giao hàng 25.000 ₫ cho đơn dưới 200.000 ₫ và miễn phí từ ngưỡng này.
- Giữ đăng nhập demo bằng tên/email và mật khẩu bất kỳ không rỗng, giỏ khách/tài khoản riêng, biểu mẫu và liên kết cũ.

### Trạng thái xác minh

- Kiểm tra cấu trúc dữ liệu và kết quả kiểm thử thực tế ghi tại `docs/TEST_REPORT.md`.
- Chưa có kết quả kiểm thử trình duyệt/screenshot/Lighthouse cho bản nâng cấp này trong môi trường hiện tại; không suy từ báo cáo phiên bản trước.
- Dữ liệu hành chính đã đối chiếu nguồn ngày 28/11/2026, chưa có kiểm toán đầy đủ mọi thay đổi pháp lý sau 20/09/2026.
- Chưa xác nhận quyền sử dụng đầy đủ mọi tài nguyên ảnh kế thừa; xem `images/SOURCES.md`.

## Các thay đổi trước lần nâng cấp

- Tách giỏ thành trang riêng, tài khoản có ID ổn định và giỏ riêng, hợp nhất giỏ khách có khả năng khôi phục.
- Hỗ trợ đăng nhập demo không cần đăng ký trước; duy trì đăng ký/đổi mật khẩu bằng Web Crypto cho luồng cũ.
- Bổ sung đề xuất nông sản, lịch sử đơn cá nhân, ảnh chụp sản phẩm cục bộ và kiểm thử trạng thái.
- Gỡ quản lý sản phẩm công khai và danh sách đơn của mọi khách. Báo cáo lịch sử được giữ tại `docs/VERIFICATION.md`.
