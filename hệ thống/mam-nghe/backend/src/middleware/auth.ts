import type { NextFunction, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import type { AuthRequest } from '../types.js';
import type { RoleName } from '@prisma/client';

export const authenticate = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ message: 'Bạn cần đăng nhập để tiếp tục.' });
  try { req.user = jwt.verify(token, env.jwtSecret) as { id:number; role:RoleName; phone:string }; next(); }
  catch { return res.status(401).json({ message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' }); }
};
export const permit = (...roles: RoleName[]) => (req: AuthRequest, res: Response, next: NextFunction) =>
  !req.user || !roles.includes(req.user.role) ? res.status(403).json({ message: 'Bạn không có quyền thực hiện thao tác này.' }) : next();
