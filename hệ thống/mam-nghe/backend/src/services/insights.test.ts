import { describe, expect, it } from 'vitest';
import { commuteCost, composeDigest, criterionValues, decisionScore, defaultWeights, distanceKm, jobSkillMatch, livingCost, missingSkills, readiness, resumeFeedback, toMillion, type SkillNeed } from './insights.js';

const needs: SkillNeed[] = [
  { skillId: 1, name: 'Tỉ mỉ', requiredLevel: 'KNOWN', weight: 2 },
  { skillId: 2, name: 'Excel', requiredLevel: 'BASIC', weight: 1 },
  { skillId: 3, name: 'An toàn thực phẩm', requiredLevel: 'BASIC', weight: 1 },
];

describe('khoảng cách và chi phí sinh hoạt', () => {
  it('tính khoảng cách giữa hai phường ở Vĩnh Long (vài km) và Vĩnh Long – Cần Thơ (~30 km)', () => {
    const longChau = { lat: 10.2537, lng: 105.9722 }, phuocHau = { lat: 10.229, lng: 105.993 }, ninhKieu = { lat: 10.034, lng: 105.788 };
    expect(distanceKm(longChau, phuocHau)).toBeGreaterThan(2);
    expect(distanceKm(longChau, phuocHau)).toBeLessThan(5);
    expect(distanceKm(longChau, ninhKieu)).toBeGreaterThan(25);
    expect(distanceKm(longChau, longChau)).toBe(0);
  });
  it('cộng 4 khoản chi phí thành khoảng tổng (nghìn đồng/tháng)', () => {
    const c = livingCost({ rentMin: 1000, rentMax: 1500, foodMin: 1800, foodMax: 2200, transportMin: 300, transportMax: 400, utilityMin: 300, utilityMax: 400 });
    expect(c.items).toHaveLength(4);
    expect([c.min, c.max]).toEqual([3400, 4500]);
    expect(toMillion(c.min)).toBe('3,4');
  });
  it('ước tính chi phí đi về hằng ngày tăng theo quãng đường và đánh dấu khi quá xa', () => {
    const near = commuteCost(10), far = commuteCost(60);
    expect(near.min).toBeLessThan(far.min);
    expect(near.feasible).toBe(true);
    expect(far.feasible).toBe(false);
    expect(commuteCost(25).min).toBeGreaterThan(1000);
    expect(commuteCost(25).max).toBeLessThan(2000);
  });
});

describe('kỹ năng còn thiếu', () => {
  it('kỹ năng chưa đạt mức yêu cầu hoặc chưa đánh giá đều tính là còn thiếu', () => {
    const missing = missingSkills(needs, { 1: 'BASIC', 2: 'KNOWN' });
    expect(missing.map(m => m.name)).toEqual(['Tỉ mỉ', 'An toàn thực phẩm']);
    expect(missing[1].unrated).toBe(true);
  });
  it('mức đáp ứng theo trọng số, null khi chưa đánh giá', () => {
    expect(readiness(needs, {})).toBeNull();
    expect(readiness(needs, { 1: 'KNOWN', 2: 'BASIC', 3: 'LEARNING' })).toBe(Math.round((2 * 100 + 60 + 25) / 4));
  });
  it('đối chiếu với tin tuyển dụng trả về số yêu cầu đã đáp ứng', () => {
    const m = jobSkillMatch(needs, { 1: 'KNOWN', 2: 'BASIC' });
    expect([m.met, m.total]).toEqual([2, 3]);
  });
});

describe('so sánh nghề theo ưu tiên và mong muốn gia đình', () => {
  const base = { recScore: 90, readiness: 68, majorMatch: true, salaryMin: 7, salaryMax: 10, stability: 'Cao', nearHome: true, remote: false, localJobs: 2, familyTags: ['Gắn với nông nghiệp'], missing: 2 };
  it('nghề trùng mong muốn gia đình được "Rất cao" ở tiêu chí gia đình đồng ý', () => {
    const v = criterionValues({ ...base, familyTags: ['Kế toán'] }, { preferred: ['Kế toán'] });
    expect(v.family.label).toBe('Rất cao');
    expect(criterionValues(base, { preferred: ['Kế toán'] }).family.value).toBeLessThan(v.family.value);
  });
  it('gia đình để con tự chọn thì không trừ điểm', () => {
    expect(criterionValues(base, { preferred: ['Để con tự chọn'] }).family.value).toBe(80);
  });
  it('trọng số 0 bỏ qua tiêu chí; ảnh hưởng gia đình lớn thì tiêu chí gia đình nặng hơn', () => {
    const v = criterionValues(base, null);
    const w = defaultWeights({ preferred: [], influence: 80 });
    expect(w.family).toBe(3);
    const onlyInterest = { interest: 1, ability: 0, income: 0, stability: 0, nearHome: 0, family: 0, gaps: 0 };
    expect(decisionScore(v, onlyInterest)).toBe(90);
    expect(decisionScore(v, { ...onlyInterest, interest: 0 })).toBe(0);
  });
});

describe('góp ý CV và email thông báo', () => {
  it('gợi ý thêm thời gian thực tập, dự án và kỹ năng nghề mục tiêu', () => {
    const tips = resumeFeedback({ contact: { email: 'a@b.vn' }, summary: 'Tìm cơ hội thực tập', skills: ['Excel'], projects: [] }, ['Excel', 'An toàn thực phẩm']);
    expect(tips.map(t => t.key)).toEqual(['summary', 'project', 'skills']);
    expect(resumeFeedback({ contact: { email: 'a@b.vn' }, summary: 'Thực tập QC 3 tháng từ 01/2027 tại Vĩnh Long, học quy trình kiểm nghiệm', skills: ['Excel'], projects: [{ title: 'Đo pH', url: 'https://x.vn' }] }, ['Excel'])).toEqual([]);
  });
  it('soạn tiêu đề và lời dẫn email theo số nghề / cơ hội mới', () => {
    const d = composeDigest('Ngọc Hân', 'Phường Long Châu', 'Công nghệ thực phẩm', [{ kind: 'career', id: 1, title: 'QC', detail: '' }, { kind: 'job', id: 2, title: 'Thực tập QC', detail: '' }]);
    expect(d.subject).toBe('2 nghề & cơ hội mới phù hợp với bạn');
    expect(d.intro).toContain('1 nghề mới và 1 cơ hội mới quanh Phường Long Châu');
    expect(composeDigest('Hân', '', null, []).items).toHaveLength(0);
  });
});
