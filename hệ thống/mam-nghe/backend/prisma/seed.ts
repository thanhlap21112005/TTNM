import { PrismaClient, RoleName, Proficiency } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Dữ liệu nền bám theo bản thiết kế 19 màn hình (Figma/PDF).
 * Seed chạy lại nhiều lần an toàn: dùng upsert, không xóa dữ liệu người dùng.
 */

type Trait = 'kiem_tra' | 'sang_tao' | 'to_chuc' | 'du_lieu' | 'cong_nghe' | 'nong_nghiep';
type Opt = [content: string, description: string, trait: Trait];

const questions: { content: string; options: Opt[] }[] = [
  { content: 'Khi làm bài tập nhóm, bạn thường nhận phần việc nào?', options: [
    ['Rà soát, kiểm tra lỗi', 'Cẩn thận từng chi tiết nhỏ', 'kiem_tra'],
    ['Đề xuất ý tưởng mới', 'Thích nghĩ ra cách làm khác', 'sang_tao'],
    ['Phân công, nhắc tiến độ', 'Giữ cả nhóm đi đúng kế hoạch', 'to_chuc'],
    ['Tổng hợp số liệu', 'Lập bảng, tính toán, so sánh', 'du_lieu'] ] },
  { content: 'Môn học nào khiến bạn hứng thú nhất?', options: [
    ['Hóa – Sinh, thí nghiệm', 'Quan sát mẫu, đo kết quả', 'kiem_tra'],
    ['Tin học, công nghệ', 'Máy tính và phần mềm', 'cong_nghe'],
    ['Toán, thống kê', 'Con số và quy luật', 'du_lieu'],
    ['Sinh học cây trồng, vật nuôi', 'Gần gũi với ruộng vườn', 'nong_nghiep'] ] },
  { content: 'Ở quê, việc nào bạn hay giúp gia đình nhất?', options: [
    ['Chọn lọc, phân loại nông sản', 'Để ý hàng đạt hay chưa đạt', 'kiem_tra'],
    ['Thử cách trồng hoặc chế biến mới', 'Thích làm thử rồi cải tiến', 'sang_tao'],
    ['Liên hệ bán hàng, sắp xếp việc', 'Kết nối người mua, người làm', 'to_chuc'],
    ['Ghi chép thu chi', 'Theo dõi tiền vốn, lời lỗ', 'du_lieu'] ] },
  { content: 'Bạn muốn làm việc trong môi trường nào?', options: [
    ['Phòng thí nghiệm', 'Yên tĩnh, chính xác', 'kiem_tra'],
    ['Văn phòng có máy tính', 'Làm việc với phần mềm', 'cong_nghe'],
    ['Nhà máy, xưởng sản xuất', 'Nhịp độ nhanh, nhiều người', 'to_chuc'],
    ['Ngoài đồng, trang trại', 'Làm việc thực địa', 'nong_nghiep'] ] },
  { content: 'Khi gặp một vấn đề khó, bạn thường làm gì?', options: [
    ['Tra tài liệu, quy chuẩn', 'Làm đúng theo hướng dẫn', 'kiem_tra'],
    ['Thử nhiều cách khác nhau', 'Không ngại sai để tìm cách mới', 'sang_tao'],
    ['Bàn bạc với mọi người', 'Cùng nhau tìm hướng giải quyết', 'to_chuc'],
    ['Chia nhỏ từng bước', 'Phân tích nguyên nhân rõ ràng', 'du_lieu'] ] },
  { content: 'Hoạt động nào khiến bạn hứng thú nhất?', options: [
    ['Kiểm tra chất lượng sản phẩm', 'Thích quan sát, đo lường cẩn thận', 'kiem_tra'],
    ['Tạo ra sản phẩm mới', 'Thích thử nghiệm và sáng tạo', 'sang_tao'],
    ['Điều phối công việc', 'Thích tổ chức, giao tiếp', 'to_chuc'],
    ['Phân tích dữ liệu', 'Thích tìm quy luật và con số', 'du_lieu'] ] },
  { content: 'Bạn muốn kết quả công việc của mình là gì?', options: [
    ['Sản phẩm an toàn, đạt chuẩn', 'Người dùng yên tâm sử dụng', 'kiem_tra'],
    ['Món mới có mặt trên thị trường', 'Do chính mình phát triển', 'sang_tao'],
    ['Dây chuyền chạy trơn tru', 'Mọi khâu phối hợp nhịp nhàng', 'to_chuc'],
    ['Ứng dụng, website hữu ích', 'Giúp nhiều người tiện hơn', 'cong_nghe'] ] },
  { content: 'Bạn học kỹ năng mới hiệu quả nhất bằng cách nào?', options: [
    ['Làm theo quy trình mẫu', 'Từng bước, đúng chuẩn', 'kiem_tra'],
    ['Tự mày mò làm dự án', 'Vừa làm vừa học', 'cong_nghe'],
    ['Học nhóm, trao đổi', 'Hỏi và chia sẻ cùng bạn bè', 'to_chuc'],
    ['Xem số liệu, ví dụ cụ thể', 'Hiểu bản chất qua con số', 'du_lieu'] ] },
  { content: 'Điều gì làm bạn hài lòng nhất sau một ngày?', options: [
    ['Không bỏ sót lỗi nào', 'Mọi thứ đều chính xác', 'kiem_tra'],
    ['Nghĩ ra cách làm hay hơn', 'Có ý tưởng mới được thử', 'sang_tao'],
    ['Mọi người phối hợp tốt', 'Công việc chung suôn sẻ', 'to_chuc'],
    ['Bảng số liệu khớp đúng', 'Sổ sách rõ ràng', 'du_lieu'] ] },
  { content: 'Bạn quan tâm nhất điều gì về nông sản quê mình?', options: [
    ['Chất lượng và độ an toàn', 'Đạt chuẩn để bán xa hơn', 'kiem_tra'],
    ['Chế biến thành sản phẩm mới', 'Tăng giá trị nông sản', 'sang_tao'],
    ['Sản xuất quy mô lớn hơn', 'Tạo việc làm ở địa phương', 'to_chuc'],
    ['Bán online, đưa lên mạng', 'Ứng dụng công nghệ số', 'cong_nghe'] ] },
  { content: 'Bạn muốn sử dụng thành thạo công cụ nào?', options: [
    ['Thiết bị đo, kiểm nghiệm', 'Máy đo, dụng cụ phòng lab', 'kiem_tra'],
    ['Máy tính, lập trình', 'Viết mã, làm website', 'cong_nghe'],
    ['Kế hoạch, lịch sản xuất', 'Sắp xếp người và việc', 'to_chuc'],
    ['Excel, phần mềm kế toán', 'Bảng tính, báo cáo', 'du_lieu'] ] },
  { content: 'Khi xem một sản phẩm mới, bạn chú ý điều gì đầu tiên?', options: [
    ['Thành phần, nhãn mác', 'Có rõ nguồn gốc không', 'kiem_tra'],
    ['Ý tưởng, thiết kế', 'Có gì khác biệt', 'sang_tao'],
    ['Cách sản xuất ra nó', 'Quy trình làm thế nào', 'to_chuc'],
    ['Giá thành, lợi nhuận', 'Có đáng tiền không', 'du_lieu'] ] },
  { content: 'Trong câu lạc bộ, bạn thích vai trò nào?', options: [
    ['Thư ký', 'Ghi chép cẩn thận, đầy đủ', 'kiem_tra'],
    ['Truyền thông, thiết kế', 'Làm ấn phẩm, nội dung', 'sang_tao'],
    ['Trưởng ban tổ chức', 'Lên kế hoạch, điều phối', 'to_chuc'],
    ['Thủ quỹ', 'Quản lý thu chi', 'du_lieu'] ] },
  { content: 'Bạn muốn góp phần cho quê hương theo cách nào?', options: [
    ['Nâng chất lượng nông sản', 'Làm việc gần ruộng vườn', 'nong_nghiep'],
    ['Tạo thương hiệu sản phẩm mới', 'Đặc sản quê được nhiều người biết', 'sang_tao'],
    ['Phát triển nhà máy địa phương', 'Tạo thêm việc làm', 'to_chuc'],
    ['Ứng dụng công nghệ số', 'Đưa công nghệ về quê', 'cong_nghe'] ] },
  { content: 'Phong cách làm việc nào giống bạn nhất?', options: [
    ['Chậm mà chắc', 'Chính xác là trên hết', 'kiem_tra'],
    ['Linh hoạt, thích cái mới', 'Luôn tìm cách cải tiến', 'sang_tao'],
    ['Năng động, kết nối', 'Làm việc cùng nhiều người', 'to_chuc'],
    ['Logic, có hệ thống', 'Mọi thứ cần có lý do', 'du_lieu'] ] },
];

