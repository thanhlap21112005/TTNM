/**
 * Các quy tắc tính toán cho luồng 38 màn hình (hàm thuần, không truy cập cơ sở dữ liệu).
 * Mọi con số là ƯỚC TÍNH THAM KHẢO, giao diện luôn ghi rõ nguồn và chữ "ước tính".
 */
import { LEVEL_POINTS, type Level } from './recommendation.js';

/* ---------- Khoảng cách & chi phí (màn 14, 31, 32, 33) ---------- */
export type Point = { lat: number; lng: number };

/** Khoảng cách đường chim bay (km) theo công thức haversine, làm tròn 1 chữ số. */
export function distanceKm(a: Point, b: Point): number {
  const R = 6371, rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 10) / 10;
}

export type WardCost = {
  rentMin: number; rentMax: number; foodMin: number; foodMax: number;
  transportMin: number; transportMax: number; utilityMin: number; utilityMax: number;
};
/** Chi tiết chi phí sinh hoạt (nghìn đồng/tháng) khi thuê trọ gần nơi làm. */
export function livingCost(w: WardCost) {
  const items = [
    { key: 'rent', label: 'Phòng trọ (ở ghép 2 người)', min: w.rentMin, max: w.rentMax },
    { key: 'food', label: 'Ăn uống', min: w.foodMin, max: w.foodMax },
    { key: 'transport', label: 'Đi lại trong khu vực', min: w.transportMin, max: w.transportMax },
    { key: 'utility', label: 'Điện, nước, Internet', min: w.utilityMin, max: w.utilityMax },
  ];
  return { items, min: items.reduce((s, i) => s + i.min, 0), max: items.reduce((s, i) => s + i.max, 0) };
}

/** Giả định đi về hằng ngày bằng xe máy: 22 ngày/tháng, ~700 đ/km (xăng + hao mòn), ăn trưa 25–35 nghìn, tốc độ trung bình 35 km/h. */
export const COMMUTE = { days: 22, perKm: 0.7, lunchMin: 25, lunchMax: 35, speedKmh: 35, maxKm: 35 } as const;
export function commuteCost(km: number) {
  const fuel = km * 2 * COMMUTE.days * COMMUTE.perKm;
  return {
    km, minutesOneWay: Math.round((km / COMMUTE.speedKmh) * 60),
    min: Math.round(fuel + COMMUTE.days * COMMUTE.lunchMin), max: Math.round(fuel * 1.15 + COMMUTE.days * COMMUTE.lunchMax),
    feasible: km <= COMMUTE.maxKm,
  };
}
/** Hiển thị nghìn đồng → "3,4" (triệu). */
export const toMillion = (thousand: number) => (Math.round(thousand / 100) / 10).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/* ---------- Kỹ năng (màn 12, 15, 35) ---------- */
export type SkillNeed = { skillId: number; name: string; requiredLevel: Level; weight?: number };
const RANK: Record<Level, number> = { LEARNING: 1, BASIC: 2, KNOWN: 3 };

/** Kỹ năng chưa đạt mức yêu cầu (chưa đánh giá cũng tính là còn thiếu). */
export function missingSkills(needs: SkillNeed[], levels: Partial<Record<number, Level>>) {
  return needs.filter(n => { const lv = levels[n.skillId]; return !lv || RANK[lv] < RANK[n.requiredLevel]; })
    .map(n => ({ ...n, level: levels[n.skillId] ?? null, unrated: !levels[n.skillId] }));
}
/** Mức đáp ứng (0–100) theo trọng số; null nếu chưa đánh giá kỹ năng nào. */
export function readiness(needs: SkillNeed[], levels: Partial<Record<number, Level>>): number | null {
  if (!needs.some(n => levels[n.skillId])) return null;
  const total = needs.reduce((s, n) => s + (n.weight ?? 1), 0);
  const got = needs.reduce((s, n) => s + (n.weight ?? 1) * (levels[n.skillId] ? LEVEL_POINTS[levels[n.skillId]!] : 0), 0);
  return total ? Math.round(got / total) : null;
}
/** Đối chiếu kỹ năng với một tin tuyển dụng: số yêu cầu đáp ứng và kỹ năng còn thiếu. */
export function jobSkillMatch(needs: SkillNeed[], levels: Partial<Record<number, Level>>) {
  const missing = missingSkills(needs, levels);
  return { total: needs.length, met: needs.length - missing.length, missing };
}

/* ---------- So sánh nghề theo ưu tiên & mong muốn gia đình (màn 38) ---------- */
export const CRITERIA = ['interest', 'ability', 'income', 'stability', 'nearHome', 'family', 'gaps'] as const;
export type Criterion = typeof CRITERIA[number];
export type Weights = Record<Criterion, number>;
export const CRITERION_LABEL: Record<Criterion, string> = {
  interest: 'Hợp sở thích', ability: 'Hợp năng lực', income: 'Thu nhập', stability: 'Ổn định',
  nearHome: 'Gần nhà', family: 'Gia đình đồng ý', gaps: 'Kỹ năng còn thiếu',
};
export const STABILITY_POINTS: Record<string, number> = { 'Rất cao': 100, Cao: 80, Khá: 60, Vừa: 40 };

export type FamilyInfo = { preferred: string[]; nearHome?: string | null; influence?: number | null };
export type DecisionInput = {
  recScore?: number | null; readiness?: number | null; majorMatch: boolean;
  salaryMin?: number | null; salaryMax?: number | null; stability?: string | null;
  nearHome: boolean; remote: boolean; localJobs: number; familyTags: string[]; missing: number;
};

export function defaultWeights(family?: FamilyInfo | null): Weights {
  const inf = family?.influence ?? 50;
  return { interest: 3, ability: 3, income: 2, stability: 2, nearHome: 2, family: inf >= 60 ? 3 : inf >= 30 ? 2 : 1, gaps: 1 };
}

