import type { Request } from 'express';
import type { RoleName } from '@prisma/client';
export type AuthRequest = Request & { user?: { id: number; role: RoleName; phone: string } };
