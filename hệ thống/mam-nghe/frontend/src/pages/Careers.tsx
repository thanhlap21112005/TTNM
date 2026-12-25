import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Check, Heart, Play, Search, Target } from 'lucide-react';
import { Button, CheckDot, Empty, ErrorBox, LinkCard, Loading, Note, Pill, Screen, Toast, TopBar, useToast } from '../components/ui';
import { useApi } from '../hooks/useApi';
import { api, errorText, send } from '../services/api';
import { careerLabel, type Career, type Overview, type RecommendationSet, type Resource } from '../types/domain';

/** Thứ tự hiển thị theo thiết kế màn 07. */
const CODE_ORDER = ['QC', 'RD', 'KT', 'IT', 'SX', 'NN'];
/** "Hai hướng trong nghề: A và B" / "Ba hướng trong nghề: A, B và C". */
const tracksTitle = (t: { name: string }[]) => `${['', 'Một', 'Hai', 'Ba', 'Bốn'][t.length] ?? 'Các'} hướng trong nghề: ${t.slice(0, -1).map(x => x.name).join(', ')}${t.length > 1 ? ' và ' : ''}${t[t.length - 1].name}`;
const toneOf = (c: Career) => (c.tone === 'amber' ? 'amber' : c.tone === 'blue' ? 'blue' : '');

/* Màn 07 – Khám phá nghề nghiệp */
export function Explore() {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'major' | 'near'>('all');
  const careers = useApi<Career[]>('/careers');
  const overview = useApi<Overview>('/me/overview');
  const major = overview.data?.profile?.major;
  const list = useMemo(() => {
    const text = q.trim().toLowerCase();
    return [...(careers.data ?? [])].sort((a, b) => CODE_ORDER.indexOf(a.code ?? '') - CODE_ORDER.indexOf(b.code ?? '')).filter(c => {
      const hay = `${c.name} ${c.shortName} ${c.subtitle} ${c.category.name} ${c.skills.map(s => s.skill.name).join(' ')}`.toLowerCase();
      if (text && !hay.includes(text)) return false;
      if (filter === 'major') return !!major && (c.majors ?? []).includes(major);
      if (filter === 'near') return c.nearHome;
      return true;
    });
  }, [careers.data, q, filter, major]);

  return (
    <Screen tab="explore">
      <TopBar title="Khám phá nghề nghiệp" subtitle="Thông tin dễ hiểu, có nguồn tham khảo" />
      <label className="search"><Search size={18} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm tên nghề, kỹ năng..." aria-label="Tìm nghề" /></label>
      <div className="chips">
        {([['all', 'Tất cả'], ['major', 'Theo ngành'], ['near', 'Gần quê']] as const).map(([k, label]) => (
          <button key={k} className={`chip ${filter === k ? 'on' : ''}`} aria-pressed={filter === k} onClick={() => setFilter(k)}>{label}</button>
        ))}
      </div>
      {filter === 'major' && !major && <Note>Bạn chưa chọn ngành học. <Link to="/ho-so-ban-dau">Cập nhật hồ sơ</Link> để lọc theo ngành.</Note>}
      <div className="between"><h3 className="section">{filter === 'major' && major ? `Nghề cho ngành ${major}` : 'Nghề dành cho bạn'}</h3><span className="muted small">{list.length} nghề</span></div>
      {careers.loading && <Loading />}
      {careers.error && <ErrorBox text={careers.error} onRetry={careers.reload} />}
      {list.map(c => (
        <Link key={c.id} to={`/nghe/${c.id}`} className="card career-row">
          <span className={`code ${toneOf(c)}`}>{c.code}</span>
          <div><h3>{careerLabel(c)}</h3><p className="muted small">{c.subtitle}</p>{c.highlight && <Pill>{c.highlight}</Pill>}</div>
        </Link>
      ))}
      {!careers.loading && !list.length && <Empty title="Không tìm thấy nghề phù hợp" text="Thử từ khóa khác hoặc bỏ bớt bộ lọc." />}
      {filter === 'near' && <LinkCard to="/nghe-gan-ban" tone="mint" title="Nghề đang tuyển gần bạn" text="Theo phường/xã bạn chọn, kèm khoảng cách" />}
      <LinkCard to="/goc-trai-nghiem" tone="mint" title="Góc trải nghiệm nghề" text="Xem một ngày làm việc và nguồn học kỹ năng" />
      <LinkCard to="/hoi-nguoi-di-truoc" tone="mint" title="Chưa thấy nghề bạn quan tâm (VD: marketing)?" text="Hỏi cựu SV & giảng viên – câu trả lời giúp nhóm bổ sung thư viện nghề" />
    </Screen>
  );
}

