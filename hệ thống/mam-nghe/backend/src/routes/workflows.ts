import { Router } from 'express';
import { ApplicationStatus, Prisma, Proficiency } from '@prisma/client';
import { resumeFeedback } from '../services/insights.js';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, permit } from '../middleware/auth.js';
import type { AuthRequest } from '../types.js';
import { LEVEL_POINTS, skillFit, type Level } from '../services/recommendation.js';
import { costEstimate, coursesFor } from '../services/courses.js';
import { asArray, computeRecommendations, latestCompletedAttempt, latestRecommendations, loadCareers, studentSkills, toInput } from '../services/student.js';

const router = Router();
const id = z.coerce.number().int().positive();
const answerSchema = z.object({ questionId: id, optionId: id });
const resumeSchema = z.object({
  contact: z.record(z.string(), z.string()).default({}),
  summary: z.string().max(2000).optional(),
  education: z.string().max(2000).optional(),
  skills: z.array(z.string().max(200)).default([]),
  projects: z.array(z.object({ title: z.string().min(1).max(300), description: z.string().max(1000).optional(), url: z.string().url().optional() })).default([]),
  reviewed: z.boolean().default(false),
  draft: z.boolean().default(true),
});

/* ---------- Tổng quan hành trình (Trang chủ) ---------- */
router.get('/me/overview', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const [user, attempt, draft, roadmap, resume, applications, skillAssessment, savedCareers, savedJobs, resumeVersions, unread] = await Promise.all([
      prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { fullName: true, phone: true, role: { select: { name: true } }, profile: true, preferences: true } }),
      latestCompletedAttempt(userId),
      prisma.assessmentAttempt.findFirst({ where: { userId, status: 'DRAFT' }, orderBy: { id: 'desc' } }),
      prisma.careerRoadmap.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } }),
      prisma.resume.findFirst({ where: { userId }, orderBy: { updatedAt: 'desc' } }),
      prisma.application.count({ where: { userId } }),
      prisma.skillAssessment.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } }),
      prisma.savedCareer.count({ where: { userId } }),
      prisma.savedJob.count({ where: { userId } }),
      prisma.resume.count({ where: { userId, draft: false } }),
      prisma.notification.count({ where: { userId, readAt: null } }),
    ]);
    const homeWard = user.profile?.homeWardId ? await prisma.ward.findUnique({ where: { id: user.profile.homeWardId }, select: { id: true, name: true, province: true } }) : null;
    const targetId = user.profile?.targetCareerId;
    const target = targetId ? await prisma.career.findUnique({ where: { id: targetId }, include: { category: true } }) : null;
    const steps = roadmap ? await prisma.roadmapStep.findMany({ where: { roadmapId: roadmap.id } }) : [];
    const draftAnswers = draft ? await prisma.assessmentAnswer.count({ where: { attemptId: draft.id } }) : 0;
    const journey = [
      { key: 'assessment', label: 'Làm trắc nghiệm', done: !!attempt },
      { key: 'target', label: 'Chọn nghề mục tiêu', done: !!target },
      { key: 'skills', label: 'Đánh giá kỹ năng', done: !!skillAssessment && skillAssessment.careerId === target?.id },
      { key: 'roadmap', label: 'Lập lộ trình học', done: !!roadmap && roadmap.careerId === target?.id },
      { key: 'apply', label: 'Chuẩn bị ứng tuyển', done: !!resume && applications > 0 },
    ];
    res.json({ data: {
      user: { fullName: user.fullName, phone: user.phone, role: user.role.name }, profile: user.profile, preferences: user.preferences,
      target, assessmentDone: !!attempt, draftAnswers, skillScore: skillAssessment?.careerId === target?.id ? skillAssessment?.score ?? null : null,
      roadmapProgress: steps.length ? Math.round(steps.filter(s => s.completed).length / steps.length * 100) : null,
      hasResume: !!resume, applications, journey,
      saved: { careers: savedCareers, jobs: savedJobs }, resumeVersions, unread, homeWard,
      familyFilled: asArray<string>(user.profile?.familyPreferred ?? null).length > 0 || !!user.profile?.familySupport,
    } });
  } catch (error) { next(error); }
});

