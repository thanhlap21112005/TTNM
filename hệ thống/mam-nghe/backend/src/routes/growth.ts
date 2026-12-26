import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate } from '../middleware/auth.js';
import type { AuthRequest } from '../types.js';
import { asArray, asObject, latestRecommendations, loadCareers, studentSkills } from '../services/student.js';
import { CRITERIA, CRITERION_LABEL, criterionValues, decisionScore, defaultWeights, missingSkills, readiness, type SkillNeed, type Weights } from '../services/insights.js';
import type { Level } from '../services/recommendation.js';
import { loadArea } from '../services/area.js';
import { costEstimate, coursesFor } from '../services/courses.js';
import { buildDigest, queueDigest } from '../services/digest.js';

const router = Router();
const id = z.coerce.number().int().positive();
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
type CareerRow = Awaited<ReturnType<typeof loadCareers>>[number];
const needsOf = (c: CareerRow): SkillNeed[] => c.skills.map(s => ({ skillId: s.skillId, name: s.skill.name, requiredLevel: s.requiredLevel as Level, weight: s.weight }));
const label = (c: { shortName?: string | null; name: string }) => c.shortName ?? c.name;

/** Nghề sinh viên quan tâm: mục tiêu → đã lưu → gợi ý cao nhất (không trùng). */
async function careersOfInterest(userId: number, limit = 4) {
  const [profile, saved, recs] = await Promise.all([
    prisma.studentProfile.findUnique({ where: { userId } }), prisma.savedCareer.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }), latestRecommendations(userId),
  ]);
  const ids = [profile?.targetCareerId, ...saved.map(s => s.careerId), ...(recs?.items.map(i => i.careerId) ?? [])].filter((x): x is number => !!x);
  return [...new Set(ids)].slice(0, limit);
}

/* ---------- Màn 32: phường/xã và khu vực tìm việc ---------- */
router.get('/wards', async (req, res, next) => {
  try {
    const province = String(req.query.province ?? '').trim();
    res.json({ data: await prisma.ward.findMany({ where: province ? { province } : {}, orderBy: [{ province: 'asc' }, { name: 'asc' }], select: { id: true, name: true, province: true, lat: true, lng: true } }) });
  } catch (e) { next(e); }
});
router.get('/me/area', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const a = await loadArea(req.user!.id);
    const jobs = await prisma.jobPosting.findMany({ where: { OR: [{ verified: true }, { isSample: true }], wardId: { not: null } }, select: { wardId: true } });
    const counts: Record<number, number> = {};
    for (const j of jobs) counts[j.wardId!] = (counts[j.wardId!] ?? 0) + 1;
    res.json({ data: { homeWardId: a.home?.id ?? null, wardIds: a.wards.map(w => w.id), radiusKm: a.radiusKm, province: a.province, jobCounts: counts } });
  } catch (e) { next(e); }
});
router.put('/me/area', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const v = z.object({ wardIds: z.array(id).max(10), radiusKm: z.number().int().min(1).max(200), homeWardId: id.nullable().optional() }).parse(req.body);
    const found = await prisma.ward.count({ where: { id: { in: [...v.wardIds, ...(v.homeWardId ? [v.homeWardId] : [])] } } });
    if (found < new Set([...v.wardIds, ...(v.homeWardId ? [v.homeWardId] : [])]).size) throw fail(400, 'Có phường/xã không tồn tại.');
    const userId = req.user!.id;
    await prisma.userPreference.upsert({ where: { userId }, update: { wardIds: v.wardIds, radiusKm: v.radiusKm }, create: { userId, wardIds: v.wardIds, radiusKm: v.radiusKm } });
    if (v.homeWardId !== undefined) await prisma.studentProfile.upsert({ where: { userId }, update: { homeWardId: v.homeWardId }, create: { userId, homeWardId: v.homeWardId } });
    res.json({ message: 'Đã lưu khu vực tìm việc.' });
  } catch (e) { next(e); }
});

