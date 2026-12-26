/**
 * Khóa học / nguồn học gợi ý để bù từng kỹ năng còn thiếu, kèm chi phí.
 * Học phí là mức tham khảo (VND) để sinh viên ước lượng ngân sách — cần kiểm tra lại trên trang khóa học trước khi đăng ký.
 */
/** Đích đến khi chưa có trang khóa học riêng: từ khóa tìm trên Google hoặc tìm nơi dạy trên Google Maps. */
type Find = { search: string } | { map: string };
const search = (q: string): Find => ({ search: q });
const map = (q: string): Find => ({ map: q });

type CourseDef = {
  title: string;
  provider: string;
  url: string | Find;
  free: boolean;
  /** Học phí ước tính cho cả khóa (VND); 0 khi miễn phí. */
  feeMin: number;
  feeMax: number;
  duration: string;
  format: 'Trực tuyến' | 'Tại lớp' | 'Tại trường';
  note?: string;
};
/**
 * Mỗi khóa luôn có đích đến khi bấm:
 * official – trang khóa học / đơn vị chính thức; map – tìm nơi dạy gần bạn trên Google Maps (lớp tại chỗ);
 * search – tìm trên Google; internal – màn trong ứng dụng.
 */
export type Course = Omit<CourseDef, 'url'> & { url: string; linkKind: 'official' | 'map' | 'search' | 'internal' };

const free = (title: string, provider: string, url: string | Find, duration: string, format: CourseDef['format'], note?: string): CourseDef =>
  ({ title, provider, url, free: true, feeMin: 0, feeMax: 0, duration, format, note });
const paid = (title: string, provider: string, url: string | Find, feeMin: number, feeMax: number, duration: string, format: CourseDef['format'], note?: string): CourseDef =>
  ({ title, provider, url, free: false, feeMin, feeMax, duration, format, note });

