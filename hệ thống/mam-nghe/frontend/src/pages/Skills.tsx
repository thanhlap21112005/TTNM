import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FolderKanban, Map as MapIcon, Target } from 'lucide-react';
import { Button, CheckDot, CostSummary, CourseList, Empty, ErrorBox, LinkCard, Loading, Note, Pill, Progress, Ring, Screen, Toast, TopBar, useToast } from '../components/ui';
import { useApi } from '../hooks/useApi';
import { api, errorText, send } from '../services/api';
import { careerLabel, LEVELS, type Career, type Level, type Overview, type Project, type Roadmap, type SkillGap, type SkillReport } from '../types/domain';

/** Nghề đang xét: ?nghe=<id> nếu có, ngược lại là nghề mục tiêu. */
function useCareerParam(overview?: Overview) {
  const [params] = useSearchParams();
  const fromQuery = Number(params.get('nghe')) || null;
  return { careerId: fromQuery ?? overview?.target?.id ?? null, explicit: !!fromQuery };
}

function NoTarget({ title }: { title: string }) {
  return (
    <Screen>
      <TopBar title={title} back="/trang-chu" />
      <Empty icon={<Target />} title="Chưa có nghề mục tiêu" text="Chọn một nghề mục tiêu trước để đánh giá kỹ năng và lập lộ trình." action={<Button to="/kham-pha">Chọn nghề</Button>} />
    </Screen>
  );
}

/* Màn 11 – Đánh giá kỹ năng (Bước 2/4 của hành trình mục tiêu) */
export function SkillAssessment() {
  const go = useNavigate();
  const overview = useApi<Overview>('/me/overview');
  const { careerId: targetId, explicit } = useCareerParam(overview.data);
  const career = useApi<Career>(targetId ? `/careers/${targetId}` : null);
  const mine = useApi<{ skillId: number; level: Level }[]>('/skills/me');
  const [levels, setLevels] = useState<Record<number, Level>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (mine.data) setLevels(Object.fromEntries(mine.data.map(s => [s.skillId, s.level]))); }, [mine.data]);

  if (overview.loading || career.loading) return <Screen><TopBar title="Đánh giá kỹ năng" back /><Loading /></Screen>;
  if (overview.error) return <Screen><TopBar title="Đánh giá kỹ năng" back /><ErrorBox text={overview.error} /></Screen>;
  if (!targetId) return <NoTarget title="Đánh giá kỹ năng" />;
  const c = career.data;
  if (!c) return <Screen><TopBar title="Đánh giá kỹ năng" back /><ErrorBox text={career.error ?? 'Không tải được nghề.'} /></Screen>;
  const allRated = c.skills.every(s => levels[s.skillId]);

  const submit = async () => {
    setBusy(true); setError('');
    try {
      await api('/skill-assessments', send('POST', { careerId: c.id, skills: c.skills.map(s => ({ skillId: s.skillId, level: levels[s.skillId] })) }));
      go(`/ket-qua-ky-nang${explicit ? `?nghe=${c.id}` : ''}`);
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <TopBar title="Đánh giá kỹ năng" subtitle={`${explicit && overview.data?.target?.id !== c.id ? 'Nghề' : 'Mục tiêu'}: ${careerLabel(c)}`} back />
      <Pill>BƯỚC 2 / 4</Pill>
      <div style={{ marginTop: 14 }}><Progress value={50} /></div>
      <h2 className="title" style={{ marginTop: 26 }}>Bạn đang tự tin ở mức nào với các kỹ năng sau?</h2>
      {c.skills.map(s => {
        const lv = levels[s.skillId];
        return (
          <div key={s.skillId} className="card">
            <div className="between">
              <div><h3>{s.skill.name}</h3><p className="muted small">{lv ? LEVELS.find(l => l.value === lv)?.hint : 'Chọn mức phù hợp với bạn'}</p></div>
              {lv === 'KNOWN' && <CheckDot done />}
            </div>
            <div className="levels" role="radiogroup" aria-label={s.skill.name}>
              {LEVELS.map(l => <button key={l.value} role="radio" aria-checked={lv === l.value} className={lv === l.value ? 'on' : ''} onClick={() => setLevels({ ...levels, [s.skillId]: l.value })}>{l.label}</button>)}
            </div>
          </div>
        );
      })}
      {error && <ErrorBox text={error} />}
      <div className="actions">
        <Button onClick={submit} disabled={!allRated || busy}>{busy ? 'Đang lưu…' : 'Xem kết quả đánh giá'}</Button>
        <p className="hint">Đánh giá chỉ mang tính tham khảo</p>
      </div>
    </Screen>
  );
}