/* ---------- F02: Trắc nghiệm ---------- */
router.get('/assessments/active', async (_req, res, next) => {
  try {
    const assessment = await prisma.assessment.findFirst({ where: { active: true }, orderBy: { id: 'desc' } });
    if (!assessment) return res.status(404).json({ message: 'Chưa có bộ trắc nghiệm đang hoạt động.' });
    const questions = await prisma.assessmentQuestion.findMany({ where: { assessmentId: assessment.id }, orderBy: { position: 'asc' } });
    const options = await prisma.assessmentOption.findMany({ where: { questionId: { in: questions.map(q => q.id) } }, orderBy: { id: 'asc' } });
    res.json({ data: { ...assessment, questions: questions.map(q => ({ ...q, options: options.filter(o => o.questionId === q.id).map(o => ({ id: o.id, content: o.content, description: o.description })) })) } });
  } catch (error) { next(error); }
});
/** Tạo lượt làm mới hoặc tiếp tục bản nháp đang dở (kèm câu đã trả lời). */
router.post('/assessments/:assessmentId/attempts', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const assessmentId = id.parse(req.params.assessmentId);
    const fresh = req.query.fresh === '1';
    await prisma.assessment.findUniqueOrThrow({ where: { id: assessmentId } });
    let attempt = fresh ? null : await prisma.assessmentAttempt.findFirst({ where: { userId: req.user!.id, assessmentId, status: 'DRAFT' }, orderBy: { id: 'desc' } });
    if (!attempt) attempt = await prisma.assessmentAttempt.create({ data: { userId: req.user!.id, assessmentId } });
    const answers = await prisma.assessmentAnswer.findMany({ where: { attemptId: attempt.id } });
    res.status(201).json({ data: { ...attempt, answers: answers.map(a => ({ questionId: a.questionId, optionId: a.optionId })) } });
  } catch (error) { next(error); }
});
router.put('/assessment-attempts/:attemptId/answers', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const attemptId = id.parse(req.params.attemptId);
    const values = z.object({ answers: z.array(answerSchema).min(1) }).parse(req.body);
    const attempt = await prisma.assessmentAttempt.findFirstOrThrow({ where: { id: attemptId, userId: req.user!.id } });
    if (attempt.status === 'COMPLETED') return res.status(409).json({ message: 'Lượt trắc nghiệm này đã hoàn tất.' });
    for (const answer of values.answers) {
      const option = await prisma.assessmentOption.findFirst({ where: { id: answer.optionId, questionId: answer.questionId } });
      if (!option) return res.status(400).json({ message: 'Đáp án không thuộc câu hỏi đã chọn.' });
      await prisma.assessmentAnswer.upsert({ where: { attemptId_questionId: { attemptId, questionId: answer.questionId } }, update: { optionId: answer.optionId }, create: { attemptId, questionId: answer.questionId, optionId: answer.optionId } });
    }
    await prisma.assessmentAttempt.update({ where: { id: attempt.id }, data: { status: 'DRAFT' } });
    res.json({ message: 'Đã lưu bản nháp trắc nghiệm.' });
  } catch (error) { next(error); }
});
router.post('/assessment-attempts/:attemptId/complete', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const attempt = await prisma.assessmentAttempt.findFirstOrThrow({ where: { id: id.parse(req.params.attemptId), userId: req.user!.id } });
    const total = await prisma.assessmentQuestion.count({ where: { assessmentId: attempt.assessmentId } });
    const answered = await prisma.assessmentAnswer.count({ where: { attemptId: attempt.id } });
    if (answered < total) return res.status(400).json({ message: `Bạn mới trả lời ${answered}/${total} câu. Hãy hoàn thành các câu còn lại.` });
    await prisma.assessmentAttempt.update({ where: { id: attempt.id }, data: { status: 'COMPLETED' } });
    await computeRecommendations(req.user!.id, attempt.id);
    res.json({ message: 'Đã hoàn tất trắc nghiệm.', data: await latestRecommendations(req.user!.id) });
  } catch (error) { next(error); }
});
/* ---------- F03: Kết quả gợi ý ---------- */
router.get('/recommendations/latest', authenticate, async (req: AuthRequest, res, next) => {
  try { res.json({ data: await latestRecommendations(req.user!.id), notice: 'Điểm là mức tương thích do hệ thống tính theo quy tắc, không phải xác suất có việc.' }); } catch (error) { next(error); }
});

