import { useEffect, useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, Share, Text, View } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import {
  B, Button, Card, Checkbox, CheckDot, Empty, ErrorBox, Field, FooterRow, go, Hero, HeroText, HeroTitle, Hint, Icon, IconButton,
  type IconName, LinkText, Loading, Muted, Note, Pill, Progress, replace, Row, Screen, Section, T, TopBar, useToast,
} from '@/components/ui';
import { useApi, useParam } from '@/lib/useApi';
import { api, errorText, send } from '@/lib/api';
import { careerLabel, formatDate, type Application, type Level, type Overview, type Resume } from '@/lib/domain';
import { C, R, shadow } from '@/lib/theme';

type Form = { phone: string; email: string; summary: string; education: string; skills: string; projectTitle: string; projectUrl: string; projectDesc: string; reviewed: boolean };
const emptyForm: Form = { phone: '', email: '', summary: '', education: '', skills: '', projectTitle: '', projectUrl: '', projectDesc: '', reviewed: false };

function toPayload(f: Form) {
  const url = f.projectUrl.trim();
  return {
    contact: { phone: f.phone.trim(), email: f.email.trim() }, summary: f.summary.trim(), education: f.education.trim(),
    skills: f.skills.split('\n').map(s => s.replace(/^[•\-\s]+/, '').trim()).filter(Boolean),
    projects: f.projectTitle.trim() ? [{ title: f.projectTitle.trim(), ...(f.projectDesc.trim() ? { description: f.projectDesc.trim() } : {}), ...(url ? { url: /^https?:\/\//.test(url) ? url : `https://${url}` } : {}) }] : [],
    reviewed: f.reviewed, draft: true,
  };
}
const checklist = (f: Form) => [
  { key: 'contact', title: 'Thông tin liên hệ', hint: 'Số điện thoại, email', done: !!f.phone.trim() && /\S+@\S+\.\S+/.test(f.email) },
  { key: 'summary', title: 'Giới thiệu bản thân', hint: 'Mục tiêu thực tập rõ ràng (≥ 20 ký tự)', done: f.summary.trim().length >= 20 },
  { key: 'skills', title: 'Kỹ năng & học vấn', hint: 'Liên quan vị trí ứng tuyển', done: !!f.education.trim() && !!f.skills.trim() },
  { key: 'project', title: 'Dự án / sản phẩm', hint: 'Bổ sung liên kết minh chứng', done: !!f.projectTitle.trim() },
  { key: 'review', title: 'Kiểm tra lỗi chính tả', hint: 'Rà soát lần cuối', done: f.reviewed },
] as const;

/* Màn 16 – Chuẩn bị CV (User flow 09): checklist + chỉnh sửa từng phần, điền sẵn từ hồ sơ. */
export function ResumePage() {
  const jobId = useParam('co-hoi');
  const overview = useApi<Overview>('/me/overview');
  const resume = useApi<Resume | null>('/resumes/me');
  const skills = useApi<{ skillId: number; level: Level }[]>('/skills/me');
  const allSkills = useApi<{ id: number; name: string }[]>('/skills');
  const feedback = useApi<{ key: string; text: string; link?: 'projects' }[]>('/resumes/feedback');
  const [form, setForm] = useState<Form | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();

  useEffect(() => {
    if (form || resume.loading || overview.loading || skills.loading || allSkills.loading || !overview.data) return;
    const r = resume.data; const o = overview.data;
    if (r) {
      const p = r.projects[0];
      setForm({ phone: r.contact.phone ?? '', email: r.contact.email ?? '', summary: r.summary ?? '', education: r.education ?? '', skills: r.skills.join('\n'), projectTitle: p?.title ?? '', projectUrl: p?.url ?? '', projectDesc: p?.description ?? '', reviewed: r.reviewed });
      return;
    }
    const known = (skills.data ?? []).filter(s => s.level !== 'LEARNING').map(s => allSkills.data?.find(a => a.id === s.skillId)?.name).filter(Boolean);
    setForm({
      ...emptyForm, phone: o.user.phone,
      summary: o.target ? `Tìm cơ hội thực tập trong lĩnh vực ${careerLabel(o.target).toLowerCase()}, được học hỏi và rèn luyện kỹ năng.` : '',
      education: o.profile?.major ? `Sinh viên năm ${o.profile.schoolYear ?? 1} • Ngành ${o.profile.major}` : '',
      skills: known.join('\n'),
    });
  }, [form, resume.loading, resume.data, overview.loading, overview.data, skills.loading, skills.data, allSkills.loading, allSkills.data]);

  if (!form) return <Screen><TopBar title="Chuẩn bị CV" back />{resume.error || overview.error ? <ErrorBox text={resume.error ?? overview.error ?? ''} /> : <Loading />}</Screen>;
  const items = checklist(form);
  const doneCount = items.filter(i => i.done).length;
  const set = (k: keyof Form) => (v: string | boolean) => setForm({ ...form, [k]: v });
  const save = async (thenPreview = false) => {
    setBusy(true); setError('');
    try {
      await api('/resumes/me', send('PUT', toPayload(form)));
      if (thenPreview) go(`/cv-ban-nhap${jobId ? `?co-hoi=${jobId}` : ''}`);
      else { toast.show('Đã lưu phần này.'); setOpen(null); feedback.reload(); }
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const editors: Record<string, ReactNode> = {
    contact: <>
      <Field label="Số điện thoại" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
      <Field label="Email" value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholder="ten@email.com" />
    </>,
    summary: <Field label="Mục tiêu nghề nghiệp" value={form.summary} onChangeText={set('summary')} multiline placeholder="Ví dụ: Tìm cơ hội thực tập trong lĩnh vực…" />,
    skills: <>
      <Field label="Học vấn" value={form.education} onChangeText={set('education')} placeholder="Sinh viên năm 1 • Ngành…" />
      <Field label="Kỹ năng (mỗi dòng một kỹ năng)" value={form.skills} onChangeText={set('skills')} multiline placeholder={'Cẩn thận, tỉ mỉ\nExcel cơ bản'} />
    </>,
    project: <>
      <Field label="Tên dự án / hoạt động" value={form.projectTitle} onChangeText={set('projectTitle')} placeholder="Ví dụ: Dự án làm mứt từ trái cây quê nhà" />
      <Field label="Mô tả ngắn" value={form.projectDesc} onChangeText={set('projectDesc')} multiline />
      <Field label="Liên kết minh chứng (không bắt buộc)" value={form.projectUrl} onChangeText={set('projectUrl')} autoCapitalize="none" keyboardType="url" placeholder="github.com/…" />
    </>,
    review: <Checkbox checked={form.reviewed} onChange={set('reviewed')} label="Tôi đã đọc lại toàn bộ CV và sửa lỗi chính tả." />,
  };

  return (
    <Screen toast={toast.text} footer={<Button onPress={() => save(true)} busy={busy} arrow>Xem bản nháp CV</Button>}>
      <TopBar title="Chuẩn bị CV" subtitle="Hồ sơ cho vị trí thực tập" back right={<IconButton name="folder-open-outline" label="CV đã lưu" onPress={() => go('/cv-da-luu')} />} />
      <Hero>
        <HeroTitle style={{ marginTop: 0 }}>CV của bạn đã sẵn sàng?</HeroTitle>
        <HeroText style={{ marginBottom: 16 }}>{doneCount}/{items.length} phần đã hoàn thiện • chạm từng mục để sửa.</HeroText>
        <Progress value={(doneCount / items.length) * 100} light />
      </Hero>
      <Section>Checklist CV</Section>
      {items.map(i => (
        <View key={i.key} style={{ backgroundColor: C.white, borderRadius: R.lg, marginBottom: 10, ...shadow }}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === i.key }} onPress={() => setOpen(open === i.key ? null : i.key)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, minHeight: 64 }}>
            <CheckDot done={i.done} size={32} />
            <View style={{ flex: 1 }}><B>{i.title}</B><Muted style={{ fontSize: 12.5 }}>{i.hint}</Muted></View>
            <Icon name={open === i.key ? 'chevron-up' : 'create-outline'} size={20} color={C.primary} />
          </Pressable>
          {open === i.key && <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>{editors[i.key]}<Button kind="soft" onPress={() => save(false)} busy={busy}>Lưu phần này</Button></View>}
        </View>
      ))}
      {(feedback.data?.length ?? 0) > 0 && (
        <Note tone="amber" title={`Góp ý cho CV của bạn (${feedback.data!.length})`}>
          {feedback.data!.map(t => (
            <View key={t.key}>
              <T style={{ fontSize: 13.5, marginTop: 4 }}>• {t.text}</T>
              {t.link === 'projects' && <LinkText href="/du-an">Xem gợi ý dự án ›</LinkText>}
            </View>
          ))}
        </Note>
      )}
      {!!error && <ErrorBox text={error} />}
    </Screen>
  );
}

/** HTML của CV để in / xuất PDF. */
function cvHtml(r: Resume, o: Overview) {
  const e = (s: string) => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]!));
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    body{font-family:-apple-system,Roboto,Arial,sans-serif;color:#123D32;padding:36px;line-height:1.5}
    h1{margin:0;font-size:26px;letter-spacing:.5px} h2{font-size:14px;text-transform:uppercase;color:#087F65;border-bottom:2px solid #E5F4EA;padding-bottom:4px;margin-top:22px}
    .muted{color:#647D77} ul{margin:6px 0;padding-left:20px} a{color:#087F65}
  </style></head><body>
    <h1>${e(o.user.fullName.toUpperCase())}</h1>
    <div class="muted">Sinh viên • ${e(o.profile?.major ?? 'Chưa cập nhật ngành')}</div>
    <div class="muted">${e([r.contact.phone, r.contact.email].filter(Boolean).join(' • '))}</div>
    <h2>Mục tiêu nghề nghiệp</h2><p>${e(r.summary || '')}</p>
    <h2>Học vấn</h2><p>${e(r.education || '')}</p>
    <h2>Kỹ năng</h2><ul>${r.skills.map(s => `<li>${e(s)}</li>`).join('')}</ul>
    <h2>Dự án / kinh nghiệm</h2>${r.projects.map(p => `<p><b>${e(p.title)}</b>${p.description ? ` – ${e(p.description)}` : ''}${p.url ? `<br><a href="${e(p.url)}">${e(p.url)}</a>` : ''}</p>`).join('')}
  </body></html>`;
}

/** Xuất CV ra PDF rồi mở bảng chia sẻ của hệ điều hành (lưu Files/Drive, gửi Zalo, email…). */
async function exportPdf(r: Resume, o: Overview) {
  if (Platform.OS === 'web') {
    // Trình duyệt: mở CV trong cửa sổ mới và gọi hộp thoại in → chọn “Lưu dưới dạng PDF”.
    const w = window.open('', '_blank');
    if (!w) throw new Error('Trình duyệt đã chặn cửa sổ bật lên. Hãy cho phép pop-up để xuất PDF.');
    w.document.write(cvHtml(r, o)); w.document.close(); w.focus();
    setTimeout(() => w.print(), 300);
    return;
  }
  const { uri } = await Print.printToFileAsync({ html: cvHtml(r, o) });
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: r.title ?? 'CV' });
  else await Print.printAsync({ uri });
}

/** Trang CV (khổ giấy) hiển thị trong ứng dụng. */
function Paper({ r, o }: { r: Resume; o: Overview }) {
  const H = ({ children }: { children: string }) => <Text style={{ color: C.primary, fontWeight: '800', fontSize: 12.5, letterSpacing: 0.6, marginTop: 16, marginBottom: 4 }}>{children.toUpperCase()}</Text>;
  return (
    <View style={{ backgroundColor: C.white, borderRadius: 6, padding: 22, ...shadow, elevation: 4 }}>
      <Text style={{ fontSize: 21, fontWeight: '800', color: C.ink }}>{o.user.fullName.toUpperCase()}</Text>
      <Muted style={{ marginTop: 4 }}>Sinh viên • {o.profile?.major ?? 'Chưa cập nhật ngành'}</Muted>
      <Muted style={{ fontSize: 13 }}>{[r.contact.phone, r.contact.email].filter(Boolean).join(' • ')}</Muted>
      <View style={{ height: 2, backgroundColor: C.mint, marginTop: 12 }} />
      <H>Mục tiêu nghề nghiệp</H><T style={{ fontSize: 14 }}>{r.summary || '[Bổ sung mục tiêu thực tập]'}</T>
      <H>Học vấn</H><T style={{ fontSize: 14 }}>{r.education || '[Bổ sung học vấn]'}</T>
      <H>Kỹ năng</H>{r.skills.length ? r.skills.map(s => <T key={s} style={{ fontSize: 14 }}>• {s}</T>) : <Muted>[Bổ sung kỹ năng]</Muted>}
      <H>Dự án / kinh nghiệm</H>
      {r.projects.length ? r.projects.map(p => (
        <View key={p.title}>
          <T style={{ fontSize: 14 }}><B style={{ fontSize: 14 }}>{p.title}</B>{p.description ? ` – ${p.description}` : ''}</T>
          {p.url ? <LinkText onPress={() => Linking.openURL(p.url!)}>{p.url}</LinkText> : null}
        </View>
      )) : <Muted>[Bổ sung dự án, hoạt động hoặc minh chứng]</Muted>}
    </View>
  );
}

/* Màn 20 – Bản nháp CV / xem phiên bản đã lưu (?ban=<id>). */
export function ResumeDraft() {
  const jobId = Number(useParam('co-hoi')) || null;
  const versionId = Number(useParam('ban')) || null;
  const overview = useApi<Overview>('/me/overview');
  const resume = useApi<Resume | null>(versionId ? null : '/resumes/me');
  const versions = useApi<Resume[]>(versionId ? '/resumes' : null);
  const apps = useApi<Application[]>('/applications');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();
  if (overview.loading || resume.loading || versions.loading || apps.loading) return <Screen><TopBar title="Bản nháp CV" back /><Loading /></Screen>;
  const r = versionId ? versions.data?.find(v => v.id === versionId) : resume.data; const o = overview.data;
  if (!r || !o) return <Screen><TopBar title="Bản nháp CV" back /><ErrorBox text={resume.error ?? 'Bạn chưa lưu CV.'} /><Button href="/cv">Chuẩn bị CV</Button></Screen>;
  const pending = (apps.data ?? []).filter(a => ['SAVED', 'PREPARING'].includes(a.status));
  const app = pending.find(a => a.jobId === jobId) ?? pending[0];
  const saveVersion = async () => {
    setBusy(true); setError('');
    try {
      const v = await api<{ data: Resume }>('/resumes/versions', send('POST', {}));
      replace(`/cv-da-luu?moi=${v.data.id}${jobId ? `&co-hoi=${jobId}` : ''}`);
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const pdf = async () => { try { await exportPdf(r, o); } catch (e) { toast.show(errorText(e)); } };
  return (
    <Screen toast={toast.text} footer={versionId ? <Button icon="download-outline" onPress={pdf}>Xuất PDF / chia sẻ</Button> : <FooterRow>
      <Button kind="outline" onPress={() => replace(`/cv${jobId ? `?co-hoi=${jobId}` : ''}`)}>Sửa lại</Button>
      <Button onPress={saveVersion} busy={busy} arrow>Lưu CV</Button>
    </FooterRow>}>
      <TopBar title={versionId ? (r.title ?? 'CV đã lưu') : 'Bản nháp CV'} subtitle={versionId ? 'Phiên bản đã lưu' : 'Kiểm tra thông tin trước khi gửi hồ sơ'} back
        right={<IconButton name="print-outline" label="Xuất PDF" onPress={pdf} />} />
      <Paper r={r} o={o} />
      <Muted style={{ fontSize: 13, marginTop: 14 }}>Bản nháp • Không tự động gửi nhà tuyển dụng{app?.job ? ` • Cho vị trí: ${app.job.title}` : ''}</Muted>
      {!!error && <ErrorBox text={error} />}
    </Screen>
  );
}

/* Màn 34 – CV đã lưu: phiên bản, đặt mặc định, xuất PDF, chia sẻ, dùng để nộp (User flow 09 → 10). */
export function SavedResumes() {
  const fresh = Number(useParam('moi')) || null;
  const jobId = Number(useParam('co-hoi')) || null;
  const { data, loading, error, reload } = useApi<Resume[]>('/resumes');
  const apps = useApi<Application[]>('/applications');
  const overview = useApi<Overview>('/me/overview');
  const toast = useToast();
  const [selected, setSelected] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (loading) return <Screen><TopBar title="CV đã lưu" back /><Loading /></Screen>;
  if (error) return <Screen><TopBar title="CV đã lưu" back /><ErrorBox text={error} onRetry={reload} /></Screen>;
  const list = data ?? [];
  const current = list.find(v => v.id === (selected ?? fresh)) ?? list.find(v => v.isDefault) ?? list[0];
  const freshItem = list.find(v => v.id === fresh);
  const pending = (apps.data ?? []).filter(a => ['SAVED', 'PREPARING'].includes(a.status));
  const app = pending.find(a => a.jobId === jobId) ?? pending[0];
  const makeDefault = async (v: Resume) => { try { await api(`/resumes/${v.id}`, send('PATCH', { isDefault: true })); toast.show('Đã đặt làm CV mặc định.'); reload(); } catch (e) { toast.show(errorText(e)); } };
  const remove = async (v: Resume) => {
    if (confirmDelete !== v.id) { setConfirmDelete(v.id); return; }
    try { await api(`/resumes/${v.id}`, send('DELETE')); setConfirmDelete(null); setSelected(null); toast.show('Đã xóa phiên bản CV.'); reload(); } catch (e) { toast.show(errorText(e)); }
  };
  const share = async (v: Resume) => {
    const message = [`${v.title}`, v.summary, v.skills.length ? `Kỹ năng: ${v.skills.join(', ')}` : '', v.projects.map(p => `Dự án: ${p.title}${p.url ? ` (${p.url})` : ''}`).join('\n')].filter(Boolean).join('\n');
    if (Platform.OS === 'web' && !(navigator as Navigator & { share?: unknown }).share) {
      try { await navigator.clipboard.writeText(message); toast.show('Đã sao chép nội dung CV để dán vào email/tin nhắn.'); } catch { toast.show('Trình duyệt không cho phép sao chép.'); }
      return;
    }
    try { await Share.share({ title: v.title ?? 'CV', message }); } catch { /* người dùng hủy chia sẻ */ }
  };
  const pdf = async (v: Resume) => { if (!overview.data) return; try { await exportPdf(v, overview.data); } catch (e) { toast.show(errorText(e)); } };
  const submit = async () => {
    if (!current) return;
    if (!app) { go('/co-hoi'); return; }
    setBusy(true); setErr('');
    try { await api(`/applications/${app.id}/status`, send('PATCH', { status: 'SUBMITTED', resumeId: current.id, note: `Người dùng tự xác nhận đã nộp hồ sơ bằng “${current.title}”.` })); replace('/ung-tuyen'); }
    catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  const actions: { icon: IconName; label: string; onPress: () => void; danger?: boolean }[] = current ? [
    { icon: 'eye-outline', label: 'Xem', onPress: () => go(`/cv-ban-nhap?ban=${current.id}`) },
    { icon: 'download-outline', label: 'PDF', onPress: () => pdf(current) },
    { icon: 'share-social-outline', label: 'Chia sẻ', onPress: () => share(current) },
    { icon: 'create-outline', label: 'Sửa', onPress: () => go('/cv') },
    ...(!current.isDefault ? [{ icon: 'star-outline' as IconName, label: 'Mặc định', onPress: () => makeDefault(current) }] : []),
    { icon: 'trash-outline', label: confirmDelete === current.id ? 'Chạm lần nữa' : 'Xóa', onPress: () => remove(current), danger: true },
  ] : [];
  return (
    <Screen toast={toast.text} footer={current ? <>
      <Button onPress={submit} busy={busy} arrow>{app ? 'Dùng CV này • Tôi đã nộp hồ sơ' : 'Tìm cơ hội để ứng tuyển'}</Button>
      <Button kind="ghost" href="/cv">+ Tạo / sửa CV</Button>
    </> : undefined}>
      <TopBar title="CV đã lưu" subtitle="Quản lý các phiên bản CV để dùng khi ứng tuyển" back />
      {!!freshItem && <Note>{`✓ Đã lưu “${freshItem.title}”`}</Note>}
      {app?.job && <Note tone="amber">{`Đang ứng tuyển: ${app.job.title}. Chọn CV rồi bấm “Tôi đã nộp hồ sơ” sau khi gửi cho nhà tuyển dụng.`}</Note>}
      <Section>CV của tôi ({list.length})</Section>
      {!list.length && <Empty icon="document-text-outline" title="Chưa có CV đã lưu" text="Hoàn thiện CV rồi bấm “Lưu CV” ở màn bản nháp để lưu phiên bản." action={<Button href="/cv">Chuẩn bị CV</Button>} />}
      {list.map(v => (
        <Card key={v.id} onPress={() => { setSelected(v.id); setConfirmDelete(null); }} selected={current?.id === v.id}>
          <Row style={{ alignItems: 'flex-start', gap: 14 }}>
            <View style={{ width: 44, height: 54, borderRadius: 8, backgroundColor: C.amberBg, alignItems: 'center', justifyContent: 'center' }}><B style={{ color: C.amber, fontSize: 12 }}>PDF</B></View>
            <View style={{ flex: 1 }}>
              <B>{v.title}</B>
              <Muted style={{ fontSize: 12.5 }}>Cập nhật {v.updatedAt ? formatDate(v.updatedAt) : ''} • {v.skills.length} kỹ năng • {v.projects.length} dự án</Muted>
              <Row style={{ marginTop: 8, flexWrap: 'wrap', gap: 6 }}>
                {!!v.isDefault && <Pill tone="dark">Mặc định</Pill>}
                {(v.usedCount ?? 0) > 0 ? <Pill tone="white">Đã dùng nộp {v.usedCount} lần</Pill> : <Pill tone="amber">Chưa dùng</Pill>}
              </Row>
            </View>
          </Row>
        </Card>
      ))}
      {!!current && <>
        <Section>Thao tác với “{current.title}”</Section>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {actions.map(a => (
            <Pressable key={a.label} accessibilityRole="button" accessibilityLabel={a.label} onPress={a.onPress}
              style={({ pressed }) => [{ width: '31%', flexGrow: 1, minHeight: 72, borderRadius: R.md, alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: a.danger && confirmDelete === current.id ? C.dangerBg : C.white, ...shadow }, pressed && { opacity: 0.8 }]}>
              <Icon name={a.icon} size={20} color={a.danger ? C.danger : C.primary} />
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: a.danger ? C.danger : C.ink }}>{a.label}</Text>
            </Pressable>
          ))}
        </View>
        <Hint>“Sửa” mở bản đang soạn; sau khi sửa, bấm “Lưu CV” để tạo phiên bản mới. CV không tự động gửi cho nhà tuyển dụng.</Hint>
      </>}
      {!!err && <ErrorBox text={err} />}
    </Screen>
  );
}

