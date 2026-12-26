import { Router } from 'express';
import type { Prisma } from '@prisma/client';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { env } from '../config/env.js';
import type { AuthRequest } from '../types.js';
import { asObject, matchScores, studentSkills } from '../services/student.js';
import { anchorOf, inArea, loadArea, provinceCosts, wardCost } from '../services/area.js';
import { commuteCost, distanceKm, jobSkillMatch, type SkillNeed } from '../services/insights.js';
import { costEstimate, coursesFor } from '../services/courses.js';
import type { Level } from '../services/recommendation.js';

const router = Router();
const NOTICE = 'Tin minh họa từ bản thiết kế: thông tin cơ hội cần kiểm chứng trước khi ứng tuyển.';
const idSchema = z.coerce.number().int().positive();
const visible: Prisma.JobPostingWhereInput = { OR: [{ verified: true }, { isSample: true }] };
const include = { employer: true, ward: true, career: { select: { id: true, name: true, shortName: true, code: true, majors: true, agricultureRelation: true } }, skills: { include: { skill: true } } } satisfies Prisma.JobPostingInclude;
type JobRow = Prisma.JobPostingGetPayload<{ include: typeof include }>;

/** Đọc người dùng nếu có token, không bắt buộc đăng nhập để xem cơ hội. */
function optionalUser(req: AuthRequest) {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return null;
  try { return jwt.verify(token, env.jwtSecret) as { id: number }; } catch { return null; }
}
const needsOf = (j: JobRow): SkillNeed[] => j.skills.map(s => ({ skillId: s.skillId, name: s.skill.name, requiredLevel: s.requiredLevel as Level }));
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const hasMentor = (j: JobRow) => [...strings(j.tags), ...strings((j.companyInfo as { benefits?: unknown } | null)?.benefits)].some(t => /hướng dẫn/i.test(t));
const idList = (v: unknown) => String(v ?? '').split(',').map(Number).filter(n => Number.isInteger(n) && n > 0);

/* Màn 14 – Cơ hội gần bạn: lọc theo từ khóa, tỉnh, phường + bán kính, người mới, chi phí thấp */
router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const q = String(req.query.q ?? '').trim();
    const province = String(req.query.province ?? '').trim();
    const user = optionalUser(req);
    const wardIds = idList(req.query.wards);
    const useArea = req.query.area === '1' || wardIds.length > 0;
    const radius = req.query.radiusKm ? z.coerce.number().int().min(1).max(200).parse(req.query.radiusKm) : undefined;
    const area = await loadArea(user?.id ?? null, { ...(wardIds.length ? { wardIds } : {}), ...(radius ? { radiusKm: radius } : {}) });
    const where: Prisma.JobPostingWhereInput = {
      ...visible,
      AND: [
        q ? { OR: [{ title: { contains: q } }, { province: { contains: q } }, { description: { contains: q } }, { career: { name: { contains: q } } }, { ward: { name: { contains: q } } }] } : {},
        province && !(useArea && area.wards.length) ? { OR: [{ province }, { remote: true }] } : {},
        req.query.beginner === '1' ? { beginnerFriendly: true } : {},
        req.query.lowCost === '1' ? { lowCost: true } : {},
        req.query.remote === '1' ? { remote: true } : {},
        req.query.type ? { type: String(req.query.type) } : {},
        req.query.careerId ? { careerId: idSchema.parse(req.query.careerId) } : {},
      ],
    };
    let jobs = await prisma.jobPosting.findMany({ where, include, orderBy: { id: 'asc' } });
    // "Có hướng dẫn": tin có nhãn hoặc phúc lợi có người hướng dẫn (SV02 – yên tâm hơn khi có người kèm).
    if (req.query.mentor === '1') jobs = jobs.filter(hasMentor);
    if (useArea && area.wards.length) jobs = jobs.filter(j => inArea(area, j));
    const [scores, levels] = user ? await Promise.all([matchScores(user.id), studentSkills(user.id)]) : [{}, {}];
    const anchor = anchorOf(area);
    const data = jobs.map(j => ({
      ...j,
      match: j.careerId ? (scores as Record<number, number>)[j.careerId] ?? null : null,
      distanceKm: anchor && j.ward && !j.remote ? distanceKm(anchor, j.ward) : null,
      living: j.ward && !j.remote ? (({ min, max }) => ({ min, max }))(wardCost(j.ward)) : null,
      skillMatch: user ? (({ met, total }) => ({ met, total }))(jobSkillMatch(needsOf(j), levels)) : null,
    })).sort((a, b) => (b.match ?? 0) - (a.match ?? 0) || (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
    res.json({ data, area: { wards: area.wards.map(w => ({ id: w.id, name: w.name, province: w.province })), radiusKm: area.radiusKm, home: area.home?.name ?? null }, notice: NOTICE });
  } catch (e) { next(e); }
});