/* Màn 12 – Kết quả kỹ năng */
export function SkillResult() {
  const go = useNavigate();
  const overview = useApi<Overview>('/me/overview');
  const { careerId: targetId, explicit } = useCareerParam(overview.data);
  const report = useApi<SkillReport>(targetId ? `/skill-assessments/${targetId}` : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (overview.loading || report.loading) return <Screen><TopBar title="Kết quả kỹ năng" back /><Loading /></Screen>;
  if (!targetId) return <NoTarget title="Kết quả kỹ năng" />;
  const r = report.data;
  if (!r) return <Screen><TopBar title="Kết quả kỹ năng" back /><ErrorBox text={report.error ?? 'Không tải được kết quả.'} /></Screen>;
  if (r.score === null) return (
    <Screen>
      <TopBar title="Kết quả kỹ năng" back="/nghe-muc-tieu" />
      <Empty title="Bạn chưa đánh giá kỹ năng" text="Tự đánh giá 4 kỹ năng chính để biết mức phù hợp hiện tại." action={<Button to={`/danh-gia-ky-nang${explicit ? `?nghe=${targetId}` : ''}`}>Đánh giá ngay</Button>} />
    </Screen>
  );
  const create = async () => {
    setBusy(true); setError('');
    try { await api('/roadmaps', send('POST', { careerId: targetId })); go(`/lo-trinh${explicit ? `?nghe=${targetId}` : ''}`); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <TopBar title="Kết quả kỹ năng" subtitle={`Mục tiêu: ${r.careerName}`} back />
      <Pill tone="amber">TỰ ĐÁNH GIÁ</Pill>
      <div className="card" style={{ marginTop: 18 }}><Ring value={r.score} label="Mức độ phù hợp hiện tại" /></div>
      <h3 className="section">Bạn nên tập trung vào</h3>
      {r.items.map(i => (
        <div key={i.skillId} className="card">
          <h3 style={{ fontSize: 15.5 }}>{i.focusTitle}</h3>
          <p className="muted small" style={{ marginBottom: 12 }}>{i.focusHint}</p>
          <Progress value={i.points} />
          {!!i.courses?.length && <div className="skill-courses"><small className="muted">Khóa học gợi ý để bổ sung <b style={{ color: 'var(--ink)' }}>{i.name}</b>:</small><CourseList courses={i.courses} /></div>}
        </div>
      ))}
      <CostSummary cost={r.cost} />
      <LinkCard to={`/du-an?nghe=${targetId}`} tone="mint" title="Bù kỹ năng còn thiếu bằng dự án thực hành" text="Dự án ngắn 1–2 tuần, có sản phẩm đưa vào CV" />
      {error && <ErrorBox text={error} />}
      <div className="actions">
        <Button onClick={create} disabled={busy} arrow>{busy ? 'Đang tạo…' : 'Tạo lộ trình học 4 tuần'}</Button>
        <Link to="/ky-nang-con-thieu" className="link-btn" style={{ justifyContent: 'center', width: '100%' }}>Xem kỹ năng còn thiếu của các nghề khác ›</Link>
      </div>
    </Screen>
  );
}

/* Màn 13 & 22 – Lộ trình của tôi (cập nhật tiến độ, gợi ý tìm cơ hội khi đã có tiến bộ) */
export function RoadmapPage() {
  const go = useNavigate();
  const overview = useApi<Overview>('/me/overview');
  const maps = useApi<Roadmap[]>('/roadmaps');
  const { careerId: targetId } = useCareerParam(overview.data);
  const roadmap = maps.data?.find(m => m.careerId === targetId) ?? maps.data?.[0];
  const [draft, setDraft] = useState<Record<number, boolean>>({});
  const [week, setWeek] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  const steps = useMemo(() => (roadmap?.steps ?? []).map(s => ({ ...s, completed: draft[s.id] ?? s.completed })), [roadmap, draft]);
  const weeks = [...new Set(steps.map(s => s.week))].sort((a, b) => a - b);
  const currentWeek = weeks.find(w => steps.some(s => s.week === w && !s.completed)) ?? weeks[weeks.length - 1] ?? 1;
  const shownWeek = week ?? currentWeek;
  const pct = steps.length ? Math.round((steps.filter(s => s.completed).length / steps.length) * 100) : 0;
  const dirty = Object.entries(draft).filter(([sid, v]) => roadmap?.steps.find(s => s.id === Number(sid))?.completed !== v);

  if (overview.loading || maps.loading) return <Screen><TopBar title="Lộ trình của tôi" back /><Loading /></Screen>;
  if (maps.error) return <Screen><TopBar title="Lộ trình của tôi" back /><ErrorBox text={maps.error} onRetry={maps.reload} /></Screen>;
  if (!roadmap) {
    if (!targetId) return <NoTarget title="Lộ trình của tôi" />;
    const create = async () => { setBusy(true); try { await api('/roadmaps', send('POST', { careerId: targetId })); maps.reload(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); } };
    return (
      <Screen>
        <TopBar title="Lộ trình của tôi" back="/nghe-muc-tieu" />
        <Empty icon={<MapIcon />} title="Chưa có lộ trình" text={`Tạo lộ trình 4 tuần cho nghề ${careerLabel(overview.data?.target)}.`} action={<Button onClick={create} disabled={busy}>Tạo lộ trình 4 tuần</Button>} />
        {error && <ErrorBox text={error} />}
      </Screen>
    );
  }
  const save = async () => {
    setBusy(true); setError('');
    try {
      const r = await api<{ data: Roadmap }>(`/roadmaps/${roadmap.id}/steps`, send('PATCH', { steps: dirty.map(([sid, completed]) => ({ id: Number(sid), completed })) }));
      maps.setData((maps.data ?? []).map(m => (m.id === r.data.id ? r.data : m)));
      setDraft({}); setWeek(null); setJustSaved(true);
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <TopBar title="Lộ trình của tôi" subtitle={`Mục tiêu: Sẵn sàng thực tập ${careerLabel(roadmap.career).toLowerCase()}`} back="/nghe-muc-tieu" />
      <div className="hero">
        <b style={{ fontSize: 15 }}>Tuần {currentWeek} / {weeks.length}</b>
        <h2 style={{ margin: '12px 0 16px' }}>{pct}% hoàn thành</h2>
        <Progress value={pct} light />
      </div>
      <div className="weeks" role="tablist" aria-label="Chọn tuần">
        {weeks.map(w => {
          const doneW = steps.filter(s => s.week === w).every(s => s.completed);
          return <button key={w} role="tab" aria-selected={w === shownWeek} className={`${w === shownWeek ? 'on' : ''} ${doneW ? 'done' : ''}`} onClick={() => setWeek(w)}>Tuần {w}{doneW ? ' ✓' : ''}</button>;
        })}
      </div>
      <h3 className="section">{shownWeek === currentWeek ? 'Việc cần làm tuần này' : `Việc cần làm tuần ${shownWeek}`}</h3>
      {steps.filter(s => s.week === shownWeek).map(s => (
        <button key={s.id} className={`task ${draft[s.id] !== undefined && draft[s.id] !== roadmap.steps.find(x => x.id === s.id)?.completed ? 'dirty' : ''}`} role="checkbox" aria-checked={s.completed}
          onClick={() => { setJustSaved(false); setDraft({ ...draft, [s.id]: !s.completed }); }}>
          <CheckDot done={s.completed} size={36} />
          <span><b>{s.title}</b><small>{s.detail}</small>{s.projectId && <Pill tone="amber" className="small">Dự án thực hành</Pill>}</span>
        </button>
      ))}
      <LinkCard to={`/du-an?nghe=${roadmap.careerId}`} title="Lập hồ sơ minh chứng" text="Xem dự án thực hành gợi ý cho tuần này" />
      {error && <ErrorBox text={error} />}
      <div className="actions">
        {dirty.length > 0 || pct === 0
          ? <Button onClick={save} disabled={busy || dirty.length === 0}>{busy ? 'Đang lưu…' : 'Cập nhật tiến độ'}</Button>
          : <Button onClick={() => go('/co-hoi')} arrow>Tìm cơ hội phù hợp</Button>}
        {justSaved
          ? <p className="hint">Đã lưu tiến độ. {pct === 100 ? 'Chúc mừng bạn đã hoàn thành lộ trình!' : 'Tiếp tục nhé!'}</p>
          : <p className="hint">Tiến độ đã cập nhật được lưu lại • bận mùa gặt, quay lại vẫn học tiếp từ đây.</p>}
      </div>
    </Screen>
  );
}

/* Màn 35 – Kỹ năng còn thiếu theo từng nghề (nghề mục tiêu, đã lưu, được gợi ý) */
export function SkillGaps() {
  const { data, loading, error, reload } = useApi<SkillGap[]>('/skill-gaps');
  const go = useNavigate();
  const [open, setOpen] = useState<number | null>(null);
  const color = (v: number | null) => (v === null ? 'var(--muted)' : v >= 60 ? 'var(--primary)' : v >= 40 ? 'var(--amber)' : 'var(--danger)');
  return (
    <Screen>
      <TopBar title="Kỹ năng còn thiếu" subtitle="Đối chiếu kỹ năng hiện tại với từng nghề bạn quan tâm" back />
      <Pill>Theo bài tự đánh giá gần nhất</Pill>
      {loading && <Loading />}
      {error && <ErrorBox text={error} onRetry={reload} />}
      {data && !data.length && <Empty icon={<Target />} title="Chưa có nghề để đối chiếu" text="Làm trắc nghiệm hoặc lưu một vài nghề để xem kỹ năng còn thiếu." action={<Button to="/kham-pha">Khám phá nghề</Button>} />}
      {data?.map(g => (
        <div key={g.careerId} className="card" style={{ marginTop: 14 }}>
          <div className="between"><h3>{g.shortName ?? g.name}</h3><b style={{ color: color(g.readiness) }}>{g.readiness === null ? 'Chưa ĐG' : `${g.readiness}%`}</b></div>
          <div style={{ margin: '10px 0' }}><Progress value={g.readiness ?? 0} /></div>
          {g.missing.length ? <>
            <p className="muted small" style={{ margin: '0 0 8px' }}>Còn thiếu {g.missing.length} kỹ năng{g.rated < g.total ? ` • ${g.total - g.rated} kỹ năng chưa tự đánh giá` : ''}:</p>
            <div className="chips" style={{ margin: 0 }}>{g.missing.map(m => <Pill key={m.skillId} tone="amber">{m.name}{m.unrated ? ' (chưa ĐG)' : ''}</Pill>)}</div>
            <CostSummary cost={g.cost} />
            <button className="link-btn" aria-expanded={open === g.careerId} onClick={() => setOpen(open === g.careerId ? null : g.careerId)}>{open === g.careerId ? 'Ẩn khóa học gợi ý ▴' : 'Xem khóa học gợi ý (miễn phí & mất phí) ▾'}</button>
            {open === g.careerId && <div className="skill-courses" style={{ marginTop: 0 }}>{g.missing.map(m => <div key={m.skillId}><h4>{m.name}</h4><CourseList courses={m.courses ?? []} /></div>)}</div>}
          </> : <p className="small" style={{ color: 'var(--primary)', fontWeight: 700 }}>Bạn đã đáp ứng các kỹ năng chính của nghề này.</p>}
          <div className="between" style={{ marginTop: 12 }}>
            <button className="link-btn muted" onClick={() => go(`/danh-gia-ky-nang?nghe=${g.careerId}`)}>{g.rated ? 'Đánh giá lại' : 'Tự đánh giá'}</button>
            {g.suggestion.type === 'projects' && <Link className="link-btn" to={`/du-an?nghe=${g.careerId}`}>{g.suggestion.count} dự án thực hành ›</Link>}
            {g.suggestion.type === 'resources' && <Link className="link-btn" to="/goc-trai-nghiem">Nguồn học ›</Link>}
            {g.suggestion.type === 'roadmap' && <Link className="link-btn" to={`/lo-trinh?nghe=${g.careerId}`}>Lộ trình ›</Link>}
          </div>
        </div>
      ))}
      <p className="hint">Kỹ năng còn thiếu tính theo mức yêu cầu phổ biến trong tin tuyển dụng của từng nghề • học phí là mức tham khảo • dữ liệu minh họa.</p>
    </Screen>
  );
}

/* Màn 27 – Gợi ý dự án thực hành để bù kỹ năng còn thiếu */
export function Projects() {
  const [params] = useSearchParams();
  const careerId = params.get('nghe');
  const { data, loading, error, reload } = useApi<{ career: { id: number; name: string; shortName?: string | null } | null; missing: string[]; projects: Project[] }>(`/projects${careerId ? `?careerId=${careerId}` : ''}`);
  const toast = useToast();
  const [busy, setBusy] = useState<number | null>(null);
  const [evidence, setEvidence] = useState<Record<number, string>>({});
  const add = async (p: Project) => {
    setBusy(p.id);
    try { const r = await api<{ message: string }>(`/projects/${p.id}/roadmap`, send('POST')); toast.show(r.message); reload(); } catch (e) { toast.show(errorText(e)); } finally { setBusy(null); }
  };
  const finish = async (p: Project) => {
    setBusy(p.id);
    try { await api(`/projects/${p.id}`, send('PUT', { status: 'DONE', evidenceUrl: evidence[p.id]?.trim() || null })); toast.show('Đã lưu minh chứng. Bạn có thể đưa dự án vào CV.'); reload(); } catch (e) { toast.show(errorText(e)); } finally { setBusy(null); }
  };
  return (
    <Screen>
      <TopBar title="Dự án thực hành" subtitle={data?.career ? `Nghề: ${careerLabel(data.career)} • Bù kỹ năng còn thiếu` : 'Bù kỹ năng còn thiếu'} back />
      <div className="chips" style={{ marginTop: 0 }}><Pill>Người mới</Pill><Pill>1–2 tuần</Pill><Pill>Làm ở lab / ở nhà</Pill></div>
      {loading && <Loading />}
      {error && <ErrorBox text={error} onRetry={reload} />}
      {data && !data.career && <Empty icon={<FolderKanban />} title="Chưa chọn nghề" text="Chọn nghề mục tiêu để nhận gợi ý dự án." action={<Button to="/kham-pha">Chọn nghề</Button>} />}
      {data?.career && <h3 className="section">Gợi ý cho bạn</h3>}
      {data?.projects.map(p => (
        <div key={p.id} className="card" style={{ marginTop: 12 }}>
          <div className="between">
            <Pill tone={p.level === 'Dễ' ? 'mint' : 'amber'} className="upper">{p.level} • {p.weeks} tuần</Pill>
            {p.status === 'DONE' ? <Pill tone="dark">Đã hoàn thành</Pill> : p.status === 'PLANNED' ? <Pill tone="white">Đã có trong lộ trình</Pill>
              : <button className="mini-btn" onClick={() => add(p)} disabled={busy === p.id}>+ Lộ trình</button>}
          </div>
          <h3 style={{ marginTop: 12 }}>{p.title}</h3>
          <p className="muted small">Rèn: {p.skills.join(' • ')}{p.fillsGap.length ? ` (bù kỹ năng còn thiếu: ${p.fillsGap.join(', ')})` : ''}</p>
          <p className="small">Sản phẩm: {p.output}</p>
          {p.status === 'PLANNED' && (
            <div className="row" style={{ marginTop: 10 }}>
              <input className="input mini" placeholder="Liên kết minh chứng (Drive, GitHub…)" value={evidence[p.id] ?? ''} onChange={e => setEvidence({ ...evidence, [p.id]: e.target.value })} aria-label="Liên kết minh chứng" />
              <button className="mini-btn" onClick={() => finish(p)} disabled={busy === p.id}>Xong</button>
            </div>
          )}
          {p.evidenceUrl && <p className="small"><a href={p.evidenceUrl} target="_blank" rel="noreferrer">Xem minh chứng</a></p>}
        </div>
      ))}
      {data?.career && <Note><b>Lưu minh chứng vào CV</b><span>Đính kèm ảnh, báo cáo hoặc liên kết sau khi hoàn thành, rồi thêm vào mục Dự án của CV.</span></Note>}
      {data?.career && <div className="actions"><Button to={`/lo-trinh?nghe=${data.career.id}`} arrow>Xem lộ trình đã cập nhật</Button><Button kind="ghost" to="/cv">Đưa dự án vào CV</Button></div>}
      <Toast text={toast.text} />
    </Screen>
  );
}
