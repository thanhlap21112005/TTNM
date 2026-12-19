# Luồng người dùng — 38 màn hình

Tài liệu này mô tả 38 màn của ứng dụng sinh viên. Màn quản trị là route bổ trợ, không tính vào số này.

## 1. Khám phá bản thân và chọn nghề

```mermaid
flowchart LR
  S01[01 Chào mừng] --> S02[02 Đăng nhập]
  S01 --> S26[26 Tạo tài khoản]
  S02 --> S23[23 Quên mật khẩu]
  S26 --> S03[03 Hồ sơ ban đầu]
  S03 --> S37[37 Gia đình và định hướng]
  S37 --> S04[04 Trang chủ]
  S02 --> S04
  S04 --> S05[05 Trắc nghiệm]
  S05 --> S06[06 Kết quả]
  S06 --> S07[07 Khám phá nghề]
  S06 --> S09[09 So sánh nghề]
  S07 --> S08[08 Chi tiết nghề]
  S09 --> S38[38 So sánh để chọn]
  S38 --> S08
  S08 --> S10[10 Nghề mục tiêu]
```

## 2. Kỹ năng, lộ trình và trải nghiệm

```mermaid
flowchart LR
  S10[10 Nghề mục tiêu] --> S11[11 Đánh giá kỹ năng]
  S11 --> S12[12 Kết quả kỹ năng]
  S12 --> S13[13 Tạo lộ trình]
  S13 --> S22[22 Cập nhật lộ trình]
  S12 --> S35[35 Kỹ năng còn thiếu]
  S35 --> S27[27 Dự án thực hành]
  S27 --> S22
  S04[04 Trang chủ] --> S18[18 Góc trải nghiệm]
  S18 --> S25[25 Video trải nghiệm]
  S18 --> S28[28 Hỏi người đi trước]
  S18 --> S29[29 Luyện phỏng vấn]
```

## 3. Cơ hội và CV

```mermaid
flowchart LR
  S22[22 Lộ trình] --> S14[14 Cơ hội]
  S14 --> S32[32 Lọc khu vực]
  S32 --> S33[33 Nghề gần bạn]
  S14 --> S15[15 Chi tiết cơ hội]
  S15 --> S31[31 Chi phí sinh hoạt]
  S15 --> S16[16 Chuẩn bị CV]
  S16 --> S20[20 Bản nháp CV]
  S20 --> S34[34 CV đã lưu]
  S15 --> S17[17 Đơn ứng tuyển]
  S17 --> S21[21 Cập nhật trạng thái]
  S21 --> S17
  S14 --> S30[30 Đã lưu]
```

## 4. Hồ sơ và thông báo

```mermaid
flowchart LR
  S04[04 Trang chủ] --> S19[19 Hồ sơ của tôi]
  S19 --> S37[37 Gia đình và định hướng]
  S19 --> S24[24 Cài đặt thông báo]
  S24 --> S36[36 Mẫu email thông báo]
```

Các thao tác lưu (đáp án, kỹ năng, lộ trình, CV, bộ lọc, ứng tuyển và cài đặt) gọi API khi backend khả dụng; trạng thái tải/lỗi được hiển thị ngay trên màn tương ứng.
