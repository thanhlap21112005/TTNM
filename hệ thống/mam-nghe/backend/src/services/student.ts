import type { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { recommend, skillFit, summarize, traitVector, type CareerInput, type Level, type TraitVector } from './recommendation.js';

const careerInclude = { category: true, skills: { include: { skill: true }, orderBy: { skillId: 'asc' } } } satisfies Prisma.CareerInclude;
type CareerRow = Prisma.CareerGetPayload<{ include: typeof careerInclude }>;

export const asArray = <T>(v: Prisma.JsonValue | null | undefined): T[] => (Array.isArray(v) ? (v as T[]) : []);
export const asObject = <T>(v: Prisma.JsonValue | null | undefined, fallback: T): T => (v && typeof v === 'object' && !Array.isArray(v) ? (v as T) : fallback);

export function toInput(c: CareerRow): CareerInput {
  return {
    id: c.id, name: c.name, nearHome: c.nearHome, majors: asArray<string>(c.majors),
    traits: asObject<TraitVector>(c.traits, { [c.category.name]: 1 }),
    skills: c.skills.map(s => ({ skillId: s.skillId, name: s.skill.name, weight: s.weight })),
  };
}

export const loadCareers = () => prisma.career.findMany({ include: careerInclude, orderBy: { id: 'asc' } });

export async function studentSkills(userId: number): Promise<Record<number, Level>> {
  const rows = await prisma.studentSkill.findMany({ where: { userId } });
  return Object.fromEntries(rows.map(r => [r.skillId, r.level as Level]));
}

export async function latestCompletedAttempt(userId: number) {
  return prisma.assessmentAttempt.findFirst({ where: { userId, status: 'COMPLETED' }, orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }] });
}

export async function attemptTraits(attemptId: number): Promise<TraitVector> {
  const answers = await prisma.assessmentAnswer.findMany({ where: { attemptId } });
  const options = await prisma.assessmentOption.findMany({ where: { id: { in: answers.map(a => a.optionId) } } });
  return traitVector(options.map(o => o.trait));
}

/** Tính và lưu 3 gợi ý cho một lần trắc nghiệm đã hoàn tất. */
export async function computeRecommendations(userId: number, attemptId: number) {
  const [careers, profile, prefs, skills, traits] = await Promise.all([
    loadCareers(), prisma.studentProfile.findUnique({ where: { userId } }), prisma.userPreference.findUnique({ where: { userId } }),
    studentSkills(userId), attemptTraits(attemptId),
  ]);
  const data = recommend(careers.map(toInput), { traits, major: profile?.major, prefersNearHome: prefs?.nearHome, skills });
  await prisma.recommendationResult.deleteMany({ where: { attemptId } });
  for (const item of data) {
    await prisma.recommendationResult.create({ data: { attemptId, careerId: item.careerId, score: item.score, reasons: item.reasons, improvements: item.improvements } });
  }
  return data;
}

export async function latestRecommendations(userId: number) {
  const attempt = await latestCompletedAttempt(userId);
  if (!attempt) return null;
  const [results, traits, careers] = await Promise.all([
    prisma.recommendationResult.findMany({ where: { attemptId: attempt.id }, orderBy: { score: 'desc' } }),
    attemptTraits(attempt.id), loadCareers(),
  ]);
  return {
    attemptId: attempt.id, completedAt: attempt.updatedAt, summary: summarize(traits),
    items: results.map(r => ({ careerId: r.careerId, score: r.score, reasons: asArray<string>(r.reasons), improvements: asArray<string>(r.improvements), career: careers.find(c => c.id === r.careerId) })),
  };
}

/** Độ phù hợp ước tính với một nghề: kết hợp điểm gợi ý và mức đáp ứng kỹ năng nếu có. */
export async function matchScores(userId: number): Promise<Record<number, number>> {
  const [careers, skills, recs, profile] = await Promise.all([loadCareers(), studentSkills(userId), latestRecommendations(userId), prisma.studentProfile.findUnique({ where: { userId } })]);
  const out: Record<number, number> = {};
  for (const c of careers) {
    const input = toInput(c);
    const fit = skillFit(input, skills);
    const rec = recs?.items.find(i => i.careerId === c.id)?.score;
    const base = input.majors.includes(profile?.major ?? '') ? 70 : 55;
    const parts = [rec, fit].filter((x): x is number => typeof x === 'number');
    out[c.id] = parts.length ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : base;
  }
  return out;
}
