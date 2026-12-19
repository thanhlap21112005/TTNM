import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { composeDigest, distanceKm, type DigestItem } from './insights.js';
import { asArray } from './student.js';

const DAY = 24 * 60 * 60 * 1000;

/** Nghề và cơ hội mới kể từ lần gửi trước (mặc định 7 ngày), khớp ngành / khu vực / nghề đã lưu của sinh viên. */
export async function buildDigest(userId: number) {
  const [user, profile, prefs, saved] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { fullName: true } }),
    prisma.studentProfile.findUnique({ where: { userId } }),
    prisma.userPreference.findUnique({ where: { userId } }),
    prisma.savedCareer.findMany({ where: { userId } }),
  ]);
  const since = prefs?.lastDigestAt ?? new Date(Date.now() - 7 * DAY);
  const major = profile?.major ?? null;
  const careerIds = new Set([...saved.map(s => s.careerId), ...(profile?.targetCareerId ? [profile.targetCareerId] : [])]);
  const wardIds = asArray<number>(prefs?.wardIds ?? null);
  const wards = await prisma.ward.findMany({ where: { id: { in: [...wardIds, ...(profile?.homeWardId ? [profile.homeWardId] : [])] } } });
  const radius = prefs?.radiusKm ?? 20;

  const items: DigestItem[] = [];
  if (prefs?.notifyNewCareers !== false) {
    const careers = await prisma.career.findMany({ where: { createdAt: { gt: since } }, orderBy: { createdAt: 'desc' }, take: 5 });
    for (const c of careers.filter(c => !major || asArray<string>(c.majors).includes(major) || careerIds.has(c.id))) {
      items.push({ kind: 'career', id: c.id, title: c.shortName ?? c.name, detail: [c.subtitle, c.salaryMin && c.salaryMax ? `Lương khởi điểm ~${c.salaryMin}–${c.salaryMax} tr` : ''].filter(Boolean).join(' • ') });
    }
  }
  if (prefs?.notifyNewJobs !== false) {
    const jobs = await prisma.jobPosting.findMany({
      where: { publishedAt: { gt: since }, OR: [{ verified: true }, { isSample: true }] },
      include: { ward: true, career: true, employer: true }, orderBy: { publishedAt: 'desc' }, take: 20,
    });
    for (const j of jobs) {
      const near = j.remote || (wards.length && j.ward ? wards.some(w => distanceKm(w, j.ward!) <= radius) : j.province === (profile?.priorityArea ?? profile?.province));
      const relevant = (j.careerId && careerIds.has(j.careerId)) || (!!major && asArray<string>(j.career?.majors ?? null).includes(major));
      if (!near || !relevant) continue;
      const where = j.remote ? 'Làm từ xa' : j.ward ? `${j.ward.name}, ${j.province}` : j.province;
      items.push({ kind: 'job', id: j.id, title: `${j.title} – ${j.employer.name}`, detail: [where, j.stipend ? `phụ cấp ${j.stipend / 1000} tr` : '', j.deadline ? `hạn ${j.deadline.toLocaleDateString('vi-VN')}` : ''].filter(Boolean).join(' • ') });
      if (items.filter(i => i.kind === 'job').length >= 4) break;
    }
  }
  const area = wards.length ? wards.slice(0, 2).map(w => w.name).join(', ') : profile?.priorityArea ?? profile?.province ?? '';
  const words = user.fullName.trim().split(/\s+/);
  return { to: prefs?.notifyEmail ?? null, since, ...composeDigest(words.slice(-2).join(' '), area, major, items) };
}

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]!));
const encodeHeader = (s: string) => `=?UTF-8?B?${Buffer.from(s, 'utf8').toString('base64')}?=`;

