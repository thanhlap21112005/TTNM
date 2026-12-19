import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { randomInt } from 'node:crypto';
import { RoleName } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { registerSchema, loginSchema, phoneSchema } from '../validators/auth.js';
import { authenticate } from '../middleware/auth.js';
import type { AuthRequest } from '../types.js';

const router = Router();
const present = (u: { id: number; phone: string; fullName: string; role: { name: RoleName } }) => ({ id: u.id, phone: u.phone, fullName: u.fullName, role: u.role.name });
const tokenFor = (u: { id: number; phone: string; role: { name: RoleName } }) => jwt.sign({ id: u.id, phone: u.phone, role: u.role.name }, env.jwtSecret, { expiresIn: '7d' });

/* Màn 26 – Tạo tài khoản */
router.post('/register', async (req, res, next) => {
  try {
    const d = registerSchema.parse(req.body);
    if (await prisma.user.findUnique({ where: { phone: d.phone } })) return res.status(409).json({ message: 'Số điện thoại này đã được đăng ký.' });
    const role = await prisma.role.upsert({ where: { name: 'STUDENT' }, update: {}, create: { name: 'STUDENT' } });
    const user = await prisma.user.create({
      data: { phone: d.phone, fullName: d.fullName, passwordHash: await bcrypt.hash(d.password, 12), roleId: role.id, profile: { create: {} }, preferences: { create: {} } },
      include: { role: true },
    });
    res.status(201).json({ token: tokenFor(user), user: present(user) });
  } catch (e) { next(e); }
});

/* Màn 02 – Đăng nhập */
router.post('/login', async (req, res, next) => {
  try {
    const d = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { phone: d.phone }, include: { role: true } });
    if (!user || !await bcrypt.compare(d.password, user.passwordHash)) return res.status(401).json({ message: 'Số điện thoại hoặc mật khẩu không đúng.' });
    res.json({ token: tokenFor(user), user: present(user) });
  } catch (e) { next(e); }
});

router.get('/me', authenticate, async (req: AuthRequest, res, next) => {
  try { res.json({ user: present(await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id }, include: { role: true } })) }); } catch (e) { next(e); }
});

/* Màn 23 – Quên mật khẩu: gửi mã OTP 6 số (hiệu lực 5 phút, tối đa 5 lần nhập sai). */
const OTP_TTL = 5 * 60 * 1000;
router.post('/forgot', async (req, res, next) => {
  try {
    const { phone } = z.object({ phone: phoneSchema }).parse(req.body);
    const recent = await prisma.passwordReset.findFirst({ where: { phone, createdAt: { gt: new Date(Date.now() - 60_000) } } });
    if (recent) return res.status(429).json({ message: 'Vui lòng chờ 60 giây trước khi gửi lại mã.' });
    const user = await prisma.user.findUnique({ where: { phone } });
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    // Luôn trả cùng một thông điệp để không lộ số điện thoại nào đã đăng ký.
    if (user) await prisma.passwordReset.create({ data: { phone, codeHash: await bcrypt.hash(code, 10), expiresAt: new Date(Date.now() + OTP_TTL) } });
    res.json({
      message: 'Nếu số điện thoại đã đăng ký, mã xác nhận đã được gửi qua SMS.', resendAfter: 60,
      ...(env.smsDevMode && user ? { devOtp: code, devNote: 'Môi trường thử nghiệm chưa kết nối nhà mạng SMS nên mã được hiển thị tại đây.' } : {}),
    });
  } catch (e) { next(e); }
});
router.post('/reset', async (req, res, next) => {
  try {
    const d = z.object({ phone: phoneSchema, code: z.string().regex(/^\d{6}$/, 'Mã xác nhận gồm 6 chữ số.'), password: z.string().min(8, 'Mật khẩu cần ít nhất 8 ký tự.') }).parse(req.body);
    const reset = await prisma.passwordReset.findFirst({ where: { phone: d.phone, usedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: 'desc' } });
    if (!reset || reset.attempts >= 5) return res.status(400).json({ message: 'Mã đã hết hạn hoặc không hợp lệ. Hãy gửi lại mã.' });
    if (!await bcrypt.compare(d.code, reset.codeHash)) {
      await prisma.passwordReset.update({ where: { id: reset.id }, data: { attempts: { increment: 1 } } });
      return res.status(400).json({ message: 'Mã xác nhận chưa đúng.' });
    }
    await prisma.user.update({ where: { phone: d.phone }, data: { passwordHash: await bcrypt.hash(d.password, 12) } });
    await prisma.passwordReset.update({ where: { id: reset.id }, data: { usedAt: new Date() } });
    res.json({ message: 'Đã đặt lại mật khẩu. Hãy đăng nhập bằng mật khẩu mới.' });
  } catch (e) { next(e); }
});
export default router;
