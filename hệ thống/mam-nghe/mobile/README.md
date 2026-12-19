# Mầm Nghề — Ứng dụng di động (Expo / React Native)

Phiên bản di động gốc (native) của hệ thống Mầm Nghề, chạy trên **Android và iOS**, dùng chung backend API với bản web (`../backend`). Thiết kế lại theo **10 user flow** của nhóm (xem [docs/MOBILE_DESIGN.md](docs/MOBILE_DESIGN.md)).

- Expo SDK 58 • React Native 0.88 • Expo Router (điều hướng theo tệp) • TypeScript
- 38 màn hình + màn quản trị; 5 tab chính: **Trang chủ · Khám phá · Lộ trình · Cơ hội · Cá nhân**

## Chạy thử trên điện thoại

1. Chạy backend như hướng dẫn ở `../README.md` (XAMPP MySQL + `npm run dev`). Backend nghe ở cổng `4000`.
2. Cài thư viện cho app di động:

   ```powershell
   cd mobile
   npm install
   ```

3. Khởi động:

   ```powershell
   npx expo start
   ```

4. Trên điện thoại cài **Expo Go** (CH Play / App Store), quét mã QR hiện trong terminal. Điện thoại và máy tính phải **cùng mạng Wi-Fi**.

App tự dùng IP của máy đang chạy `expo start` để gọi API (`http://<IP-máy-tính>:4000/api/v1`). Nếu không kết nối được:

- Mở màn **Chào mừng → “Cài đặt máy chủ”**, nhập địa chỉ đúng rồi bấm **Kiểm tra**; hoặc
- Tạo tệp `mobile/.env` với `EXPO_PUBLIC_API_URL=http://192.168.x.x:4000/api/v1` rồi chạy lại `npx expo start`.
- Cho phép Node.js qua Windows Firewall (mạng Private) để điện thoại truy cập được cổng 4000.

Máy ảo Android (Android Studio): `npx expo start --android`.

### Chạy trên trình duyệt (web)

`npx expo start --web` rồi mở http://localhost:8081. Trên máy tính, app hiển thị trong khung rộng tối đa 480 px ở giữa màn hình. Phiên đăng nhập lưu trong `localStorage` nên tải lại trang vẫn giữ đăng nhập. Xuất CV mở hộp thoại in của trình duyệt (chọn “Lưu dưới dạng PDF”); “Chia sẻ” sao chép nội dung CV nếu trình duyệt không hỗ trợ chia sẻ.

Backend tự cho phép các trang web phát triển ở cổng 5173 (web PWA) và 8081 (Expo Web) trên localhost/mạng LAN. Khi triển khai thật, khai báo các tên miền web trong `CLIENT_ORIGIN`, phân tách bằng dấu phẩy.

## Kiểm tra

```powershell
npm run typecheck      # tsc --noEmit
npx expo-doctor        # kiểm tra cấu hình & phiên bản thư viện
npx expo export --platform android   # đóng gói thử JS bundle
```

## Đóng gói cài đặt (APK / IPA)

Dùng EAS Build: `npx eas-cli@latest build -p android --profile preview` (cần tài khoản Expo). Bản phát hành gọi API qua **HTTPS**; nếu vẫn dùng HTTP trong mạng nội bộ, cần bật cleartext cho Android bằng plugin `expo-build-properties`.

## Cấu trúc thư mục

```
mobile/
├─ app.json                 cấu hình Expo (tên app, biểu tượng, scheme mamnghe://)
├─ docs/MOBILE_DESIGN.md    thiết kế: user flow → màn hình, điều hướng, quyết định HCI
└─ src/
   ├─ app/                  mỗi tệp là một màn hình (Expo Router)
   │  ├─ _layout.tsx        Stack gốc + chặn màn cần đăng nhập
   │  ├─ (tabs)/            5 tab chính
   │  └─ …                  các màn còn lại (ket-qua, nghe/[id], tin/[id], cv, …)
   ├─ screens/              giao diện + logic từng nhóm màn
   │  ├─ onboarding.tsx     01 02 03 23 26 37
   │  ├─ home.tsx           04 05 06
   │  ├─ careers.tsx        07 08 09 10 18 25 38
   │  ├─ skills.tsx         11 12 13/22 27 35
   │  ├─ jobs.tsx           14 15 17 21 30 31 32 33
   │  ├─ resume.tsx         16 20 34
   │  └─ account.tsx        19 24 28 29 36 + quản trị
   ├─ components/ui.tsx     bộ thành phần giao diện (nút, thẻ, chip, bảng chọn…)
   ├─ components/art.tsx    minh họa SVG, vòng %, bản đồ minh họa
   └─ lib/                  api (gọi API, phiên đăng nhập), useApi, domain (kiểu dữ liệu), theme
```
