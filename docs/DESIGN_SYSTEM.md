# Hệ thống thiết kế Vườn Sớm

Mục tiêu là một gian hàng nông sản dễ tìm, xem giá và thêm vào giỏ. Sản phẩm, quy cách, xuất xứ và thao tác mua hàng được ưu tiên hơn nội dung giới thiệu.

## Nguyên tắc

- Token màu chính: `--accent: #216b39`, `--accent-dark: #174c29`, nền trang `#f4f7f2`; màu, khoảng cách và các thành phần dùng chung nằm trong `css/identity.css`.
- Dùng nền sáng, xanh lá làm màu thao tác chính; khoảng cách dựa trên các bước 4/8px.
- Dùng đường viền nhẹ, bo góc vừa phải và chuyển trạng thái ngắn. Không dùng gradient, hiệu ứng phát sáng hoặc chuyển động cuộn để trang trí toàn bộ nội dung.
- Không thêm lượt bán, đánh giá, nhãn chất lượng hoặc chứng nhận thiếu căn cứ.
- Chữ thân bài 14–16px, tiêu đề khu vực khoảng 20–24px, tiêu đề trang khoảng 26–32px; font hỗ trợ tiếng Việt và ưu tiên font hệ thống để giảm tải tài nguyên.

## Thành phần dùng chung

| Thành phần | Quy tắc hành vi |
|---|---|
| Header | Logo, tìm kiếm, tài khoản, giỏ và chọn nơi giao hàng |
| Điều hướng | Trạng thái trang hiện tại; liên kết chính và điều hướng dưới trên điện thoại |
| Thẻ sản phẩm | Ảnh cùng tỷ lệ, tên liên kết chi tiết, quy cách, xuất xứ, giá và thêm nhanh |
| Combo | Ảnh sản phẩm thành phần, quy cách, tổng tiền và thêm cả bộ |
| Bộ lọc | Danh mục, xuất xứ, giá; trạng thái có trong URL và xóa được |
| Số lượng | Số nguyên 1–50; phản hồi tiền và số lượng ngay sau thay đổi |
| Địa chỉ | Tìm tỉnh/xã, hai cấp, reset xã khi đổi tỉnh, kiểm tra tổ hợp khi lưu |
| Dialog | Tên truy cập, đóng bằng nút hoặc Escape, trả focus về nút mở |
| Biểu mẫu | Label liên kết input, loại input phù hợp, giới hạn độ dài và thông báo lỗi |
| Thông báo | `role=status` hoặc `aria-live` cho phản hồi; không thay bằng loading giả |
| Trống/lỗi | Nội dung cụ thể và đường quay lại gian hàng hoặc giỏ |

## Bố cục responsive

Chiều rộng nội dung tối đa 1440px. Lưới sử dụng Grid/Flex và `minmax(0,1fr)` để tránh phần tử dài đẩy tràn. Lưới chung dự kiến năm cột desktop, sáu cột màn hình lớn, ba cột tablet và hai cột mobile; trong trang danh mục có sidebar, số cột lần lượt là bốn/ba/hai. Bộ lọc mobile là vùng mở rộng trong trang với nút và `aria-expanded`, không tạo thêm dialog; điều hướng đáy tính safe area và cần chừa khoảng đệm nội dung.

Giỏ/checkout chuyển từ vùng nội dung cạnh tóm tắt sang một cột trên màn hình hẹp. Trang chi tiết chuyển ảnh cạnh thông tin sang ảnh phía trên. Không được che nút đặt hàng bằng điều hướng cố định. Vùng tương tác mục tiêu tối thiểu 44px khi phù hợp.

## Accessibility và xác minh

Các trang có `lang=vi`, liên kết bỏ qua đến nội dung chính, label, accessible name và focus indicator. Hỗ trợ `prefers-reduced-motion`. Mục tiêu là WCAG 2.2 AA, nhưng chưa tuyên bố đạt tiêu chuẩn: cần kiểm tra tương phản, thứ tự tab, screen reader, zoom 200%, bàn phím ảo và focus khi đóng/mở trên bản cuối.

Kiểm tra viewport yêu cầu: 320, 360, 375, 390, 414, 430, 600, 768, 820, 1024, 1280, 1366, 1440, 1920 và 2560px. Chưa có kết quả đo responsive hoặc screenshot cho bản nâng cấp trong phiên này. Các quy tắc trên mô tả ý đồ và hợp đồng thành phần; báo cáo nghiệm thu phải dựa trên giao diện thực tế.
