import type { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
export const notFound = (_req: Request, res: Response) => res.status(404).json({ message: 'Không tìm thấy tài nguyên.' });
export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  void _next;
  if (err instanceof ZodError) return res.status(400).json({ message: err.issues[0]?.message ?? 'Dữ liệu gửi lên chưa hợp lệ.' });
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') return res.status(404).json({ message: 'Không tìm thấy dữ liệu yêu cầu.' });
  const status = typeof err === 'object' && err && 'status' in err && typeof err.status === 'number' ? err.status : 500;
  if (status >= 500) console.error(err);
  const message = status < 500 && err instanceof Error ? err.message : 'Có lỗi hệ thống. Vui lòng thử lại.';
  res.status(status).json({ message });
};