type TrackDef = { name: string; place: string; daily: string; software: string[] };
type SkillDef = { name: string; required: Proficiency; weight: number; focusTitle: string; focusHint: string };
type CareerDef = {
  legacyName?: string; name: string; shortName: string; code: string; tone: string; category: string;
  subtitle: string; highlight: string; nearHome: boolean; description: string; workday: string;
  agricultureRelation: string; workEnvironment: string; majors: string[];
  traits: Partial<Record<Trait, number>>; tasks: string[];
  compare: { task: string; detail: string; agri: string; skill: string; env: string };
  skills: SkillDef[]; roadmap: { week: number; title: string; detail: string }[];
  video: string; resources: { title: string; subtitle: string; url?: string }[];
  tracks?: TrackDef[];
};

const careers: CareerDef[] = [
  {
    legacyName: 'Kỹ thuật viên công nghệ thực phẩm',
    name: 'Chuyên viên kiểm nghiệm chất lượng (QC)', shortName: 'Kiểm nghiệm chất lượng', code: 'QC', tone: 'green',
    category: 'Công nghệ thực phẩm', subtitle: 'Thực phẩm • Kiểm tra quy chuẩn', highlight: 'Gắn với nông sản', nearHome: true,
    description: 'Kiểm tra an toàn và chất lượng sản phẩm', majors: ['Công nghệ thực phẩm', 'Nông nghiệp'],
    workday: 'Buổi sáng lấy mẫu nguyên liệu, buổi chiều đo chỉ tiêu trong phòng lab, cuối ngày ghi nhận kết quả và báo cáo cho bộ phận sản xuất.',
    agricultureRelation: 'Có', workEnvironment: 'Phòng lab',
    traits: { kiem_tra: 3, du_lieu: 1, nong_nghiep: 1 },
    tasks: ['Lấy mẫu, đo và ghi nhận kết quả', 'Kiểm tra tiêu chuẩn chất lượng', 'Lập báo cáo và phối hợp sản xuất'],
    compare: { task: 'Kiểm tra', detail: 'Rất cần', agri: 'Có', skill: 'Phân tích', env: 'Phòng lab' },
    skills: [
      { name: 'Tỉ mỉ', required: 'KNOWN', weight: 2, focusTitle: 'Tính tỉ mỉ khi ghi nhận', focusHint: 'Ghi số liệu chính xác, không bỏ sót' },
      { name: 'Excel', required: 'BASIC', weight: 1, focusTitle: 'Excel cho báo cáo', focusHint: 'Hàm cơ bản, bảng tổng hợp' },
      { name: 'Kiểm nghiệm', required: 'BASIC', weight: 2, focusTitle: 'Quy trình kiểm nghiệm', focusHint: 'Lấy mẫu, đo chỉ tiêu, đối chiếu chuẩn' },
      { name: 'An toàn thực phẩm', required: 'BASIC', weight: 1, focusTitle: 'Tiêu chuẩn an toàn thực phẩm', focusHint: 'HACCP, ISO 22000 cơ bản' },
    ],
    roadmap: [
      { week: 1, title: 'Tìm hiểu nghề QC', detail: 'Xem video một ngày làm việc, ghi 3 điều rút ra' },
      { week: 1, title: 'Đọc tiêu chuẩn cơ bản', detail: 'HACCP là gì, vì sao quan trọng' },
      { week: 1, title: 'Ôn kiến thức Hóa – Sinh', detail: 'Các chỉ tiêu vi sinh, hóa lý thường gặp' },
      { week: 2, title: 'Học Excel cơ bản', detail: 'SUM, AVERAGE, lọc và sắp xếp dữ liệu' },
      { week: 2, title: 'Lập bảng ghi nhận mẫu', detail: 'Tự thiết kế phiếu kết quả kiểm nghiệm' },
      { week: 2, title: 'Thực hành đo đơn giản', detail: 'Đo pH, độ ẩm với dụng cụ ở trường' },
      { week: 3, title: 'Tìm hiểu quy trình lấy mẫu', detail: 'Lấy mẫu đại diện, bảo quản mẫu' },
      { week: 3, title: 'Viết báo cáo kết quả', detail: 'Một báo cáo kiểm nghiệm mẫu 1 trang' },
      { week: 4, title: 'Hoàn thiện CV thực tập', detail: 'Nêu rõ kỹ năng tỉ mỉ, Excel' },
      { week: 4, title: 'Tìm cơ hội thực tập gần quê', detail: 'Lưu ít nhất 2 cơ hội phù hợp' },
    ],
    video: 'Một ngày của nhân viên QC',
    resources: [{ title: 'Bắt đầu với Excel', subtitle: 'Microsoft hỗ trợ • Tiếng Việt', url: 'https://support.microsoft.com/vi-vn/excel' }, { title: 'Kỹ năng phỏng vấn', subtitle: 'Câu hỏi và cách trả lời' }, { title: 'Portfolio cá nhân', subtitle: 'Cách trình bày dự án' }],
  },
  {
    name: 'Nghiên cứu & phát triển sản phẩm (R&D)', shortName: 'Nghiên cứu sản phẩm', code: 'RD', tone: 'amber',
    category: 'Công nghệ thực phẩm', subtitle: 'Thực phẩm • Phát triển công thức', highlight: 'Nhiều hướng đi', nearHome: false,
    description: 'Phát triển công thức và sản phẩm thực phẩm mới từ nông sản', majors: ['Công nghệ thực phẩm'],
    workday: 'Thử nghiệm công thức mới, đánh giá cảm quan cùng nhóm, ghi nhận kết quả và cải tiến mẫu cho lần thử tiếp theo.',
    agricultureRelation: 'Có', workEnvironment: 'Phòng R&D',
    traits: { sang_tao: 3, kiem_tra: 1, nong_nghiep: 1 },
    tasks: ['Thử nghiệm và cải tiến công thức', 'Đánh giá cảm quan sản phẩm mẫu', 'Ghi chép, so sánh kết quả thử nghiệm'],
    compare: { task: 'Phát triển', detail: 'Cần', agri: 'Có', skill: 'Thử nghiệm', env: 'Phòng R&D' },
    skills: [
      { name: 'Thử nghiệm công thức', required: 'BASIC', weight: 2, focusTitle: 'Thử nghiệm có kế hoạch', focusHint: 'Thay đổi từng biến, ghi kết quả' },
      { name: 'Đánh giá cảm quan', required: 'BASIC', weight: 1, focusTitle: 'Đánh giá cảm quan', focusHint: 'Màu, mùi, vị, cấu trúc' },
      { name: 'An toàn thực phẩm', required: 'BASIC', weight: 1, focusTitle: 'Tiêu chuẩn an toàn thực phẩm', focusHint: 'HACCP, ISO 22000 cơ bản' },
      { name: 'Excel', required: 'BASIC', weight: 1, focusTitle: 'Excel cho thử nghiệm', focusHint: 'So sánh số liệu các mẫu' },
    ],
    roadmap: [
      { week: 1, title: 'Tìm hiểu nghề R&D', detail: 'Một sản phẩm mới ra đời như thế nào' },
      { week: 1, title: 'Chọn một nông sản quê nhà', detail: 'Ghi lại đặc điểm và cách chế biến hiện có' },
      { week: 2, title: 'Thử một công thức nhỏ', detail: 'Ví dụ: mứt, bánh, nước ép từ nông sản' },
      { week: 2, title: 'Ghi nhật ký thử nghiệm', detail: 'Mỗi lần thử ghi nguyên liệu, tỉ lệ, kết quả' },
      { week: 3, title: 'Đánh giá cảm quan', detail: 'Mời 3–5 người thử và ghi nhận xét' },
      { week: 3, title: 'Cải tiến lần hai', detail: 'Điều chỉnh theo góp ý' },
      { week: 4, title: 'Trình bày dự án', detail: 'Ảnh, công thức, kết quả trong 1 trang' },
      { week: 4, title: 'Tìm cơ hội thực tập R&D', detail: 'Lưu ít nhất 2 cơ hội phù hợp' },
    ],
    video: 'Một ngày ở phòng R&D thực phẩm',
    resources: [{ title: 'Nhật ký thử nghiệm', subtitle: 'Mẫu ghi chép • Thực hành' }, { title: 'Đánh giá cảm quan', subtitle: 'Phương pháp cơ bản' }, { title: 'Portfolio cá nhân', subtitle: 'Cách trình bày dự án' }],
  },
  {
    name: 'Quản lý sản xuất', shortName: 'Quản lý sản xuất', code: 'SX', tone: 'green',
    category: 'Công nghệ thực phẩm', subtitle: 'Nhà máy • Vận hành', highlight: 'Cơ hội địa phương', nearHome: true,
    description: 'Điều phối dây chuyền, con người và kế hoạch sản xuất tại nhà máy', majors: ['Công nghệ thực phẩm', 'Nông nghiệp'],
    workday: 'Họp giao ca, theo dõi tiến độ dây chuyền, xử lý sự cố phát sinh và cập nhật báo cáo sản lượng cuối ca.',
    agricultureRelation: 'Có', workEnvironment: 'Nhà máy',
    traits: { to_chuc: 3, kiem_tra: 1, nong_nghiep: 1 },
    tasks: ['Lập và theo dõi kế hoạch sản xuất', 'Điều phối nhân sự theo ca', 'Báo cáo sản lượng, xử lý sự cố'],
    compare: { task: 'Điều phối', detail: 'Cần', agri: 'Có', skill: 'Tổ chức', env: 'Nhà máy' },
    skills: [
      { name: 'Lập kế hoạch', required: 'BASIC', weight: 2, focusTitle: 'Lập kế hoạch sản xuất', focusHint: 'Chia việc theo ca, theo tuần' },
      { name: 'Giao tiếp', required: 'KNOWN', weight: 2, focusTitle: 'Giao tiếp, điều phối', focusHint: 'Giao việc rõ ràng, lắng nghe' },
      { name: 'An toàn thực phẩm', required: 'BASIC', weight: 1, focusTitle: 'Tiêu chuẩn an toàn thực phẩm', focusHint: 'HACCP, ISO 22000 cơ bản' },
      { name: 'Excel', required: 'BASIC', weight: 1, focusTitle: 'Excel cho báo cáo', focusHint: 'Theo dõi sản lượng theo ngày' },
    ],
    roadmap: [
      { week: 1, title: 'Tìm hiểu một dây chuyền sản xuất', detail: 'Xem video, vẽ sơ đồ các khâu' },
      { week: 1, title: 'Tham gia tổ chức một hoạt động', detail: 'CLB, lớp hoặc đoàn thể' },
      { week: 2, title: 'Học lập kế hoạch tuần', detail: 'Dùng bảng Excel phân công việc' },
      { week: 2, title: 'Rèn kỹ năng giao tiếp', detail: 'Thực hành trình bày 3 phút' },
      { week: 3, title: 'Tìm hiểu an toàn lao động', detail: 'Quy định cơ bản trong nhà máy' },
      { week: 3, title: 'Báo cáo sản lượng mẫu', detail: 'Lập báo cáo 1 tuần giả định' },
      { week: 4, title: 'Hoàn thiện CV', detail: 'Nêu kinh nghiệm tổ chức hoạt động' },
      { week: 4, title: 'Tìm cơ hội tại nhà máy gần quê', detail: 'Lưu ít nhất 2 cơ hội phù hợp' },
    ],
    video: 'Một ca làm việc ở nhà máy chế biến',
    resources: [{ title: 'Lập kế hoạch với Excel', subtitle: 'Microsoft hỗ trợ • Tiếng Việt', url: 'https://support.microsoft.com/vi-vn/excel' }, { title: 'Kỹ năng phỏng vấn', subtitle: 'Câu hỏi và cách trả lời' }, { title: 'Giao tiếp nơi làm việc', subtitle: 'Giao việc, phản hồi' }],
  },
  {
    legacyName: 'Nhân viên kế toán',
    name: 'Kế toán doanh nghiệp', shortName: 'Kế toán doanh nghiệp', code: 'KT', tone: 'blue',
    category: 'Kế toán', subtitle: 'Tài chính • Chứng từ và báo cáo', highlight: 'Cơ hội địa phương', nearHome: true,
    description: 'Ghi chép, tổng hợp chứng từ và lập báo cáo tài chính cho doanh nghiệp, hợp tác xã', majors: ['Kế toán'],
    workday: 'Nhận và kiểm tra chứng từ, nhập liệu vào phần mềm kế toán, đối chiếu công nợ và chuẩn bị báo cáo cuối tháng.',
    agricultureRelation: 'Có thể – hợp tác xã nông nghiệp', workEnvironment: 'Văn phòng',
    traits: { du_lieu: 3, to_chuc: 1, kiem_tra: 1 },
    tasks: ['Kiểm tra và lưu trữ chứng từ', 'Nhập liệu, đối chiếu sổ sách', 'Lập báo cáo thuế, tài chính'],
    compare: { task: 'Ghi sổ', detail: 'Rất cần', agri: 'Có thể', skill: 'Số liệu', env: 'Văn phòng' },
    skills: [
      { name: 'Excel', required: 'KNOWN', weight: 2, focusTitle: 'Excel nâng cao', focusHint: 'VLOOKUP, PivotTable' },
      { name: 'Chứng từ kế toán', required: 'BASIC', weight: 2, focusTitle: 'Chứng từ kế toán', focusHint: 'Hóa đơn, phiếu thu chi' },
      { name: 'Phần mềm kế toán', required: 'BASIC', weight: 1, focusTitle: 'Phần mềm kế toán', focusHint: 'Nhập liệu, xuất báo cáo' },
      { name: 'Phân tích dữ liệu', required: 'BASIC', weight: 1, focusTitle: 'Phân tích số liệu', focusHint: 'Đọc hiểu báo cáo tài chính' },
    ],
    roadmap: [
      { week: 1, title: 'Ôn nguyên lý kế toán', detail: 'Tài khoản, định khoản cơ bản' },
      { week: 1, title: 'Học Excel nâng cao', detail: 'VLOOKUP, SUMIF, PivotTable' },
      { week: 2, title: 'Thực hành chứng từ', detail: 'Lập phiếu thu, phiếu chi mẫu' },
      { week: 2, title: 'Làm quen phần mềm kế toán', detail: 'Bản dùng thử hoặc phòng máy trường' },
      { week: 3, title: 'Sổ sách hợp tác xã mẫu', detail: 'Ghi chép 1 tháng giả định' },
      { week: 3, title: 'Đọc báo cáo tài chính', detail: 'Bảng cân đối, kết quả kinh doanh' },
      { week: 4, title: 'Hoàn thiện CV', detail: 'Nêu kỹ năng Excel, cẩn thận' },
      { week: 4, title: 'Tìm cơ hội thực tập kế toán', detail: 'Lưu ít nhất 2 cơ hội phù hợp' },
    ],
    // Persona Trâm / SV02: chưa phân biệt kế toán thuế và kế toán nội bộ → thẻ "Hai hướng trong nghề" ở màn 08.
    tracks: [
      { name: 'Kế toán thuế', place: 'Doanh nghiệp, đại lý thuế, hộ kinh doanh', daily: 'Kiểm tra hóa đơn điện tử, lập tờ khai thuế GTGT, TNCN theo tháng/quý; cuối năm quyết toán và giải trình với cơ quan thuế.', software: ['HTKK (lập tờ khai)', 'eTax (nộp thuế điện tử)', 'Tra cứu hóa đơn điện tử'] },
      { name: 'Kế toán nội bộ', place: 'Doanh nghiệp, hợp tác xã', daily: 'Kiểm tra chứng từ thu chi, theo dõi công nợ và tồn kho; cuối tháng lập báo cáo chi phí cho ban giám đốc hoặc HTX.', software: ['Excel (VLOOKUP, PivotTable)', 'Phần mềm kế toán (MISA, FAST…)'] },
    ],
    video: 'Một ngày của kế toán hợp tác xã',
    resources: [{ title: 'Bắt đầu với Excel', subtitle: 'Microsoft hỗ trợ • Tiếng Việt', url: 'https://support.microsoft.com/vi-vn/excel' }, { title: 'Chứng từ kế toán', subtitle: 'Mẫu và cách lập' }, { title: 'Kỹ năng phỏng vấn', subtitle: 'Câu hỏi và cách trả lời' }],
  },
  {
    // Persona SV03 – Phạm Gia Hân (QTKD): muốn thử marketing nội dung; ba mẹ thích văn phòng ổn định.
    name: 'Chuyên viên marketing nội dung', shortName: 'Marketing nội dung', code: 'MK', tone: 'amber',
    category: 'Kinh doanh – Marketing', subtitle: 'Kinh doanh • Nội dung số, bán hàng online', highlight: 'Đưa nông sản quê lên mạng', nearHome: true,
    description: 'Lên ý tưởng, viết bài, chụp ảnh và làm video ngắn để giới thiệu sản phẩm, thương hiệu – kể cả nông sản, sản phẩm OCOP địa phương', majors: ['Quản trị kinh doanh'],
    workday: 'Sáng lên ý tưởng bài đăng cho sản phẩm (ví dụ trái cây sấy, gạo của HTX), chụp ảnh và viết nội dung; chiều đăng lên fanpage, TikTok và trả lời bình luận; cuối ngày xem số liệu tương tác để chỉnh kế hoạch tuần sau.',
    agricultureRelation: 'Có thể – bán nông sản, sản phẩm OCOP online', workEnvironment: 'Văn phòng / từ xa',
    traits: { sang_tao: 3, to_chuc: 1, cong_nghe: 1 },
    tasks: ['Lên kế hoạch nội dung theo tuần', 'Viết bài, chụp ảnh, dựng video ngắn', 'Theo dõi tương tác và báo cáo kết quả'],
    compare: { task: 'Sáng tạo nội dung', detail: 'Cần', agri: 'Có thể', skill: 'Viết, hình ảnh', env: 'Văn phòng' },
    skills: [
      { name: 'Viết nội dung', required: 'KNOWN', weight: 2, focusTitle: 'Viết nội dung bán hàng', focusHint: 'Tiêu đề, lợi ích sản phẩm, lời kêu gọi' },
      { name: 'Thiết kế hình ảnh cơ bản', required: 'BASIC', weight: 1, focusTitle: 'Thiết kế ảnh đăng bài', focusHint: 'Bố cục, màu sắc, công cụ miễn phí' },
      { name: 'Quản lý mạng xã hội', required: 'BASIC', weight: 2, focusTitle: 'Quản lý fanpage, TikTok', focusHint: 'Lịch đăng, trả lời khách' },
      { name: 'Phân tích dữ liệu', required: 'BASIC', weight: 1, focusTitle: 'Đọc số liệu tương tác', focusHint: 'Lượt tiếp cận, tỉ lệ tương tác' },
    ],
    roadmap: [
      { week: 1, title: 'Tìm hiểu nghề marketing nội dung', detail: 'Xem một ngày làm việc, ghi 3 điều rút ra' },
      { week: 1, title: 'Phân tích 3 fanpage nông sản', detail: 'Họ đăng gì, khi nào, bài nào nhiều tương tác' },
      { week: 2, title: 'Viết 3 bài giới thiệu sản phẩm', detail: 'Ví dụ: trái cây, gạo của gia đình hoặc HTX' },
      { week: 2, title: 'Thiết kế ảnh cho bài đăng', detail: 'Dùng công cụ thiết kế miễn phí' },
      { week: 3, title: 'Lập lịch nội dung 2 tuần', detail: 'Bảng Excel: ngày, chủ đề, kênh' },
      { week: 3, title: 'Đọc số liệu tương tác', detail: 'Ghi lại lượt tiếp cận và bình luận' },
      { week: 4, title: 'Gom bài viết thành portfolio', detail: '5 bài tốt nhất kèm số liệu' },
      { week: 4, title: 'Tìm thực tập marketing gần quê', detail: 'Lưu ít nhất 2 cơ hội phù hợp' },
    ],
    video: 'Một ngày của người làm marketing nội dung',
    resources: [{ title: 'Marketing số cơ bản', subtitle: 'Grow with Google • Miễn phí', url: 'https://grow.google/' }, { title: 'Quảng cáo, nội dung trên Facebook', subtitle: 'Meta Blueprint • Miễn phí', url: 'https://www.facebook.com/business/learn' }, { title: 'Portfolio cá nhân', subtitle: 'Cách trình bày dự án' }],
  },
  {
    legacyName: 'Lập trình viên',
    name: 'Lập trình viên Web', shortName: 'Lập trình web', code: 'IT', tone: 'blue',
    category: 'Công nghệ thông tin', subtitle: 'Công nghệ • Xây dựng website', highlight: 'Phù hợp đa ngành', nearHome: false,
    description: 'Xây dựng website và ứng dụng web, có thể làm từ xa', majors: ['Công nghệ thông tin'],
    workday: 'Đọc yêu cầu, viết mã giao diện, kiểm thử trên trình duyệt, đẩy mã lên GitHub và trao đổi với nhóm.',
    agricultureRelation: 'Có thể – nông nghiệp số', workEnvironment: 'Văn phòng / từ xa',
    traits: { cong_nghe: 3, du_lieu: 1, sang_tao: 1 },
    tasks: ['Xây dựng giao diện website', 'Kết nối dữ liệu qua API', 'Kiểm thử và sửa lỗi'],
    compare: { task: 'Lập trình', detail: 'Cần', agri: 'Có thể', skill: 'Logic', env: 'Văn phòng' },
    skills: [
      { name: 'HTML / CSS', required: 'KNOWN', weight: 1, focusTitle: 'HTML / CSS', focusHint: 'Bố cục, responsive' },
      { name: 'JavaScript', required: 'KNOWN', weight: 2, focusTitle: 'JavaScript nâng cao', focusHint: 'Bổ sung async/await, API' },
      { name: 'React', required: 'BASIC', weight: 2, focusTitle: 'React & dự án thực tế', focusHint: 'Xây dựng sản phẩm nhỏ' },
      { name: 'Git / GitHub', required: 'BASIC', weight: 1, focusTitle: 'Git / GitHub', focusHint: 'Quản lý mã nguồn' },
    ],
    roadmap: [
      { week: 1, title: 'Ôn HTML / CSS', detail: 'Flexbox, grid, responsive' },
      { week: 1, title: 'Làm trang giới thiệu bản thân', detail: 'Một trang tĩnh đơn giản' },
      { week: 1, title: 'Cài Git và tạo tài khoản GitHub', detail: 'Commit, push lần đầu' },
      { week: 2, title: 'Ôn JavaScript ES6', detail: 'Biến, array, object, arrow function' },
      { week: 2, title: 'Tạo trang web tương tác', detail: 'Một dự án HTML/CSS/JS nhỏ' },
      { week: 2, title: 'Học React căn bản', detail: 'Component, props và state' },
      { week: 2, title: 'Đẩy dự án lên GitHub', detail: 'Lưu bằng chứng hoàn thành' },
      { week: 3, title: 'Gọi API với fetch', detail: 'async/await, xử lý lỗi' },
      { week: 3, title: 'Dự án React nhỏ', detail: 'Ví dụ: tra cứu giá nông sản' },
      { week: 4, title: 'Hoàn thiện portfolio', detail: 'README rõ ràng, ảnh chụp màn hình' },
      { week: 4, title: 'Tìm cơ hội thực tập web', detail: 'Lưu ít nhất 2 cơ hội phù hợp' },
    ],
    // Persona Minh An / SV01: phân vân giữa lập trình web, kiểm thử và thiết kế giao diện.
    tracks: [
      { name: 'Lập trình web', place: 'Công ty phần mềm, làm từ xa', daily: 'Đọc yêu cầu, viết mã giao diện và kết nối API, kiểm tra trên trình duyệt rồi đẩy mã lên GitHub.', software: ['VS Code', 'Git / GitHub', 'HTML, CSS, JavaScript'] },
      { name: 'Kiểm thử phần mềm', place: 'Công ty phần mềm, nhóm QA', daily: 'Viết kịch bản kiểm thử, chạy thử từng chức năng, ghi lỗi và kiểm tra lại sau khi lập trình viên sửa.', software: ['Excel / Google Sheets (test case)', 'Jira (ghi lỗi)', 'Postman (kiểm thử API)'] },
      { name: 'Thiết kế giao diện', place: 'Công ty phần mềm, agency, làm tự do', daily: 'Tìm hiểu người dùng, vẽ wireframe, thiết kế màn hình và nguyên mẫu, trao đổi với lập trình viên.', software: ['Figma', 'FigJam (sơ đồ, user flow)'] },
    ],
    video: 'Một ngày của lập trình viên web',
    resources: [{ title: 'HTML/CSS căn bản', subtitle: 'MDN Web Docs • Tiếng Anh', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development' }, { title: 'Git cho người mới', subtitle: 'GitHub Docs • Tiếng Anh', url: 'https://docs.github.com/en/get-started' }, { title: 'Portfolio cá nhân', subtitle: 'Cách trình bày dự án' }],
  },
  {
    legacyName: 'Kỹ thuật viên nông nghiệp',
    name: 'Kỹ thuật viên nông nghiệp', shortName: 'Kỹ thuật nông nghiệp', code: 'NN', tone: 'amber',
    category: 'Nông nghiệp', subtitle: 'Nông nghiệp • Hướng dẫn kỹ thuật', highlight: 'Gần quê', nearHome: true,
    description: 'Hỗ trợ nông dân sản xuất hiệu quả, bền vững', majors: ['Nông nghiệp'],
    workday: 'Thăm ruộng, theo dõi sâu bệnh, hướng dẫn kỹ thuật cho nông hộ và ghi nhận số liệu thực địa.',
    agricultureRelation: 'Trực tiếp', workEnvironment: 'Thực địa',
    traits: { nong_nghiep: 3, to_chuc: 1, kiem_tra: 1 },
    tasks: ['Theo dõi cây trồng, sâu bệnh', 'Hướng dẫn kỹ thuật cho nông hộ', 'Ghi nhận số liệu thực địa'],
    compare: { task: 'Hướng dẫn', detail: 'Cần', agri: 'Trực tiếp', skill: 'Canh tác', env: 'Thực địa' },
    skills: [
      { name: 'Canh tác', required: 'BASIC', weight: 2, focusTitle: 'Kỹ thuật canh tác', focusHint: 'Giống, phân bón, lịch thời vụ' },
      { name: 'Bảo vệ thực vật', required: 'BASIC', weight: 1, focusTitle: 'Bảo vệ thực vật', focusHint: 'Nhận biết sâu bệnh phổ biến' },
      { name: 'Giao tiếp', required: 'KNOWN', weight: 1, focusTitle: 'Giao tiếp với nông hộ', focusHint: 'Hướng dẫn dễ hiểu' },
      { name: 'Ghi chép thực địa', required: 'BASIC', weight: 1, focusTitle: 'Ghi chép thực địa', focusHint: 'Nhật ký đồng ruộng' },
    ],
    roadmap: [
      { week: 1, title: 'Tìm hiểu lịch thời vụ địa phương', detail: 'Hỏi gia đình, cán bộ khuyến nông' },
      { week: 1, title: 'Ghi nhật ký đồng ruộng', detail: '1 tuần theo dõi một thửa ruộng' },
      { week: 2, title: 'Nhận biết sâu bệnh', detail: '5 loại phổ biến trên cây trồng quê bạn' },
      { week: 2, title: 'Tìm hiểu VietGAP', detail: 'Yêu cầu cơ bản' },
      { week: 3, title: 'Thực hành hướng dẫn', detail: 'Giải thích một kỹ thuật cho người thân' },
      { week: 3, title: 'Tổng hợp số liệu thực địa', detail: 'Lập bảng Excel đơn giản' },
      { week: 4, title: 'Hoàn thiện CV', detail: 'Nêu kinh nghiệm thực tế ở quê' },
      { week: 4, title: 'Tìm cơ hội tại địa phương', detail: 'Hợp tác xã, trạm khuyến nông' },
    ],
    video: 'Một ngày của kỹ thuật viên khuyến nông',
    resources: [{ title: 'VietGAP cơ bản', subtitle: 'Tiêu chuẩn • Đọc hiểu' }, { title: 'Nhật ký đồng ruộng', subtitle: 'Mẫu ghi chép' }, { title: 'Kỹ năng phỏng vấn', subtitle: 'Câu hỏi và cách trả lời' }],
  },
];

/* Thông tin nghề bổ sung cho màn 08/09/38 (thu nhập khởi điểm tham khảo – triệu đồng/tháng, số liệu minh họa). */
const careerExtra: Record<string, { salary: [number, number]; stability: string; path: string[]; familyTags: string[] }> = {
  QC: { salary: [7, 10], stability: 'Cao', path: ['Nhân viên QC', 'Trưởng nhóm QC', 'Quản lý chất lượng'], familyTags: ['Gắn với nông nghiệp', 'Văn phòng ổn định'] },
  RD: { salary: [8, 12], stability: 'Khá', path: ['Nhân viên R&D', 'Chuyên viên phát triển sản phẩm', 'Trưởng phòng R&D'], familyTags: ['Gắn với nông nghiệp'] },
  SX: { salary: [9, 14], stability: 'Cao', path: ['Giám sát ca', 'Trưởng chuyền', 'Quản lý xưởng'], familyTags: ['Gắn với nông nghiệp'] },
  KT: { salary: [7, 9], stability: 'Rất cao', path: ['Kế toán viên', 'Kế toán tổng hợp', 'Kế toán trưởng'], familyTags: ['Kế toán', 'Văn phòng ổn định'] },
  MK: { salary: [7, 12], stability: 'Khá', path: ['Nhân viên nội dung', 'Chuyên viên marketing', 'Trưởng nhóm marketing'], familyTags: ['Văn phòng ổn định'] },
  IT: { salary: [8, 15], stability: 'Khá', path: ['Lập trình viên mới', 'Lập trình viên chính', 'Trưởng nhóm kỹ thuật'], familyTags: ['Văn phòng ổn định'] },
  NN: { salary: [6, 9], stability: 'Khá', path: ['Kỹ thuật viên', 'Cán bộ khuyến nông', 'Trưởng trạm / quản lý HTX'], familyTags: ['Gắn với nông nghiệp', 'Công chức'] },
};
const SALARY_SOURCE = 'Tổng hợp tin tuyển dụng & chia sẻ của cựu sinh viên • cập nhật 11/2026 • số liệu minh họa';

/* Phường/xã (đơn vị hành chính cấp xã sau sắp xếp 2025) – tọa độ gần đúng; chi phí nghìn đồng/tháng, số liệu minh họa. */
type WardDef = [name: string, province: string, lat: number, lng: number, rent: [number, number], food: [number, number], transport: [number, number], utility: [number, number]];
const VL = { rent: [1000, 1500], food: [1800, 2200], transport: [300, 400], utility: [300, 400] } as const;
const wards: WardDef[] = [
  ['Phường Long Châu', 'Vĩnh Long', 10.2537, 105.9722, [1100, 1600], [1800, 2200], [300, 400], [300, 400]],
  ['Phường Phước Hậu', 'Vĩnh Long', 10.2290, 105.9930, [1000, 1500], [1800, 2200], [300, 400], [300, 400]],
  ['Phường Thanh Đức', 'Vĩnh Long', 10.2600, 105.9450, [...VL.rent], [...VL.food], [...VL.transport], [...VL.utility]],
  ['Phường Tân Hạnh', 'Vĩnh Long', 10.2420, 105.9350, [900, 1400], [1700, 2100], [300, 400], [280, 380]],
  ['Phường Tân Ngãi', 'Vĩnh Long', 10.2700, 105.9300, [900, 1400], [1700, 2100], [300, 400], [280, 380]],
  ['Phường Bình Minh', 'Vĩnh Long', 10.0700, 105.8300, [900, 1300], [1700, 2100], [250, 350], [250, 350]],
  ['Phường Trà Vinh', 'Vĩnh Long', 9.9347, 106.3453, [900, 1300], [1700, 2100], [250, 350], [250, 350]],
  ['Phường Bến Tre', 'Vĩnh Long', 10.2410, 106.3750, [1000, 1400], [1800, 2200], [300, 400], [300, 400]],
  ['Phường Ninh Kiều', 'Cần Thơ', 10.0340, 105.7880, [1400, 1900], [2000, 2500], [350, 450], [350, 450]],
  ['Phường Cái Khế', 'Cần Thơ', 10.0480, 105.7830, [1300, 1800], [2000, 2500], [350, 450], [350, 450]],
  ['Phường Bình Thủy', 'Cần Thơ', 10.0700, 105.7500, [1200, 1700], [1900, 2400], [350, 450], [350, 450]],
  ['Phường Cao Lãnh', 'Đồng Tháp', 10.4600, 105.6330, [900, 1300], [1700, 2100], [300, 400], [250, 350]],
  ['Phường Sa Đéc', 'Đồng Tháp', 10.2930, 105.7600, [900, 1300], [1700, 2100], [300, 400], [250, 350]],
  ['Phường Sài Gòn', 'TP. Hồ Chí Minh', 10.7769, 106.7009, [2400, 3400], [2600, 3200], [400, 600], [400, 500]],
  ['Phường Thủ Đức', 'TP. Hồ Chí Minh', 10.8500, 106.7700, [2000, 2900], [2400, 3000], [400, 600], [400, 500]],
];
const WARD_SOURCE = 'Ước tính từ tin cho thuê trọ & khảo sát sinh viên • cập nhật 11/2026 • số liệu minh họa';

type JobDef = {
  title: string; short: string; employer: string; province: string; type: string; career: string; tags: string[];
  beginnerFriendly: boolean; lowCost: boolean; remote: boolean; requirements: string[];
  ward?: string; stipend?: number; deadline?: string; company: { industry: string; size: string; benefits: string[] };
  skills: [name: string, level: Proficiency][];
};
const sampleJobs: JobDef[] = [
  { title: 'Thực tập kiểm nghiệm chất lượng thực phẩm', short: 'Thực tập QC thực phẩm', employer: 'Đơn vị minh họa A', province: 'Vĩnh Long', type: 'Thực tập', career: 'Chuyên viên kiểm nghiệm chất lượng (QC)', tags: ['Có hướng dẫn'], beginnerFriendly: true, lowCost: true, remote: false,
    requirements: ['Sinh viên ngành Công nghệ thực phẩm', 'Cẩn thận, có tinh thần học hỏi', 'Biết sử dụng Excel cơ bản', 'Biết tiêu chuẩn HACCP / ISO 22000 cơ bản'],
    ward: 'Phường Phước Hậu', stipend: 2000, deadline: '2026-12-30', company: { industry: 'Chế biến trái cây sấy', size: '50–100 nhân sự', benefits: ['Có người hướng dẫn', 'Hỗ trợ ăn trưa'] },
    skills: [['Tỉ mỉ', 'BASIC'], ['Excel', 'BASIC'], ['Kiểm nghiệm', 'LEARNING'], ['An toàn thực phẩm', 'BASIC']] },
  { title: 'Kế toán thực tập', short: 'Kế toán thực tập', employer: 'Đơn vị minh họa B', province: 'Cần Thơ', type: 'Thực tập', career: 'Kế toán doanh nghiệp', tags: ['Dành cho SV'], beginnerFriendly: true, lowCost: false, remote: false,
    requirements: ['Sinh viên ngành Kế toán', 'Biết Excel cơ bản', 'Trung thực, cẩn thận'],
    ward: 'Phường Ninh Kiều', stipend: 2500, deadline: '2027-01-15', company: { industry: 'Phân phối vật tư nông nghiệp', size: '100–200 nhân sự', benefits: ['Phụ cấp thực tập', 'Có người hướng dẫn'] },
    skills: [['Excel', 'BASIC'], ['Chứng từ kế toán', 'BASIC'], ['Phần mềm kế toán', 'LEARNING']] },
  { title: 'Frontend Intern', short: 'Frontend Intern', employer: 'Đơn vị minh họa C', province: 'Từ xa', type: 'Thực tập', career: 'Lập trình viên Web', tags: ['Không yêu cầu KN'], beginnerFriendly: true, lowCost: true, remote: true,
    requirements: ['Biết HTML, CSS, JavaScript cơ bản', 'Có dự án nhỏ trên GitHub', 'Chủ động học React'],
    stipend: 1500, deadline: '2027-01-10', company: { industry: 'Phần mềm nông nghiệp số', size: '10–20 nhân sự', benefits: ['Làm từ xa', 'Giờ giấc linh hoạt'] },
    skills: [['HTML / CSS', 'BASIC'], ['JavaScript', 'BASIC'], ['Git / GitHub', 'BASIC']] },
  { title: 'Thực tập R&D sản phẩm từ trái cây', short: 'Thực tập R&D thực phẩm', employer: 'Đơn vị minh họa D', province: 'Cần Thơ', type: 'Thực tập', career: 'Nghiên cứu & phát triển sản phẩm (R&D)', tags: ['Có hướng dẫn'], beginnerFriendly: false, lowCost: false, remote: false,
    requirements: ['Sinh viên năm 2 trở lên ngành Công nghệ thực phẩm', 'Thích thử nghiệm', 'Ghi chép cẩn thận'],
    ward: 'Phường Cái Khế', stipend: 3000, deadline: '2026-12-15', company: { industry: 'Thực phẩm chế biến từ nông sản', size: '200–500 nhân sự', benefits: ['Có phụ cấp', 'Có người hướng dẫn'] },
    skills: [['Thử nghiệm công thức', 'BASIC'], ['Đánh giá cảm quan', 'LEARNING'], ['Excel', 'BASIC']] },
  { title: 'Trợ lý kỹ thuật hợp tác xã', short: 'Trợ lý kỹ thuật HTX', employer: 'Đơn vị minh họa E', province: 'Đồng Tháp', type: 'Việc làm bán thời gian', career: 'Kỹ thuật viên nông nghiệp', tags: ['Gần quê'], beginnerFriendly: true, lowCost: true, remote: false,
    requirements: ['Sinh viên ngành Nông nghiệp', 'Có thể đi thực địa', 'Giao tiếp tốt với bà con'],
    ward: 'Phường Sa Đéc', stipend: 3500, deadline: '2027-01-05', company: { industry: 'Hợp tác xã trồng hoa kiểng', size: '30–50 thành viên', benefits: ['Hỗ trợ xăng xe'] },
    skills: [['Canh tác', 'BASIC'], ['Giao tiếp', 'BASIC'], ['Ghi chép thực địa', 'BASIC']] },
  { title: 'Thực tập điều phối sản xuất', short: 'Thực tập điều phối sản xuất', employer: 'Đơn vị minh họa F', province: 'Vĩnh Long', type: 'Thực tập', career: 'Quản lý sản xuất', tags: ['Dành cho SV'], beginnerFriendly: true, lowCost: true, remote: false,
    requirements: ['Sinh viên ngành Công nghệ thực phẩm hoặc liên quan', 'Năng động, chịu khó', 'Làm việc theo ca'],
    ward: 'Phường Tân Ngãi', stipend: 2500, deadline: '2027-01-20', company: { industry: 'Chế biến thủy sản', size: '300–500 nhân sự', benefits: ['Ăn ca miễn phí', 'Xe đưa đón'] },
    skills: [['Lập kế hoạch', 'LEARNING'], ['Giao tiếp', 'BASIC'], ['Excel', 'BASIC']] },
  { title: 'Kế toán thực tập hợp tác xã', short: 'Kế toán HTX', employer: 'Đơn vị minh họa G', province: 'Vĩnh Long', type: 'Thực tập', career: 'Kế toán doanh nghiệp', tags: ['Gần quê'], beginnerFriendly: true, lowCost: true, remote: false,
    requirements: ['Sinh viên ngành Kế toán năm 2 trở lên', 'Cẩn thận với số liệu', 'Biết Excel'],
    ward: 'Phường Long Châu', stipend: 1500, deadline: '2027-01-25', company: { industry: 'HTX dịch vụ nông nghiệp', size: '20–30 nhân sự', benefits: ['Có người hướng dẫn'] },
    skills: [['Excel', 'BASIC'], ['Chứng từ kế toán', 'LEARNING']] },
  { title: 'Thực tập marketing nội dung cho HTX', short: 'Thực tập marketing HTX', employer: 'Đơn vị minh họa M', province: 'Vĩnh Long', type: 'Thực tập', career: 'Chuyên viên marketing nội dung', tags: ['Có hướng dẫn'], beginnerFriendly: true, lowCost: true, remote: false,
    requirements: ['Sinh viên ngành Quản trị kinh doanh / Marketing', 'Viết tốt, thích chụp ảnh, quay video', 'Biết dùng mạng xã hội'],
    ward: 'Phường Long Châu', stipend: 2000, deadline: '2027-02-15', company: { industry: 'HTX trái cây sấy, sản phẩm OCOP', size: '20–30 nhân sự', benefits: ['Có người hướng dẫn', 'Được làm portfolio thật'] },
    skills: [['Viết nội dung', 'BASIC'], ['Quản lý mạng xã hội', 'LEARNING'], ['Thiết kế hình ảnh cơ bản', 'LEARNING']] },
  { title: 'Nhân viên kiểm nghiệm ca sáng', short: 'Nhân viên QC ca sáng', employer: 'Đơn vị minh họa H', province: 'Vĩnh Long', type: 'Việc làm', career: 'Chuyên viên kiểm nghiệm chất lượng (QC)', tags: ['Việc làm mới TN'], beginnerFriendly: true, lowCost: true, remote: false,
    requirements: ['Tốt nghiệp ngành Công nghệ thực phẩm', 'Biết quy trình lấy mẫu', 'Excel cơ bản'],
    ward: 'Phường Thanh Đức', stipend: 7500, deadline: '2027-02-01', company: { industry: 'Chế biến gạo xuất khẩu', size: '100–200 nhân sự', benefits: ['Bảo hiểm đầy đủ', 'Ăn ca'] },
    skills: [['Tỉ mỉ', 'KNOWN'], ['Kiểm nghiệm', 'BASIC'], ['An toàn thực phẩm', 'BASIC'], ['Excel', 'BASIC']] },
  { title: 'Thực tập kỹ thuật viên chế biến nông sản', short: 'Thực tập chế biến nông sản', employer: 'Đơn vị minh họa I', province: 'Vĩnh Long', type: 'Thực tập', career: 'Quản lý sản xuất', tags: ['Gắn nông sản'], beginnerFriendly: true, lowCost: true, remote: false,
    requirements: ['Sinh viên ngành Công nghệ thực phẩm / Nông nghiệp', 'Chịu khó, cẩn thận'],
    ward: 'Phường Tân Hạnh', stipend: 2000, deadline: '2027-01-12', company: { industry: 'Sơ chế rau quả', size: '50–100 nhân sự', benefits: ['Hỗ trợ ăn trưa'] },
    skills: [['An toàn thực phẩm', 'BASIC'], ['Lập kế hoạch', 'LEARNING']] },
  { title: 'Cộng tác viên khuyến nông', short: 'CTV khuyến nông', employer: 'Đơn vị minh họa K', province: 'Vĩnh Long', type: 'Việc làm bán thời gian', career: 'Kỹ thuật viên nông nghiệp', tags: ['Gần quê'], beginnerFriendly: true, lowCost: true, remote: false,
    requirements: ['Sinh viên ngành Nông nghiệp', 'Có xe máy', 'Giao tiếp tốt'],
    ward: 'Phường Trà Vinh', stipend: 3000, deadline: '2027-01-30', company: { industry: 'Trạm khuyến nông', size: '10–20 nhân sự', benefits: ['Hỗ trợ xăng xe'] },
    skills: [['Canh tác', 'BASIC'], ['Bảo vệ thực vật', 'LEARNING'], ['Giao tiếp', 'BASIC']] },
];

/* Màn 27 – dự án thực hành theo nghề (skills = tên kỹ năng mà dự án giúp rèn). */
const projects: Record<string, { title: string; level: string; weeks: number; skills: string[]; output: string }[]> = {
  QC: [
    { title: 'Đo pH và độ ẩm 3 mẫu nông sản địa phương', level: 'Dễ', weeks: 1, skills: ['Kiểm nghiệm', 'Excel', 'Tỉ mỉ'], output: 'Bảng số liệu + báo cáo 1 trang' },
    { title: 'Xây dựng checklist HACCP cho cơ sở chế biến nhỏ', level: 'Vừa', weeks: 2, skills: ['An toàn thực phẩm'], output: 'Checklist + ảnh thực địa' },
    { title: 'So sánh chất lượng 2 loại trái cây sấy trên thị trường', level: 'Vừa', weeks: 2, skills: ['Kiểm nghiệm', 'Tỉ mỉ'], output: 'Slide 5 trang cho portfolio' },
  ],
  RD: [
    { title: 'Phát triển một món mứt từ trái cây quê nhà', level: 'Dễ', weeks: 2, skills: ['Thử nghiệm công thức'], output: 'Công thức + nhật ký 3 lần thử' },
    { title: 'Tổ chức buổi đánh giá cảm quan 5 người', level: 'Vừa', weeks: 1, skills: ['Đánh giá cảm quan', 'Excel'], output: 'Phiếu đánh giá + bảng tổng hợp' },
  ],
  SX: [
    { title: 'Lập kế hoạch sản xuất 1 tuần cho xưởng giả định', level: 'Vừa', weeks: 1, skills: ['Lập kế hoạch', 'Excel'], output: 'Bảng kế hoạch theo ca' },
    { title: 'Vẽ sơ đồ dây chuyền và điểm kiểm soát an toàn', level: 'Dễ', weeks: 1, skills: ['An toàn thực phẩm'], output: 'Sơ đồ 1 trang' },
  ],
  KT: [
    { title: 'Ghi sổ thu chi 1 tháng cho hợp tác xã giả định', level: 'Vừa', weeks: 2, skills: ['Chứng từ kế toán', 'Excel'], output: 'Sổ Excel + báo cáo tháng' },
    { title: 'Nhập liệu chứng từ mẫu bằng phần mềm kế toán', level: 'Dễ', weeks: 1, skills: ['Phần mềm kế toán'], output: 'Ảnh chụp báo cáo xuất từ phần mềm' },
  ],
  MK: [
    { title: 'Làm fanpage giới thiệu nông sản của gia đình', level: 'Dễ', weeks: 2, skills: ['Viết nội dung', 'Quản lý mạng xã hội'], output: 'Fanpage 6 bài + ảnh chụp số liệu' },
    { title: 'Kế hoạch nội dung 1 tháng cho sản phẩm OCOP', level: 'Vừa', weeks: 1, skills: ['Viết nội dung', 'Phân tích dữ liệu'], output: 'Bảng kế hoạch + 3 bài mẫu' },
  ],
  IT: [
    { title: 'Trang web tra cứu giá nông sản', level: 'Vừa', weeks: 2, skills: ['JavaScript', 'React'], output: 'Mã nguồn GitHub + trang demo' },
    { title: 'Trang giới thiệu bản thân responsive', level: 'Dễ', weeks: 1, skills: ['HTML / CSS', 'Git / GitHub'], output: 'Liên kết GitHub Pages' },
  ],
  NN: [
    { title: 'Nhật ký đồng ruộng 2 tuần cho một thửa ruộng', level: 'Dễ', weeks: 2, skills: ['Ghi chép thực địa', 'Canh tác'], output: 'Nhật ký + ảnh minh chứng' },
    { title: 'Tờ hướng dẫn nhận biết 5 loại sâu bệnh', level: 'Vừa', weeks: 1, skills: ['Bảo vệ thực vật', 'Giao tiếp'], output: 'Tờ rơi 1 trang' },
  ],
};

/* Màn 28 – người đi trước (nhân vật minh họa) và câu hỏi đã được trả lời. */
const mentors = [
  { name: 'Anh Tuấn', role: 'Nhân viên QC • Cựu SV CNTP', bio: '3 năm kinh nghiệm kiểm nghiệm tại nhà máy chế biến', code: 'QC', responseDays: 2 },
  { name: 'Cô Lan', role: 'Giảng viên bộ môn CNTP', bio: 'Hướng dẫn thực tập ngành Công nghệ thực phẩm', code: null, responseDays: 2 },
  { name: 'Chị Hạnh', role: 'R&D sản phẩm • Cựu SV CNTP', bio: 'Phát triển sản phẩm từ trái cây sấy', code: 'RD', responseDays: 3 },
  { name: 'Anh Phúc', role: 'Kế toán HTX • Cựu SV Kế toán', bio: 'Kế toán tổng hợp cho hợp tác xã nông nghiệp', code: 'KT', responseDays: 2 },
  { name: 'Chị Thư', role: 'Marketing nội dung • Cựu SV QTKD', bio: 'Làm nội dung bán hàng online cho HTX trái cây sấy', code: 'MK', responseDays: 2 },
  { name: 'Chị Mai', role: 'Lập trình viên web', bio: 'Làm từ xa cho công ty phần mềm nông nghiệp', code: 'IT', responseDays: 3 },
];
const answered = [
  { code: 'QC', mentor: 'Anh Tuấn', q: 'Năm 1 nên chuẩn bị gì để sau này làm QC?', a: 'Học chắc Hóa phân tích và Vi sinh; năm 2 nên xin thực tập ngắn hạn ở phòng lab của trường.', helpful: 24 },
  { code: 'QC', mentor: 'Anh Tuấn', q: 'Làm QC có phải làm ca đêm không?', a: 'Tùy nhà máy. Nhà máy chạy 3 ca thì QC cũng chia ca, thường có phụ cấp ca đêm.', helpful: 15 },
  { code: 'RD', mentor: 'Chị Hạnh', q: 'Không giỏi nấu ăn có làm R&D được không?', a: 'Được. R&D cần thử nghiệm có kế hoạch và ghi chép kỹ hơn là khéo tay nấu nướng.', helpful: 9 },
  { code: 'KT', mentor: 'Anh Phúc', q: 'Kế toán thuế và kế toán nội bộ khác nhau thế nào?', a: 'Kế toán thuế lo hồ sơ khai thuế với cơ quan thuế; kế toán nội bộ theo dõi chi phí, công nợ phục vụ quản lý.', helpful: 18 },
  { code: 'MK', mentor: 'Chị Thư', q: 'Chưa có dự án nổi bật thì xin thực tập marketing thế nào?', a: 'Tự làm một fanpage cho nông sản nhà mình hoặc của HTX trong 2–3 tuần, ghi lại số liệu tương tác – đó là portfolio thật để đi phỏng vấn.', helpful: 14 },
  { code: 'IT', mentor: 'Chị Mai', q: 'Cần bao nhiêu dự án để xin thực tập web?', a: 'Khoảng 2–3 dự án nhỏ hoàn chỉnh trên GitHub, có README rõ ràng là đủ để bắt đầu.', helpful: 12 },
];

/* Màn 29 – câu hỏi phỏng vấn: chung (code null) và theo nghề. */
const interview: { code: string | null; category: string; content: string; tip: string }[] = [
  { code: null, category: 'Giới thiệu', content: 'Hãy giới thiệu ngắn gọn về bản thân bạn.', tip: 'Nói trong 1 phút: ngành học, điểm mạnh liên quan vị trí, một hoạt động tiêu biểu, lý do ứng tuyển.' },
  { code: null, category: 'Động lực', content: 'Vì sao bạn chọn ứng tuyển vị trí này?', tip: 'Nối mục tiêu nghề của bạn với công việc và lĩnh vực của đơn vị.' },
  { code: null, category: 'Tình huống', content: 'Kể về một lần bạn gặp khó khăn khi làm việc nhóm.', tip: 'Dùng STAR: Tình huống → Nhiệm vụ → Hành động → Kết quả.' },
  { code: null, category: 'Kế hoạch', content: 'Bạn mong muốn học được gì sau kỳ thực tập?', tip: 'Nêu 2–3 kỹ năng cụ thể và cách bạn sẽ chủ động học.' },
  { code: 'QC', category: 'Chuyên môn', content: 'Bạn biết gì về 7 nguyên tắc HACCP?', tip: 'Kể tên các nguyên tắc và cho ví dụ một điểm kiểm soát tới hạn trong nhà máy.' },
  { code: 'QC', category: 'Tình huống', content: 'Kể về một lần bạn phát hiện sai sót khi làm thí nghiệm.', tip: 'Nhấn mạnh cách bạn phát hiện, báo cáo và ngăn sai sót lặp lại.' },
  { code: 'RD', category: 'Chuyên môn', content: 'Bạn sẽ thử nghiệm một công thức mới như thế nào?', tip: 'Thay đổi từng biến, ghi nhật ký, đánh giá cảm quan và cải tiến.' },
  { code: 'SX', category: 'Tình huống', content: 'Dây chuyền chậm tiến độ, bạn xử lý ra sao?', tip: 'Tìm nguyên nhân, điều phối lại nhân sự, báo cáo kịp thời.' },
  { code: 'KT', category: 'Chuyên môn', content: 'Hãy định khoản một nghiệp vụ bán hàng thu tiền mặt.', tip: 'Nợ TK 111 / Có TK 511, kèm thuế GTGT đầu ra nếu có.' },
  { code: 'MK', category: 'Chuyên môn', content: 'Bạn sẽ viết bài giới thiệu một sản phẩm nông sản như thế nào?', tip: 'Nêu khách hàng mục tiêu, lợi ích nổi bật, hình ảnh thật và lời kêu gọi mua hàng; đưa bài mẫu trong portfolio.' },
  { code: 'IT', category: 'Chuyên môn', content: 'Giải thích sự khác nhau giữa let, const và var.', tip: 'Nói về phạm vi khối, khả năng gán lại và hoisting.' },
  { code: 'NN', category: 'Tình huống', content: 'Nông dân không làm theo hướng dẫn kỹ thuật, bạn làm gì?', tip: 'Lắng nghe lý do, làm mẫu trên một thửa nhỏ, chia sẻ kết quả.' },
];

async function main() {
  for (const name of Object.values(RoleName)) await prisma.role.upsert({ where: { name }, update: {}, create: { name } });

  for (const def of careers) {
    const category = await prisma.careerCategory.upsert({ where: { name: def.category }, update: {}, create: { name: def.category } });
    const extra = careerExtra[def.code];
    const data = {
      name: def.name, categoryId: category.id, description: def.description, workday: def.workday,
      agricultureRelation: def.agricultureRelation, workEnvironment: def.workEnvironment, code: def.code, shortName: def.shortName,
      subtitle: def.subtitle, highlight: def.highlight, tone: def.tone, nearHome: def.nearHome, majors: def.majors,
      tasks: def.tasks, traits: def.traits, compare: def.compare, roadmapTemplate: def.roadmap,
      salaryMin: extra.salary[0], salaryMax: extra.salary[1], salarySource: SALARY_SOURCE, stability: extra.stability, careerPath: extra.path, familyTags: extra.familyTags,
      ...(def.tracks ? { tracks: def.tracks } : {}),
    };
    const legacy = def.legacyName ? await prisma.career.findUnique({ where: { name: def.legacyName } }) : null;
    const career = legacy
      ? await prisma.career.update({ where: { id: legacy.id }, data })
      : await prisma.career.upsert({ where: { name: def.name }, update: data, create: data });

    await prisma.careerSkill.deleteMany({ where: { careerId: career.id } });
    for (const s of def.skills) {
      const skill = await prisma.skill.upsert({ where: { name: s.name }, update: {}, create: { name: s.name } });
      await prisma.careerSkill.create({ data: { careerId: career.id, skillId: skill.id, requiredLevel: s.required, weight: s.weight, focusTitle: s.focusTitle, focusHint: s.focusHint } });
    }
    await prisma.careerResource.deleteMany({ where: { careerId: career.id } });
    await prisma.careerResource.create({ data: { careerId: career.id, type: 'video', title: def.video, subtitle: 'Video giới thiệu nghề • Nội dung minh họa' } });
    for (const r of def.resources) await prisma.careerResource.create({ data: { careerId: career.id, type: 'course', title: r.title, subtitle: r.subtitle, url: r.url ?? null } });
  }

  // Bộ trắc nghiệm mới (15 câu, mỗi câu 4 lựa chọn A–D gắn với một xu hướng).
  const title = 'Khám phá bản thân – 15 câu';
  let assessment = await prisma.assessment.findFirst({ where: { title } });
  if (!assessment) {
    await prisma.assessment.updateMany({ data: { active: false } });
    assessment = await prisma.assessment.create({ data: { title, questionCount: questions.length, active: true } });
    for (const [index, q] of questions.entries()) {
      const question = await prisma.assessmentQuestion.create({ data: { assessmentId: assessment.id, content: q.content, position: index + 1 } });
      await prisma.assessmentOption.createMany({ data: q.options.map(([content, description, trait]) => ({ questionId: question.id, content, description, trait, weight: 1 })) });
    }
  }

  // Phường/xã và chi phí sinh hoạt (màn 31, 32).
  for (const [name, province, lat, lng, rent, food, transport, utility] of wards) {
    const data = { name, province, lat, lng, rentMin: rent[0], rentMax: rent[1], foodMin: food[0], foodMax: food[1], transportMin: transport[0], transportMax: transport[1], utilityMin: utility[0], utilityMax: utility[1], costSource: WARD_SOURCE };
    await prisma.ward.upsert({ where: { province_name: { province, name } }, update: data, create: data });
  }

  // Cơ hội minh họa theo thiết kế: luôn gắn isSample=true, verified=false.
  for (const job of sampleJobs) {
    const career = await prisma.career.findUniqueOrThrow({ where: { name: job.career } });
    let employer = await prisma.employer.findFirst({ where: { name: job.employer } });
    if (!employer) employer = await prisma.employer.create({ data: { name: job.employer, verified: false } });
    const ward = job.ward ? await prisma.ward.findFirstOrThrow({ where: { name: job.ward } }) : null;
    const data = {
      employerId: employer.id, careerId: career.id, title: job.title, province: job.province, type: job.type,
      description: `${job.short} – nội dung minh họa từ bản thiết kế, chưa phải tin tuyển dụng thật.`,
      verified: false, isSample: true, requirements: job.requirements, tags: job.tags,
      costInfo: job.remote ? 'Làm từ xa – không phát sinh tiền trọ' : 'Xem ước tính chi phí sinh hoạt tại nơi làm việc',
      beginnerFriendly: job.beginnerFriendly, lowCost: job.lowCost, remote: job.remote,
      wardId: ward?.id ?? null, stipend: job.stipend ?? null, deadline: job.deadline ? new Date(job.deadline) : null, companyInfo: job.company,
    };
    const existing = await prisma.jobPosting.findFirst({ where: { title: job.title, employerId: employer.id } });
    const saved = existing ? await prisma.jobPosting.update({ where: { id: existing.id }, data }) : await prisma.jobPosting.create({ data });
    await prisma.jobSkill.deleteMany({ where: { jobId: saved.id } });
    for (const [skillName, level] of job.skills) {
      const skill = await prisma.skill.upsert({ where: { name: skillName }, update: {}, create: { name: skillName } });
      await prisma.jobSkill.create({ data: { jobId: saved.id, skillId: skill.id, requiredLevel: level } });
    }
  }

  const careerByCode = async (code: string) => prisma.career.findFirstOrThrow({ where: { code } });
  // Dự án thực hành (màn 27).
  for (const [code, list] of Object.entries(projects)) {
    const career = await careerByCode(code);
    for (const p of list) await prisma.practiceProject.upsert({ where: { careerId_title: { careerId: career.id, title: p.title } }, update: p, create: { careerId: career.id, ...p } });
  }
  // Người đi trước và câu hỏi đã trả lời (màn 28) – nhân vật minh họa.
  for (const m of mentors) {
    const careerId = m.code ? (await careerByCode(m.code)).id : null;
    const data = { name: m.name, role: m.role, bio: m.bio, careerId, responseDays: m.responseDays, isSample: true };
    await prisma.mentor.upsert({ where: { name: m.name }, update: data, create: data });
  }
  for (const a of answered) {
    const [career, mentor] = await Promise.all([careerByCode(a.code), prisma.mentor.findUniqueOrThrow({ where: { name: a.mentor } })]);
    const existing = await prisma.mentorQuestion.findFirst({ where: { question: a.q, mentorId: mentor.id } });
    if (!existing) await prisma.mentorQuestion.create({ data: { question: a.q, answer: a.a, mentorId: mentor.id, careerId: career.id, helpful: a.helpful, status: 'ANSWERED', answeredAt: new Date() } });
  }
  // Câu hỏi phỏng vấn (màn 29).
  for (const [i, q] of interview.entries()) {
    const careerId = q.code ? (await careerByCode(q.code)).id : null;
    const existing = await prisma.interviewQuestion.findFirst({ where: { careerId, content: q.content } });
    const data = { careerId, category: q.category, content: q.content, tip: q.tip, position: i };
    if (existing) await prisma.interviewQuestion.update({ where: { id: existing.id }, data });
    else await prisma.interviewQuestion.create({ data });
  }
  console.log(`Seed xong: ${careers.length} nghề, ${questions.length} câu hỏi, ${sampleJobs.length} cơ hội, ${wards.length} phường/xã, ${Object.values(projects).flat().length} dự án, ${mentors.length} người đi trước, ${interview.length} câu phỏng vấn (đều là dữ liệu minh họa).`);
}

main().finally(() => prisma.$disconnect());