/* ---------- Màn 35: kỹ năng còn thiếu theo từng nghề ---------- */
router.get('/skill-gaps', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const asked = String(req.query.ids ?? '').split(',').map(Number).filter(Boolean);
    const ids = asked.length ? asked.slice(0, 6) : await careersOfInterest(userId);
    const [careers, levels, projects, last] = await Promise.all([
      loadCareers(), studentSkills(userId), prisma.practiceProject.findMany({ where: { careerId: { in: ids } } }),
      prisma.skillAssessment.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } }),
    ]);
    const data = ids.map(cid => careers.find(c => c.id === cid)).filter((c): c is CareerRow => !!c).map(c => {
      const needs = needsOf(c);
      const missing = missingSkills(needs, levels);
      const helpful = projects.filter(p => p.careerId === c.id && asArray<string>(p.skills).some(s => missing.some(m => m.name === s)));
      return {
        careerId: c.id, name: c.name, shortName: c.shortName, code: c.code, readiness: readiness(needs, levels),
        rated: needs.filter(n => levels[n.skillId]).length, total: needs.length,
        missing: missing.map(m => ({ skillId: m.skillId, name: m.name, unrated: m.unrated, focusHint: c.skills.find(s => s.skillId === m.skillId)?.focusHint ?? '', courses: coursesFor(m.name) })),
        cost: costEstimate(missing.map(m => m.name)),
        suggestion: helpful.length ? { type: 'projects', count: helpful.length } : missing.length ? { type: 'resources' } : { type: 'roadmap' },
      };
    });
    res.json({ data, assessedAt: last?.createdAt ?? null });
  } catch (e) { next(e); }
});

/* ---------- Màn 27: dự án thực hành ---------- */
async function currentRoadmap(userId: number, careerId: number) {
  const existing = await prisma.careerRoadmap.findFirst({ where: { userId, careerId }, orderBy: { createdAt: 'desc' } });
  if (existing) return existing;
  const career = await prisma.career.findUniqueOrThrow({ where: { id: careerId } });
  const steps = asArray<{ week: number; title: string; detail: string }>(career.roadmapTemplate);
  const roadmap = await prisma.careerRoadmap.create({ data: { userId, careerId } });
  if (steps.length) await prisma.roadmapStep.createMany({ data: steps.map(s => ({ roadmapId: roadmap.id, week: s.week, title: s.title, detail: s.detail })) });
  return roadmap;
}
router.get('/projects', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const profile = await prisma.studentProfile.findUnique({ where: { userId } });
    const careerId = req.query.careerId ? id.parse(req.query.careerId) : profile?.targetCareerId ?? (await careersOfInterest(userId, 1))[0];
    if (!careerId) return res.json({ data: { career: null, projects: [] } });
    const [career, projects, mine, levels] = await Promise.all([
      (await loadCareers()).find(c => c.id === careerId), prisma.practiceProject.findMany({ where: { careerId }, orderBy: { weeks: 'asc' } }),
      prisma.studentProject.findMany({ where: { userId } }), studentSkills(userId),
    ]);
    if (!career) throw fail(404, 'Không tìm thấy nghề.');
    const missing = missingSkills(needsOf(career), levels).map(m => m.name);
    res.json({ data: {
      career: { id: career.id, name: career.name, shortName: career.shortName }, missing,
      projects: projects.map(p => {
        const sp = mine.find(m => m.projectId === p.id);
        const skills = asArray<string>(p.skills);
        return { ...p, skills, fillsGap: skills.filter(s => missing.includes(s)), status: sp?.status ?? null, evidenceUrl: sp?.evidenceUrl ?? null };
      }).sort((a, b) => b.fillsGap.length - a.fillsGap.length),
    } });
  } catch (e) { next(e); }
});
/** Thêm dự án thành bước trong lộ trình của nghề tương ứng (tuần đang học). */
router.post('/projects/:id/roadmap', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const project = await prisma.practiceProject.findUniqueOrThrow({ where: { id: id.parse(req.params.id) } });
    const roadmap = await currentRoadmap(userId, project.careerId);
    const steps = await prisma.roadmapStep.findMany({ where: { roadmapId: roadmap.id } });
    if (steps.some(s => s.projectId === project.id)) return res.json({ message: 'Dự án đã có trong lộ trình.', data: { roadmapId: roadmap.id } });
    const open = steps.filter(s => !s.completed).map(s => s.week);
    const week = open.length ? Math.min(...open) : Math.max(1, ...steps.map(s => s.week));
    await prisma.roadmapStep.create({ data: { roadmapId: roadmap.id, week, title: `Dự án: ${project.title}`, detail: `${project.weeks} tuần • Sản phẩm: ${project.output}`, projectId: project.id } });
    await prisma.studentProject.upsert({ where: { userId_projectId: { userId, projectId: project.id } }, update: {}, create: { userId, projectId: project.id } });
    res.status(201).json({ message: 'Đã thêm dự án vào lộ trình.', data: { roadmapId: roadmap.id } });
  } catch (e) { next(e); }
});
router.put('/projects/:id', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id; const projectId = id.parse(req.params.id);
    const v = z.object({ status: z.enum(['PLANNED', 'DONE']).optional(), evidenceUrl: z.string().trim().url('Liên kết minh chứng chưa hợp lệ.').max(500).nullable().optional() }).parse(req.body);
    await prisma.practiceProject.findUniqueOrThrow({ where: { id: projectId } });
    const sp = await prisma.studentProject.upsert({ where: { userId_projectId: { userId, projectId } }, update: v, create: { userId, projectId, ...v } });
    if (v.status === 'DONE') await prisma.roadmapStep.updateMany({ where: { projectId, roadmapId: { in: (await prisma.careerRoadmap.findMany({ where: { userId }, select: { id: true } })).map(r => r.id) } }, data: { completed: true } });
    res.json({ data: sp, message: 'Đã lưu minh chứng dự án.' });
  } catch (e) { next(e); }
});

