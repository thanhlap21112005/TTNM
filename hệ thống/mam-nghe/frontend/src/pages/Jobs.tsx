import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { BriefcaseBusiness, ChevronDown, ChevronRight, FileText, Heart, MapPin, Search, Wallet } from 'lucide-react';
import { Button, CheckDot, CostSummary, CourseList, Empty, ErrorBox, LinkCard, Loading, Note, Pill, Screen, Segmented, Toast, TopBar, useToast } from '../components/ui';
import { useApi } from '../hooks/useApi';
import { api, errorText, send } from '../services/api';
import { formatDate, million, PROVINCES, rangeM, STATUS_CHOICES, STATUS_FLOW, STATUS_LABEL, type Application, type AppStatus, type CostRange, type Job, type Overview, type Resume, type Ward } from '../types/domain';

const shortTitle = (j: Job) => j.title.replace('Thực tập kiểm nghiệm chất lượng thực phẩm', 'Thực tập QC thực phẩm');
const place = (j: Job) => (j.remote ? 'Làm từ xa' : j.ward ? `${j.ward.name}, ${j.province}` : j.province);
type JobsResponse = { data: Job[]; area: { wards: { id: number; name: string; province: string }[]; radiusKm: number; home: string | null } };

/** Dòng khoảng cách + chi phí sinh hoạt ngắn gọn dưới mỗi tin. */
function JobMeta({ j }: { j: Job }) {
  if (j.remote) return <p className="meta"><MapPin size={13} /> Làm từ xa • Không phát sinh tiền trọ</p>;
  return <p className="meta"><MapPin size={13} />{j.distanceKm !== null && j.distanceKm !== undefined ? `Cách ${j.distanceKm} km` : j.province}{j.living && <> • <Wallet size={13} /> Sinh hoạt ~{million(j.living.min)}–{million(j.living.max)} tr/th</>}</p>;
}

/* Màn 14 – Cơ hội gần bạn */
export function Jobs() {
  const [params] = useSearchParams();
  const overview = useApi<Overview>('/me/overview');
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [province, setProvince] = useState<string | null>(null);
  const [beginner, setBeginner] = useState(false);
  const [lowCost, setLowCost] = useState(params.get('chi-phi') === '1');
  const [remote, setRemote] = useState(false);
  const [mentor, setMentor] = useState(false);
  const careerId = params.get('nghe');
  useEffect(() => { const t = setTimeout(() => setDebounced(q), 300); return () => clearTimeout(t); }, [q]);
  const home = overview.data?.profile?.priorityArea ?? overview.data?.profile?.province ?? '';
  const area = province ?? home;
  const query = new URLSearchParams({ area: '1', ...(debounced ? { q: debounced } : {}), ...(area ? { province: area } : {}), ...(beginner ? { beginner: '1' } : {}), ...(lowCost ? { lowCost: '1' } : {}), ...(remote ? { remote: '1' } : {}), ...(mentor ? { mentor: '1' } : {}), ...(careerId ? { careerId } : {}) }).toString();
  const [res, setRes] = useState<JobsResponse | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (overview.loading) return;
    let alive = true; setLoading(true); setError('');
    api<JobsResponse>(`/jobs?${query}`).then(r => alive && setRes(r)).catch(e => alive && setError(errorText(e))).finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [query, overview.loading]);
  const wards = res?.area.wards ?? [];
  const areaLabel = wards.length ? `${wards[0].province} • ${wards.length === 1 ? wards[0].name.replace('Phường ', 'P. ') : `${wards.length} phường`}` : 'Chọn phường/xã';

  return (
    <Screen tab="jobs">
      <TopBar title="Cơ hội gần bạn" subtitle="Tìm thực tập và việc làm phù hợp" right={<Link to="/da-luu" className="icon-btn" aria-label="Đã lưu"><Heart size={19} /></Link>} />
      <label className="search"><Search size={18} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Tên vị trí, kỹ năng, phường/xã..." aria-label="Tìm cơ hội" /></label>
      <div className="chips">
        <Link to="/loc-khu-vuc" className={`chip ${wards.length ? 'on' : ''}`}><MapPin size={14} />{areaLabel}<ChevronDown size={14} /></Link>
        {!wards.length && (
          <label className={`chip ${area ? 'on' : ''}`}>
            <select value={area} onChange={e => setProvince(e.target.value)} aria-label="Tỉnh/thành">
              <option value="">Mọi tỉnh</option>
              {PROVINCES.filter(p => p !== 'Khác').map(p => <option key={p}>{p}</option>)}
            </select><ChevronDown size={14} />
          </label>
        )}
        <button className={`chip ${beginner ? 'on' : ''}`} aria-pressed={beginner} onClick={() => setBeginner(!beginner)}>Người mới</button>
        <button className={`chip ${lowCost ? 'on' : ''}`} aria-pressed={lowCost} onClick={() => setLowCost(!lowCost)}>Chi phí thấp</button>
        <button className={`chip ${remote ? 'on' : ''}`} aria-pressed={remote} onClick={() => setRemote(!remote)}>Từ xa</button>
        <button className={`chip ${mentor ? 'on' : ''}`} aria-pressed={mentor} onClick={() => setMentor(!mentor)}>Có hướng dẫn</button>
      </div>
      {wards.length > 0 && <p className="muted small" style={{ margin: '6px 0 0' }}>Trong bán kính {res?.area.radiusKm} km{res?.area.home ? ` • khoảng cách tính từ ${res.area.home}` : ''}</p>}
      <div className="between"><h3 className="section">Gợi ý cơ hội</h3><Link to="/nghe-gan-ban" className="link-btn small">Nghề gần bạn ›</Link></div>
      {careerId && <Note>Đang lọc theo nghề bạn chọn. <Link to="/co-hoi">Xem tất cả</Link></Note>}
      {overview.data && overview.data.applications > 0 && <Link to="/ung-tuyen" className="link-btn" style={{ marginTop: -8 }}>Đơn đang theo dõi ({overview.data.applications}) →</Link>}
      {loading && <Loading />}
      {error && <ErrorBox text={error} />}
      {!loading && res?.data.map(j => (
        <Link key={j.id} to={`/co-hoi/${j.id}`} className="card job-card">
          <div className="between">
            <div><h3>{shortTitle(j)}</h3><p className="muted small">{j.employer.name} • {place(j)}</p><JobMeta j={j} /></div>
            <ChevronRight color="var(--primary)" />
          </div>
          <div className="row">
            <Pill>{j.match !== null ? `Phù hợp: ${j.match}%` : 'Chưa đánh giá'}</Pill>
            {(j.tags ?? []).slice(0, 1).map(t => <Pill key={t} tone="white" className="outline-pill">{t}</Pill>)}
            {j.isSample && <Pill tone="amber">Tin minh họa</Pill>}
          </div>
        </Link>
      ))}
      {!loading && res && !res.data.length && (
        <Empty icon={<BriefcaseBusiness />} title="Chưa có cơ hội phù hợp" text="Hãy mở rộng bán kính, chọn thêm phường/xã hoặc bỏ bớt bộ lọc."
          action={<div className="stack"><Button kind="soft" className="center-text" to="/loc-khu-vuc">Đổi khu vực</Button><Button kind="ghost" onClick={() => { setProvince(''); setBeginner(false); setLowCost(false); setRemote(false); setMentor(false); setQ(''); }}>Xóa bộ lọc</Button></div>} />
      )}
      <Note tone="amber">Tin minh họa • thông tin cơ hội cần kiểm chứng nguồn trước khi ứng tuyển</Note>
    </Screen>
  );
}

