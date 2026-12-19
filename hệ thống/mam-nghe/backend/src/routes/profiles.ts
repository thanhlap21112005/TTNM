import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate } from '../middleware/auth.js';
import type { AuthRequest } from '../types.js';

const router = Router();
const text = (max: number) => z.string().trim().max(max);
const FAMILY_SUPPORT = ['Hỗ trợ đủ', 'Một phần', 'Tự lo là chính', 'Không muốn trả lời'] as const;
const FAMILY_NEAR = ['Rất muốn', 'Nếu được', 'Không quan trọng'] as const;
const schema = z.object({
  fullName: text(100).min(2, 'Họ và tên cần ít nhất 2 ký tự.').optional(),
  major: text(100).optional(), schoolYear: z.number().int().min(1).max(10).optional(), province: text(100).optional(),
  familyContext: text(500).optional(), priorityArea: text(100).optional(), desiredOpportunity: text(200).optional(),
  homeWardId: z.number().int().positive().nullable().optional(),
  // Màn 37 – không bắt buộc; null = xóa câu trả lời.
  familyOccupations: z.array(text(60)).max(8).nullable().optional(),
  familySupport: z.enum(FAMILY_SUPPORT).nullable().optional(),
  familyPreferred: z.array(text(60)).max(8).nullable().optional(),
  familyNearHome: z.enum(FAMILY_NEAR).nullable().optional(),
  familyInfluence: z.number().int().min(0).max(100).nullable().optional(),
  nearHome: z.boolean().optional(), lowCost: z.boolean().optional(), notificationEnabled: z.boolean().optional(),
});

router.get('/me', authenticate, async (req: AuthRequest, res, next) => {
  try { res.json({ data: await prisma.user.findUnique({ where: { id: req.user!.id }, select: { fullName: true, phone: true, profile: true, preferences: true } }) }); } catch (e) { next(e); }
});
router.put('/me', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { fullName, nearHome, lowCost, notificationEnabled, familyOccupations, familyPreferred, ...rest } = schema.parse(req.body);
    const userId = req.user!.id;
    if (rest.homeWardId) await prisma.ward.findUniqueOrThrow({ where: { id: rest.homeWardId } });
    // Cột Json: null nghĩa là xóa câu trả lời (Prisma.DbNull), undefined là giữ nguyên.
    const json = (v: string[] | null | undefined) => (v === null ? Prisma.DbNull : v);
    const profile = { ...rest, familyOccupations: json(familyOccupations), familyPreferred: json(familyPreferred) };
    if (fullName) await prisma.user.update({ where: { id: userId }, data: { fullName } });
    await prisma.studentProfile.upsert({ where: { userId }, update: profile, create: { userId, ...profile } });
    await prisma.userPreference.upsert({ where: { userId }, update: { nearHome, lowCost, notificationEnabled }, create: { userId, nearHome: nearHome ?? false, lowCost: lowCost ?? false, notificationEnabled: notificationEnabled ?? true } });
    res.json({ message: 'Đã lưu hồ sơ.' });
  } catch (e) { next(e); }
});
export default router;