/* ---------- Màn 28: hỏi người đi trước ---------- */
router.get('/mentors', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const profile = await prisma.studentProfile.findUnique({ where: { userId } });
    const careerId = req.query.careerId ? id.parse(req.query.careerId) : profile?.targetCareerId ?? null;
    const [career, mentors, answered, mine] = await Promise.all([
      careerId ? prisma.career.findUnique({ where: { id: careerId }, select: { id: true, name: true, shortName: true } }) : null,
      prisma.mentor.findMany({ where: careerId ? { OR: [{ careerId }, { careerId: null }] } : {}, orderBy: { id: 'asc' } }),
      prisma.mentorQuestion.findMany({ where: { status: 'ANSWERED', ...(careerId ? { careerId } : {}) }, orderBy: [{ helpful: 'desc' }, { id: 'desc' }], take: 6 }),
      prisma.mentorQuestion.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
    ]);
    const name = (mid: number | null) => mentors.find(m => m.id === mid)?.name ?? null;
    const strip = (q: typeof answered[number]) => ({ id: q.id, question: q.question, answer: q.answer, helpful: q.helpful, status: q.status, mentorName: name(q.mentorId), createdAt: q.createdAt, mine: q.userId === userId });
    res.json({ data: { career, mentors: mentors.sort((a, b) => Number(b.careerId === careerId) - Number(a.careerId === careerId)), answered: answered.map(strip), mine: mine.map(strip) } });
  } catch (e) { next(e); }
});
router.post('/mentor-questions', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const v = z.object({ question: z.string().trim().min(10, 'Câu hỏi cần ít nhất 10 ký tự.').max(1000), mentorId: id.nullable().optional(), careerId: id.nullable().optional(), anonymous: z.boolean().default(true) }).parse(req.body);
    if (v.mentorId) await prisma.mentor.findUniqueOrThrow({ where: { id: v.mentorId } });
    const q = await prisma.mentorQuestion.create({ data: { userId: req.user!.id, question: v.question, mentorId: v.mentorId ?? null, careerId: v.careerId ?? null, anonymous: v.anonymous } });
    res.status(201).json({ data: q, message: 'Đã gửi câu hỏi. Bạn sẽ nhận thông báo khi có trả lời.' });
  } catch (e) { next(e); }
});
router.post('/mentor-questions/:id/helpful', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const qid = id.parse(req.params.id);
    const q = await prisma.mentorQuestion.findFirstOrThrow({ where: { id: qid, status: 'ANSWERED' } });
    const done = await prisma.auditLog.findFirst({ where: { actorId: req.user!.id, action: 'helpful', entity: 'MentorQuestion', entityId: String(qid) } });
    if (done) return res.json({ data: { helpful: q.helpful }, message: 'Bạn đã đánh dấu hữu ích.' });
    await prisma.auditLog.create({ data: { actorId: req.user!.id, action: 'helpful', entity: 'MentorQuestion', entityId: String(qid) } });
    const updated = await prisma.mentorQuestion.update({ where: { id: qid }, data: { helpful: { increment: 1 } } });
    res.json({ data: { helpful: updated.helpful }, message: 'Cảm ơn bạn đã đánh giá.' });
  } catch (e) { next(e); }
});

