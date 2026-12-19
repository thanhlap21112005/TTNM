import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate } from '../middleware/auth.js';
import type { AuthRequest } from '../types.js';

const router = Router();
const include = { category: true, skills: { include: { skill: true } }, resources: true, sources: true } as const;
router.get('/', async (req, res, next) => {
  try {
    const q = String(req.query.q ?? '').trim(); const category = String(req.query.category ?? '');
    const careers = await prisma.career.findMany({
      where: { AND: [q ? { OR: [{ name: { contains: q } }, { shortName: { contains: q } }, { description: { contains: q } }, { skills: { some: { skill: { name: { contains: q } } } } }] } : {}, category ? { category: { name: category } } : {}, req.query.nearHome === '1' ? { nearHome: true } : {}] },
      include, orderBy: { id: 'asc' },
    });
    res.json({ data: careers });
  } catch (e) { next(e); }
});
router.get('/categories', async (_req, res, next) => { try { res.json({ data: await prisma.careerCategory.findMany() }); } catch (e) { next(e); } });
router.get('/:id', async (req, res, next) => {
  try { res.json({ data: await prisma.career.findUniqueOrThrow({ where: { id: z.coerce.number().int().positive().parse(req.params.id) }, include }) }); } catch (e) { next(e); }
});
/** Lưu nghề và đặt làm nghề mục tiêu. */
router.put('/:id/target', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const careerId = z.coerce.number().int().positive().parse(req.params.id);
    await prisma.career.findUniqueOrThrow({ where: { id: careerId } });
    await prisma.savedCareer.upsert({ where: { userId_careerId: { userId: req.user!.id, careerId } }, update: {}, create: { userId: req.user!.id, careerId } });
    await prisma.studentProfile.upsert({ where: { userId: req.user!.id }, update: { targetCareerId: careerId }, create: { userId: req.user!.id, targetCareerId: careerId } });
    res.json({ message: 'Đã lưu làm nghề mục tiêu.' });
  } catch (e) { next(e); }
});
router.post('/:id/save', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const careerId = z.coerce.number().int().positive().parse(req.params.id);
    await prisma.savedCareer.upsert({ where: { userId_careerId: { userId: req.user!.id, careerId } }, update: {}, create: { userId: req.user!.id, careerId } });
    res.status(201).json({ message: 'Đã lưu nghề.' });
  } catch (e) { next(e); }
});
router.delete('/:id/save', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const careerId = z.coerce.number().int().positive().parse(req.params.id);
    const profile = await prisma.studentProfile.findUnique({ where: { userId: req.user!.id } });
    if (profile?.targetCareerId === careerId) return res.status(400).json({ message: 'Đây là nghề mục tiêu. Hãy chọn nghề mục tiêu khác trước khi bỏ lưu.' });
    await prisma.savedCareer.deleteMany({ where: { userId: req.user!.id, careerId } });
    res.json({ message: 'Đã bỏ lưu nghề.' });
  } catch (e) { next(e); }
});
export default router;