const CATALOG: Record<string, CourseDef[]> = {
  'Tỉ mỉ': [
    free('Kỹ năng ghi chép & kiểm tra chéo số liệu', 'Trung tâm hỗ trợ sinh viên của trường', search('workshop kỹ năng ghi chép kiểm tra số liệu cho sinh viên'), '1–2 buổi', 'Tại trường'),
    paid('Nhận thức ISO 9001 – quản lý chất lượng', 'Trung tâm đào tạo chất lượng', map('đào tạo ISO 9001'), 800_000, 1_500_000, '2 ngày', 'Tại lớp', 'Có giấy chứng nhận'),
  ],
  Excel: [
    free('Đào tạo Excel (video hướng dẫn)', 'Microsoft Support', 'https://support.microsoft.com/vi-vn/excel', '~10 giờ tự học', 'Trực tuyến'),
    paid('Excel từ cơ bản đến nâng cao', 'Nền tảng học trực tuyến trong nước (VD: Gitiho, Unica)', search('khóa học Excel từ cơ bản đến nâng cao Gitiho Unica'), 300_000, 800_000, '~15 giờ', 'Trực tuyến', 'Có chứng nhận hoàn thành'),
  ],
  'Kiểm nghiệm': [
    free('Khóa an toàn & chất lượng thực phẩm', 'FAO eLearning Academy', 'https://elearning.fao.org', '4–8 giờ', 'Trực tuyến', 'Chứng nhận miễn phí'),
    paid('Nhận thức ISO/IEC 17025 cho phòng thử nghiệm', 'Trung tâm đào tạo đo lường – chất lượng', map('đào tạo ISO/IEC 17025'), 1_500_000, 3_000_000, '2–3 ngày', 'Tại lớp', 'Có giấy chứng nhận'),
  ],
  'An toàn thực phẩm': [
    free('Tài liệu & câu hỏi kiến thức ATTP', 'Cục An toàn thực phẩm', 'https://vfa.gov.vn', 'Tự học', 'Trực tuyến'),
    paid('Tập huấn & xác nhận kiến thức ATTP', 'Đơn vị tập huấn được cấp phép tại tỉnh', map('tập huấn kiến thức an toàn thực phẩm'), 200_000, 500_000, '1 ngày', 'Tại lớp', 'Có giấy xác nhận kiến thức'),
  ],
  'Thử nghiệm công thức': [
    free('Học liệu mở môn Phát triển sản phẩm thực phẩm', 'Thư viện / hệ thống học tập của trường', search('học liệu mở phát triển sản phẩm thực phẩm'), 'Tự học', 'Tại trường'),
    paid('Phát triển sản phẩm thực phẩm (R&D) thực hành', 'Viện / trung tâm công nghệ thực phẩm', map('đào tạo phát triển sản phẩm thực phẩm'), 2_000_000, 5_000_000, '4–6 buổi', 'Tại lớp'),
  ],
  'Đánh giá cảm quan': [
    free('Hướng dẫn tổ chức hội đồng cảm quan (TCVN)', 'Thư viện trường', search('TCVN hướng dẫn đánh giá cảm quan thực phẩm'), 'Tự học', 'Tại trường'),
    paid('Đánh giá cảm quan thực phẩm', 'Trung tâm đào tạo chuyên ngành thực phẩm', map('khóa học đánh giá cảm quan thực phẩm'), 1_500_000, 3_500_000, '3–5 buổi', 'Tại lớp', 'Có giấy chứng nhận'),
  ],
  'Lập kế hoạch': [
    free('Workshop quản lý thời gian & lập kế hoạch', 'Trung tâm hỗ trợ sinh viên của trường', search('workshop quản lý thời gian lập kế hoạch sinh viên'), '1–2 buổi', 'Tại trường'),
    paid('Chứng chỉ Quản lý dự án của Google', 'Coursera', 'https://www.coursera.org/professional-certificates/google-project-management', 2_400_000, 3_600_000, '2–3 tháng', 'Trực tuyến', 'Thu phí theo tháng (~1,2 triệu đ) • có hỗ trợ tài chính'),
  ],
  'Giao tiếp': [
    free('CLB kỹ năng / hoạt động Đoàn – Hội sinh viên', 'Đoàn – Hội sinh viên của trường', search('câu lạc bộ kỹ năng sinh viên'), 'Hằng tuần', 'Tại trường'),
    paid('Kỹ năng giao tiếp & thuyết trình', 'Trung tâm kỹ năng mềm', map('trung tâm kỹ năng mềm giao tiếp thuyết trình'), 500_000, 1_500_000, '4–6 buổi', 'Tại lớp'),
  ],
  'Chứng từ kế toán': [
    free('Chế độ kế toán doanh nghiệp (Thông tư 200, 133)', 'Bộ Tài chính', 'https://mof.gov.vn', 'Tự học', 'Trực tuyến'),
    paid('Kế toán thực hành trên chứng từ thực tế', 'Trung tâm kế toán thực hành', map('trung tâm kế toán thực hành'), 1_500_000, 3_000_000, '1–2 tháng', 'Tại lớp'),
  ],
  'Phần mềm kế toán': [
    free('Hướng dẫn sử dụng phần mềm MISA (bản dùng thử)', 'MISA', 'https://www.misa.vn', '~5 giờ', 'Trực tuyến'),
    paid('Thực hành phần mềm kế toán MISA', 'Trung tâm kế toán thực hành', map('khóa học phần mềm kế toán MISA'), 800_000, 2_000_000, '3–4 tuần', 'Tại lớp'),
  ],
  'Phân tích dữ liệu': [
    free('Kaggle Learn (Pandas, trực quan hóa dữ liệu)', 'Kaggle', 'https://www.kaggle.com/learn', '~10 giờ', 'Trực tuyến', 'Chứng nhận miễn phí'),
    paid('Chứng chỉ Phân tích dữ liệu của Google', 'Coursera', 'https://www.coursera.org/professional-certificates/google-data-analytics', 2_400_000, 3_600_000, '2–3 tháng', 'Trực tuyến', 'Thu phí theo tháng (~1,2 triệu đ) • có hỗ trợ tài chính'),
  ],
  'HTML / CSS': [
    free('Responsive Web Design', 'freeCodeCamp', 'https://www.freecodecamp.org/learn', '~30 giờ', 'Trực tuyến', 'Chứng chỉ miễn phí'),
    paid('Front-end cơ bản có người hướng dẫn', 'Trung tâm đào tạo lập trình', map('trung tâm đào tạo lập trình front-end'), 3_000_000, 8_000_000, '2–3 tháng', 'Tại lớp'),
  ],
  JavaScript: [
    free('The Modern JavaScript Tutorial', 'javascript.info', 'https://javascript.info', '~40 giờ', 'Trực tuyến'),
    paid('Khóa JavaScript từ cơ bản đến nâng cao', 'Udemy', 'https://www.udemy.com/courses/search/?q=javascript', 250_000, 500_000, '~20 giờ video', 'Trực tuyến', 'Giá khi có khuyến mãi'),
  ],
  React: [
    free('Học React (tài liệu chính thức)', 'react.dev', 'https://react.dev/learn', '~15 giờ', 'Trực tuyến'),
    paid('React thực chiến có mentor', 'Trung tâm đào tạo lập trình', map('khóa học React trung tâm lập trình'), 4_000_000, 8_000_000, '2–3 tháng', 'Tại lớp'),
  ],
  'Git / GitHub': [
    free('GitHub Skills', 'GitHub', 'https://skills.github.com', '~5 giờ', 'Trực tuyến'),
    free('Sách Pro Git (bản tiếng Anh)', 'git-scm.com', 'https://git-scm.com/book/en/v2', 'Tự học', 'Trực tuyến'),
  ],
  'Canh tác': [
    free('Lớp tập huấn kỹ thuật canh tác theo mùa vụ', 'Trung tâm Khuyến nông tỉnh', map('Trung tâm Khuyến nông'), '1–3 ngày', 'Tại lớp'),
    paid('Tập huấn VietGAP trồng trọt', 'Tổ chức chứng nhận / trung tâm đào tạo', map('tập huấn VietGAP trồng trọt'), 1_000_000, 2_500_000, '2–3 ngày', 'Tại lớp', 'Có giấy chứng nhận'),
  ],
  'Bảo vệ thực vật': [
    free('Tài liệu quản lý dịch hại tổng hợp (IPM)', 'Cục Bảo vệ thực vật', 'https://www.ppd.gov.vn', 'Tự học', 'Trực tuyến'),
    paid('Bồi dưỡng chuyên môn về thuốc bảo vệ thực vật', 'Cơ sở đào tạo được cấp phép', map('bồi dưỡng chuyên môn thuốc bảo vệ thực vật'), 1_000_000, 2_000_000, '3–5 ngày', 'Tại lớp', 'Có giấy chứng nhận'),
  ],
  'Ghi chép thực địa': [
    free('Mẫu sổ nhật ký đồng ruộng theo VietGAP', 'Trung tâm Khuyến nông tỉnh', search('mẫu sổ nhật ký đồng ruộng VietGAP'), '1 buổi', 'Tại lớp'),
    free('Google Trang tính & Biểu mẫu để ghi số liệu', 'Google', 'https://support.google.com/docs', '~3 giờ', 'Trực tuyến'),
  ],
};

