import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BellOff, BellRing, BriefcaseBusiness, CalendarCheck, Check, ChevronRight, FileCheck2, HeartHandshake, LogOut, Mail, Smartphone, Sparkles, ThumbsUp, type LucideIcon } from 'lucide-react';
import { Button, CheckDot, ChipGroup, Empty, ErrorBox, LinkCard, Loading, Note, Pill, Progress, Screen, Sheet, Toast, Toggle, TopBar, useToast } from '../components/ui';
import { useApi } from '../hooks/useApi';
import { api, errorText, send, session } from '../services/api';
import { careerLabel, formatDate, initials, MAJORS, type Digest, type NotificationSettings, type Overview } from '../types/domain';

type Edit = 'info' | 'opportunity' | null;
const OPPORTUNITIES = ['Thực tập gần quê', 'Thực tập ở thành phố lớn', 'Việc làm bán thời gian', 'Làm từ xa'];

/* Màn 19 – Hồ sơ của tôi */
export function Profile() {
  const go = useNavigate();
  const { data, loading, error, reload } = useApi<Overview>('/me/overview');
  const [edit, setEdit] = useState<Edit>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (loading && !data) return <Screen tab="me"><Loading /></Screen>;
  if (error || !data) return <Screen tab="me"><ErrorBox text={error ?? ''} onRetry={reload} /></Screen>;
  const p = data.profile ?? {};
  const prefs = data.preferences ?? { nearHome: false, lowCost: false, notificationEnabled: true };
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true); setErr('');
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const body = edit === 'info'
      ? { fullName: f.fullName, major: f.major, schoolYear: Number(f.schoolYear) }
      : { desiredOpportunity: f.desiredOpportunity, lowCost: f.lowCost === 'on', nearHome: f.nearHome === 'on' };
    try { await api('/profiles/me', send('PUT', body)); setEdit(null); reload(); } catch (x) { setErr(errorText(x)); } finally { setBusy(false); }
  };
  const logout = () => { session.clear(); go('/', { replace: true }); };
  const family = [p.familyOccupations?.join(', '), p.familyPreferred?.length ? `Mong muốn: ${p.familyPreferred.join(', ')}` : ''].filter(Boolean).join(' • ');
  const row = (to: string, label: string, value: string, onClick?: () => void) => onClick
    ? <button key={label} className="pref-row" onClick={onClick}><span><small>{label}</small><b>{value}</b></span><ChevronRight color="var(--primary)" /></button>
    : <Link key={label} to={to} className="pref-row"><span><small>{label}</small><b>{value}</b></span><ChevronRight color="var(--primary)" /></Link>;
  return (
    <Screen tab="me">
      <TopBar title="Hồ sơ của tôi" />
      <button className="card row" style={{ gap: 18 }} onClick={() => setEdit('info')} aria-label="Sửa thông tin cá nhân">
        <span className="avatar lg">{initials(data.user.fullName)}</span>
        <span style={{ flex: 1 }}>
          <b style={{ fontSize: 19, display: 'block' }}>{data.user.fullName}</b>
          <span className="muted small">Năm {p.schoolYear ?? '?'} • {p.major ?? 'Chưa chọn ngành'}</span><br />
          {p.familyContext ? <Pill className="small">{p.familyContext}</Pill> : <span className="link-btn" style={{ minHeight: 0, padding: '6px 0 0' }}>Hoàn thiện hồ sơ</span>}
        </span>
      </button>

      <h3 className="section">Ưu tiên hướng nghiệp</h3>
      {row('/loc-khu-vuc', 'Khu vực ưu tiên', data.homeWard ? `${data.homeWard.name}, ${data.homeWard.province}` : p.priorityArea || p.province || 'Chưa chọn')}
      {row('/nghe-muc-tieu', 'Mục tiêu', careerLabel(data.target) || 'Chưa chọn nghề mục tiêu')}
      {row('', 'Cơ hội mong muốn', p.desiredOpportunity || 'Thực tập gần quê', () => setEdit('opportunity'))}

      <h3 className="section section-icon"><HeartHandshake size={20} /> Gia đình & định hướng</h3>
      <Link to="/gia-dinh?tu=ca-nhan" className={`card family-card ${family ? '' : 'empty-state'}`}>
        <span className="row-icon family"><HeartHandshake size={22} /></span>
        {family ? (
          <span className="family-lines">
            {!!p.familyOccupations?.length && <span><small>Gia đình làm</small><b>{p.familyOccupations.join(', ')}</b></span>}
            {!!p.familyPreferred?.length && <span><small>Mong muốn bạn làm</small><b>{p.familyPreferred.join(', ')}</b></span>}
            {p.familySupport && <span><small>Hỗ trợ chi phí học</small><b>{p.familySupport}</b></span>}
            {p.familyNearHome && <span><small>Làm gần nhà</small><b>{p.familyNearHome}</b></span>}
          </span>
        ) : (
          <span className="family-lines"><span><b>Chưa trả lời</b><small>Không bắt buộc • trả lời 5 câu để so sánh nghề sát hoàn cảnh hơn</small></span></span>
        )}
        <ChevronRight color="var(--primary)" />
      </Link>

      <h3 className="section section-icon"><BellRing size={20} /> Thông báo</h3>
      <Link to="/cai-dat-thong-bao" className={`card notif-card ${prefs.notificationEnabled ? 'on' : 'off'}`} aria-label={`Cài đặt thông báo – ${prefs.notificationEnabled ? 'đang bật' : 'đang tắt'}${data.unread ? `, ${data.unread} thông báo mới` : ''}`}>
        <span className="row-icon bell badge-wrap">
          {prefs.notificationEnabled ? <BellRing size={24} /> : <BellOff size={24} />}
          {data.unread > 0 && <i className="badge">{data.unread}</i>}
        </span>
        <span style={{ flex: 1 }}>
          <span className="between"><b>Cài đặt thông báo</b><Pill tone={prefs.notificationEnabled ? 'mint' : 'amber'}>{prefs.notificationEnabled ? '● ĐANG BẬT' : '○ ĐANG TẮT'}</Pill></span>
          <small>{prefs.notificationEnabled ? 'Nhắc tiến độ lộ trình • nghề & cơ hội mới • trạng thái hồ sơ' : 'Bạn sẽ không nhận nhắc nhở hay tin mới'}</small>
          {data.unread > 0 && <small className="unread">{data.unread} thông báo chưa đọc</small>}
        </span>
        <ChevronRight color="var(--primary)" />
      </Link>
      <Link to="/email-thong-bao" className="link-btn small"><Mail size={15} /> Xem mẫu email thông báo ›</Link>

      <h3 className="section">Hành trình của tôi</h3>
      {row('/lo-trinh', data.roadmapProgress !== null ? `${data.roadmapProgress}% hoàn thành` : 'Chưa tạo', 'Lộ trình của tôi')}
      {row('/da-luu', `${data.saved.careers} nghề • ${data.saved.jobs} cơ hội • ${data.resumeVersions ?? 0} CV • ${data.applications} đơn đang theo dõi`, 'Đã lưu & ứng tuyển')}
      {row('/cv-da-luu', data.resumeVersions ? `${data.resumeVersions} phiên bản đã lưu` : data.hasResume ? 'Có bản nháp, chưa lưu phiên bản' : 'Chưa chuẩn bị', 'CV của tôi')}
      {row('/ky-nang-con-thieu', 'Theo từng nghề bạn quan tâm', 'Kỹ năng còn thiếu')}
      {row('/hoi-nguoi-di-truoc', 'Cựu SV & giảng viên trả lời', 'Hỏi người đi trước')}
      {data.user.role === 'ADMIN' && row('/quan-tri', 'Bảng điều khiển', 'Quản trị')}
      <Button kind="outline" className="logout" onClick={logout}><LogOut size={18} /> Đăng xuất</Button>

      {edit && (
        <Sheet title={edit === 'info' ? 'Thông tin cá nhân' : 'Cơ hội mong muốn'} onClose={() => setEdit(null)}>
          <form onSubmit={submit}>
            {edit === 'info' ? <>
              <label className="field"><span>Họ và tên</span><input name="fullName" defaultValue={data.user.fullName} required minLength={2} /></label>
              <label className="field"><span>Ngành học</span><select name="major" defaultValue={p.major ?? MAJORS[0]}>{MAJORS.map(m => <option key={m}>{m}</option>)}</select></label>
              <label className="field"><span>Năm học</span><select name="schoolYear" defaultValue={p.schoolYear ?? 1}>{[1, 2, 3, 4, 5].map(y => <option key={y} value={y}>Năm {y}</option>)}</select></label>
              <LinkCard to="/gia-dinh?tu=ca-nhan" tone="mint" title="Thông tin gia đình" text="Không bắt buộc • không hỏi thu nhập gia đình" />
            </> : <>
              <label className="field"><span>Cơ hội mong muốn</span><select name="desiredOpportunity" defaultValue={p.desiredOpportunity ?? OPPORTUNITIES[0]}>{OPPORTUNITIES.map(x => <option key={x}>{x}</option>)}</select></label>
              <label className="checkbox"><input type="checkbox" name="nearHome" defaultChecked={prefs.nearHome} />Ưu tiên nghề và cơ hội gần quê</label>
              <label className="checkbox" style={{ marginTop: 10 }}><input type="checkbox" name="lowCost" defaultChecked={prefs.lowCost} />Ưu tiên chi phí di chuyển, lưu trú thấp</label>
            </>}
            {err && <ErrorBox text={err} />}
            <div style={{ marginTop: 20 }}><Button type="submit" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu thay đổi'}</Button></div>
          </form>
        </Sheet>
      )}
    </Screen>
  );
}