/* ---------- F06: Đánh giá kỹ năng ---------- */
router.get('/skills', async (_req, res, next) => { try { res.json({ data: await prisma.skill.findMany({ orderBy: { name: 'asc' } }) }); } catch (error) { next(error); } });
router.get('/skills/me', authenticate, async (req: AuthRequest, res, next) => { try { res.json({ data: await prisma.studentSkill.findMany({ where: { userId: req.user!.id } }) }); } catch (error) { next(error); } });
router.put('/skills/me', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const values = z.object({ skills: z.array(z.object({ skillId: id, level: z.nativeEnum(Proficiency) })) }).parse(req.body);
    for (const item of values.skills) await prisma.studentSkill.upsert({ where: { userId_skillId: { userId: req.user!.id, skillId: item.skillId } }, update: { level: item.level }, create: { userId: req.user!.id, skillId: item.skillId, level: item.level } });
    res.json({ message: 'Đã lưu đánh giá kỹ năng.' });
  } catch (error) { next(error); }
});

async function skillReport(userId: number, careerId: number) {
  const career = (await loadCareers()).find(c => c.id === careerId);
  if (!career) throw Object.assign(new Error('Không tìm thấy nghề.'), { status: 404 });
  const levels = await studentSkills(userId);
  const score = skillFit(toInput(career), levels);
  const items = career.skills.map(s => {
    const level = levels[s.skillId] as Level | undefined;
    return { skillId: s.skillId, name: s.skill.name, level: level ?? null, points: level ? LEVEL_POINTS[level] : 0, focusTitle: s.focusTitle ?? s.skill.name, focusHint: level === 'KNOWN' ? 'Đã tương đối tốt' : s.focusHint ?? '', courses: level === 'KNOWN' ? [] : coursesFor(s.skill.name) };
  }).sort((a, b) => a.points - b.points);
  return { careerId, careerName: career.name, score, items, cost: costEstimate(items.filter(i => i.level !== 'KNOWN').map(i => i.name)) };
}
router.post('/skill-assessments', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const value = z.object({ careerId: id, skills: z.array(z.object({ skillId: id, level: z.nativeEnum(Proficiency) })).min(1) }).parse(req.body);
    const allowed = await prisma.careerSkill.findMany({ where: { careerId: value.careerId } });
    if (value.skills.some(s => !allowed.some(a => a.skillId === s.skillId))) return res.status(400).json({ message: 'Kỹ năng không thuộc nghề đã chọn.' });
    for (const item of value.skills) await prisma.studentSkill.upsert({ where: { userId_skillId: { userId: req.user!.id, skillId: item.skillId } }, update: { level: item.level }, create: { userId: req.user!.id, skillId: item.skillId, level: item.level } });
    const report = await skillReport(req.user!.id, value.careerId);
    await prisma.skillAssessment.create({ data: { userId: req.user!.id, careerId: value.careerId, score: report.score ?? 0 } });
    res.status(201).json({ data: report, message: 'Đã lưu đánh giá kỹ năng.' });
  } catch (error) { next(error); }
});
router.get('/skill-assessments/:careerId', authenticate, async (req: AuthRequest, res, next) => {
  try { res.json({ data: await skillReport(req.user!.id, id.parse(req.params.careerId)) }); } catch (error) { next(error); }
});