const FALLBACK: CourseDef[] = [free('Tài liệu, video tại Góc trải nghiệm nghề', 'Mầm Nghề', '/goc-trai-nghiem', 'Tự học', 'Trực tuyến')];

/** Đổi đích đến thành liên kết: trang trong app, trang chính thức, Google Maps hoặc Google tìm kiếm. */
function withLink(c: CourseDef): Course {
  const u = c.url;
  if (typeof u === 'string') return { ...c, url: u, linkKind: u.startsWith('/') ? 'internal' : 'official' };
  return 'map' in u
    ? { ...c, url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(u.map)}`, linkKind: 'map' }
    : { ...c, url: `https://www.google.com/search?q=${encodeURIComponent(u.search)}`, linkKind: 'search' };
}

export function coursesFor(skillName: string): Course[] {
  return (CATALOG[skillName] ?? FALLBACK).map(withLink);
}

export type CostEstimate = {
  /** Tổng chi phí thấp nhất: chọn khóa rẻ nhất cho từng kỹ năng (0 nếu kỹ năng nào cũng có khóa miễn phí). */
  min: number;
  /** Tổng chi phí nếu chọn toàn khóa mất phí (mức cao). */
  max: number;
  /** Số kỹ năng có ít nhất một khóa miễn phí. */
  freeSkills: number;
  skills: number;
};

export function costEstimate(skillNames: string[]): CostEstimate {
  let min = 0, max = 0, freeSkills = 0;
  for (const name of skillNames) {
    const list = coursesFor(name);
    const cheapest = Math.min(...list.map(c => c.feeMin));
    min += cheapest;
    max += Math.max(...list.map(c => c.feeMax));
    if (list.some(c => c.free)) freeSkills += 1;
  }
  return { min, max, freeSkills, skills: skillNames.length };
}