/* Màn 30 – Cơ hội đã lưu (đặt trước /:id) */
router.get('/saved', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const saved = await prisma.savedJob.findMany({ where: { userId: req.user!.id }, orderBy: { id: 'desc' } });
    const jobs = await prisma.jobPosting.findMany({ where: { id: { in: saved.map(s => s.jobId) }, ...visible }, include });
    const [scores, levels, area] = await Promise.all([matchScores(req.user!.id), studentSkills(req.user!.id), loadArea(req.user!.id)]);
    const anchor = anchorOf(area);
    res.json({ data: saved.map(s => jobs.find(j => j.id === s.jobId)).filter((j): j is JobRow => !!j).map(j => ({
      ...j, match: j.careerId ? scores[j.careerId] ?? null : null,
      distanceKm: anchor && j.ward && !j.remote ? distanceKm(anchor, j.ward) : null,
      living: j.ward && !j.remote ? (({ min, max }) => ({ min, max }))(wardCost(j.ward)) : null,
      skillMatch: (({ met, total }) => ({ met, total }))(jobSkillMatch(needsOf(j), levels)),
    })) });
  } catch (e) { next(e); }
});

/* Màn 33 – Nghề đang tuyển gần bạn (gom tin theo nghề trong khu vực đã chọn) */
router.get('/nearby-careers', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const wardIds = idList(req.query.wards);
    const radius = req.query.radiusKm ? z.coerce.number().int().min(1).max(200).parse(req.query.radiusKm) : undefined;
    const area = await loadArea(req.user!.id, { ...(wardIds.length ? { wardIds } : {}), ...(radius ? { radiusKm: radius } : {}) });
    const profile = await prisma.studentProfile.findUnique({ where: { userId: req.user!.id } });
    if (!area.wards.length && !area.home) return res.json({ data: { groups: [], points: [], center: null, radiusKm: area.radiusKm, wards: [] }, message: 'Hãy chọn phường/xã để xem nghề gần bạn.' });
    const refs = area.wards.length ? area.wards : [area.home!];
    const center = { lat: refs.reduce((s, w) => s + w.lat, 0) / refs.length, lng: refs.reduce((s, w) => s + w.lng, 0) / refs.length };
    const jobs = (await prisma.jobPosting.findMany({ where: visible, include })).filter(j => j.careerId && (j.remote || (j.ward && refs.some(w => distanceKm(w, j.ward!) <= area.radiusKm))));
    const groups = new Map<number, { career: JobRow['career']; jobs: JobRow[] }>();
    for (const j of jobs) groups.set(j.careerId!, { career: j.career, jobs: [...(groups.get(j.careerId!)?.jobs ?? []), j] });
    const anchor = anchorOf(area) ?? center;
    const data = [...groups.values()].map(g => {
      const dists = g.jobs.filter(j => j.ward && !j.remote).map(j => distanceKm(anchor, j.ward!));
      const majors = (g.career?.majors as string[] | null) ?? [];
      const agri = g.career?.agricultureRelation ?? '';
      const tag = profile?.major && majors.includes(profile.major) ? 'Hợp ngành' : /^(Có|Trực tiếp)$/.test(agri) ? 'Gắn nông sản' : agri.startsWith('Có thể') ? 'Liên quan' : 'Ngành khác';
      return { careerId: g.career!.id, name: g.career!.shortName ?? g.career!.name, code: g.career!.code, count: g.jobs.length, minKm: dists.length ? Math.min(...dists) : null, maxKm: dists.length ? Math.max(...dists) : null, remote: g.jobs.some(j => j.remote), tag };
    }).sort((a, b) => Number(b.tag === 'Hợp ngành') - Number(a.tag === 'Hợp ngành') || b.count - a.count);
    const points = jobs.filter(j => j.ward && !j.remote).map(j => ({ jobId: j.id, careerId: j.careerId, code: j.career?.code, lat: j.ward!.lat, lng: j.ward!.lng }));
    res.json({ data: { groups: data, points, center, home: area.home ? { lat: area.home.lat, lng: area.home.lng, name: area.home.name } : null, radiusKm: area.radiusKm, wards: refs.map(w => ({ id: w.id, name: w.name })) } });
  } catch (e) { next(e); }
});