/* ---------- F07: Lộ trình ---------- */
async function roadmapWithSteps(roadmapId: number) {
  const roadmap = await prisma.careerRoadmap.findUniqueOrThrow({ where: { id: roadmapId } });
  const [steps, career] = await Promise.all([
    prisma.roadmapStep.findMany({ where: { roadmapId }, orderBy: [{ week: 'asc' }, { id: 'asc' }] }),
    prisma.career.findUnique({ where: { id: roadmap.careerId }, select: { id: true, name: true, shortName: true } }),
  ]);
  return { ...roadmap, career, steps };
}
router.get('/roadmaps', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const maps = await prisma.careerRoadmap.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' } });
    res.json({ data: await Promise.all(maps.map(m => roadmapWithSteps(m.id))) });
  } catch (error) { next(error); }
});
/** Tạo lộ trình 4 tuần từ mẫu của nghề, ưu tiên kỹ năng còn yếu. Nếu đã có lộ trình cho nghề này thì trả lại lộ trình cũ. */
router.post('/roadmaps', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const values = z.object({ careerId: id, steps: z.array(z.object({ title: z.string().min(1).max(300), detail: z.string().max(300).optional(), week: z.number().int().min(1) })).optional() }).parse(req.body);
    const career = await prisma.career.findUniqueOrThrow({ where: { id: values.careerId } });
    const existing = await prisma.careerRoadmap.findFirst({ where: { userId: req.user!.id, careerId: career.id }, orderBy: { createdAt: 'desc' } });
    if (existing && !values.steps) return res.json({ data: await roadmapWithSteps(existing.id) });
    const steps = values.steps ?? asArray<{ week: number; title: string; detail: string }>(career.roadmapTemplate);
    if (!steps.length) return res.status(400).json({ message: 'Nghề này chưa có mẫu lộ trình.' });
    const roadmap = await prisma.careerRoadmap.create({ data: { userId: req.user!.id, careerId: career.id } });
    await prisma.roadmapStep.createMany({ data: steps.map(s => ({ roadmapId: roadmap.id, week: s.week, title: s.title, detail: s.detail })) });
    res.status(201).json({ data: await roadmapWithSteps(roadmap.id) });
  } catch (error) { next(error); }
});
router.patch('/roadmaps/:roadmapId/steps', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const roadmapId = id.parse(req.params.roadmapId);
    const values = z.object({ steps: z.array(z.object({ id, completed: z.boolean() })).min(1) }).parse(req.body);
    await prisma.careerRoadmap.findFirstOrThrow({ where: { id: roadmapId, userId: req.user!.id } });
    for (const s of values.steps) await prisma.roadmapStep.updateMany({ where: { id: s.id, roadmapId }, data: { completed: s.completed } });
    res.json({ data: await roadmapWithSteps(roadmapId), message: 'Đã cập nhật tiến độ.' });
  } catch (error) { next(error); }
});
router.patch('/roadmaps/:roadmapId/steps/:stepId', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const roadmapId = id.parse(req.params.roadmapId);
    await prisma.careerRoadmap.findFirstOrThrow({ where: { id: roadmapId, userId: req.user!.id } });
    const step = await prisma.roadmapStep.update({ where: { id: id.parse(req.params.stepId), roadmapId }, data: { completed: z.boolean().parse(req.body.completed) } });
    res.json({ data: step });
  } catch (error) { next(error); }
});

