export type Level = 'KNOWN' | 'BASIC' | 'LEARNING';
export type AppStatus = 'SAVED' | 'PREPARING' | 'SUBMITTED' | 'WAITING' | 'INTERVIEW' | 'OFFER' | 'REJECTED' | 'WITHDRAWN';

export type Skill = { id: number; name: string };
export type CareerSkill = { skillId: number; weight: number; requiredLevel: Level; focusTitle?: string | null; focusHint?: string | null; skill: Skill };
export type Resource = { id: number; title: string; subtitle?: string | null; url?: string | null; type: string };
export type Compare = { task: string; detail: string; agri: string; skill: string; env: string };
export type Career = {
  id: number; name: string; shortName?: string | null; code?: string | null; tone?: string | null; subtitle?: string | null; highlight?: string | null;
  nearHome: boolean; description: string; workday: string; agricultureRelation?: string | null; workEnvironment?: string | null;
  majors?: string[] | null; tasks?: string[] | null; compare?: Compare | null; category: { name: string };
  skills: CareerSkill[]; resources?: Resource[]; sources?: { id: number; label: string; url: string }[];
  salaryMin?: number | null; salaryMax?: number | null; salarySource?: string | null; stability?: string | null; careerPath?: string[] | null; familyTags?: string[] | null;
  tracks?: CareerTrack[] | null;
};
/** Một hướng đi trong cùng nghề (VD: kế toán thuế / kế toán nội bộ). */
export type CareerTrack = { name: string; place: string; daily: string; software: string[] };
export type Recommendation = { careerId: number; score: number; reasons: string[]; improvements: string[]; career?: Career };
export type RecommendationSet = { attemptId: number; summary: string; items: Recommendation[] } | null;

export type Profile = {
  major?: string | null; schoolYear?: number | null; province?: string | null; familyContext?: string | null; priorityArea?: string | null; desiredOpportunity?: string | null; targetCareerId?: number | null;
  homeWardId?: number | null; familyOccupations?: string[] | null; familySupport?: string | null; familyPreferred?: string[] | null; familyNearHome?: string | null; familyInfluence?: number | null;
};
export type Preferences = { nearHome: boolean; lowCost: boolean; notificationEnabled: boolean };
export type JourneyStep = { key: 'assessment' | 'target' | 'skills' | 'roadmap' | 'apply'; label: string; done: boolean };
export type Overview = {
  user: { fullName: string; phone: string; role: string }; profile: Profile | null; preferences: Preferences | null;
  target: (Career & { category: { name: string } }) | null; assessmentDone: boolean; draftAnswers: number; skillScore: number | null;
  roadmapProgress: number | null; hasResume: boolean; applications: number; journey: JourneyStep[];
  saved: { careers: number; jobs: number }; resumeVersions: number; unread: number; homeWard: { id: number; name: string; province: string } | null; familyFilled: boolean;
};
export type Ward = { id: number; name: string; province: string; lat: number; lng: number };
export type CostRange = { min: number; max: number };
export type Course = { title: string; provider: string; url: string; linkKind: 'official' | 'map' | 'search' | 'internal'; free: boolean; feeMin: number; feeMax: number; duration: string; format: string; note?: string };
/** Nhãn hành động khi bấm vào một khóa học. */
export const COURSE_LINK_LABEL: Record<Course['linkKind'], string> = {
  official: 'Mở trang khóa học ↗', map: 'Tìm nơi đăng ký gần bạn ↗', search: 'Tìm khóa học trên Google ↗', internal: 'Xem trong ứng dụng ›',
};
export type CostEstimate = { min: number; max: number; freeSkills: number; skills: number };
export type SkillReport = { careerId: number; careerName: string; score: number | null; items: { skillId: number; name: string; level: Level | null; points: number; focusTitle: string; focusHint: string; courses?: Course[] }[]; cost?: CostEstimate };
export type RoadmapStep = { id: number; title: string; detail?: string | null; week: number; completed: boolean; projectId?: number | null };
export type Roadmap = { id: number; careerId: number; career: { id: number; name: string; shortName?: string | null } | null; steps: RoadmapStep[] };
export type Job = {
  id: number; title: string; province: string; type: string; description: string; sourceUrl?: string | null; verified: boolean; isSample: boolean;
  requirements?: string[] | null; costInfo?: string | null; tags?: string[] | null; beginnerFriendly: boolean; lowCost: boolean; remote: boolean;
  employer: { name: string }; career?: { id: number; name: string; shortName?: string | null; code?: string | null } | null; match: number | null;
  application?: Application | null;
  ward?: Ward | null; stipend?: number | null; deadline?: string | null; distanceKm?: number | null; living?: CostRange | null;
  skillMatch?: { met: number; total: number; missing?: { skillId: number; name: string; unrated: boolean; courses?: Course[] }[]; cost?: CostEstimate } | null;
  company?: { industry?: string; size?: string; benefits?: string[] }; saved?: boolean;
  commute?: (CostRange & { km: number; minutesOneWay: number; feasible: boolean }) | null; publishedAt?: string;
};
export type StatusHistory = { id: number; status: AppStatus; note?: string | null; createdAt: string };
export type Application = { id: number; jobId: number; status: AppStatus; updatedAt: string; resumeId?: number | null; job?: Job; history?: StatusHistory[] };
export type Resume = {
  id: number; contact: Record<string, string>; summary?: string | null; education?: string | null; skills: string[]; projects: { title: string; description?: string; url?: string }[]; reviewed: boolean;
  draft?: boolean; title?: string | null; isDefault?: boolean; usedCount?: number; createdAt?: string; updatedAt?: string;
};
export type SkillGap = {
  careerId: number; name: string; shortName?: string | null; code?: string | null; readiness: number | null; rated: number; total: number;
  missing: { skillId: number; name: string; unrated: boolean; focusHint: string; courses?: Course[] }[]; cost?: CostEstimate; suggestion: { type: 'projects' | 'resources' | 'roadmap'; count?: number };
};
export type Project = { id: number; careerId: number; title: string; level: string; weeks: number; skills: string[]; output: string; fillsGap: string[]; status: 'PLANNED' | 'DONE' | null; evidenceUrl: string | null };
export type Criterion = 'interest' | 'ability' | 'income' | 'stability' | 'nearHome' | 'family' | 'gaps';
export type Decision = {
  careers: { careerId: number; code?: string | null; name: string; shortName?: string | null; role: string; values: Record<Criterion, { value: number; label: string }>; score: number }[];
  weights: Record<Criterion, number>; criteria: { key: Criterion; label: string }[]; bestId: number | null; familyFilled: boolean;
  family: { preferred: string[]; nearHome?: string | null; influence?: number | null };
};
export type NotificationSettings = {
  notificationEnabled: boolean; notifyRoadmap: boolean; notifyNewJobs: boolean; notifyApplication: boolean; notifyNewCareers: boolean;
  pushEnabled: boolean; emailEnabled: boolean; notifyEmail: string | null; lastEmail: { subject: string; createdAt: string; status: string } | null;
};
export type Digest = { to: string | null; subject: string; greeting: string; intro: string; items: { kind: 'career' | 'job'; id: number; title: string; detail: string }[] };