/* Màn 15 – Chi tiết cơ hội */
export function JobDetail() {
  const { id } = useParams();
  const go = useNavigate();
  const { data: j, loading, error, setData } = useApi<Job>(`/jobs/${id}`);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (loading) return <Screen><TopBar title="Chi tiết cơ hội" back /><Loading /></Screen>;
  if (error || !j) return <Screen><TopBar title="Chi tiết cơ hội" back /><ErrorBox text={error ?? 'Không tìm thấy cơ hội.'} /></Screen>;
  const m = j.match;
  const sm = j.skillMatch;
  const matchText = sm && sm.total ? `Bạn đáp ứng ${sm.met}/${sm.total} kỹ năng yêu cầu${sm.missing?.length ? ` • còn thiếu: ${sm.missing.map(x => x.name).join(', ')}` : ''}.`
    : m === null ? 'Hãy đánh giá kỹ năng để biết mức phù hợp.' : 'Bạn đã có kỹ năng cơ bản phù hợp vị trí.';
  const prepare = async () => {
    setBusy(true); setErr('');
    try { await api('/applications', send('POST', { jobId: j.id })); go(`/cv?co-hoi=${j.id}`); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  const toggleSave = async () => {
    try {
      await api(`/jobs/${j.id}/save`, send(j.saved ? 'DELETE' : 'POST'));
      setData({ ...j, saved: !j.saved }); toast.show(j.saved ? 'Đã bỏ lưu tin.' : 'Đã lưu tin vào mục Đã lưu.');
    } catch (e) { toast.show(errorText(e)); }
  };
  const company = j.company ?? {};
  return (
    <Screen>
      <TopBar title="Chi tiết cơ hội" back />
      <div className="card">
        <Pill className="upper">{j.type}</Pill>
        <h2 style={{ fontSize: 23, margin: '14px 0 12px', lineHeight: 1.25 }}>{j.title}</h2>
        <p className="muted">{j.employer.name} • {place(j)}</p>
        {j.distanceKm !== null && j.distanceKm !== undefined && <p className="meta"><MapPin size={13} />Cách nơi bạn ở {j.distanceKm} km</p>}
      </div>
      <div className="mint-card" style={{ marginTop: 16 }}>
        <div className="row"><span className="big-score">{m ?? '—'}{m !== null && '%'}</span><b style={{ color: 'var(--primary)', fontSize: 14 }}>Độ phù hợp {j.isSample ? 'minh họa' : 'ước tính'}</b></div>
        <p className="small" style={{ margin: '10px 0 0' }}>{matchText}</p>
      </div>
      <h3 className="section">Yêu cầu công việc • đối chiếu với bạn</h3>
      <ul className="ticks">{(j.requirements ?? [j.description]).map(r => <li key={r}>{r}</li>)}</ul>
      {!!sm?.missing?.length && <h3 className="section">Kỹ năng cần bổ sung • khóa học & chi phí</h3>}
      {sm?.missing?.map(x => (
        <div key={x.skillId} className="gap-row">
          <span className="warn">!</span>
          <div style={{ flex: 1 }}><b>{x.name}</b> — {x.unrated ? 'bạn chưa tự đánh giá' : 'bạn còn thiếu'}
            <CourseList courses={x.courses ?? []} />
            <Link to={j.career ? `/du-an?nghe=${j.career.id}` : '/lo-trinh'} className="link-btn small">+ Thêm kỹ năng này vào lộ trình ›</Link></div>
        </div>
      ))}
      <CostSummary cost={sm?.cost} />
      {(company.industry || company.benefits?.length) && <>
        <h3 className="section">Về đơn vị tuyển dụng</h3>
        <div className="card">
          <h3>{j.employer.name}</h3>
          <p className="muted small">{[company.industry, company.size, j.province].filter(Boolean).join(' • ')}</p>
          {company.benefits?.length ? <p className="small" style={{ color: 'var(--primary)', fontWeight: 700 }}>{company.benefits.map(b => `✓ ${b}`).join('   ')}</p> : null}
          <p className="muted small">{j.publishedAt ? `Ngày đăng ${formatDate(j.publishedAt)}` : ''}{j.deadline ? ` • Hạn nộp ${formatDate(j.deadline)}` : ''}{j.stipend ? ` • ${j.type === 'Việc làm' ? 'Lương' : 'Phụ cấp'} ~${million(j.stipend)} tr/tháng` : ''}</p>
        </div>
      </>}
      <h3 className="section">Chi phí sinh hoạt tại nơi làm việc</h3>
      {j.remote ? <div className="card"><h3 style={{ fontSize: 15 }}>Làm từ xa</h3><p className="muted small">Không phát sinh tiền trọ tại nơi làm.</p></div> : (
        <Link to={`/chi-phi/${j.id}`} className="card" style={{ display: 'block' }}>
          <h3 style={{ fontSize: 15 }}>{j.living ? `Ước tính ${rangeM(j.living)}/tháng nếu thuê trọ` : 'Chưa có dữ liệu chi phí cho khu vực này'}</h3>
          <p className="muted small">{j.stipend ? `${j.type === 'Việc làm' ? 'Lương' : 'Phụ cấp'} ~${million(j.stipend)} tr` : 'Chưa rõ phụ cấp'}{j.commute ? ` • Đi về từ nhà ~${million(j.commute.min)}–${million(j.commute.max)} tr/tháng` : ''}</p>
          <span className="link-btn small" style={{ minHeight: 0 }}>Xem chi tiết chi phí sinh hoạt ›</span>
        </Link>
      )}
      <p className="small source">{j.isSample ? 'Nguồn tin: ví dụ thiết kế, chưa đăng tuyển thực tế' : j.sourceUrl ? <a href={j.sourceUrl} target="_blank" rel="noreferrer">Xem nguồn tin gốc</a> : 'Nguồn tin đã được quản trị viên xác minh'}</p>
      {err && <ErrorBox text={err} />}
      <div className="actions row-actions">
        <Button kind="outline" onClick={toggleSave}><Heart size={18} fill={j.saved ? 'currentColor' : 'none'} /> {j.saved ? 'Đã lưu' : 'Lưu tin'}</Button>
        {j.application
          ? <Button to={`/cv?co-hoi=${j.id}`} arrow>Chuẩn bị CV</Button>
          : <Button onClick={prepare} disabled={busy} arrow>{busy ? 'Đang lưu…' : 'Chuẩn bị ứng tuyển'}</Button>}
      </div>
      <Toast text={toast.text} />
    </Screen>
  );
}

/* Màn 31 – Chi phí sinh hoạt tại nơi làm việc */
type LivingResponse = {
  job: { id: number; title: string; employer: string; remote: boolean; stipend?: number | null };
  ward?: { id: number; name: string; province: string }; living: (CostRange & { items: (CostRange & { key: string; label: string })[]; source: string }) | null;
  stipend?: number; shortfall?: CostRange; commute?: (CostRange & { km: number; minutesOneWay: number; feasible: boolean; from: string }) | null;
  compare?: (CostRange & { province: string })[]; message?: string;
};
export function LivingCost() {
  const { id } = useParams();
  const go = useNavigate();
  const { data, loading, error } = useApi<LivingResponse>(`/jobs/${id}/living-cost`);
  const [mode, setMode] = useState<'rent' | 'commute'>('rent');
  if (loading) return <Screen><TopBar title="Chi phí sinh hoạt" back /><Loading /></Screen>;
  if (error || !data) return <Screen><TopBar title="Chi phí sinh hoạt" back /><ErrorBox text={error ?? 'Không tải được dữ liệu.'} /></Screen>;
  if (!data.living) return <Screen><TopBar title="Chi phí sinh hoạt" subtitle={data.job.title} back /><Empty title="Làm từ xa" text={data.message ?? 'Không phát sinh tiền trọ tại nơi làm.'} /></Screen>;
  const l = data.living; const c = data.commute;
  const stipend = data.stipend ?? 0;
  const total = mode === 'rent' || !c ? l : c;
  const gap = { min: Math.max(0, total.min - stipend), max: Math.max(0, total.max - stipend) };
  const maxBar = Math.max(...(data.compare ?? []).map(x => x.max), l.max);
  return (
    <Screen>
      <TopBar title="Chi phí sinh hoạt" subtitle={`Nơi làm việc: ${data.job.employer} • ${data.ward?.name}, ${data.ward?.province}`} back />
      <Segmented value={mode} onChange={setMode} options={[{ value: 'rent', label: 'Thuê trọ gần nơi làm' }, { value: 'commute', label: c ? `Đi về từ nhà (${c.km} km)` : 'Đi về từ nhà' }]} />
      {mode === 'commute' && !c && <Note>Hãy chọn phường/xã nơi bạn ở để tính chi phí đi về. <Link to="/loc-khu-vuc">Chọn nơi ở</Link></Note>}
      <div className="hero" style={{ marginTop: 14 }}>
        <small style={{ color: '#C5EADB', fontWeight: 800, letterSpacing: '.03em' }}>ƯỚC TÍNH MỖI THÁNG</small>
        <h2 style={{ margin: '6px 0 12px' }}>{rangeM(total)}</h2>
        <span className="hero-tag">{stipend ? `Phụ cấp/lương ${million(stipend)} triệu → ${gap.max ? `cần thêm ~${million(gap.min)}–${million(gap.max)} triệu` : 'đủ trang trải'}` : 'Chưa rõ phụ cấp – hãy hỏi đơn vị tuyển dụng'}</span>
      </div>
      {mode === 'rent' || !c ? <>
        <h3 className="section">Chi tiết ước tính</h3>
        {l.items.map((i, k) => (
          <div key={i.key} className={`cost-row ${k % 2 ? 'alt' : ''}`}><span>{i.label}</span><b>{million(i.min)} – {million(i.max)} tr</b></div>
        ))}
      </> : <>
        <h3 className="section">Đi về hằng ngày từ {c.from}</h3>
        <div className="cost-row"><span>Quãng đường mỗi chiều</span><b>{c.km} km • ~{c.minutesOneWay} phút</b></div>
        <div className="cost-row alt"><span>Xăng + ăn trưa (22 ngày)</span><b>{million(c.min)} – {million(c.max)} tr</b></div>
        {!c.feasible && <Note tone="amber">Quãng đường khá xa để đi về mỗi ngày – nên cân nhắc thuê trọ.</Note>}
      </>}
      {(data.compare?.length ?? 0) > 0 && <>
        <h3 className="section">So với nơi khác</h3>
        {data.compare!.map(x => (
          <div key={x.province} className="bar-row">
            <span className={x.province === data.ward?.province ? 'b' : ''}>{x.province}</span>
            <i><em style={{ width: `${(x.max / maxBar) * 100}%` }} className={x.province === data.ward?.province ? 'on' : ''} /></i>
            <b>{million(x.min)}–{million(x.max)}</b>
          </div>
        ))}
      </>}
      {c && c.feasible && mode === 'rent' && c.max < l.min && <Note tone="amber"><b>Gợi ý: đi về từ nhà tiết kiệm hơn</b><span>Nhà cách {c.km} km → xăng + ăn trưa ~{million(c.min)}–{million(c.max)} triệu/tháng, khoảng {c.minutesOneWay} phút mỗi chiều.</span></Note>}
      <p className="small source">{l.source}</p>
      <div className="actions row-actions">
        <Button kind="outline" to="/da-luu">So sánh tin</Button>
        <Button onClick={() => go(`/co-hoi/${data.job.id}`)} arrow>Chuẩn bị ứng tuyển</Button>
      </div>
    </Screen>
  );
}

/* Màn 32 – Lọc theo phường/xã */
export function AreaFilter() {
  const go = useNavigate();
  const all = useApi<Ward[]>('/wards');
  const mine = useApi<{ homeWardId: number | null; wardIds: number[]; radiusKm: number; province: string | null; jobCounts: Record<number, number> }>('/me/area');
  const [state, setState] = useState<{ province: string; wardIds: number[]; radiusKm: number; homeWardId: number | null } | null>(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (state || !all.data || !mine.data) return;
    const first = all.data.find(w => w.id === mine.data!.wardIds[0] || w.id === mine.data!.homeWardId);
    setState({ province: first?.province ?? mine.data.province ?? all.data[0]?.province ?? 'Vĩnh Long', wardIds: mine.data.wardIds, radiusKm: mine.data.radiusKm, homeWardId: mine.data.homeWardId });
  }, [all.data, mine.data, state]);
  const provinces = useMemo(() => [...new Set((all.data ?? []).map(w => w.province))], [all.data]);
  const preview = useApi<Job[]>(state ? `/jobs?wards=${state.wardIds.join(',')}&radiusKm=${state.radiusKm}` : null);
  if (!state || !all.data) return <Screen><TopBar title="Lọc theo khu vực" back /><Loading />{(all.error || mine.error) && <ErrorBox text={all.error ?? mine.error ?? ''} />}</Screen>;
  const list = all.data.filter(w => w.province === state.province && w.name.toLowerCase().includes(q.trim().toLowerCase()));
  const toggle = (id: number) => setState({ ...state, wardIds: state.wardIds.includes(id) ? state.wardIds.filter(x => x !== id) : [...state.wardIds, id] });
  const radii: [string, number][] = [['≤ 5 km', 5], ['≤ 10 km', 10], ['≤ 20 km', 20], ['Cả tỉnh', 100]];
  const count = state.wardIds.length ? (preview.data?.length ?? null) : null;
  const save = async (wardIds = state.wardIds) => {
    setBusy(true); setError('');
    try { await api('/me/area', send('PUT', { wardIds, radiusKm: state.radiusKm, homeWardId: state.homeWardId })); go('/co-hoi'); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <TopBar title="Lọc theo khu vực" subtitle="Chọn phường/xã để tìm việc gần nơi bạn ở" back />
      <label className="field"><span>Tỉnh / thành phố</span><select value={state.province} onChange={e => setState({ ...state, province: e.target.value })}>{provinces.map(p => <option key={p}>{p}</option>)}</select></label>
      <label className="search"><Search size={18} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm phường / xã…" aria-label="Tìm phường xã" /></label>
      <h3 className="q-title">Khoảng cách tối đa</h3>
      <div className="chips" style={{ marginTop: 8 }}>{radii.map(([label, r]) => <button key={r} className={`chip ${state.radiusKm === r ? 'on' : ''}`} aria-pressed={state.radiusKm === r} onClick={() => setState({ ...state, radiusKm: r })}>{label}</button>)}</div>
      <div className="between" style={{ marginTop: 18 }}><h3 className="q-title" style={{ margin: 0 }}>Phường / xã (chọn nhiều)</h3><b className="small" style={{ color: 'var(--primary)' }}>Đã chọn {state.wardIds.length}</b></div>
      <div style={{ marginTop: 10 }}>
        {list.map(w => (
          <button key={w.id} className={`ward-row ${state.wardIds.includes(w.id) ? 'on' : ''}`} role="checkbox" aria-checked={state.wardIds.includes(w.id)} onClick={() => toggle(w.id)}>
            <CheckDot done={state.wardIds.includes(w.id)} size={22} /><span>{w.name}</span><small>{mine.data?.jobCounts[w.id] ?? 0} tin</small>
          </button>
        ))}
        {!list.length && <p className="muted small">Không có phường/xã phù hợp.</p>}
      </div>
      <label className="field" style={{ marginTop: 16 }}><span>Nơi bạn ở <small style={{ display: 'inline' }}>(để tính khoảng cách & chi phí đi về)</small></span>
        <select value={state.homeWardId ?? ''} onChange={e => setState({ ...state, homeWardId: Number(e.target.value) || null })}>
          <option value="">Chưa chọn</option>{all.data.map(w => <option key={w.id} value={w.id}>{w.name} – {w.province}</option>)}
        </select></label>
      <p className="hint" style={{ textAlign: 'left' }}>Theo đơn vị hành chính cấp xã mới (2 cấp) • danh sách minh họa.</p>
      <LinkCard to={`/nghe-gan-ban?wards=${state.wardIds.join(',')}&r=${state.radiusKm}`} tone="mint" title="Xem nghề đang tuyển gần các phường đã chọn" />
      {error && <ErrorBox text={error} />}
      <div className="actions row-actions">
        <Button kind="outline" onClick={() => { setState({ ...state, wardIds: [] }); save([]); }} disabled={busy}>Xóa lọc</Button>
        <Button onClick={() => save()} disabled={busy} arrow>{busy ? 'Đang lưu…' : `Áp dụng${count !== null ? ` • ${count} tin` : ''}`}</Button>
      </div>
    </Screen>
  );
}

/* Màn 33 – Nghề gần bạn (bản đồ minh họa + danh sách nghề đang tuyển) */
type Nearby = {
  groups: { careerId: number; name: string; code?: string | null; count: number; minKm: number | null; maxKm: number | null; remote: boolean; tag: string }[];
  points: { jobId: number; careerId: number; code?: string | null; lat: number; lng: number }[];
  center: { lat: number; lng: number } | null; home: { lat: number; lng: number; name: string } | null; radiusKm: number; wards: { id: number; name: string }[];
};
function MiniMap({ d }: { d: Nearby }) {
  if (!d.center) return null;
  const W = 350, H = 180, kmPerDegLat = 111, kmPerDegLng = 111 * Math.cos((d.center.lat * Math.PI) / 180);
  const scale = (Math.min(W, H) / 2 - 18) / Math.max(d.radiusKm, 3); // px mỗi km
  const xy = (p: { lat: number; lng: number }) => ({ x: W / 2 + (p.lng - d.center!.lng) * kmPerDegLng * scale, y: H / 2 - (p.lat - d.center!.lat) * kmPerDegLat * scale });
  const byWard = new Map<string, { x: number; y: number; n: number; code: string }>();
  for (const p of d.points) {
    const k = `${p.lat},${p.lng}`; const pos = xy(p);
    byWard.set(k, { ...pos, n: (byWard.get(k)?.n ?? 0) + 1, code: p.code ?? '' });
  }
  const me = xy(d.home ?? d.center);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mini-map" role="img" aria-label={`Bản đồ minh họa: ${d.points.length} tin trong bán kính ${d.radiusKm} km`}>
      <rect width={W} height={H} rx="18" fill="#DCEBE0" />
      <path d={`M-10 ${H * 0.68} C ${W * 0.3} ${H * 0.55}, ${W * 0.6} ${H * 0.9}, ${W + 10} ${H * 0.75}`} stroke="#B9DBE8" strokeWidth="22" fill="none" />
      <path d={`M0 ${H * 0.35} H${W}`} stroke="#fff" strokeWidth="7" /><path d={`M${W * 0.34} 0 V${H}`} stroke="#fff" strokeWidth="7" /><path d={`M${W * 0.72} 0 V${H}`} stroke="#fff" strokeWidth="6" />
      <circle cx={W / 2} cy={H / 2} r={d.radiusKm * scale} fill="rgba(8,127,101,.10)" stroke="#087F65" strokeDasharray="4 4" />
      {[...byWard.values()].map((p, i) => (
        <g key={i}><circle cx={p.x} cy={p.y} r="14" fill="#087F65" /><text x={p.x} y={p.y + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff">{p.n}</text>
          <text x={p.x} y={p.y + 27} textAnchor="middle" fontSize="9" fontWeight="800" fill="#123D32">{p.code}</text></g>
      ))}
      <circle cx={me.x} cy={me.y} r="10" fill="#fff" /><circle cx={me.x} cy={me.y} r="6" fill="#123D32" />
      <text x={me.x} y={me.y - 14} textAnchor="middle" fontSize="9" fontWeight="800" fill="#123D32">Bạn</text>
      <text x={W - 10} y={H - 10} textAnchor="end" fontSize="9" fill="#647D77">Bản đồ minh họa • đường chim bay</text>
    </svg>
  );
}
export function NearbyCareers() {
  const [params] = useSearchParams();
  const q = new URLSearchParams({ ...(params.get('wards') ? { wards: params.get('wards')! } : {}), ...(params.get('r') ? { radiusKm: params.get('r')! } : {}) }).toString();
  const { data, loading, error } = useApi<Nearby>(`/jobs/nearby-careers${q ? `?${q}` : ''}`);
  return (
    <Screen>
      <TopBar title="Nghề gần bạn" subtitle={data?.wards.length ? `Quanh ${data.wards.map(w => w.name.replace('Phường ', 'P. ')).slice(0, 3).join(', ')} • bán kính ${data.radiusKm} km` : 'Theo khu vực bạn chọn'} back />
      {loading && <Loading />}
      {error && <ErrorBox text={error} />}
      {data && !data.center && <Empty icon={<MapPin />} title="Chưa chọn khu vực" text="Chọn phường/xã nơi bạn ở hoặc muốn làm việc để xem nghề đang tuyển gần đó." action={<Button to="/loc-khu-vuc">Chọn khu vực</Button>} />}
      {data?.center && <>
        <MiniMap d={data} />
        <h3 className="section">Nghề đang tuyển nhiều gần bạn</h3>
        {data.groups.map(g => (
          <Link key={g.careerId} to={`/co-hoi?nghe=${g.careerId}`} className="card">
            <div className="between"><h3>{g.name}</h3><Pill tone={g.tag === 'Hợp ngành' ? 'dark' : g.tag === 'Ngành khác' ? 'white' : 'mint'}>{g.tag}</Pill></div>
            <div className="between"><p className="muted small">{g.count} tin{g.minKm !== null ? ` • cách ${g.minKm === g.maxKm ? g.minKm : `${g.minKm}–${g.maxKm}`} km` : ''}{g.remote ? ' • có thể làm từ xa' : ''}</p><ChevronRight size={18} color="var(--primary)" /></div>
          </Link>
        ))}
        {!data.groups.length && <Empty title="Chưa có tin trong bán kính này" text="Hãy mở rộng bán kính hoặc chọn thêm phường/xã." />}
        <p className="hint">Số tin tổng hợp theo phường/xã đã chọn • dữ liệu minh họa.</p>
      </>}
      <div className="actions row-actions">
        <Button kind="outline" to="/loc-khu-vuc">Đổi khu vực</Button>
        <Button to="/co-hoi" arrow>Xem việc làm</Button>
      </div>
    </Screen>
  );
}

/* Màn 30 – Đã lưu (nghề + cơ hội, so sánh nhanh 2 tin theo cùng tiêu chí) */
type SavedCareer = { id: number; name: string; shortName?: string | null; code?: string | null; label: string; savedAt: string; isTarget: boolean; progress: number | null };
export function Saved() {
  const go = useNavigate();
  const careers = useApi<SavedCareer[]>('/me/saved-careers');
  const jobs = useApi<Job[]>('/jobs/saved');
  const apps = useApi<Application[]>('/applications');
  const resumes = useApi<Resume[]>('/resumes');
  const toast = useToast();
  const [pick, setPick] = useState<number[]>([]);
  const list = jobs.data ?? [];
  const chosen = (pick.length ? pick : list.slice(0, 2).map(j => j.id)).map(i => list.find(j => j.id === i)).filter((j): j is Job => !!j);
  const unsaveCareer = async (id: number) => { try { await api(`/careers/${id}/save`, send('DELETE')); careers.reload(); } catch (e) { toast.show(errorText(e)); } };
  const unsaveJob = async (id: number) => { try { await api(`/jobs/${id}/save`, send('DELETE')); setPick(pick.filter(x => x !== id)); jobs.reload(); } catch (e) { toast.show(errorText(e)); } };
  const prepare = async (j: Job) => {
    try { await api('/applications', send('POST', { jobId: j.id })); go(`/cv?co-hoi=${j.id}`); } catch (e) { toast.show(errorText(e)); }
  };
  const rows: [string, (j: Job) => string, ((j: Job) => string)?][] = [
    ['Địa điểm', j => (j.remote ? 'Từ xa' : j.ward?.name.replace('Phường ', 'P. ') ?? j.province)],
    ['Khoảng cách', j => (j.remote ? '—' : j.distanceKm !== null && j.distanceKm !== undefined ? `${j.distanceKm} km` : '—')],
    ['Sinh hoạt/tháng', j => (j.living ? `~${million(j.living.min)}–${million(j.living.max)} tr` : j.remote ? 'Không trọ' : '—'), j => (j.remote ? '' : `/chi-phi/${j.id}`)],
    ['Phụ cấp/lương', j => (j.stipend ? `${million(j.stipend)} tr` : '—')],
    ['Kỹ năng đáp ứng', j => (j.skillMatch?.total ? `${j.skillMatch.met}/${j.skillMatch.total}` : '—')],
    ['Hỗ trợ', j => j.company?.benefits?.[0] ?? (j.tags ?? [])[0] ?? '—'],
    ['Độ phù hợp', j => (j.match !== null ? `${j.match}%` : '—')],
    ['Hạn nộp', j => (j.deadline ? formatDate(j.deadline) : '—')],
  ];
  return (
    <Screen>
      <TopBar title="Đã lưu" subtitle="Nghề, cơ hội và CV bạn quan tâm, xem lại bất cứ lúc nào" back />
      <h3 className="section" style={{ marginTop: 4 }}>Nghề đã lưu ({careers.data?.length ?? 0})</h3>
      {careers.loading && <Loading />}
      {careers.data?.length === 0 && <p className="muted small">Chưa lưu nghề nào. <Link to="/kham-pha">Khám phá nghề</Link></p>}
      {careers.data?.map(c => (
        <div key={c.id} className="pref-row">
          <Link to={c.isTarget ? '/nghe-muc-tieu' : `/nghe/${c.id}`} style={{ flex: 1, textDecoration: 'none', color: 'inherit' }}>
            <b>{c.label}</b><small>{c.isTarget ? `Nghề mục tiêu${c.progress !== null ? ` • Lộ trình ${c.progress}%` : ''}` : `Đã lưu ${formatDate(c.savedAt)} • có thể đổi mục tiêu`}</small>
          </Link>
          {!c.isTarget && <button className="link-btn muted small" onClick={() => unsaveCareer(c.id)} aria-label={`Bỏ lưu ${c.label}`}>Bỏ lưu</button>}
          <ChevronRight color="var(--primary)" />
        </div>
      ))}
      {(careers.data?.length ?? 0) >= 2 && <p className="small" style={{ marginTop: 2 }}><Link to="/so-sanh-muc-tieu">So sánh các nghề mục tiêu ›</Link></p>}
      <h3 className="section">Cơ hội đã lưu • so sánh nhanh</h3>
      {jobs.loading && <Loading />}
      {jobs.error && <ErrorBox text={jobs.error} />}
      {list.length === 0 && !jobs.loading && <Empty icon={<Heart />} title="Chưa lưu cơ hội nào" text="Bấm “Lưu tin” ở trang chi tiết cơ hội để so sánh tại đây." action={<Button to="/co-hoi">Tìm cơ hội</Button>} />}
      {list.length > 2 && (
        <div className="chips" style={{ marginTop: 0 }}>{list.map(j => {
          const on = chosen.some(c => c.id === j.id);
          return <button key={j.id} className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => setPick(on ? chosen.filter(c => c.id !== j.id).map(c => c.id) : [...chosen.map(c => c.id), j.id].slice(-2))}>{shortTitle(j)}</button>;
        })}</div>
      )}
      {chosen.length > 0 && (
        <table className="compare">
          <thead><tr><th>Tiêu chí</th>{chosen.map((j, i) => <th key={j.id}><Link to={`/co-hoi/${j.id}`} className="pill mint">Tin {'AB'[i]} • {j.career?.code ?? ''}</Link></th>)}</tr></thead>
          <tbody>{rows.map(([label, get, link]) => <tr key={label}><td>{label}</td>{chosen.map(j => <td key={j.id}>{link && link(j) ? <Link to={link(j)}>{get(j)}</Link> : get(j)}</td>)}</tr>)}</tbody>
        </table>
      )}
      {chosen.length > 0 && <p className="small source">Thông tin chuẩn hóa từ tin tuyển dụng • dữ liệu minh họa. <button className="link-btn small" style={{ minHeight: 0, padding: 0 }} onClick={() => unsaveJob(chosen[chosen.length - 1].id)}>Bỏ lưu tin {'AB'[chosen.length - 1]}</button></p>}
      <div className="row between" style={{ marginTop: 20 }}>
        <h3 className="section" style={{ margin: 0 }}>CV đã lưu ({resumes.data?.length ?? 0})</h3>
        {(resumes.data?.length ?? 0) > 0 && <Link to="/cv-da-luu" className="link-btn small">Quản lý CV ›</Link>}
      </div>
      {resumes.loading && <Loading />}
      {resumes.error && <ErrorBox text={resumes.error} />}
      {resumes.data?.length === 0 && !resumes.loading && <Empty icon={<FileText />} title="Chưa có CV đã lưu" text="Hoàn thiện CV rồi bấm “Lưu CV” ở màn bản nháp để lưu phiên bản dùng khi ứng tuyển." action={<Button to="/cv">Chuẩn bị CV</Button>} />}
      {resumes.data?.map(v => (
        <Link key={v.id} to={`/cv-da-luu?ban=${v.id}`} className="pref-row" style={{ textDecoration: 'none', color: 'inherit' }}>
          <span className="doc">PDF</span>
          <span style={{ flex: 1 }}>
            <b>{v.title ?? 'CV chưa đặt tên'}</b>
            <small>{v.isDefault ? 'Mặc định • ' : ''}{v.updatedAt ? `Cập nhật ${formatDate(v.updatedAt)} • ` : ''}{v.skills.length} kỹ năng • {v.projects.length} dự án{(v.usedCount ?? 0) > 0 ? ` • đã dùng nộp ${v.usedCount} lần` : ''}</small>
          </span>
          <ChevronRight color="var(--primary)" />
        </Link>
      ))}
      <div className="actions">
        <Button kind="outline" to="/ung-tuyen">Xem đơn ứng tuyển ({apps.data?.length ?? 0})</Button>
        {chosen[0] && <Button onClick={() => prepare(chosen[0])} arrow>Chuẩn bị ứng tuyển Tin A</Button>}
      </div>
      <Toast text={toast.text} />
    </Screen>
  );
}

/* Màn 17 – Đơn ứng tuyển của tôi */
export function Applications() {
  const { data, loading, error, reload } = useApi<Application[]>('/applications');
  const [selected, setSelected] = useState<number | null>(null);
  if (loading) return <Screen><TopBar title="Đơn ứng tuyển của tôi" back /><Loading /></Screen>;
  if (error) return <Screen><TopBar title="Đơn ứng tuyển của tôi" back /><ErrorBox text={error} onRetry={reload} /></Screen>;
  if (!data?.length) return (
    <Screen>
      <TopBar title="Đơn ứng tuyển của tôi" subtitle="Tự cập nhật sau khi nộp hồ sơ" back />
      <Empty icon={<BriefcaseBusiness />} title="Chưa theo dõi cơ hội nào" text="Khi bạn chuẩn bị ứng tuyển một cơ hội, quá trình và trạng thái sẽ hiển thị tại đây." action={<Button to="/co-hoi">Tìm cơ hội</Button>} />
    </Screen>
  );
  const app = data.find(a => a.id === selected) ?? data[0];
  const reached = new Map<AppStatus, string>();
  for (const h of app.history ?? []) if (!reached.has(h.status)) reached.set(h.status, h.createdAt);
  const outcome = !STATUS_FLOW.includes(app.status);
  const flow: AppStatus[] = outcome ? [...STATUS_FLOW.filter(s => reached.has(s)), app.status] : STATUS_FLOW;
  const currentIdx = flow.indexOf(app.status);
  const visible = flow.slice(0, currentIdx + 2);
  const detail = (s: AppStatus, done: boolean) => {
    if (!done) return s === 'WAITING' ? 'Chưa có phản hồi được ghi nhận' : 'Bước tiếp theo';
    if (s === 'SUBMITTED') return 'Người dùng tự xác nhận';
    if (s === 'WAITING') return 'Chưa có phản hồi được ghi nhận';
    const at = reached.get(s); return at ? `Ngày ${formatDate(at)}` : 'Đã ghi nhận';
  };
  return (
    <Screen>
      <TopBar title="Đơn ứng tuyển của tôi" subtitle="Tự cập nhật sau khi nộp hồ sơ" back />
      <div className="hero between" style={{ alignItems: 'flex-start' }}>
        <div><b style={{ fontSize: 44, lineHeight: 1 }}>{String(data.length).padStart(2, '0')}</b><p style={{ marginTop: 6 }}>Đơn đang theo dõi</p></div>
        <Pill tone="dark" className="upper">{STATUS_LABEL[app.status]}</Pill>
      </div>
      {data.length > 1 && (
        <div className="chips">{data.map(a => <button key={a.id} className={`chip ${a.id === app.id ? 'on' : ''}`} onClick={() => setSelected(a.id)}>{a.job ? shortTitle(a.job) : `Hồ sơ #${a.id}`}</button>)}</div>
      )}
      <p className="muted small" style={{ marginTop: 14 }}>{app.job?.title} • {app.job?.employer.name}</p>
      <h3 className="section">Lịch sử hồ sơ</h3>
      <ol className="timeline">
        {visible.map((s, i) => {
          const done = i <= currentIdx;
          return (
            <li key={s}>
              {done ? <CheckDot done /> : <span className="pending-dot" />}
              <div><b>{STATUS_LABEL[s]}</b><small>{detail(s, done)}</small></div>
            </li>
          );
        })}
      </ol>
      <LinkCard to={`/phong-van${app.job?.career ? `?nghe=${app.job.career.id}` : ''}`} tone="mint" title="Chuẩn bị phỏng vấn" text="Câu hỏi thường gặp cho vị trí này và cách trả lời" />
      <div className="actions"><Button to={`/ung-tuyen/${app.id}/trang-thai`}>Cập nhật trạng thái</Button></div>
    </Screen>
  );
}

/* Màn 21 – Cập nhật trạng thái (thủ công) */
export function ApplicationStatusPage() {
  const { id } = useParams();
  const go = useNavigate();
  const { data, loading, error } = useApi<Application[]>('/applications');
  const app = data?.find(a => a.id === Number(id));
  const [status, setStatus] = useState<AppStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (loading) return <Screen><TopBar title="Cập nhật trạng thái" back /><Loading /></Screen>;
  if (error || !app) return <Screen><TopBar title="Cập nhật trạng thái" back /><ErrorBox text={error ?? 'Không tìm thấy hồ sơ.'} /></Screen>;
  const value = status ?? app.status;
  const save = async () => {
    setBusy(true); setErr('');
    try { await api(`/applications/${app.id}/status`, send('PATCH', { status: value })); go(-1); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <TopBar title="Cập nhật trạng thái" subtitle="Ghi nhận thủ công để theo dõi hồ sơ" back />
      <div className="card">
        <p style={{ color: 'var(--primary)', fontWeight: 800, fontSize: 13.5, margin: 0 }}>HỒ SƠ ĐÃ CHỌN</p>
        <h3 style={{ margin: '12px 0 2px' }}>{app.job?.title}</h3>
        <b>{app.job?.employer.name} • {app.job ? place(app.job) : ''}</b>
        <hr style={{ border: 0, borderTop: '1px solid var(--line)', margin: '16px 0' }} />
        <h3 style={{ fontSize: 16, marginBottom: 6 }}>Chọn trạng thái mới</h3>
        {STATUS_CHOICES.map(s => (
          <label key={s} className="radio"><input type="radio" name="status" checked={value === s} onChange={() => setStatus(s)} />{STATUS_LABEL[s]}</label>
        ))}
      </div>
      {err && <ErrorBox text={err} />}
      <div className="actions">
        <p className="muted small">Đây là thao tác ghi nhận thủ công; không kết nối hệ thống tuyển dụng.</p>
        <div className="row-actions">
          <Button kind="outline" onClick={() => go(-1)}>Hủy</Button>
          <Button onClick={save} disabled={busy || value === app.status} arrow>{busy ? 'Đang lưu…' : 'Lưu trạng thái'}</Button>
        </div>
      </div>
    </Screen>
  );
}
