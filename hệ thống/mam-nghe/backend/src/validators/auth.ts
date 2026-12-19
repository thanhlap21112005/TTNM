import { z } from 'zod';
export const phoneSchema = z.string().trim().regex(/^(0|\+84)\d{9,10}$/, 'Số điện thoại chưa đúng định dạng.');
export const registerSchema = z.object({ phone: phoneSchema, password: z.string().min(8, 'Mật khẩu cần ít nhất 8 ký tự.'), fullName: z.string().trim().min(2, 'Vui lòng nhập họ và tên.') });
export const loginSchema = registerSchema.pick({ phone: true, password: true });