/** Nghìn đồng → "3,4" (triệu đồng). */
export const million = (thousand: number) => (Math.round(thousand / 100) / 10).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const rangeM = (r: CostRange) => `${million(r.min)} – ${million(r.max)} triệu`;
export const FAMILY_OCCUPATIONS = ['Trồng lúa', 'Rau màu', 'Cây ăn trái', 'Chăn nuôi', 'Thủy sản', 'Buôn bán nhỏ', 'Khác'];
export const FAMILY_SUPPORT = ['Hỗ trợ đủ', 'Một phần', 'Tự lo là chính', 'Không muốn trả lời'];
export const FAMILY_PREFERRED = ['Văn phòng ổn định', 'Kế toán', 'Giáo viên', 'Công chức', 'Gắn với nông nghiệp', 'Để con tự chọn'];
export const FAMILY_NEAR = ['Rất muốn', 'Nếu được', 'Không quan trọng'];

export const STATUS_LABEL: Record<AppStatus, string> = {
  SAVED: 'Đã lưu cơ hội', PREPARING: 'Đã chuẩn bị CV', SUBMITTED: 'Đã nộp hồ sơ', WAITING: 'Chờ phản hồi',
  INTERVIEW: 'Đã phỏng vấn', OFFER: 'Nhận lời mời', REJECTED: 'Chưa phù hợp', WITHDRAWN: 'Đã rút hồ sơ',
};
/** Thứ tự các bước theo dõi hồ sơ trên màn Đơn ứng tuyển. */
export const STATUS_FLOW: AppStatus[] = ['SAVED', 'PREPARING', 'SUBMITTED', 'WAITING', 'INTERVIEW'];
export const STATUS_CHOICES: AppStatus[] = ['SAVED', 'PREPARING', 'SUBMITTED', 'WAITING', 'INTERVIEW', 'OFFER', 'REJECTED'];
export const LEVELS: { value: Level; label: string; hint: string }[] = [
  { value: 'KNOWN', label: 'Thành thạo', hint: 'Đã sử dụng trong dự án / thực tế' },
  { value: 'BASIC', label: 'Căn bản', hint: 'Biết căn bản, đang luyện' },
  { value: 'LEARNING', label: 'Mới học', hint: 'Mới học, ít thực hành' },
];
export const MAJORS = ['Công nghệ thực phẩm', 'Công nghệ thông tin', 'Kế toán', 'Quản trị kinh doanh', 'Nông nghiệp', 'Khác'];
export const PROVINCES = ['Vĩnh Long', 'Cần Thơ', 'Đồng Tháp', 'An Giang', 'Cà Mau', 'TP. Hồ Chí Minh', 'Tây Ninh', 'Hà Nội', 'Khác'];

/** "Nguyễn Ngọc Hân" → "Ngọc Hân" (tên gọi), "NH" (chữ viết tắt). */
export function givenName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return parts.length >= 3 ? parts.slice(-2).join(' ') : parts[parts.length - 1] ?? '';
}
export function initials(fullName: string) {
  return givenName(fullName).split(' ').map(p => p[0]?.toUpperCase() ?? '').join('').slice(0, 2) || 'MN';
}
export const careerLabel = (c?: { shortName?: string | null; name: string } | null) => c?.shortName || c?.name || '';
export const formatDate = (iso: string) => new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** Định dạng học phí: 0 → "Miễn phí", 300000–800000 → "300k–800k đ", 1500000 → "1,5 triệu đ". */
export function feeText(min: number, max = min): string {
  if (!max) return 'Miễn phí';
  const one = (v: number) => (v >= 1_000_000 ? `${(v / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} triệu` : `${Math.round(v / 1000)}k`);
  return min === max || !min ? `${!min ? '0 – ' : ''}${one(max)} đ` : `${one(min)} – ${one(max)} đ`;
}