/* Màn 08 – Chi tiết nghề nghiệp */
export function CareerDetail() {
  const { id } = useParams();
  const go = useNavigate();
  const { data: c, error, loading } = useApi<Career>(`/careers/${id}`);
  const overview = useApi<Overview>('/me/overview');
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (loading) return <Screen><TopBar title="Chi tiết nghề nghiệp" back /><Loading /></Screen>;
  if (error || !c) return <Screen><TopBar title="Chi tiết nghề nghiệp" back /><ErrorBox text={error ?? 'Không tìm thấy nghề.'} /></Screen>;
  const isTarget = overview.data?.profile?.targetCareerId === c.id;
  const video = c.resources?.find(r => r.type === 'video');

  const save = async () => {
    setBusy(true); setErr('');
    try { await api(`/careers/${c.id}/target`, send('PUT')); go('/nghe-muc-tieu'); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  const bookmark = async () => {
    try { await api(`/careers/${c.id}/save`, send('POST')); toast.show('Đã lưu nghề vào mục Đã lưu.'); } catch (e) { toast.show(errorText(e)); }
  };
  return (
    <Screen>
      <TopBar title="Chi tiết nghề nghiệp" back />
      <div className="hero">
        <Pill tone="dark" className="upper">{c.category.name}</Pill>
        <h2>{c.name}</h2>
        <p>{c.description}</p>
      </div>
      <h3 className="section">Một ngày làm việc</h3>
      <div className="video">
        <Link to={`/video/${c.id}`} className="video-frame" aria-label="Xem video một ngày làm việc"><span className="play"><Play size={28} fill="currentColor" /></span></Link>
        <b>{video?.title ?? 'Video minh họa quy trình làm việc'}</b>
        {c.workday && <p className="small" style={{ margin: '8px 0 0' }}>{c.workday}</p>}
        <span className="muted small">Tóm tắt bằng chữ từ chia sẻ của người đi trước • nội dung minh họa</span>
      </div>
      <h3 className="section">Công việc chính</h3>
      <ul className="ticks">{(c.tasks ?? [c.workday]).map(t => <li key={t}>{t}</li>)}</ul>
      <h3 className="section">Kỹ năng cần có</h3>
      <div className="chips" style={{ marginTop: 0 }}>{c.skills.map(s => <Pill key={s.skillId}>{s.skill.name}</Pill>)}</div>
      {c.tracks?.length ? <>
        <h3 className="section">{tracksTitle(c.tracks)}</h3>
        {c.tracks.map((t, i) => (
          <div key={t.name} className="card" style={{ marginTop: i ? 10 : 0 }}>
            <h3 style={{ fontSize: 16 }}>{t.name}</h3>
            <p className="muted small" style={{ margin: '2px 0 0' }}>{t.place}</p>
            <p className="small" style={{ margin: '8px 0' }}><b>Hằng ngày:</b> {t.daily}</p>
            <p className="muted small" style={{ margin: '0 0 6px' }}>Phần mềm cần học</p>
            <div className="chips" style={{ marginTop: 0 }}>{t.software.map(s => <Pill key={s} tone={i ? 'white' : 'amber'}>{s}</Pill>)}</div>
          </div>
        ))}
        <p className="small source">Chưa chắc chọn hướng nào? <Link to={`/hoi-nguoi-di-truoc?nghe=${c.id}`}>Hỏi người đi trước ›</Link></p>
      </> : null}
      {(c.salaryMin || c.careerPath?.length) && <>
        <h3 className="section">Thu nhập & triển vọng</h3>
        <div className="card">
          <div className="between" style={{ alignItems: 'flex-start' }}>
            <div><small className="muted">Lương khởi điểm tham khảo*</small><b style={{ display: 'block', fontSize: 20 }}>{c.salaryMin} – {c.salaryMax} triệu/tháng</b></div>
            {c.stability && <Pill>Ổn định: {c.stability}</Pill>}
          </div>
          {c.careerPath?.length ? <><hr className="sep" /><p className="small" style={{ margin: 0 }}><b>Lộ trình:</b> {c.careerPath.join(' → ')}</p></> : null}
        </div>
      </>}
      <p className="small source">
        {c.sources?.length ? <>Nguồn: {c.sources.map(s => <a key={s.id} href={s.url} target="_blank" rel="noreferrer">{s.label}</a>)}</> : `*Nguồn: ${c.salarySource ?? 'cần bổ sung liên kết kiểm chứng'}`}
      </p>
      <div className="grid-2" style={{ marginTop: 14 }}>
        <Button kind="outline" to={`/hoi-nguoi-di-truoc?nghe=${c.id}`}>Hỏi người đi trước</Button>
        <Button kind="outline" to={`/co-hoi?nghe=${c.id}`}>Xem việc làm</Button>
      </div>
      {err && <ErrorBox text={err} />}
      <div className="actions">
        {isTarget ? <Button to="/nghe-muc-tieu" arrow>Đã là nghề mục tiêu • Tiếp tục</Button> : <Button onClick={save} disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu làm nghề mục tiêu'}</Button>}
        {!isTarget && <Button kind="ghost" onClick={bookmark}><Heart size={18} /> Lưu nghề để so sánh sau</Button>}
      </div>
      <Toast text={toast.text} />
    </Screen>
  );
}

/* Màn 09 – So sánh nghề */
export function Compare() {
  const [params, setParams] = useSearchParams();
  const careers = useApi<Career[]>('/careers');
  const recs = useApi<RecommendationSet>('/recommendations/latest');
  const all = careers.data ?? [];
  const fromQuery = (params.get('ids') ?? '').split(',').map(Number).filter(Boolean);
  const ids = (fromQuery.length ? fromQuery : recs.data?.items.map(i => i.careerId) ?? all.slice(0, 3).map(c => c.id)).slice(0, 3);
  const chosen = ids.map(i => all.find(c => c.id === i)).filter((c): c is Career => !!c);
  const score = (cid: number) => recs.data?.items.find(i => i.careerId === cid)?.score;
  const level = (s?: number) => (s === undefined ? '—' : s >= 80 ? 'Cao' : s >= 65 ? 'Khá' : 'Vừa');
  const toggle = (cid: number) => {
    const next = ids.includes(cid) ? ids.filter(x => x !== cid) : ids.length < 3 ? [...ids, cid] : ids;
    setParams({ ids: next.join(',') }, { replace: true });
  };
  const best = [...chosen].sort((a, b) => (score(b.id) ?? 0) - (score(a.id) ?? 0))[0];
  const rows: [string, (c: Career) => string][] = [
    ['Nhiệm vụ', c => c.compare?.task ?? '—'],
    ['Hợp sở thích', c => level(score(c.id))],
    ['Tính tỉ mỉ', c => c.compare?.detail ?? '—'],
    ['Gắn nông sản', c => c.compare?.agri ?? '—'],
    ['Cần kỹ năng', c => c.compare?.skill ?? '—'],
    ['Môi trường', c => c.compare?.env ?? c.workEnvironment ?? '—'],
    ['Thu nhập*', c => (c.salaryMin ? `${c.salaryMin}–${c.salaryMax} tr` : '—')],
    ['Mức ổn định', c => c.stability ?? '—'],
  ];
  return (
    <Screen>
      <TopBar title="So sánh nghề" subtitle="Chọn hướng phù hợp với ưu tiên của bạn" back />
      <Pill>{chosen.length} NGHỀ ĐÃ CHỌN</Pill>
      {(careers.loading || recs.loading) && <Loading />}
      {careers.error && <ErrorBox text={careers.error} />}
      {chosen.length > 0 && (
        <table className="compare">
          <thead><tr><th>Tiêu chí</th>{chosen.map(c => <th key={c.id}><Link to={`/nghe/${c.id}`} className="pill mint">{c.code === 'SX' ? 'Sản xuất' : c.code === 'RD' ? 'R&D' : c.code}</Link></th>)}</tr></thead>
          <tbody>{rows.map(([label, get]) => <tr key={label}><td>{label}</td>{chosen.map(c => <td key={c.id}>{get(c)}</td>)}</tr>)}</tbody>
        </table>
      )}
      {best && <Note>Gợi ý: {careerLabel(best).toLowerCase()} {score(best.id) !== undefined ? 'phù hợp lựa chọn của bạn nhất.' : 'là lựa chọn đáng tìm hiểu.'} <Link to={`/nghe/${best.id}`}>Xem chi tiết →</Link></Note>}
      <p className="small source">*Thu nhập khởi điểm tham khảo (triệu đồng/tháng) • số liệu minh họa, cần thay bằng nguồn kiểm chứng.</p>
      <LinkCard to={`/chon-nghe?ids=${ids.join(',')}`} title="So sánh theo ưu tiên & mong muốn gia đình" text="Đặt mức ưu tiên cho từng tiêu chí để ra điểm phù hợp" />
      <h3 className="section">Đổi nghề so sánh (tối đa 3)</h3>
      <div className="chips" style={{ marginTop: 0 }}>
        {all.map(c => <button key={c.id} className={`chip ${ids.includes(c.id) ? 'on' : ''}`} aria-pressed={ids.includes(c.id)} onClick={() => toggle(c.id)}>{ids.includes(c.id) && <Check size={14} />}{careerLabel(c)}</button>)}
      </div>
    </Screen>
  );
}

/* So sánh các nghề mục tiêu (nghề đã lưu) để chọn hướng theo đuổi */
type SavedTarget = { id: number; name: string; shortName?: string | null; code?: string | null; label: string; isTarget: boolean; progress: number | null };
export function CompareTargets() {
  const go = useNavigate();
  const toast = useToast();
  const saved = useApi<SavedTarget[]>('/me/saved-careers');
  const careers = useApi<Career[]>('/careers');
  const [busy, setBusy] = useState<number | null>(null);
  const [pick, setPick] = useState<number[]>([]);
  const list = saved.data ?? [];
  const detail = (id: number) => (careers.data ?? []).find(c => c.id === id);
  // Mặc định so sánh nghề mục tiêu hiện tại + các nghề đã lưu gần nhất (tối đa 3 cột).
  const defaults = [...list].sort((a, b) => Number(b.isTarget) - Number(a.isTarget)).slice(0, 3).map(s => s.id);
  const ids = (pick.length ? pick : defaults).slice(0, 3);
  const chosen = ids.map(i => list.find(s => s.id === i)).filter((s): s is SavedTarget => !!s);
  const toggle = (id: number) => setPick(p => { const base = p.length ? p : defaults; return base.includes(id) ? base.filter(x => x !== id) : base.length < 3 ? [...base, id] : base; });
  const setTarget = async (s: SavedTarget) => {
    setBusy(s.id);
    try { await api(`/careers/${s.id}/target`, send('PUT')); toast.show(`Đã đặt “${s.label}” làm nghề mục tiêu.`); saved.reload(); }
    catch (e) { toast.show(errorText(e)); } finally { setBusy(null); }
  };
  const rows: [string, (s: SavedTarget) => string][] = [
    ['Nhiệm vụ chính', s => detail(s.id)?.compare?.task ?? detail(s.id)?.subtitle ?? '—'],
    ['Gắn nông sản', s => detail(s.id)?.compare?.agri ?? detail(s.id)?.agricultureRelation ?? '—'],
    ['Cần kỹ năng', s => detail(s.id)?.compare?.skill ?? '—'],
    ['Môi trường', s => detail(s.id)?.compare?.env ?? detail(s.id)?.workEnvironment ?? '—'],
    ['Thu nhập*', s => { const c = detail(s.id); return c?.salaryMin ? `${c.salaryMin}–${c.salaryMax} tr` : '—'; }],
    ['Mức ổn định', s => detail(s.id)?.stability ?? '—'],
    ['Tiến độ lộ trình', s => (s.progress !== null ? `${s.progress}%` : 'Chưa lập')],
  ];
  const colLabel = (s: SavedTarget) => (s.code === 'SX' ? 'Sản xuất' : s.code === 'RD' ? 'R&D' : s.code || careerLabel(s));
  return (
    <Screen>
      <TopBar title="So sánh nghề mục tiêu" subtitle="Đối chiếu các nghề bạn đã lưu để chọn hướng theo đuổi" back="/nghe-muc-tieu" />
      {(saved.loading || careers.loading) && <Loading />}
      {saved.error && <ErrorBox text={saved.error} onRetry={saved.reload} />}
      {!saved.loading && list.length < 2 && (
        <Empty icon={<Target />} title="Cần ít nhất 2 nghề đã lưu" text="Hãy lưu thêm nghề bạn đang cân nhắc để so sánh và chọn nghề mục tiêu phù hợp nhất." action={<Button to="/kham-pha">Khám phá nghề</Button>} />
      )}
      {list.length >= 2 && (
        <>
          <Pill>{chosen.length} NGHỀ ĐANG SO SÁNH</Pill>
          {chosen.length > 0 && (
            <table className="compare">
              <thead><tr><th>Tiêu chí</th>{chosen.map(s => (
                <th key={s.id}><Link to={s.isTarget ? '/nghe-muc-tieu' : `/nghe/${s.id}`} className={`pill ${s.isTarget ? 'dark' : 'mint'}`}>{s.isTarget ? '★ ' : ''}{colLabel(s)}</Link></th>
              ))}</tr></thead>
              <tbody>{rows.map(([label, get]) => <tr key={label}><td>{label}</td>{chosen.map(s => <td key={s.id}>{get(s)}</td>)}</tr>)}</tbody>
              <tfoot><tr><td></td>{chosen.map(s => (
                <td key={s.id}>{s.isTarget
                  ? <span className="pill mint" style={{ display: 'inline-block' }}>Mục tiêu hiện tại</span>
                  : <button className="link-btn small" style={{ padding: 0, minHeight: 0 }} disabled={busy === s.id} onClick={() => setTarget(s)}>{busy === s.id ? 'Đang đặt…' : 'Đặt làm mục tiêu'}</button>}</td>
              ))}</tr></tfoot>
            </table>
          )}
          <p className="small source">*Thu nhập khởi điểm tham khảo (triệu đồng/tháng) • số liệu minh họa, cần nguồn kiểm chứng.</p>
          <LinkCard to={`/chon-nghe?ids=${ids.join(',')}`} tone="mint" title="So sánh theo ưu tiên & mong muốn gia đình" text="Đặt mức ưu tiên cho từng tiêu chí để ra điểm phù hợp" />
          {list.length > chosen.length && (
            <>
              <h3 className="section">Chọn nghề để so sánh (tối đa 3)</h3>
              <div className="chips" style={{ marginTop: 0 }}>
                {list.map(s => <button key={s.id} className={`chip ${ids.includes(s.id) ? 'on' : ''}`} aria-pressed={ids.includes(s.id)} onClick={() => toggle(s.id)}>{ids.includes(s.id) && <Check size={14} />}{careerLabel(s)}</button>)}
              </div>
            </>
          )}
          <div className="actions">
            <Button kind="ghost" onClick={() => go('/nghe-muc-tieu')}>Về nghề mục tiêu</Button>
          </div>
        </>
      )}
      <Toast text={toast.text} />
    </Screen>
  );
}

/* Màn 10 – Nghề mục tiêu của tôi */
export function TargetCareer() {
  const { data, loading, error } = useApi<Overview>('/me/overview');
  if (loading) return <Screen><TopBar title="Nghề mục tiêu của tôi" back="/trang-chu" /><Loading /></Screen>;
  if (error || !data) return <Screen><TopBar title="Nghề mục tiêu của tôi" back="/trang-chu" /><ErrorBox text={error ?? ''} /></Screen>;
  const t = data.target;
  if (!t) return (
    <Screen>
      <TopBar title="Nghề mục tiêu của tôi" back="/trang-chu" />
      <Empty icon={<Target />} title="Chưa có nghề mục tiêu" text="Hãy xem kết quả gợi ý hoặc thư viện nghề và lưu một nghề bạn muốn theo đuổi." action={<Button to={data.assessmentDone ? '/ket-qua' : '/kham-pha'}>Chọn nghề</Button>} />
    </Screen>
  );
  const step = (k: string) => data.journey.find(j => j.key === k)?.done ?? false;
  const items = [
    { n: '01', title: 'Đánh giá kỹ năng', text: 'Xác định điểm mạnh và kỹ năng còn thiếu', to: step('skills') ? '/ket-qua-ky-nang' : '/danh-gia-ky-nang', done: step('skills') },
    { n: '02', title: 'Lập lộ trình học', text: 'Checklist theo tuần, dễ theo dõi', to: '/lo-trinh', done: step('roadmap') },
    { n: '03', title: 'Tìm cơ hội phù hợp', text: 'Ưu tiên thực tập gần quê', to: '/co-hoi', done: step('apply') },
  ];
  const nextItem = items.find(i => !i.done) ?? items[2];
  return (
    <Screen>
      <TopBar title="Nghề mục tiêu của tôi" back="/trang-chu" />
      <Link to={`/nghe/${t.id}`} className="hero" style={{ textDecoration: 'none' }}>
        <Pill tone="dark">ĐÃ LƯU</Pill>
        <h2>{careerLabel(t)}</h2>
        <p>Ngành {t.category.name}</p>
        <p style={{ color: '#fff', fontWeight: 700, marginTop: 14 }}>Bắt đầu hành trình học kỹ năng</p>
        <p className="small" style={{ margin: '4px 0 0' }}>Bạn có thể đổi nghề mục tiêu bất cứ lúc nào.</p>
      </Link>
      <h3 className="section">Bạn muốn làm gì tiếp theo?</h3>
      {items.map(i => (
        <Link key={i.n} to={i.to} className="card step-card">
          {i.done ? <CheckDot done size={52} /> : <span className="rank">{i.n}</span>}
          <div><h3>{i.title}</h3><p className="muted small">{i.text}</p></div>
        </Link>
      ))}
      <LinkCard to="/so-sanh-muc-tieu" title="So sánh các nghề mục tiêu" text="Đối chiếu nghề đã lưu để chọn hướng theo đuổi" />
      <LinkCard to="/ky-nang-con-thieu" tone="mint" title="Kỹ năng còn thiếu của từng nghề" text="Đối chiếu với các nghề bạn đã lưu" />
      <div className="actions">
        <Button to={nextItem.to} arrow>{nextItem.title} ngay</Button>
        <Button kind="ghost" to="/kham-pha">Đổi nghề mục tiêu</Button>
      </div>
    </Screen>
  );
}

/* Màn 18 – Góc trải nghiệm nghề */
export function Experience() {
  const go = useNavigate();
  const [careerId, setCareerId] = useState<number | null>(null);
  const toast = useToast();
  const { data, loading, error } = useApi<{ careerId: number; careers: { id: number; shortName: string | null; name: string; code: string | null }[]; video: Resource | null; resources: Resource[] }>(`/experience${careerId ? `?careerId=${careerId}` : ''}`);
  // Chia sẻ của người đi trước cho nghề đang chọn (câu trả lời được đánh giá hữu ích nhất).
  const sharing = useApi<{ answered: { id: number; question: string; answer: string | null; mentorName: string | null }[] }>(data ? `/mentors?careerId=${data.careerId}` : null);
  const story = sharing.data?.answered.find(a => a.answer);
  const tones = ['', 'amber', 'blue'];
  // Nguồn học nội bộ: phỏng vấn → màn 29, portfolio/dự án → màn 27.
  const internal = (title: string) => (/phỏng vấn/i.test(title) ? `/phong-van?nghe=${data?.careerId}` : /portfolio|dự án|nhật ký/i.test(title) ? `/du-an?nghe=${data?.careerId}` : null);
  return (
    <Screen tab="explore">
      <TopBar title="Góc trải nghiệm nghề" subtitle="Học từ người đã đi làm" />
      {data && (
        <div className="chips" style={{ marginTop: 0 }}>
          {data.careers.map(c => <button key={c.id} className={`chip ${data.careerId === c.id ? 'on' : ''}`} onClick={() => setCareerId(c.id)}>{c.code}</button>)}
        </div>
      )}
      {loading && !data && <Loading />}
      {error && <ErrorBox text={error} />}
      {data && (
        <>
          <h3 className="section">Một ngày làm việc</h3>
          <div className="video">
            <Link to={`/video/${data.careerId}`} className="video-frame" aria-label="Xem video"><span className="play"><Play size={28} fill="currentColor" /></span></Link>
            <b>{data.video?.title ?? 'Một ngày làm việc'}</b>
            <span className="muted small">{data.video?.subtitle ?? 'Video giới thiệu nghề • Nội dung minh họa'}</span>
          </div>
          <h3 className="section">Nguồn học kỹ năng</h3>
          {data.resources.map((r, i) => (
            <button key={r.id} className="card career-row" onClick={() => { const to = internal(r.title); if (to) go(to); else if (r.url) window.open(r.url, '_blank', 'noopener'); else toast.show('Nội dung đang được cố vấn bổ sung liên kết kiểm chứng.'); }}>
              <span className={`letter-tile ${tones[i % 3]}`}>{'ABCDEF'[i]}</span>
              <div><h3>{r.title}</h3><p className="muted small">{r.subtitle}</p></div>
            </button>
          ))}
          {story && (
            <>
              <h3 className="section">Chia sẻ từ người đi trước</h3>
              <div className="card">
                <p className="muted small" style={{ margin: 0 }}>Hỏi: {story.question}</p>
                <p style={{ margin: '8px 0' }}>“{story.answer}”</p>
                <p className="muted small" style={{ margin: 0 }}>— {story.mentorName ?? 'Người đi trước'} • nội dung minh họa</p>
              </div>
            </>
          )}
          <LinkCard to={`/hoi-nguoi-di-truoc?nghe=${data.careerId}`} tone="dark" title="Hỏi người đi trước" text="Cựu SV & giảng viên trả lời câu hỏi của bạn" />
        </>
      )}
      <Toast text={toast.text} />
    </Screen>
  );
}

/* Màn 25 – Xem video trải nghiệm nghề */
export function VideoPage() {
  const { id } = useParams();
  const go = useNavigate();
  const { data: c, loading, error } = useApi<Career>(`/careers/${id}`);
  const overview = useApi<Overview>('/me/overview');
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (loading) return <Screen><TopBar title="Video trải nghiệm nghề" back /><Loading /></Screen>;
  if (error || !c) return <Screen><TopBar title="Video trải nghiệm nghề" back /><ErrorBox text={error ?? 'Không tìm thấy nghề.'} /></Screen>;
  const video = c.resources?.find(r => r.type === 'video');
  const isTarget = overview.data?.profile?.targetCareerId === c.id;
  const save = async () => {
    setBusy(true); setErr('');
    try { await api(`/careers/${c.id}/target`, send('PUT')); go('/nghe-muc-tieu'); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <TopBar title="Video trải nghiệm nghề" back />
      <div className="hero">
        <Pill tone="dark" className="upper">Video • {careerLabel(c)}</Pill>
        <h2>{video?.title ?? `Một ngày làm việc – ${careerLabel(c)}`}</h2>
        <p>{video?.subtitle ?? 'Chia sẻ từ người đang làm nghề • Nội dung minh họa'}</p>
      </div>
      <div className="video" style={{ marginTop: 16 }}>
        {video?.url
          ? <video className="video-frame" src={video.url} controls preload="metadata" />
          : <button className="video-frame" onClick={() => setPlaying(!playing)} aria-pressed={playing} aria-label={playing ? 'Tạm dừng' : 'Phát'}><span className="play"><Play size={28} fill="currentColor" /></span></button>}
        <b>{playing ? 'Đang phát bản tóm tắt bằng chữ' : 'Video minh họa quy trình làm việc'}</b>
        {(playing || !video?.url) && <p className="small" style={{ margin: '8px 0 0' }}>{c.workday}</p>}
      </div>
      <h3 className="section">Bạn sẽ thấy trong video</h3>
      <ul className="ticks">{(c.tasks ?? []).map(t => <li key={t}>{t}</li>)}</ul>
      <h3 className="section">Kỹ năng cần có</h3>
      <div className="chips" style={{ marginTop: 0 }}>{c.skills.map(s => <Pill key={s.skillId}>{s.skill.name}</Pill>)}</div>
      <p className="small source">{video?.url ? 'Nguồn: video do cựu sinh viên chia sẻ, đã được giảng viên bộ môn xác nhận.' : 'Nguồn: chưa có video gốc — đang hiển thị tóm tắt bằng chữ (nội dung minh họa).'}</p>
      {err && <ErrorBox text={err} />}
      <div className="actions">
        {isTarget ? <Button to="/nghe-muc-tieu" arrow>Đã là nghề mục tiêu</Button> : <Button onClick={save} disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu làm nghề mục tiêu'}</Button>}
        <Button kind="ghost" to="/goc-trai-nghiem">Góc trải nghiệm: xem thêm video & người chia sẻ</Button>
      </div>
    </Screen>
  );
}
