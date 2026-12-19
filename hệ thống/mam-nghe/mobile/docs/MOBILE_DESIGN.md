# Thiết kế hệ thống Mầm Nghề trên di động

Tài liệu mô tả cách 10 user flow của Nhóm 04 (thư mục `Ma_Mermaid_10_User_Flow_Nhom_04`) và 38 màn hình của bản web được thiết kế lại thành ứng dụng di động native.

## 1. Kiến trúc tổng thể

```mermaid
flowchart LR
  subgraph Phone["Điện thoại (Android / iOS)"]
    App["App Mầm Nghề<br/>Expo + React Native"]
    SS[("SecureStore<br/>token đăng nhập")]
    App --- SS
  end
  App -- "HTTPS/HTTP JSON<br/>Bearer JWT" --> API["Backend Express<br/>/api/v1 (dùng chung với web)"]
  API --> DB[("MySQL<br/>Prisma")]
  Web["Web PWA (frontend/)"] --> API
```

- Ứng dụng di động **không thay đổi backend**: gọi đúng các endpoint mà bản web đang dùng, nên dữ liệu giữa web và mobile đồng bộ.
- Token JWT lưu trong **SecureStore** (Keychain/Keystore), không lưu dạng văn bản thường.
- Hết phiên (API trả 401) → tự đăng xuất và quay về màn Chào mừng.

## 2. Kiến trúc thông tin — 5 tab theo hành trình

Bản web có 4 tab. Trên di động, **Lộ trình** được tách thành tab riêng vì đây là việc sinh viên quay lại hằng tuần (flow 06–07), cần chạm 1 lần là tới.

| Tab | Mục đích | User flow chính |
|---|---|---|
| Trang chủ | Lời chào, thẻ “bước tiếp theo”, 5 bước hành trình, lối tắt | 02, 03 |
| Khám phá | Thư viện nghề, tìm kiếm, lọc, chọn 2–3 nghề để so sánh | 04, 05 |
| Lộ trình | Checklist theo tuần, cập nhật tiến độ, lối tắt kỹ năng/dự án | 06, 07 |
| Cơ hội | Tin thực tập/việc làm gần quê, lọc khu vực, đơn đang theo dõi | 08, 10 |
| Cá nhân | Hồ sơ, gia đình, CV, đã lưu, thông báo, đăng xuất | 01, 09 |

Các màn còn lại mở chồng lên tab (stack) với nút quay lại tròn ở góc trái và cử chỉ vuốt lùi của hệ điều hành.

## 3. User flow → màn hình di động

| Flow | Tên | Chuỗi màn hình trên mobile |
|---|---|---|
| 01 | Đăng ký, đăng nhập, tạo hồ sơ | Chào mừng (01) → Đăng ký (26) → Hồ sơ nhanh (03) → Gia đình (37) → Trang chủ (04). Đã có tài khoản: Đăng nhập (02) ⇄ Quên mật khẩu (23) |
| 02 | Trắc nghiệm sở thích | Trang chủ → Trắc nghiệm 15 câu (05, lưu từng câu) → Kết quả 3 nghề + lý do (06) → Làm lại / Khám phá |
| 03 | Nhận gợi ý, lưu nghề mục tiêu | Kết quả (06) → Chi tiết nghề (08) → “Lưu làm nghề mục tiêu” → Nghề mục tiêu (10) → Lộ trình |
| 04 | Tìm, lọc, so sánh nghề | Tab Khám phá (07): tìm/lọc → chạm ○ chọn 2–3 nghề → nút nổi “So sánh” → So sánh (09) → So sánh theo ưu tiên & gia đình (38) |
| 05 | Chi tiết nghề, video, tư vấn | Chi tiết nghề (08) → Video (25) → Hỏi cố vấn (28) / Xem việc làm (14) → Lưu nghề |
| 06 | Đánh giá & đối chiếu kỹ năng | Đánh giá kỹ năng (11) → Kết quả % phù hợp (12) → chưa đủ: Lộ trình / Dự án (27) ; đủ: Tìm cơ hội (14). Kỹ năng còn thiếu theo nghề (35) |
| 07 | Lộ trình & checklist | Tab Lộ trình (13/22): chọn tuần → tick việc → “Cập nhật tiến độ” → hoàn thành → đánh giá lại kỹ năng |
| 08 | Tìm thực tập gần quê | Tab Cơ hội (14): lọc người mới/chi phí/tỉnh → Lọc phường/xã (32) / Nghề gần bạn (33) → Chi tiết tin (15) → Chi phí sinh hoạt (31) → Lưu tin (30) |
| 09 | Tạo CV & portfolio | Chuẩn bị CV (16, checklist mở từng phần) → Bản nháp (20) → Lưu phiên bản → CV đã lưu (34): xem, **xuất PDF**, chia sẻ, đặt mặc định |
| 10 | Ứng tuyển & theo dõi | Chi tiết tin (15) → thiếu kỹ năng: lộ trình bổ sung ; “Ứng tuyển” → CV (16→20→34) → “Tôi đã nộp hồ sơ” → Đơn ứng tuyển (17, dòng thời gian) → Cập nhật trạng thái (21) → Luyện phỏng vấn (29) |

Đối chiếu đầy đủ số màn ↔ tệp route:

| # | Màn | Route mobile | # | Màn | Route mobile |
|---:|---|---|---:|---|---|
| 01 | Chào mừng | `/` | 20 | Bản nháp CV | `/cv-ban-nhap` |
| 02 | Đăng nhập | `/dang-nhap` | 21 | Cập nhật trạng thái | `/trang-thai/[id]` |
| 03 | Hồ sơ ban đầu | `/ho-so-ban-dau` | 22 | Lộ trình sau cập nhật | tab `/lo-trinh` |
| 04 | Trang chủ | tab `/trang-chu` | 23 | Quên mật khẩu | `/quen-mat-khau` |
| 05 | Trắc nghiệm | `/trac-nghiem` | 24 | Cài đặt thông báo | `/cai-dat-thong-bao` |
| 06 | Kết quả khám phá | `/ket-qua` | 25 | Video nghề | `/video/[id]` |
| 07 | Khám phá nghề | tab `/kham-pha` | 26 | Tạo tài khoản | `/dang-ky` |
| 08 | Chi tiết nghề | `/nghe/[id]` | 27 | Dự án thực hành | `/du-an` |
| 09 | So sánh nghề | `/so-sanh` | 28 | Hỏi người đi trước | `/hoi-nguoi-di-truoc` |
| 10 | Nghề mục tiêu | `/nghe-muc-tieu` | 29 | Luyện phỏng vấn | `/phong-van` |
| 11 | Đánh giá kỹ năng | `/danh-gia-ky-nang` | 30 | Đã lưu | `/da-luu` |
| 12 | Kết quả kỹ năng | `/ket-qua-ky-nang` | 31 | Chi phí sinh hoạt | `/chi-phi/[id]` |
| 13 | Lộ trình | tab `/lo-trinh` | 32 | Lọc phường/xã | `/loc-khu-vuc` |
| 14 | Cơ hội | tab `/co-hoi` | 33 | Nghề gần bạn | `/nghe-gan-ban` |
| 15 | Chi tiết cơ hội | `/tin/[id]` | 34 | CV đã lưu | `/cv-da-luu` |
| 16 | Chuẩn bị CV | `/cv` | 35 | Kỹ năng còn thiếu | `/ky-nang-con-thieu` |
| 17 | Đơn ứng tuyển | `/ung-tuyen` | 36 | Mẫu email | `/email-thong-bao` |
| 18 | Góc trải nghiệm | `/goc-trai-nghiem` | 37 | Gia đình & định hướng | `/gia-dinh` |
| 19 | Hồ sơ của tôi | tab `/ca-nhan` | 38 | So sánh để chọn nghề | `/chon-nghe` |

## 4. Những điểm thiết kế lại cho di động (lý do HCI)

1. **Nút hành động chính cố định ở đáy màn hình** (vùng ngón cái dễ chạm), luôn thấy mà không phải cuộn. Mỗi màn chỉ có một nút chính nổi bật, nút phụ dạng viền hoặc chữ.
2. **Vùng chạm ≥ 44–48 pt** cho mọi nút, chip, ô chọn; khoảng cách giữa các phần tử đủ lớn để tránh chạm nhầm.
3. **Bảng chọn trượt từ dưới lên** thay cho ô `<select>` của web (ngành, năm học, tỉnh, phường/xã, cơ hội mong muốn) — dễ dùng một tay.
4. **Thang 11 ô chạm** thay cho thanh trượt ở câu “mức ảnh hưởng của gia đình” — thanh trượt nhỏ khó điều khiển trên màn cảm ứng.
5. **Chọn nghề để so sánh ngay trong danh sách** (vòng ○ trên mỗi thẻ) và nút nổi “So sánh N nghề” — rút ngắn flow 04 từ 3 bước xuống 2.
6. **Bảng so sánh cuộn ngang**, cột tiêu chí cố định nội dung — giữ được 3 cột nghề trên màn hẹp.
7. **Kéo xuống để làm mới** ở các danh sách và **tự làm mới khi quay lại màn** (dữ liệu luôn khớp sau khi sửa ở màn khác).
8. **Trang chủ hiển thị 5 bước hành trình bằng biểu tượng**, bước kế tiếp tô màu cam — người dùng biết ngay mình đang ở đâu (khả năng hiển thị trạng thái hệ thống).
9. **Lộ trình**: việc đã tick nhưng chưa lưu được tô nền cam và nút hiển thị số thay đổi “Cập nhật tiến độ (2)” — tránh mất dữ liệu.
10. **Chi tiết tin tuyển dụng** tách riêng “Kỹ năng cần bổ sung” và gợi ý lộ trình nếu chưa đủ kỹ năng (nhánh “Đủ kỹ năng?” của flow 10).
11. **CV**: checklist dạng mở rộng từng mục, **xuất PDF và chia sẻ** qua bảng chia sẻ của hệ điều hành (Zalo, Gmail, Drive…).
12. **Xóa CV cần chạm hai lần** (nút chuyển đỏ “Chạm lần nữa”) — phòng thao tác nhầm không hoàn tác được.
13. Bàn phím đúng loại cho từng ô (số điện thoại, email, OTP, URL), tự điền OTP/mật khẩu của hệ điều hành; nội dung không bị bàn phím che.
14. Ghi rõ dữ liệu minh họa / tham khảo (điểm phù hợp, thu nhập, chi phí) như bản web để tránh hiểu nhầm.

## 5. Kiểm thử đã thực hiện

- `tsc --noEmit` không lỗi; `expo-doctor` 20/20; đóng gói JS bundle Android và iOS thành công.
- Kịch bản API đi qua đủ 10 flow (37 bước: đăng ký → trắc nghiệm → mục tiêu → kỹ năng → lộ trình → cơ hội → CV → ứng tuyển → phỏng vấn) với backend + MySQL thật: 37/37 đạt.
- Chạy giao diện bằng Expo Web trên Chrome: đăng nhập, 5 tab, chi tiết tin, chuẩn bị CV → bản nháp, gia đình, đã lưu, đơn ứng tuyển — hiển thị đúng dữ liệu, không lỗi console.
- Chưa chạy trên thiết bị thật / máy ảo (cần Expo Go hoặc Android Studio).
