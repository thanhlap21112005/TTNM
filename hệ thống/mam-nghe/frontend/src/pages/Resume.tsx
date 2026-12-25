import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Download, FileText, Pencil, Printer, Share2, Star, Trash2 } from 'lucide-react';
import { Button, CheckDot, Empty, ErrorBox, Loading, Note, Pill, Progress, Screen, Toast, TopBar, useToast } from '../components/ui';
import { useApi } from '../hooks/useApi';
import { api, errorText, send } from '../services/api';
import { careerLabel, formatDate, type Application, type Level, type Overview, type Resume } from '../types/domain';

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
  { key: 'summary', title: 'Giới thiệu bản thân', hint: 'Mục tiêu thực tập rõ ràng', done: f.summary.trim().length >= 20 },
  { key: 'skills', title: 'Kỹ năng & học vấn', hint: 'Liên quan vị trí ứng tuyển', done: !!f.education.trim() && !!f.skills.trim() },
  { key: 'project', title: 'Dự án / sản phẩm', hint: 'Bổ sung liên kết minh chứng', done: !!f.projectTitle.trim() },
  { key: 'review', title: 'Kiểm tra lỗi chính tả', hint: 'Rà soát lần cuối', done: f.reviewed },
] as const;

/* Màn 16 – Chuẩn bị CV (checklist + chỉnh sửa từng phần) */
export function ResumePage() {
  const go = useNavigate();
  const [params] = useSearchParams();
  const jobId = params.get('co-hoi');
  const overview = useApi<Overview>('/me/overview');
  const resume = useApi<Resume | null>('/resumes/me');
  const skills = useApi<{ skillId: number; level: Level }[]>('/skills/me');
  const allSkills = useApi<{ id: number; name: string }[]>('/skills');
  const feedback = useApi<{ key: string; text: string; link?: 'projects' }[]>('/resumes/feedback');
  const [form, setForm] = useState<Form | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  // Điền sẵn từ CV đã lưu, hoặc từ hồ sơ + kỹ năng đã tự đánh giá.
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

  if (!form) return <Screen><TopBar title="Chuẩn bị CV" back /><Loading />{(resume.error || overview.error) && <ErrorBox text={resume.error ?? overview.error ?? ''} />}</Screen>;
  const items = checklist(form);
  const doneCount = items.filter(i => i.done).length;
  const set = (k: keyof Form, v: string | boolean) => { setForm({ ...form, [k]: v }); setSaved(''); };
  const save = async (thenPreview = false) => {
    setBusy(true); setError('');
    try {
      await api('/resumes/me', send('PUT', toPayload(form)));
      if (thenPreview) go(`/cv/ban-nhap${jobId ? `?co-hoi=${jobId}` : ''}`);
      else { setSaved('Đã lưu.'); setOpen(null); feedback.reload(); }
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const field = (k: keyof Form, label: string, props: { placeholder?: string; type?: string; textarea?: boolean } = {}) => (
    <label className="field"><span>{label}</span>
      {props.textarea
        ? <textarea value={String(form[k])} placeholder={props.placeholder} onChange={e => set(k, e.target.value)} />
        : <input type={props.type ?? 'text'} value={String(form[k])} placeholder={props.placeholder} onChange={e => set(k, e.target.value)} />}
    </label>
  );
  const editors: Record<string, JSX.Element> = {
    contact: <>{field('phone', 'Số điện thoại', { type: 'tel' })}{field('email', 'Email', { type: 'email', placeholder: 'ten@email.com' })}</>,
    summary: field('summary', 'Mục tiêu nghề nghiệp', { textarea: true, placeholder: 'Ví dụ: Tìm cơ hội thực tập trong lĩnh vực…' }),
    skills: <>{field('education', 'Học vấn', { placeholder: 'Sinh viên năm 1 • Ngành…' })}{field('skills', 'Kỹ năng (mỗi dòng một kỹ năng)', { textarea: true, placeholder: 'Cẩn thận, tỉ mỉ\nExcel cơ bản' })}</>,
    project: <>{field('projectTitle', 'Tên dự án / hoạt động', { placeholder: 'Ví dụ: Dự án làm mứt từ trái cây quê nhà' })}{field('projectDesc', 'Mô tả ngắn', { textarea: true })}{field('projectUrl', 'Liên kết minh chứng (không bắt buộc)', { placeholder: 'github.com/…' })}</>,
    review: <label className="checkbox" style={{ marginBottom: 12 }}><input type="checkbox" checked={form.reviewed} onChange={e => set('reviewed', e.target.checked)} />Tôi đã đọc lại toàn bộ CV và sửa lỗi chính tả.</label>,
  };

  return (
    <Screen>
      <TopBar title="Chuẩn bị CV" subtitle="Hồ sơ cho vị trí thực tập" back right={<Link to="/cv-da-luu" className="link-btn small">CV đã lưu ›</Link>} />
      <div className="hero">
        <h2 style={{ marginTop: 0 }}>CV của bạn đã sẵn sàng?</h2>
        <p style={{ marginBottom: 18 }}>Hoàn thiện những phần quan trọng trước khi gửi nhà tuyển dụng.</p>
        <Progress value={(doneCount / items.length) * 100} light />
      </div>
      <h3 className="section">Checklist CV</h3>
      {items.map(i => (
        <div key={i.key} className="card">
          <button className="row" style={{ border: 0, background: 'none', padding: 0, width: '100%', textAlign: 'left', gap: 16 }} aria-expanded={open === i.key} onClick={() => setOpen(open === i.key ? null : i.key)}>
            <CheckDot done={i.done} size={36} />
            <span style={{ flex: 1 }}><b style={{ display: 'block' }}>{i.title}</b><small className="muted">{i.hint}</small></span>
            <span className="muted small">{open === i.key ? 'Đóng' : 'Sửa'}</span>
          </button>
          {open === i.key && <div className="accordion-body">{editors[i.key]}<Button kind="soft" className="center-text" onClick={() => save(false)} disabled={busy}>Lưu phần này</Button></div>}
        </div>
      ))}
      {(feedback.data?.length ?? 0) > 0 && (
        <div className="note amber">
          <b>Góp ý cho CV của bạn ({feedback.data!.length})</b>
          {feedback.data!.map(t => <p key={t.key} style={{ margin: '4px 0 0' }}>• {t.text} {t.link === 'projects' && <Link to="/du-an">Xem gợi ý dự án ›</Link>}</p>)}
        </div>
      )}
      {error && <ErrorBox text={error} />}
      {saved && <p className="hint">{saved}</p>}
      <div className="actions"><Button onClick={() => save(true)} disabled={busy}>{busy ? 'Đang lưu…' : 'Xem bản nháp CV'}</Button></div>
    </Screen>
  );
}

/* Màn 20 – Bản nháp CV */
export function ResumeDraft() {
  const go = useNavigate();
  const [params] = useSearchParams();
  const jobId = Number(params.get('co-hoi')) || null;
  const versionId = Number(params.get('ban')) || null;
  const overview = useApi<Overview>('/me/overview');
  const resume = useApi<Resume | null>(versionId ? null : '/resumes/me');
  const versions = useApi<Resume[]>(versionId ? '/resumes' : null);
  const apps = useApi<Application[]>('/applications');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (overview.loading || resume.loading || versions.loading || apps.loading) return <Screen><TopBar title="Bản nháp CV của bạn" back /><Loading /></Screen>;
  const r = versionId ? versions.data?.find(v => v.id === versionId) : resume.data; const o = overview.data;
  if (!r || !o) return <Screen><TopBar title="Bản nháp CV của bạn" back="/cv" /><ErrorBox text={resume.error ?? 'Bạn chưa lưu CV.'} /><Button to="/cv">Chuẩn bị CV</Button></Screen>;
  const pending = (apps.data ?? []).filter(a => ['SAVED', 'PREPARING'].includes(a.status));
  const app = pending.find(a => a.jobId === jobId) ?? pending[0];
  const saveVersion = async () => {
    setBusy(true); setError('');
    try {
      const v = await api<{ data: Resume }>('/resumes/versions', send('POST', {}));
      go(`/cv-da-luu?moi=${v.data.id}${jobId ? `&co-hoi=${jobId}` : ''}`);
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <TopBar title={versionId ? (r.title ?? 'CV đã lưu') : 'Bản nháp CV của bạn'} subtitle={versionId ? 'Phiên bản đã lưu • bấm biểu tượng máy in để lưu PDF' : 'Kiểm tra thông tin trước khi gửi hồ sơ'} back
        right={<button className="icon-btn no-print" aria-label="In hoặc lưu PDF" onClick={() => window.print()}><Printer size={18} /></button>} />
      <article className="paper">
        <h2>{o.user.fullName.toUpperCase()}</h2>
        <p className="muted" style={{ marginTop: 6 }}>Sinh viên • {o.profile?.major ?? 'Chưa cập nhật ngành'}</p>
        <p className="muted small">{[r.contact.phone, r.contact.email].filter(Boolean).join(' • ')}</p>
        <hr />
        <h4>Mục tiêu nghề nghiệp</h4><p>{r.summary || '[Bổ sung mục tiêu thực tập]'}</p>
        <h4>Học vấn</h4><p>{r.education || '[Bổ sung học vấn]'}</p>
        <h4>Kỹ năng</h4>{r.skills.length ? <ul>{r.skills.map(s => <li key={s}>{s}</li>)}</ul> : <p className="muted">[Bổ sung kỹ năng]</p>}
        <h4>Dự án / kinh nghiệm</h4>
        {r.projects.length ? r.projects.map(p => <p key={p.title}><b>{p.title}</b>{p.description && <> – {p.description}</>}{p.url && <><br /><a href={p.url}>{p.url}</a></>}</p>) : <p className="muted">[Bổ sung dự án, hoạt động hoặc minh chứng]</p>}
      </article>
      <p className="muted small no-print" style={{ marginTop: 16 }}>Bản nháp • Không tự động gửi nhà tuyển dụng{app?.job ? ` • Cho vị trí: ${app.job.title}` : ''}</p>
      {error && <ErrorBox text={error} />}
      {!versionId && (
        <div className="actions no-print">
          <Button kind="soft" className="center-text" to={`/cv${jobId ? `?co-hoi=${jobId}` : ''}`}>Quay lại chỉnh sửa</Button>
          <Button onClick={saveVersion} disabled={busy} arrow>{busy ? 'Đang lưu…' : 'Lưu CV'}</Button>
        </div>
      )}
    </Screen>
  );
}

/* Màn 34 – CV đã lưu: quản lý phiên bản, đặt mặc định, tải PDF, chia sẻ, dùng để nộp */
export function SavedResumes() {
  const go = useNavigate();
  const [params] = useSearchParams();
  const fresh = Number(params.get('moi')) || null;
  const openId = Number(params.get('ban')) || null;
  const jobId = Number(params.get('co-hoi')) || null;
  const { data, loading, error, reload } = useApi<Resume[]>('/resumes');
  const apps = useApi<Application[]>('/applications');
  const toast = useToast();
  const [selected, setSelected] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (loading) return <Screen><TopBar title="CV đã lưu" back /><Loading /></Screen>;
  if (error) return <Screen><TopBar title="CV đã lưu" back /><ErrorBox text={error} onRetry={reload} /></Screen>;
  const list = data ?? [];
  const current = list.find(v => v.id === (selected ?? fresh ?? openId)) ?? list.find(v => v.isDefault) ?? list[0];
  const freshItem = list.find(v => v.id === fresh);
  const pending = (apps.data ?? []).filter(a => ['SAVED', 'PREPARING'].includes(a.status));
  const app = pending.find(a => a.jobId === jobId) ?? pending[0];
  const makeDefault = async (v: Resume) => { try { await api(`/resumes/${v.id}`, send('PATCH', { isDefault: true })); toast.show('Đã đặt làm CV mặc định.'); reload(); } catch (e) { toast.show(errorText(e)); } };
  const remove = async (v: Resume) => {
    if (confirmDelete !== v.id) { setConfirmDelete(v.id); return; }
    try { await api(`/resumes/${v.id}`, send('DELETE')); setConfirmDelete(null); setSelected(null); toast.show('Đã xóa phiên bản CV.'); reload(); } catch (e) { toast.show(errorText(e)); }
  };
  const share = async (v: Resume) => {
    const text = [`${v.title}`, v.summary, v.skills.length ? `Kỹ năng: ${v.skills.join(', ')}` : '', v.projects.map(p => `Dự án: ${p.title}${p.url ? ` (${p.url})` : ''}`).join('\n')].filter(Boolean).join('\n');
    try {
      if (navigator.share) await navigator.share({ title: v.title ?? 'CV', text });
      else { await navigator.clipboard.writeText(text); toast.show('Đã sao chép nội dung CV để dán vào email/tin nhắn.'); }
    } catch { /* người dùng hủy chia sẻ */ }
  };
  const submit = async () => {
    if (!current) return;
    if (!app) { go('/co-hoi'); return; }
    setBusy(true); setErr('');
    try { await api(`/applications/${app.id}/status`, send('PATCH', { status: 'SUBMITTED', resumeId: current.id, note: `Người dùng tự xác nhận đã nộp hồ sơ bằng “${current.title}”.` })); go('/ung-tuyen'); }
    catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <TopBar title="CV đã lưu" subtitle="Quản lý các phiên bản CV để dùng khi ứng tuyển" back />
      {freshItem && <Note>✓ Đã lưu “{freshItem.title}”</Note>}
      <h3 className="section">CV của tôi ({list.length})</h3>
      {!list.length && <Empty icon={<FileText />} title="Chưa có CV đã lưu" text="Hoàn thiện CV rồi bấm “Lưu CV” ở màn bản nháp để lưu phiên bản." action={<Button to="/cv">Chuẩn bị CV</Button>} />}
      {list.map(v => (
        <div key={v.id} className={`card cv-card ${current?.id === v.id ? 'selected' : ''}`} role="radio" aria-checked={current?.id === v.id} tabIndex={0}
          onClick={() => setSelected(v.id)} onKeyDown={e => e.key === 'Enter' && setSelected(v.id)}>
          <span className="doc">PDF</span>
          <div style={{ flex: 1 }}>
            <h3>{v.title}</h3>
            <p className="muted small">Cập nhật {v.updatedAt ? formatDate(v.updatedAt) : ''} • {v.skills.length} kỹ năng • {v.projects.length} dự án</p>
            <div className="row" style={{ marginTop: 8, flexWrap: 'wrap', gap: 6 }}>
              {v.isDefault && <Pill tone="dark">Mặc định</Pill>}
              {(v.usedCount ?? 0) > 0 ? <Pill tone="white" className="outline-pill">Đã dùng nộp {v.usedCount} lần</Pill> : <Pill tone="amber">Chưa dùng</Pill>}
            </div>
          </div>
        </div>
      ))}
      {current && <>
        <h3 className="section">Thao tác với “{current.title}”</h3>
        <div className="grid-3">
          <button className="action-tile" onClick={() => go(`/cv/ban-nhap?ban=${current.id}`)}><Download size={18} />Xem / Tải PDF</button>
          <button className="action-tile" onClick={() => share(current)}><Share2 size={18} />Chia sẻ</button>
          <button className="action-tile" onClick={() => go('/cv')}><Pencil size={18} />Chỉnh sửa</button>
          {!current.isDefault && <button className="action-tile" onClick={() => makeDefault(current)}><Star size={18} />Đặt mặc định</button>}
          <button className={`action-tile ${confirmDelete === current.id ? 'danger' : ''}`} onClick={() => remove(current)}><Trash2 size={18} />{confirmDelete === current.id ? 'Bấm lần nữa để xóa' : 'Xóa'}</button>
        </div>
        <p className="hint">“Chỉnh sửa” mở bản đang soạn; sau khi sửa, bấm “Lưu CV” để tạo phiên bản mới. CV không tự động gửi cho nhà tuyển dụng.</p>
      </>}
      {err && <ErrorBox text={err} />}
      <div className="actions">
        <Button kind="outline" to="/cv">+ Tạo / sửa CV</Button>
        {current && <Button onClick={submit} disabled={busy} arrow>{busy ? 'Đang lưu…' : app ? 'Dùng CV này • Tôi đã nộp hồ sơ' : 'Tìm cơ hội để ứng tuyển'}</Button>}
      </div>
      <Toast text={toast.text} />
    </Screen>
  );
}