/* Màn 15 – Chi tiết cơ hội: đối chiếu kỹ năng, thông tin đơn vị, tóm tắt chi phí sinh hoạt */
router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const job = await prisma.jobPosting.findFirstOrThrow({ where: { id: idSchema.parse(req.params.id), ...visible }, include });
    const user = optionalUser(req);
    const [scores, levels, area, application, saved] = user
      ? await Promise.all([matchScores(user.id), studentSkills(user.id), loadArea(user.id), prisma.application.findUnique({ where: { userId_jobId: { userId: user.id, jobId: job.id } } }), prisma.savedJob.findUnique({ where: { userId_jobId: { userId: user.id, jobId: job.id } } })])
      : [{}, {}, null, null, null];
    const match = job.careerId ? (scores as Record<number, number>)[job.careerId] ?? null : null;
    const skill = jobSkillMatch(needsOf(job), levels);
    const anchor = area ? anchorOf(area) : null;
    const living = job.ward && !job.remote ? wardCost(job.ward) : null;
    const commute = area?.home && job.ward && !job.remote ? commuteCost(distanceKm(area.home, job.ward)) : null;
    res.json({ data: {
      ...job, match, application, saved: !!saved, company: asObject<Record<string, unknown>>(job.companyInfo, {}),
      distanceKm: anchor && job.ward && !job.remote ? distanceKm(anchor, job.ward) : null,
      skillMatch: user ? { met: skill.met, total: skill.total, missing: skill.missing.map(m => ({ skillId: m.skillId, name: m.name, unrated: m.unrated, courses: coursesFor(m.name) })), cost: costEstimate(skill.missing.map(m => m.name)) } : null,
      living: living ? { min: living.min, max: living.max } : null, commute,
    }, notice: NOTICE });
  } catch (e) { next(e); }
});

/* Màn 31 – Chi phí sinh hoạt tại nơi làm việc */
router.get('/:id/living-cost', async (req: AuthRequest, res, next) => {
  try {
    const job = await prisma.jobPosting.findFirstOrThrow({ where: { id: idSchema.parse(req.params.id), ...visible }, include: { ward: true, employer: true } });
    const user = optionalUser(req);
    const area = user ? await loadArea(user.id) : null;
    if (job.remote || !job.ward) return res.json({ data: { job: { id: job.id, title: job.title, employer: job.employer.name, remote: job.remote }, living: null, message: 'Công việc làm từ xa – không phát sinh tiền trọ tại nơi làm.' } });
    const living = wardCost(job.ward);
    const stipend = job.stipend ?? 0;
    const commute = area?.home ? commuteCost(distanceKm(area.home, job.ward)) : null;
    res.json({ data: {
      job: { id: job.id, title: job.title, employer: job.employer.name, remote: false, stipend: job.stipend },
      ward: { id: job.ward.id, name: job.ward.name, province: job.ward.province },
      living, stipend, shortfall: { min: Math.max(0, living.min - stipend), max: Math.max(0, living.max - stipend) },
      commute: commute ? { ...commute, from: area!.home!.name } : null,
      compare: await provinceCosts(),
    } });
  } catch (e) { next(e); }
});

router.post('/:id/save', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const jobId = idSchema.parse(req.params.id);
    await prisma.jobPosting.findFirstOrThrow({ where: { id: jobId, ...visible } });
    const saved = await prisma.savedJob.upsert({ where: { userId_jobId: { userId: req.user!.id, jobId } }, update: {}, create: { userId: req.user!.id, jobId } });
    res.status(201).json({ data: saved, message: 'Đã lưu tin vào mục Đã lưu.' });
  } catch (e) { next(e); }
});
router.delete('/:id/save', authenticate, async (req: AuthRequest, res, next) => {
  try {
    await prisma.savedJob.deleteMany({ where: { userId: req.user!.id, jobId: idSchema.parse(req.params.id) } });
    res.json({ message: 'Đã bỏ lưu tin.' });
  } catch (e) { next(e); }
});
export default router;