/** Điểm 0–100 và nhãn hiển thị cho từng tiêu chí. */
export function criterionValues(c: DecisionInput, family?: FamilyInfo | null): Record<Criterion, { value: number; label: string }> {
  const lvl = (v: number) => (v >= 80 ? 'Cao' : v >= 60 ? 'Khá' : v >= 40 ? 'Vừa' : 'Thấp');
  const interest = c.recScore ?? 50;
  const ability = c.readiness ?? (c.majorMatch ? 60 : 40);
  const mid = c.salaryMin && c.salaryMax ? (c.salaryMin + c.salaryMax) / 2 : null;
  const income = mid === null ? 50 : Math.max(0, Math.min(100, Math.round(((mid - 5) / 10) * 100)));
  const stability = STABILITY_POINTS[c.stability ?? ''] ?? 50;
  const near = c.nearHome ? (c.localJobs > 0 ? 100 : 75) : c.remote ? 65 : c.localJobs > 0 ? 55 : 35;
  const prefers = (family?.preferred ?? []).filter(p => p !== 'Để con tự chọn');
  let fam = 60; let famLabel = 'Chưa rõ';
  if (prefers.length && c.familyTags.some(t => prefers.includes(t))) { fam = 100; famLabel = 'Rất cao'; }
  else if ((family?.preferred ?? []).includes('Để con tự chọn')) { fam = 80; famLabel = 'Ủng hộ'; }
  else if (prefers.length) {
    fam = family?.nearHome === 'Rất muốn' && c.nearHome ? 65 : 40; famLabel = fam >= 60 ? 'Khá' : 'Thấp';
  }
  const gaps = Math.max(0, 100 - c.missing * 25);
  return {
    interest: { value: interest, label: c.recScore == null ? 'Chưa làm TN' : lvl(interest) },
    ability: { value: ability, label: c.readiness == null ? (c.majorMatch ? 'Hợp ngành' : 'Chưa ĐG') : `${c.readiness}%` },
    income: { value: income, label: mid === null ? '—' : `${c.salaryMin}–${c.salaryMax} tr` },
    stability: { value: stability, label: c.stability ?? '—' },
    nearHome: { value: near, label: c.nearHome ? 'Có' : c.remote ? 'Từ xa' : c.localJobs > 0 ? 'Có tin' : 'Ít' },
    family: { value: fam, label: famLabel },
    gaps: { value: gaps, label: String(c.missing) },
  };
}

/** Điểm phù hợp tổng = trung bình có trọng số (trọng số 0 = bỏ qua tiêu chí). */
export function decisionScore(values: Record<Criterion, { value: number }>, w: Weights): number {
  const total = CRITERIA.reduce((s, k) => s + w[k], 0);
  if (!total) return 0;
  return Math.round(CRITERIA.reduce((s, k) => s + w[k] * values[k].value, 0) / total);
}

/* ---------- Góp ý CV (màn 16) ---------- */
export type ResumeLike = { contact: Record<string, string>; summary?: string | null; education?: string | null; skills: string[]; projects: { title: string; url?: string }[] };
export function resumeFeedback(r: ResumeLike, targetSkills: string[] = []) {
  const tips: { key: string; text: string; link?: 'projects' }[] = [];
  const summary = (r.summary ?? '').trim();
  if (summary.length < 40 || !/(tháng|tuần|năm|\d)/i.test(summary)) tips.push({ key: 'summary', text: 'Mục tiêu nên nêu rõ vị trí và thời gian thực tập (VD: 3 tháng, từ 01/2027).' });
  if (!r.projects.length) tips.push({ key: 'project', text: 'Thêm ít nhất 1 dự án hoặc hoạt động để chứng minh năng lực.', link: 'projects' });
  else if (!r.projects.some(p => p.url)) tips.push({ key: 'evidence', text: 'Thêm liên kết minh chứng (Drive, GitHub…) cho dự án.', link: 'projects' });
  const lower = r.skills.map(s => s.toLowerCase());
  const absent = targetSkills.filter(s => !lower.some(x => x.includes(s.toLowerCase())));
  if (absent.length) tips.push({ key: 'skills', text: `Bổ sung kỹ năng nghề mục tiêu cần: ${absent.slice(0, 3).join(', ')}.` });
  if (!r.contact.email || !/\S+@\S+\.\S+/.test(r.contact.email)) tips.push({ key: 'contact', text: 'Thêm email liên hệ để nhà tuyển dụng phản hồi.' });
  return tips;
}

/* ---------- Email thông báo nghề/cơ hội mới (màn 24, 36) ---------- */
export type DigestItem = { kind: 'career' | 'job'; id: number; title: string; detail: string };
export function composeDigest(name: string, area: string, major: string | null | undefined, items: DigestItem[]) {
  const careers = items.filter(i => i.kind === 'career').length;
  const jobs = items.filter(i => i.kind === 'job').length;
  const parts = [careers ? `${careers} nghề mới` : '', jobs ? `${jobs} cơ hội mới` : ''].filter(Boolean).join(' và ');
  return {
    subject: items.length ? `${items.length} nghề & cơ hội mới phù hợp với bạn` : 'Chưa có nghề hoặc cơ hội mới tuần này',
    greeting: `Chào ${name},`,
    intro: items.length
      ? `Tuần này có ${parts} ${area ? `quanh ${area} ` : ''}phù hợp${major ? ` với ngành ${major}` : ''}:`
      : 'Hiện chưa có nghề hoặc cơ hội mới khớp với ngành và khu vực của bạn. Chúng tôi sẽ báo khi có.',
    items,
  };
}
