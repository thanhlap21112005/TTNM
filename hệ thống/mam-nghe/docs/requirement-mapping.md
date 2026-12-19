# Đối chiếu yêu cầu Mầm Nghề

## Nguồn và giới hạn đối chiếu

Ngày 22-11-2026 đã đọc docs/references/BAOCAONHO.docx (đặc biệt Chương 5–7) và PDF 22 trang. Word mô tả 10 câu/14 màn hình prototype, trong khi PDF hiện hành có 15 câu, 19 màn hình chính và 3 trạng thái bổ sung. Bản triển khai ưu tiên PDF cho số câu và thành phần giao diện; phần chênh lệch được ghi tại IMPLEMENTATION_STATUS.md.

| Chức năng | Màn hình/luồng hiện có | API hoặc mô hình dữ liệu |
|---|---|---|
| F01 | Chào mừng, đăng nhập, đăng ký, hồ sơ ban đầu | `/auth`, `/profiles`; `User`, `StudentProfile` |
| F02 | Trắc nghiệm 15 câu, lưu nháp, kết quả | `Assessment*`, `AssessmentAttempt`, `AssessmentAnswer` |
| F03 | Kết quả ba nghề, lưu nghề mục tiêu | `/recommendations`, `SavedCareer` |
| F04 | Khám phá, tìm kiếm, lọc, so sánh tối đa 3 | `/careers`, `Career*` |
| F05 | Chi tiết nghề, kỹ năng, nguồn học | `/careers/:id`, `CareerResource`, `CareerSource` |
| F06 | Đánh giá và kết quả kỹ năng | `StudentSkill`, `SkillAssessment` (mở rộng qua `StudentSkill`) |
| F07 | Lộ trình theo tuần và checklist | `CareerRoadmap`, `RoadmapStep` |
| F08 | Cơ hội có nguồn xác minh, bộ lọc | `/jobs`, `JobPosting`, `Employer` |
| F09 | Biểu mẫu CV, bản nháp, xem trước | `Resume`, `ResumeProject` (JSON dự án) |
| F10 | Theo dõi đơn và cập nhật trạng thái thủ công | `Application`, `ApplicationStatusHistory` |

## Quy tắc gợi ý

`interest = 50%`, `skill = 30%`, `context = 20%`. Mỗi thành phần được tính từ tỉ lệ điểm khớp; điểm cuối cùng được làm tròn 0–100. Kết quả giải thích các điểm khớp và các kỹ năng cần bổ sung. Đây là **điểm tương thích**, không phải dự báo cơ hội việc làm.