/* ---------- F09: CV – bản đang soạn (màn 16, 20) và các phiên bản đã lưu (màn 34) ---------- */
const workingDraft = (userId: number) => prisma.resume.findFirst({ where: { userId, draft: true }, orderBy: { updatedAt: 'desc' } });
router.get('/resumes/me', authenticate, async (req: AuthRequest, res, next) => {
  try { res.json({ data: (await workingDraft(req.user!.id)) ?? await prisma.resume.findFirst({ where: { userId: req.user!.id }, orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }] }) }); } catch (error) { next(error); }
});
router.get('/resumes/feedback', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const draft = await workingDraft(req.user!.id);
    if (!draft) return res.json({ data: [] });
    const profile = await prisma.studentProfile.findUnique({ where: { userId: req.user!.id } });
    const target = profile?.targetCareerId ? await prisma.careerSkill.findMany({ where: { careerId: profile.targetCareerId }, include: { skill: true } }) : [];
    res.json({ data: resumeFeedback({ contact: draft.contact as Record<string, string>, summary: draft.summary, education: draft.education, skills: asArray<string>(draft.skills), projects: asArray<{ title: string; url?: string }>(draft.projects) }, target.map(t => t.skill.name)) });
  } catch (error) { next(error); }
});
router.get('/resumes', authenticate, async (req: AuthRequest, res, next) => {
  try { res.json({ data: await prisma.resume.findMany({ where: { userId: req.user!.id, draft: false }, orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] }) }); } catch (error) { next(error); }
});
/** Lưu bản đang soạn thành một phiên bản CV (bản đầu tiên tự thành mặc định). */
router.post('/resumes/versions', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const { title } = z.object({ title: z.string().trim().min(2).max(120).optional() }).parse(req.body ?? {});
    const draft = await workingDraft(userId);
    if (!draft) return res.status(400).json({ message: 'Bạn chưa có bản nháp CV để lưu.' });
    const [count, profile] = await Promise.all([prisma.resume.count({ where: { userId, draft: false } }), prisma.studentProfile.findUnique({ where: { userId } })]);
    const target = profile?.targetCareerId ? await prisma.career.findUnique({ where: { id: profile.targetCareerId }, select: { shortName: true, code: true } }) : null;
    const { id: _omit, createdAt: _c, updatedAt: _u, ...copy } = draft;
    void _omit; void _c; void _u;
    const version = await prisma.resume.create({ data: {
      ...copy, contact: draft.contact as Prisma.InputJsonValue, skills: draft.skills as Prisma.InputJsonValue, projects: draft.projects as Prisma.InputJsonValue,
      draft: false, isDefault: count === 0, usedCount: 0, title: title ?? `CV ${target ? `Thực tập ${target.code ?? target.shortName}` : 'chung'} – bản ${count + 1}`,
    } });
    res.status(201).json({ data: version, message: `Đã lưu “${version.title}”.` });
  } catch (error) { next(error); }
});
router.patch('/resumes/:id', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const v = z.object({ isDefault: z.literal(true).optional(), title: z.string().trim().min(2).max(120).optional() }).parse(req.body);
    const item = await prisma.resume.findFirstOrThrow({ where: { id: id.parse(req.params.id), userId, draft: false } });
    if (v.isDefault) await prisma.resume.updateMany({ where: { userId, draft: false }, data: { isDefault: false } });
    res.json({ data: await prisma.resume.update({ where: { id: item.id }, data: v }), message: v.isDefault ? 'Đã đặt làm CV mặc định.' : 'Đã đổi tên CV.' });
  } catch (error) { next(error); }
});
router.delete('/resumes/:id', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const item = await prisma.resume.findFirstOrThrow({ where: { id: id.parse(req.params.id), userId, draft: false } });
    await prisma.resume.delete({ where: { id: item.id } });
    if (item.isDefault) {
      const next1 = await prisma.resume.findFirst({ where: { userId, draft: false }, orderBy: { createdAt: 'desc' } });
      if (next1) await prisma.resume.update({ where: { id: next1.id }, data: { isDefault: true } });
    }
    res.json({ message: 'Đã xóa phiên bản CV.' });
  } catch (error) { next(error); }
});
router.put('/resumes/me', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const value = resumeSchema.parse(req.body);
    const prior = await workingDraft(req.user!.id);
    const resume = prior ? await prisma.resume.update({ where: { id: prior.id }, data: { ...value, draft: true } }) : await prisma.resume.create({ data: { userId: req.user!.id, ...value, draft: true } });
    // Các cơ hội đang "Đã lưu" chuyển sang "Đã chuẩn bị CV".
    const saved = await prisma.application.findMany({ where: { userId: req.user!.id, status: 'SAVED' } });
    for (const app of saved) {
      await prisma.application.update({ where: { id: app.id }, data: { status: 'PREPARING', resumeId: resume.id } });
      await prisma.applicationStatusHistory.create({ data: { applicationId: app.id, status: 'PREPARING', note: 'Đã lưu bản nháp CV.' } });
    }
    res.json({ data: resume, message: 'Đã lưu bản nháp CV.' });
  } catch (error) { next(error); }
});

