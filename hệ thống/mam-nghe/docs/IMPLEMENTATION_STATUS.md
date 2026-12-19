# Trạng thái triển khai Mầm Nghề

Cập nhật: 18-12-2026. Giao diện mobile hiện có **38 màn hình chức năng**. Các route có yêu cầu đăng nhập được bảo vệ bởi `RequireAuth`; `/quan-tri` là màn quản trị bổ trợ, không nằm trong 38 màn của luồng sinh viên.

## Đối chiếu màn hình, route và dữ liệu

| # | Màn hình | Route | Dữ liệu/chức năng chính |
|---:|---|---|---|
| 01 | Chào mừng | `/` | Giới thiệu, đi đến đăng nhập/đăng ký |
| 02 | Đăng nhập | `/dang-nhap` | `POST /auth/login` |
| 03 | Hồ sơ ban đầu | `/ho-so-ban-dau` | `GET/PUT /profiles/me` |
| 04 | Trang chủ | `/trang-chu` | `GET /me/overview` |
| 05 | Trắc nghiệm 15 câu | `/trac-nghiem` | Assessment và lưu đáp án theo câu |
| 06 | Kết quả khám phá | `/ket-qua` | Hoàn tất assessment, gợi ý nghề |
| 07 | Khám phá nghề | `/kham-pha` | `GET /careers` |
| 08 | Chi tiết nghề | `/nghe/:id` | Chi tiết nghề, đặt nghề mục tiêu |
| 09 | So sánh nghề | `/so-sanh?ids=` | So sánh tối đa ba nghề |
| 10 | Nghề mục tiêu | `/nghe-muc-tieu` | Hồ sơ, tiến độ và nghề đã chọn |
| 11 | Đánh giá kỹ năng | `/danh-gia-ky-nang` | Lưu tự đánh giá kỹ năng |
| 12 | Kết quả kỹ năng | `/ket-qua-ky-nang` | Mức sẵn sàng và kỹ năng cần cải thiện |
| 13 | Tạo lộ trình | `/lo-trinh` | Tạo lộ trình theo nghề mục tiêu |
| 14 | Cơ hội | `/co-hoi` | Danh sách tin có bộ lọc |
| 15 | Chi tiết cơ hội | `/co-hoi/:id` | Lưu tin, chuẩn bị ứng tuyển |
| 16 | Chuẩn bị CV | `/cv` | Đọc/sửa CV theo checklist |
| 17 | Đơn ứng tuyển | `/ung-tuyen` | Danh sách hồ sơ đã ghi nhận |
| 18 | Góc trải nghiệm nghề | `/goc-trai-nghiem` | Video, nguồn học và liên kết nội bộ |
| 19 | Hồ sơ của tôi | `/ca-nhan` | Sửa hồ sơ và đi đến thiết lập cá nhân |
| 20 | Bản nháp CV | `/cv/ban-nhap` | Xem/in/lưu phiên bản CV |
| 21 | Cập nhật trạng thái | `/ung-tuyen/:id/trang-thai` | Cập nhật thủ công trạng thái đơn |
| 22 | Lộ trình sau cập nhật | `/lo-trinh` | Tick bước, lưu tiến độ, hiển thị tuần tiếp theo |
| 23 | Quên mật khẩu | `/quen-mat-khau` | Yêu cầu/xác nhận OTP đặt lại mật khẩu |
| 24 | Cài đặt thông báo | `/cai-dat-thong-bao` | Kênh push/email, tần suất và email nhận |
| 25 | Video trải nghiệm nghề | `/video/:id` | Phát hoặc thay bằng tóm tắt có nguồn |
| 26 | Tạo tài khoản | `/dang-ky` | `POST /auth/register` |
| 27 | Dự án thực hành | `/du-an` | Thêm vào lộ trình, lưu minh chứng |
| 28 | Hỏi người đi trước | `/hoi-nguoi-di-truoc` | Mentor và câu hỏi/đánh giá hữu ích |
| 29 | Luyện phỏng vấn | `/phong-van` | Câu hỏi, ghi chú và đánh dấu đã luyện |
| 30 | Đã lưu | `/da-luu` | Tin/nghề đã lưu, so sánh hai tin |
| 31 | Chi phí sinh hoạt | `/chi-phi/:id` | Ước tính thuê trọ/đi lại theo khu vực |
| 32 | Lọc theo phường/xã | `/loc-khu-vuc` | Phường, bán kính và số tin dự kiến |
| 33 | Nghề gần bạn | `/nghe-gan-ban` | Bản đồ minh họa và nhóm nghề đang tuyển |
| 34 | CV đã lưu | `/cv-da-luu` | Chọn mặc định, xem/tải/chia sẻ/xóa phiên bản |
| 35 | Kỹ năng còn thiếu | `/ky-nang-con-thieu` | Khoảng cách kỹ năng theo từng nghề |
| 36 | Mẫu email thông báo | `/email-thong-bao` | Xem/gửi thử email nghề hoặc cơ hội mới |
| 37 | Gia đình và định hướng | `/gia-dinh` | Bối cảnh gia đình, mức ảnh hưởng, quyền riêng tư |
| 38 | So sánh để chọn nghề | `/chon-nghe` | Ưu tiên tiêu chí, mong muốn gia đình, điểm tham khảo |

Route bổ trợ: `/quan-tri` dành cho quản trị; `/tu-van` chuyển hướng tương thích sang màn 28.

## PWA

Frontend có manifest, biểu tượng SVG maskable và service worker. Sau khi build, mở qua HTTP(S) hoặc `localhost`, chọn “Cài đặt ứng dụng” trên trình duyệt hỗ trợ PWA. Service worker lưu app shell và các tài nguyên cùng origin đã tải; API vẫn cần backend hoạt động để đọc/ghi dữ liệu mới.

## Lưu ý dữ liệu

- Gợi ý nghề và chi phí/thu nhập là dữ liệu tham khảo; dữ liệu chưa có nguồn kiểm chứng luôn được trình bày là minh họa.
- Trạng thái ứng tuyển là thao tác ghi nhận trong ứng dụng, không kết nối hệ thống tuyển dụng bên ngoài.
- Không commit `.env`, `node_modules`, dữ liệu MySQL hay thư mục build.