/* ---------- Màn 29: luyện phỏng vấn ---------- */
router.get('/interview', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const profile = await prisma.studentProfile.findUnique({ where: { userId } });
    const careerId = req.query.careerId ? id.parse(req.query.careerId) : profile?.targetCareerId ?? null;
    const [career, questions, practice] = await Promise.all([
      careerId ? prisma.career.findUnique({ where: { id: careerId }, select: { id: true, name: true, shortName: true } }) : null,
      prisma.interviewQuestion.findMany({ where: { OR: [{ careerId: null }, ...(careerId ? [{ careerId }] : [])] }, orderBy: [{ position: 'asc' }, { id: 'asc' }] }),
      prisma.interviewPractice.findMany({ where: { userId } }),
    ]);
    const data = questions.map(q => ({ ...q, practiced: practice.some(p => p.questionId === q.id), note: practice.find(p => p.questionId === q.id)?.note ?? null }));
    res.json({ data: { career, questions: data, practiced: data.filter(q => q.practiced).length, total: data.length } });
  } catch (e) { next(e); }
});
router.put('/interview/:id', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id; const questionId = id.parse(req.params.id);
    const v = z.object({ practiced: z.boolean(), note: z.string().trim().max(2000).optional() }).parse(req.body);
    await prisma.interviewQuestion.findUniqueOrThrow({ where: { id: questionId } });
    if (!v.practiced) { await prisma.interviewPractice.deleteMany({ where: { userId, questionId } }); return res.json({ message: 'Đã bỏ đánh dấu.' }); }
    await prisma.interviewPractice.upsert({ where: { userId_questionId: { userId, questionId } }, update: { note: v.note, practicedAt: new Date() }, create: { userId, questionId, note: v.note } });
    res.json({ message: 'Đã lưu câu trả lời luyện tập.' });
  } catch (e) { next(e); }
});

/* ---------- Màn 38: so sánh nghề theo ưu tiên & mong muốn gia đình ---------- */
const weightsSchema = z.object(Object.fromEntries(CRITERIA.map(k => [k, z.number().int().min(0).max(3)])) as Record<typeof CRITERIA[number], z.ZodNumber>);
router.get('/decision', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const [careers, profile, prefs, levels, recs, area] = await Promise.all([
      loadCareers(), prisma.studentProfile.findUnique({ where: { userId } }), prisma.userPreference.findUnique({ where: { userId } }),
      studentSkills(userId), latestRecommendations(userId), loadArea(userId),
    ]);
    const family = { preferred: asArray<string>(profile?.familyPreferred ?? null), nearHome: profile?.familyNearHome, influence: profile?.familyInfluence };
    // Mặc định: nghề bạn thích (mục tiêu hoặc gợi ý số 1) • nghề gia đình muốn • một gợi ý khác.
    const mineId = profile?.targetCareerId ?? recs?.items[0]?.careerId ?? careers[0]?.id;
    const familyId = careers.filter(c => c.id !== mineId && asArray<string>(c.familyTags).some(t => family.preferred.includes(t)))
      .sort((a, b) => (asArray<string>(b.familyTags).filter(t => family.preferred.includes(t)).length - asArray<string>(a.familyTags).filter(t => family.preferred.includes(t)).length))[0]?.id;
    const otherId = recs?.items.map(i => i.careerId).find(x => x !== mineId && x !== familyId) ?? careers.find(c => c.id !== mineId && c.id !== familyId)?.id;
    const asked = String(req.query.ids ?? '').split(',').map(Number).filter(Boolean);
    const ids = (asked.length ? asked : [mineId, familyId, otherId]).filter((x): x is number => !!x).slice(0, 3);
    const province = area.province;
    const jobs = await prisma.jobPosting.findMany({ where: { OR: [{ verified: true }, { isSample: true }] }, select: { careerId: true, province: true, remote: true } });
    const weights: Weights = { ...defaultWeights(family), ...asObject<Partial<Weights>>(prefs?.decisionWeights ?? null, {}) };
    const data = ids.map(cid => careers.find(c => c.id === cid)).filter((c): c is CareerRow => !!c).map(c => {
      const needs = needsOf(c);
      const values = criterionValues({
        recScore: recs?.items.find(i => i.careerId === c.id)?.score ?? null, readiness: readiness(needs, levels),
        majorMatch: !!profile?.major && asArray<string>(c.majors).includes(profile.major), salaryMin: c.salaryMin, salaryMax: c.salaryMax, stability: c.stability,
        nearHome: c.nearHome, remote: jobs.some(j => j.careerId === c.id && j.remote), localJobs: jobs.filter(j => j.careerId === c.id && !!province && j.province === province).length,
        familyTags: asArray<string>(c.familyTags), missing: missingSkills(needs, levels).length,
      }, family);
      const role = c.id === mineId ? 'Bạn thích' : c.id === familyId ? 'Gia đình muốn' : 'Gợi ý thêm';
      return { careerId: c.id, code: c.code, name: c.name, shortName: c.shortName, role, values, score: decisionScore(values, weights) };
    });
    const best = [...data].sort((a, b) => b.score - a.score)[0];
    res.json({ data: { careers: data, weights, criteria: CRITERIA.map(k => ({ key: k, label: CRITERION_LABEL[k] })), family, bestId: best?.careerId ?? null, familyFilled: family.preferred.length > 0 } });
  } catch (e) { next(e); }
});
router.put('/me/decision-weights', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const weights = weightsSchema.parse(req.body.weights);
    await prisma.userPreference.upsert({ where: { userId: req.user!.id }, update: { decisionWeights: weights }, create: { userId: req.user!.id, decisionWeights: weights } });
    res.json({ message: 'Đã lưu mức ưu tiên.' });
  } catch (e) { next(e); }
});

