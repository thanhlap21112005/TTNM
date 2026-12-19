import { describe, expect, it } from 'vitest';
import { cosine, recommend, skillFit, summarize, traitVector, type CareerInput } from './recommendation.js';

const careers: CareerInput[] = [
  { id: 1, name: 'QC', traits: { kiem_tra: 3, du_lieu: 1 }, majors: ['Công nghệ thực phẩm'], nearHome: true, skills: [{ skillId: 1, name: 'Tỉ mỉ', weight: 2 }, { skillId: 2, name: 'Excel', weight: 1 }] },
  { id: 2, name: 'Web', traits: { cong_nghe: 3, du_lieu: 1 }, majors: ['Công nghệ thông tin'], nearHome: false, skills: [{ skillId: 3, name: 'JavaScript', weight: 1 }] },
  { id: 3, name: 'R&D', traits: { sang_tao: 3 }, majors: ['Công nghệ thực phẩm'], nearHome: false, skills: [] },
];

describe('quy tắc gợi ý nghề', () => {
  it('xếp nghề có xu hướng trùng khớp lên đầu và giải thích lý do', () => {
    const traits = traitVector(['kiem_tra', 'kiem_tra', 'kiem_tra', 'du_lieu']);
    const r = recommend(careers, { traits, major: 'Công nghệ thực phẩm', skills: {} });
    expect(r[0].careerId).toBe(1);
    expect(r[0].score).toBeGreaterThan(r[1].score);
    expect(r[0].reasons[0]).toContain('tỉ mỉ');
    expect(r).toHaveLength(3);
  });
  it('tính mức đáp ứng kỹ năng theo trọng số', () => {
    expect(skillFit(careers[0], {})).toBeNull();
    expect(skillFit(careers[0], { 1: 'KNOWN', 2: 'LEARNING' })).toBe(Math.round((2 * 100 + 25) / 3));
  });
  it('cosine và câu tóm tắt xu hướng', () => {
    expect(cosine({ a: 1 }, { a: 2 })).toBeCloseTo(1);
    expect(summarize({ kiem_tra: 3, du_lieu: 2 })).toBe('Bạn có xu hướng thích sự tỉ mỉ và tư duy logic.');
  });
});
