import type { Ward } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { distanceKm, livingCost } from './insights.js';
import { asArray } from './student.js';

export type Area = { home: Ward | null; wards: Ward[]; radiusKm: number; province: string | null };

/** Khu vực tìm việc của sinh viên: phường nơi ở, các phường đã chọn ở màn 32 và bán kính. */
export async function loadArea(userId: number | null, override?: { wardIds?: number[]; radiusKm?: number }): Promise<Area> {
  const [profile, prefs] = userId
    ? await Promise.all([prisma.studentProfile.findUnique({ where: { userId } }), prisma.userPreference.findUnique({ where: { userId } })])
    : [null, null];
  const ids = override?.wardIds ?? asArray<number>(prefs?.wardIds ?? null);
  const wards = ids.length ? await prisma.ward.findMany({ where: { id: { in: ids } } }) : [];
  const home = profile?.homeWardId ? await prisma.ward.findUnique({ where: { id: profile.homeWardId } }) : null;
  return { home, wards, radiusKm: override?.radiusKm ?? prefs?.radiusKm ?? 10, province: profile?.priorityArea ?? profile?.province ?? null };
}

/** Điểm mốc để đo khoảng cách: nơi ở nếu có, nếu không lấy phường đầu tiên đã chọn. */
export const anchorOf = (a: Area) => a.home ?? a.wards[0] ?? null;

/** Tin có nằm trong khu vực đã chọn không (làm từ xa luôn được tính). */
export function inArea(a: Area, job: { remote: boolean; ward: Ward | null }) {
  if (job.remote) return true;
  if (!job.ward) return false;
  return a.wards.some(w => distanceKm(w, job.ward!) <= a.radiusKm);
}

export const wardCost = (w: Ward) => ({ ...livingCost(w), source: w.costSource ?? 'Ước tính từ tin cho thuê trọ & khảo sát sinh viên • số liệu minh họa' });

/** Chi phí trung bình theo tỉnh/thành (trung bình các phường có dữ liệu). */
export async function provinceCosts() {
  const wards = await prisma.ward.findMany();
  const by = new Map<string, Ward[]>();
  for (const w of wards) by.set(w.province, [...(by.get(w.province) ?? []), w]);
  return [...by.entries()].map(([province, list]) => {
    const costs = list.map(w => livingCost(w));
    return { province, min: Math.round(costs.reduce((s, c) => s + c.min, 0) / costs.length), max: Math.round(costs.reduce((s, c) => s + c.max, 0) / costs.length) };
  }).sort((a, b) => a.min - b.min);
}