/** Tạo nội dung email (RFC 5322, HTML UTF-8) – dùng cho tệp .eml trong hàng đợi. */
export function renderEml(to: string, d: Awaited<ReturnType<typeof buildDigest>>) {
  const link = (i: DigestItem) => `${env.clientOrigin}/${i.kind === 'career' ? 'nghe' : 'co-hoi'}/${i.id}`;
  const html = `<!doctype html><html lang="vi"><body style="font-family:Arial,sans-serif;color:#123D32">
<p>${escapeHtml(d.greeting)}</p><p>${escapeHtml(d.intro)}</p>
${d.items.map(i => `<p style="background:#F6F9F7;padding:10px;border-radius:8px"><small style="color:#087F65"><b>${i.kind === 'career' ? 'NGHỀ MỚI' : 'CƠ HỘI MỚI'}</b></small><br><a href="${link(i)}"><b>${escapeHtml(i.title)}</b></a><br><small>${escapeHtml(i.detail)}</small></p>`).join('\n')}
<p><a href="${env.clientOrigin}/nghe-gan-ban">Xem trong ứng dụng Mầm Nghề</a></p>
<p style="color:#647D77;font-size:12px">Bạn nhận email này vì đã bật "Nghề mới phù hợp". Đổi tần suất hoặc hủy nhận tại ${env.clientOrigin}/cai-dat-thong-bao</p>
</body></html>`;
  return [
    `From: ${encodeHeader('Mầm Nghề')} <${env.mailFrom}>`, `To: <${to}>`, `Subject: ${encodeHeader(d.subject)}`,
    `Date: ${new Date().toUTCString()}`, 'MIME-Version: 1.0', 'Content-Type: text/html; charset=UTF-8', 'Content-Transfer-Encoding: base64', '',
    Buffer.from(html, 'utf8').toString('base64').replace(/.{76}/g, '$&\r\n'),
  ].join('\r\n');
}

/**
 * Đưa email vào hàng đợi và ghi tệp .eml vào thư mục outbox.
 * Chưa tích hợp máy chủ SMTP: khi triển khai, một tiến trình gửi thư đọc hàng đợi (status QUEUED/WRITTEN) để gửi thật.
 */
export async function queueDigest(userId: number, opts: { force?: boolean } = {}) {
  const prefs = await prisma.userPreference.findUnique({ where: { userId } });
  if (!prefs?.notifyEmail) throw Object.assign(new Error('Bạn chưa nhập email nhận thông báo.'), { status: 400 });
  if (!prefs.emailEnabled && !opts.force) throw Object.assign(new Error('Bạn đang tắt kênh email.'), { status: 400 });
  const d = await buildDigest(userId);
  const msg = await prisma.emailMessage.create({ data: { userId, to: prefs.notifyEmail, subject: d.subject, payload: { greeting: d.greeting, intro: d.intro, items: d.items } } });
  await mkdir(env.outboxDir, { recursive: true });
  const file = path.join(env.outboxDir, `${msg.createdAt.toISOString().replace(/[:.]/g, '-')}-${msg.id}.eml`);
  await writeFile(file, renderEml(prefs.notifyEmail, d), 'utf8');
  await prisma.emailMessage.update({ where: { id: msg.id }, data: { status: 'WRITTEN', sentAt: new Date() } });
  await prisma.userPreference.update({ where: { userId }, data: { lastDigestAt: new Date() } });
  if (d.items.length) await prisma.notification.create({ data: { userId, title: d.subject, content: d.intro } });
  return { id: msg.id, file: path.basename(file), subject: d.subject, items: d.items.length };
}

/** Bản tin hằng tuần cho người đã bật email (gọi định kỳ từ server.ts). */
export async function runWeeklyDigest() {
  const due = await prisma.userPreference.findMany({
    where: { emailEnabled: true, notifyEmail: { not: null }, OR: [{ lastDigestAt: null }, { lastDigestAt: { lt: new Date(Date.now() - 7 * DAY) } }] },
  });
  let sent = 0;
  for (const p of due) {
    const d = await buildDigest(p.userId);
    if (!d.items.length) continue;
    await queueDigest(p.userId);
    sent++;
  }
  return sent;
}