/* ---------- Màn 24 & 36: cài đặt thông báo, email ---------- */
const settingsSchema = z.object({
  notificationEnabled: z.boolean(), notifyRoadmap: z.boolean(), notifyNewJobs: z.boolean(), notifyApplication: z.boolean(), notifyNewCareers: z.boolean(),
  pushEnabled: z.boolean(), emailEnabled: z.boolean(), notifyEmail: z.string().trim().email('Email chưa đúng định dạng.').max(200).nullable(),
}).partial().refine(v => !v.emailEnabled || !!v.notifyEmail, { message: 'Hãy nhập email để bật kênh email.' });
router.get('/me/notification-settings', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const p = await prisma.userPreference.upsert({ where: { userId: req.user!.id }, update: {}, create: { userId: req.user!.id } });
    const lastEmail = await prisma.emailMessage.findFirst({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' }, select: { subject: true, createdAt: true, status: true } });
    res.json({ data: { ...p, lastEmail } });
  } catch (e) { next(e); }
});
router.put('/me/notification-settings', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const v = settingsSchema.parse(req.body);
    const current = await prisma.userPreference.findUnique({ where: { userId: req.user!.id } });
    if (v.emailEnabled && v.notifyEmail === undefined && !current?.notifyEmail) throw fail(400, 'Hãy nhập email để bật kênh email.');
    await prisma.userPreference.upsert({ where: { userId: req.user!.id }, update: v, create: { userId: req.user!.id, ...v } });
    res.json({ message: 'Đã lưu cài đặt thông báo.' });
  } catch (e) { next(e); }
});
router.get('/me/email-digest', authenticate, async (req: AuthRequest, res, next) => {
  try { res.json({ data: await buildDigest(req.user!.id) }); } catch (e) { next(e); }
});
router.post('/me/email-digest', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const r = await queueDigest(req.user!.id, { force: true });
    res.status(201).json({ data: r, message: `Đã đưa email vào hàng đợi (${r.file}).` });
  } catch (e) { next(e); }
});
router.get('/me/notifications', authenticate, async (req: AuthRequest, res, next) => {
  try { res.json({ data: await prisma.notification.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' }, take: 20 }) }); } catch (e) { next(e); }
});

/* ---------- Màn 30: nghề đã lưu ---------- */
router.get('/me/saved-careers', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const [saved, profile, roadmaps] = await Promise.all([
      prisma.savedCareer.findMany({ where: { userId }, include: { career: { select: { id: true, name: true, shortName: true, code: true, subtitle: true } } }, orderBy: { createdAt: 'desc' } }),
      prisma.studentProfile.findUnique({ where: { userId } }), prisma.careerRoadmap.findMany({ where: { userId } }),
    ]);
    const steps = await prisma.roadmapStep.findMany({ where: { roadmapId: { in: roadmaps.map(r => r.id) } } });
    res.json({ data: saved.map(s => {
      const rm = roadmaps.filter(r => r.careerId === s.careerId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
      const st = rm ? steps.filter(x => x.roadmapId === rm.id) : [];
      return { ...s.career, label: label(s.career), savedAt: s.createdAt, isTarget: profile?.targetCareerId === s.careerId, progress: st.length ? Math.round(st.filter(x => x.completed).length / st.length * 100) : null };
    }) });
  } catch (e) { next(e); }
});
export default router;
