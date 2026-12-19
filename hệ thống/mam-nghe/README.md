# Mầm Nghề

Ứng dụng hướng nghiệp cho sinh viên xuất thân từ gia đình nông nghiệp. Giao diện ưu tiên mobile (390 × 844), dùng tiếng Việt và không hiển thị cơ hội tuyển dụng như dữ liệu thật nếu thiếu nguồn xác minh.

## Cài đặt và chạy

1. Bảo đảm XAMPP MySQL đang chạy, sau đó tạo database:

   ```sql
   CREATE DATABASE mam_nghe CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

2. Sao chép `.env.example` thành `backend/.env`; điều chỉnh `DATABASE_URL` và thay `JWT_SECRET`.
3. Cài dependencies: `npm install`, `npm install --prefix backend`, `npm install --prefix frontend`.
4. Sinh client, tạo migration và nạp thư viện nghề mẫu:

   ```powershell
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```

5. Chạy: `npm run dev`. Frontend tại `http://localhost:5173`; API health tại `http://localhost:4000/api/v1/health`.

## Kiểm tra

`npm run build`, `npm run lint` và `npm run test` lần lượt kiểm tra build, lint và test của cả hai phần. Không commit `.env`, `node_modules` hay dữ liệu MySQL.

## Cài như ứng dụng (PWA)

Frontend có manifest, biểu tượng và service worker. Sau khi chạy qua `http://localhost:5173` hoặc triển khai HTTPS, mở ứng dụng trên Chrome/Edge/Safari hỗ trợ PWA rồi chọn **Cài đặt ứng dụng** / **Thêm vào Màn hình chính**. Lần tải đầu cần có mạng để lưu app shell; các dữ liệu API vẫn cần backend.

## Ứng dụng di động (Android / iOS)

Thư mục `mobile/` chứa bản di động native (Expo / React Native) dùng chung backend này, thiết kế lại theo 10 user flow. Xem [mobile/README.md](mobile/README.md) và [thiết kế mobile](mobile/docs/MOBILE_DESIGN.md).

## Luồng xử lý

Giao diện và luồng hiện bao phủ 38 màn hình, gồm 19 màn nền tảng và các luồng mở rộng về tài khoản, thông báo, gia đình, dự án, khu vực, CV và quyết định nghề. Xem [luồng người dùng](docs/user-flows.md) và [đối chiếu màn hình ↔ route](docs/IMPLEMENTATION_STATUS.md).
