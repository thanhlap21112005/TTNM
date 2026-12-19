/**
 * Quy tắc gợi ý nghề và chấm kỹ năng của Mầm Nghề.
 * Điểm là MỨC TƯƠNG THÍCH theo quy tắc, không phải xác suất có việc.
 *   - Sở thích (50%): độ tương đồng cosine giữa xu hướng từ trắc nghiệm và hồ sơ xu hướng của nghề.
 *   - Kỹ năng (30%): kỹ năng đã tự đánh giá; nếu chưa đánh giá thì dùng mức liên quan ngành học.
 *   - Bối cảnh (20%): ưu tiên gần quê, khu vực.
 */
export type TraitVector = Record<string, number>;
export type Level = 'KNOWN' | 'BASIC' | 'LEARNING';

export const DEFAULT_WEIGHTS = { interest: 0.5, skill: 0.3, context: 0.2 };
export const LEVEL_POINTS: Record<Level, number> = { KNOWN: 100, BASIC: 60, LEARNING: 25 };

export const TRAIT_LABELS: Record<string, { short: string; reason: string }> = {
  kiem_tra: { short: 'sự tỉ mỉ', reason: 'Phù hợp sự tỉ mỉ và thích kiểm tra.' },
  sang_tao: { short: 'sự sáng tạo', reason: 'Phù hợp sở thích thử nghiệm, sáng tạo.' },
  to_chuc: { short: 'tổ chức, giao tiếp', reason: 'Phù hợp năng lực tổ chức quy trình.' },
  du_lieu: { short: 'tư duy logic', reason: 'Phù hợp tư duy logic và con số.' },
  cong_nghe: { short: 'công nghệ', reason: 'Phù hợp hứng thú với công nghệ.' },
  nong_nghiep: { short: 'công việc có ích cho quê hương', reason: 'Phù hợp mong muốn gắn bó nông nghiệp.' },
};

export type CareerInput = {
  id: number; name: string; traits: TraitVector; majors: string[]; nearHome: boolean;
  skills: { skillId: number; name: string; weight: number }[];
};
export type StudentInput = {
  traits: TraitVector; major?: string | null; prefersNearHome?: boolean;
  skills: Partial<Record<number, Level>>;
};
export type Recommendation = { careerId: number; name: string; score: number; reasons: string[]; improvements: string[] };

export function traitVector(traits: string[]): TraitVector {
  const v: TraitVector = {};
  for (const t of traits) v[t] = (v[t] ?? 0) + 1;
  return v;
}

export function cosine(a: TraitVector, b: TraitVector): number {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  let dot = 0, na = 0, nb = 0;
  for (const k of keys) { const x = a[k] ?? 0, y = b[k] ?? 0; dot += x * y; na += x * x; nb += y * y; }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

export function topTraits(v: TraitVector, n = 3): string[] {
  return Object.entries(v).filter(([, x]) => x > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
}

export function summarize(v: TraitVector): string {
  const labels = topTraits(v).map(t => TRAIT_LABELS[t]?.short).filter(Boolean);
  if (!labels.length) return 'Hãy hoàn thành trắc nghiệm để hiểu xu hướng của bạn.';
  const text = labels.length > 1 ? `${labels.slice(0, -1).join(', ')} và ${labels[labels.length - 1]}` : labels[0];
  return `Bạn có xu hướng thích ${text}.`;
}

/** Mức đáp ứng kỹ năng (0–100) theo trọng số của nghề; trả null nếu chưa đánh giá kỹ năng nào của nghề. */
export function skillFit(career: Pick<CareerInput, 'skills'>, skills: Partial<Record<number, Level>>): number | null {
  const rated = career.skills.filter(s => skills[s.skillId]);
  if (!rated.length) return null;
  const total = career.skills.reduce((sum, s) => sum + s.weight, 0);
  const got = career.skills.reduce((sum, s) => sum + s.weight * (skills[s.skillId] ? LEVEL_POINTS[skills[s.skillId]!] : 0), 0);
  return Math.round(got / total);
}

export function recommend(careers: CareerInput[], student: StudentInput, limit = 3, w = DEFAULT_WEIGHTS): Recommendation[] {
  return careers.map(c => {
    const interest = cosine(student.traits, c.traits);
    const majorMatch = !!student.major && c.majors.includes(student.major);
    const fit = skillFit(c, student.skills);
    const skill = fit !== null ? fit / 100 : majorMatch ? 0.75 : 0.45;
    const context = c.nearHome ? 1 : student.prefersNearHome ? 0.5 : 0.75;
    const score = Math.round(100 * (interest * w.interest + skill * w.skill + context * w.context));

    const shared = topTraits(c.traits, 6).filter(t => (student.traits[t] ?? 0) > 0);
    const reasons = [TRAIT_LABELS[shared[0] ?? topTraits(c.traits, 1)[0]]?.reason ?? 'Phù hợp câu trả lời của bạn.'];
    if (majorMatch) reasons.push(`Liên quan ngành ${student.major} bạn đang học.`);
    if (c.nearHome) reasons.push('Có cơ hội làm việc gần quê.');
    const improvements = c.skills.filter(s => student.skills[s.skillId] !== 'KNOWN').map(s => `Bổ sung kỹ năng ${s.name}`);
    return { careerId: c.id, name: c.name, score: Math.min(score, 99), reasons, improvements };
  }).sort((a, b) => b.score - a.score).slice(0, limit);
}

export function interestLevel(score: number | undefined): string {
  if (score === undefined) return 'Chưa rõ';
  return score >= 80 ? 'Cao' : score >= 65 ? 'Khá' : 'Vừa';
}