/* Màn 24 – Cài đặt thông báo (nội dung + kênh: thông báo đẩy, email) */
export function NotificationSettingsPage() {
  const { data, loading, error } = useApi<NotificationSettings>('/me/notification-settings');
  const [s, setS] = useState<NotificationSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const toast = useToast();
  useEffect(() => { if (data && !s) setS(data); }, [data, s]);
  if (loading || !s) return <Screen><TopBar title="Cài đặt thông báo" back />{error ? <ErrorBox text={error} /> : <Loading />}</Screen>;
  const set = (patch: Partial<NotificationSettings>) => setS({ ...s, ...patch });
  const save = async () => {
    setBusy(true); setErr('');
    try {
      const { lastEmail: _l, ...body } = s; void _l;
      await api('/me/notification-settings', send('PUT', { ...body, notifyEmail: body.notifyEmail?.trim() || null }));
      toast.show('Đã lưu cài đặt thông báo.');
    } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  const items: [keyof NotificationSettings, string, string, LucideIcon, boolean?][] = [
    ['notifyRoadmap', 'Nhắc lộ trình học', 'Việc cần làm trong tuần và hạn hoàn thành', CalendarCheck],
    ['notifyNewJobs', 'Cơ hội thực tập mới', 'Ưu tiên gần quê, phù hợp nghề mục tiêu', BriefcaseBusiness],
    ['notifyApplication', 'Trạng thái ứng tuyển', 'Khi đơn có cập nhật hoặc sắp đến hạn', FileCheck2],
    ['notifyNewCareers', 'Nghề mới phù hợp', 'Báo khi có nghề/cơ hội mới trong ngành và khu vực của bạn', Sparkles, true],
  ];
  return (
    <Screen>
      <TopBar title="Cài đặt thông báo" back />
      <div className="hero">
        <div className="between"><span className="row" style={{ gap: 10 }}><span className="hero-bell">{s.notificationEnabled ? <BellRing size={22} /> : <BellOff size={22} />}</span><Pill tone="dark">{s.notificationEnabled ? 'ĐANG BẬT' : 'ĐANG TẮT'}</Pill></span><Toggle on={s.notificationEnabled} onChange={v => set({ notificationEnabled: v })} label="Bật thông báo" /></div>
        <h2>Nhắc tiến độ mỗi tuần</h2>
        <p>Thứ Hai hằng tuần • 08:00 sáng</p>
      </div>
      <h3 className="section">Chọn nội dung muốn nhận</h3>
      {items.map(([key, title, text, Icon, isNew]) => (
        <button key={key} className="task" role="checkbox" aria-checked={!!s[key]} onClick={() => set({ [key]: !s[key] } as Partial<NotificationSettings>)} disabled={!s.notificationEnabled}>
          <span className={`notif-type ${s[key] ? 'on' : ''}`}><Icon size={20} /></span>
          <span style={{ flex: 1 }}><b>{title} {isNew && <Pill tone="amber" className="small">MỚI</Pill>}</b><small>{text}</small></span>
          <CheckDot done={!!s[key]} size={28} />
        </button>
      ))}
      <h3 className="section">Kênh nhận thông báo</h3>
      <div className="card">
        <div className="between"><span className="row" style={{ gap: 10, flex: 1 }}><span className="notif-type on"><Smartphone size={18} /></span><b>Thông báo đẩy trên điện thoại</b></span><Toggle on={s.pushEnabled} onChange={v => set({ pushEnabled: v })} label="Thông báo đẩy" /></div>
        <hr className="sep" />
        <div className="between"><span className="row" style={{ gap: 10, flex: 1 }}><span className="notif-type on"><Mail size={18} /></span><span><b>Email</b><small className="muted" style={{ display: 'block' }}>Nghề mới, cơ hội mới • tối đa 1 email/tuần</small></span></span><Toggle on={s.emailEnabled} onChange={v => set({ emailEnabled: v })} label="Nhận email" /></div>
      </div>
      <label className="field" style={{ marginTop: 14 }}><span>Email nhận thông báo</span><input type="email" inputMode="email" autoComplete="email" value={s.notifyEmail ?? ''} onChange={e => set({ notifyEmail: e.target.value })} placeholder="ten@email.com" /></label>
      {s.lastEmail && <p className="muted small" style={{ marginTop: -8 }}>Email gần nhất: “{s.lastEmail.subject}” • {formatDate(s.lastEmail.createdAt)}</p>}
      <div style={{ textAlign: 'right' }}><Link to="/email-thong-bao" className="link-btn"><Mail size={16} /> Xem mẫu email ›</Link></div>
      {err && <ErrorBox text={err} />}
      <div className="actions"><Button onClick={save} disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu cài đặt'}</Button></div>
      <Toast text={toast.text} />
    </Screen>
  );
}

/* Màn 36 – Mẫu email thông báo nghề / cơ hội mới */
export function EmailPreview() {
  const { data, loading, error } = useApi<Digest>('/me/email-digest');
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const sendNow = async () => {
    setBusy(true);
    try { const r = await api<{ message: string }>('/me/email-digest', send('POST')); toast.show(r.message); } catch (e) { toast.show(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <TopBar title="Mẫu email thông báo" subtitle="Gửi khi có nghề hoặc cơ hội mới phù hợp với bạn" back />
      {loading && <Loading />}
      {error && <ErrorBox text={error} />}
      {data && (
        <article className="email">
          <div className="row"><span className="avatar sm">MN</span><div><b>Mầm Nghề • Thông báo</b><small className="muted" style={{ display: 'block' }}>đến: {data.to ?? 'chưa nhập email'}</small></div></div>
          <h3 style={{ margin: '14px 0 10px' }}>{data.subject}</h3>
          <hr className="sep" />
          <p className="small">{data.greeting} {data.intro}</p>
          {data.items.map(i => (
            <Link key={`${i.kind}${i.id}`} to={i.kind === 'career' ? `/nghe/${i.id}` : `/co-hoi/${i.id}`} className="email-item">
              <small>{i.kind === 'career' ? 'NGHỀ MỚI' : 'CƠ HỘI MỚI'}</small><b>{i.title}</b><span>{i.detail}</span>
            </Link>
          ))}
          <Button to="/nghe-gan-ban" arrow>Xem trong ứng dụng</Button>
          <p className="muted small" style={{ marginTop: 12 }}>Bạn nhận email này vì đã bật “Nghề mới phù hợp”. <Link to="/cai-dat-thong-bao">Đổi tần suất hoặc hủy nhận ›</Link></p>
        </article>
      )}
      <p className="hint">Mẫu minh họa • tối đa 1 email/tuần, không gửi quảng cáo.</p>
      {data?.to && <div className="actions"><Button kind="outline" onClick={sendNow} disabled={busy}>{busy ? 'Đang gửi…' : 'Gửi thử email này cho tôi'}</Button></div>}
      <Toast text={toast.text} />
    </Screen>
  );
}

/* Màn 28 – Hỏi người đi trước */
type QA = { id: number; question: string; answer: string | null; helpful: number; status: string; mentorName: string | null; createdAt: string; mine: boolean };
type MentorData = { career: { id: number; name: string; shortName?: string | null } | null; mentors: { id: number; name: string; role: string; bio: string; responseDays: number; isSample: boolean }[]; answered: QA[]; mine: QA[] };
export function Mentors() {
  const [params] = useSearchParams();
  const careerId = params.get('nghe');
  const { data, loading, error, reload } = useApi<MentorData>(`/mentors${careerId ? `?careerId=${careerId}` : ''}`);
  const [mentorId, setMentorId] = useState<number | null>(null);
  const [anonymous, setAnonymous] = useState(true);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const toast = useToast();
  const ask = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const r = await api<{ message: string }>('/mentor-questions', send('POST', { question: text, mentorId, careerId: data?.career?.id ?? null, anonymous }));
      setText(''); toast.show(r.message); reload();
    } catch (x) { setErr(errorText(x)); } finally { setBusy(false); }
  };
  const helpful = async (q: QA) => { try { const r = await api<{ message: string }>(`/mentor-questions/${q.id}/helpful`, send('POST')); toast.show(r.message); reload(); } catch (x) { toast.show(errorText(x)); } };
  return (
    <Screen>
      <TopBar title="Hỏi người đi trước" subtitle="Cựu sinh viên & giảng viên • nội dung minh họa" back />
      {data?.career && <Pill>Nghề: {careerLabel(data.career)}</Pill>}
      {loading && <Loading />}
      {error && <ErrorBox text={error} onRetry={reload} />}
      {data && <>
        <h3 className="section">Người có thể trả lời</h3>
        {data.mentors.map(m => (
          <button key={m.id} className={`card mentor ${mentorId === m.id ? 'selected' : ''}`} aria-pressed={mentorId === m.id} onClick={() => setMentorId(mentorId === m.id ? null : m.id)}>
            <span className="avatar sm">{m.name.split(' ').pop()?.[0]}</span>
            <span style={{ flex: 1 }}><b>{m.name} • {m.role}</b><small className="muted" style={{ display: 'block' }}>{m.bio} • trả lời ~{m.responseDays} ngày</small></span>
            <span className={`mini-btn ${mentorId === m.id ? '' : 'ghost'}`}>{mentorId === m.id ? <><Check size={13} /> Đã chọn</> : 'Hỏi'}</span>
          </button>
        ))}
        <h3 className="section">Câu hỏi đã được trả lời</h3>
        {!data.answered.length && <p className="muted small">Chưa có câu hỏi nào cho nghề này.</p>}
        {data.answered.map(q => (
          <div key={q.id} className="card">
            <b>{q.question}</b>
            <p className="muted small" style={{ marginTop: 6 }}>“{q.answer}” — {q.mentorName}</p>
            <button className="link-btn small" onClick={() => helpful(q)}><ThumbsUp size={14} /> {q.helpful} bạn thấy hữu ích</button>
          </div>
        ))}
        {data.mine.length > 0 && <>
          <h3 className="section">Câu hỏi của bạn</h3>
          {data.mine.map(q => (
            <div key={q.id} className="card">
              <div className="between"><b>{q.question}</b><Pill tone={q.status === 'ANSWERED' ? 'mint' : 'amber'}>{q.status === 'ANSWERED' ? 'Đã trả lời' : 'Chờ trả lời'}</Pill></div>
              {q.answer && <p className="muted small">“{q.answer}” — {q.mentorName}</p>}
              <p className="muted small">Gửi ngày {formatDate(q.createdAt)}</p>
            </div>
          ))}
        </>}
        <form onSubmit={ask} style={{ marginTop: 18 }}>
          <label className="field"><span>Câu hỏi của bạn {mentorId ? `cho ${data.mentors.find(m => m.id === mentorId)?.name}` : ''}</span>
            <textarea value={text} onChange={e => setText(e.target.value)} minLength={10} maxLength={1000} required placeholder="VD: Làm QC có phải làm ca đêm không?" /></label>
          <label className="checkbox"><input type="checkbox" checked={anonymous} onChange={e => setAnonymous(e.target.checked)} />Ẩn danh tên của bạn • bạn sẽ nhận thông báo khi có trả lời</label>
          {err && <ErrorBox text={err} />}
          <div style={{ marginTop: 16 }}><Button type="submit" disabled={busy || text.trim().length < 10}>{busy ? 'Đang gửi…' : 'Gửi câu hỏi'}</Button></div>
        </form>
      </>}
      <Toast text={toast.text} />
    </Screen>
  );
}

/* Màn 29 – Luyện phỏng vấn */
type IQ = { id: number; category: string; content: string; tip: string; practiced: boolean; note: string | null };
export function Interview() {
  const [params] = useSearchParams();
  const careerId = params.get('nghe');
  const { data, loading, error, reload } = useApi<{ career: { name: string; shortName?: string | null } | null; questions: IQ[]; practiced: number; total: number }>(`/interview${careerId ? `?careerId=${careerId}` : ''}`);
  const [cat, setCat] = useState<string[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const toast = useToast();
  const mark = async (q: IQ, practiced: boolean) => {
    try { await api(`/interview/${q.id}`, send('PUT', { practiced, note: notes[q.id] ?? q.note ?? undefined })); toast.show(practiced ? 'Đã lưu câu trả lời luyện tập.' : 'Đã bỏ đánh dấu.'); reload(); } catch (e) { toast.show(errorText(e)); }
  };
  const cats = [...new Set((data?.questions ?? []).map(q => q.category))];
  const list = (data?.questions ?? []).filter(q => !cat.length || cat.includes(q.category));
  return (
    <Screen>
      <TopBar title="Luyện phỏng vấn" subtitle={data?.career ? `Vị trí: thực tập ${careerLabel(data.career).toLowerCase()}` : 'Câu hỏi thường gặp khi phỏng vấn'} back />
      {loading && <Loading />}
      {error && <ErrorBox text={error} onRetry={reload} />}
      {data && <>
        <div className="hero">
          <h2 style={{ marginTop: 0 }}>{data.practiced} / {data.total} câu đã luyện</h2>
          <p style={{ marginBottom: 14 }}>Luyện 2 câu mỗi ngày để tự tin hơn khi phỏng vấn</p>
          <Progress value={data.total ? (data.practiced / data.total) * 100 : 0} light />
        </div>
        <ChipGroup label="Lọc theo loại câu hỏi" multi options={cats} value={cat} onChange={setCat} />
        {list.map(q => (
          <div key={q.id} className="card" style={{ marginTop: 12 }}>
            <button className="row" style={{ width: '100%', border: 0, background: 'none', padding: 0, textAlign: 'left' }} aria-expanded={open === q.id} onClick={() => setOpen(open === q.id ? null : q.id)}>
              <span style={{ flex: 1 }}><small className="upper-tag">{q.category}</small><b style={{ display: 'block', marginTop: 4 }}>{q.content}</b></span>
              {q.practiced ? <CheckDot done size={28} /> : <ChevronRight color="var(--primary)" />}
            </button>
            {open === q.id && (
              <div className="accordion-body">
                <Note><b>Gợi ý trả lời</b><span>{q.tip}</span></Note>
                <label className="field" style={{ marginTop: 12 }}><span>Câu trả lời nháp của bạn</span><textarea value={notes[q.id] ?? q.note ?? ''} onChange={e => setNotes({ ...notes, [q.id]: e.target.value })} placeholder="Ghi ý chính, tập nói to trong 1–2 phút" /></label>
                <div className="row-actions">
                  {q.practiced && <Button kind="outline" onClick={() => mark(q, false)}>Bỏ đánh dấu</Button>}
                  <Button onClick={() => mark(q, true)}>{q.practiced ? 'Cập nhật' : 'Đã luyện câu này'}</Button>
                </div>
              </div>
            )}
          </div>
        ))}
        {!list.length && <Empty title="Không có câu hỏi" text="Thử bỏ bộ lọc." />}
        <Note tone="amber"><b>Mẹo: trả lời theo mô hình STAR</b><span>Tình huống → Nhiệm vụ → Hành động → Kết quả; mỗi câu khoảng 1–2 phút.</span></Note>
      </>}
      <Toast text={toast.text} />
    </Screen>
  );
}

/* Quản trị (chỉ vai trò ADMIN) */
export function Admin() {
  const { data, error, loading } = useApi<{ users: number; careers: number; jobs: number; requests: number }>('/admin/dashboard');
  return (
    <Screen>
      <TopBar title="Bảng điều khiển" subtitle="Quản trị Mầm Nghề" back="/ca-nhan" />
      {loading && <Loading />}
      {error && <ErrorBox text={error} />}
      {data && (
        <div className="grid-2">
          {[['Người dùng', data.users], ['Nghề nghiệp', data.careers], ['Cơ hội', data.jobs], ['Yêu cầu tư vấn', data.requests]].map(([label, n]) => (
            <div key={label} className="tile"><b style={{ fontSize: 30, color: 'var(--primary)' }}>{n}</b><small>{label}</small></div>
          ))}
        </div>
      )}
      <p className="hint">API từ chối các vai trò không phải Quản trị viên.</p>
    </Screen>
  );
}