/* ---------- F10: Đơn ứng tuyển (theo dõi thủ công) ---------- */
async function applicationsFor(userId: number) {
  const apps = await prisma.application.findMany({ where: { userId }, orderBy: { updatedAt: 'desc' } });
  const [jobs, history] = await Promise.all([
    prisma.jobPosting.findMany({ where: { id: { in: apps.map(a => a.jobId) } }, include: { employer: true } }),
    prisma.applicationStatusHistory.findMany({ where: { applicationId: { in: apps.map(a => a.id) } }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] }),
  ]);
  return apps.map(a => ({ ...a, job: jobs.find(j => j.id === a.jobId), history: history.filter(h => h.applicationId === a.id) }));
}
router.get('/applications', authenticate, async (req: AuthRequest, res, next) => { try { res.json({ data: await applicationsFor(req.user!.id) }); } catch (error) { next(error); } });
router.post('/applications', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const value = z.object({ jobId: id }).parse(req.body);
    const job = await prisma.jobPosting.findFirst({ where: { id: value.jobId, OR: [{ verified: true }, { isSample: true }] } });
    if (!job) return res.status(404).json({ message: 'Không tìm thấy cơ hội có thể theo dõi.' });
    const existing = await prisma.application.findUnique({ where: { userId_jobId: { userId: req.user!.id, jobId: job.id } } });
    if (existing) return res.json({ data: existing, message: 'Cơ hội này đã có trong danh sách theo dõi.' });
    const resume = await prisma.resume.findFirst({ where: { userId: req.user!.id }, orderBy: { updatedAt: 'desc' } });
    const application = await prisma.application.create({ data: { userId: req.user!.id, jobId: job.id, resumeId: resume?.id } });
    await prisma.applicationStatusHistory.create({ data: { applicationId: application.id, status: 'SAVED', note: 'Người dùng lưu cơ hội để theo dõi.' } });
    await prisma.savedJob.upsert({ where: { userId_jobId: { userId: req.user!.id, jobId: job.id } }, update: {}, create: { userId: req.user!.id, jobId: job.id } });
    res.status(201).json({ data: application, message: 'Đã lưu cơ hội.' });
  } catch (error) { next(error); }
});
router.patch('/applications/:id/status', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const appId = id.parse(req.params.id); const value = z.object({ status: z.nativeEnum(ApplicationStatus), note: z.string().max(500).optional(), resumeId: id.optional() }).parse(req.body);
    const item = await prisma.application.findFirstOrThrow({ where: { id: appId, userId: req.user!.id } });
    // Khi xác nhận đã nộp: ghi nhận phiên bản CV đã dùng (màn 34) và tăng số lần dùng.
    let resumeId = item.resumeId;
    if (value.resumeId) {
      const version = await prisma.resume.findFirstOrThrow({ where: { id: value.resumeId, userId: req.user!.id } });
      resumeId = version.id;
      if (value.status === 'SUBMITTED' && item.status !== 'SUBMITTED') await prisma.resume.update({ where: { id: version.id }, data: { usedCount: { increment: 1 } } });
    }
    const updated = await prisma.application.update({ where: { id: item.id }, data: { status: value.status, resumeId } });
    await prisma.applicationStatusHistory.create({ data: { applicationId: item.id, status: value.status, note: value.note ?? 'Người dùng tự cập nhật.' } });
    res.json({ data: updated, message: 'Đã cập nhật trạng thái thủ công.' });
  } catch (error) { next(error); }
});

/* ---------- Góc trải nghiệm nghề ---------- */
router.get('/experience', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const profile = await prisma.studentProfile.findUnique({ where: { userId: req.user!.id } });
    const careers = await prisma.career.findMany({ select: { id: true, name: true, shortName: true, code: true }, orderBy: { id: 'asc' } });
    const careerId = Number(req.query.careerId) || profile?.targetCareerId || careers[0]?.id;
    const resources = careerId ? await prisma.careerResource.findMany({ where: { careerId }, orderBy: { id: 'asc' } }) : [];
    res.json({ data: { careerId, careers, video: resources.find(r => r.type === 'video') ?? null, resources: resources.filter(r => r.type !== 'video') } });
  } catch (error) { next(error); }
});

/* ---------- Cố vấn & quản trị ---------- */
router.post('/consultations', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const value = z.object({ topic: z.string().min(3, 'Chủ đề cần ít nhất 3 ký tự.').max(200), message: z.string().min(10, 'Câu hỏi cần ít nhất 10 ký tự.').max(3000) }).parse(req.body);
    const item = await prisma.consultationRequest.create({ data: { studentId: req.user!.id, ...value } });
    res.status(201).json({ data: item, message: 'Đã gửi yêu cầu tư vấn.' });
  } catch (error) { next(error); }
});
router.get('/consultations/me', authenticate, async (req: AuthRequest, res, next) => {
  try { res.json({ data: await prisma.consultationRequest.findMany({ where: { studentId: req.user!.id }, orderBy: { createdAt: 'desc' } }) }); } catch (error) { next(error); }
});
router.get('/admin/dashboard', authenticate, permit('ADMIN'), async (_req, res, next) => {
  try {
    const [users, careers, jobs, requests] = await Promise.all([prisma.user.count(), prisma.career.count(), prisma.jobPosting.count(), prisma.consultationRequest.count()]);
    res.json({ data: { users, careers, jobs, requests } });
  } catch (error) { next(error); }
});
export default router;
