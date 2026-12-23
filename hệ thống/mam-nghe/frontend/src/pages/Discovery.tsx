import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, Compass } from 'lucide-react';
import { Button, Empty, ErrorBox, Loading, Note, Pill, Progress, Screen, TopBar } from '../components/ui';
import { api, errorText, send } from '../services/api';
import { useApi } from '../hooks/useApi';
import { careerLabel, type RecommendationSet } from '../types/domain';

type Question = { id: number; content: string; position: number; options: { id: number; content: string; description?: string | null }[] };
type Assessment = { id: number; title: string; questions: Question[] };
type Attempt = { id: number; answers: { questionId: number; optionId: number }[] };

/* Màn 05 – Trắc nghiệm 15 câu, lưu từng câu vào máy chủ để làm tiếp sau. */
export function AssessmentPage() {
  const go = useNavigate();
  const [assessment, setAssessment] = useState<Assessment>();
  const [attempt, setAttempt] = useState<Attempt>();
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [index, setIndex] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return; // tránh tạo 2 lượt làm khi React StrictMode chạy effect hai lần
    started.current = true;
    (async () => {
      try {
        const a = (await api<{ data: Assessment }>('/assessments/active')).data;
        const fresh = new URLSearchParams(location.search).get('lam-lai') === '1';
        const t = (await api<{ data: Attempt }>(`/assessments/${a.id}/attempts${fresh ? '?fresh=1' : ''}`, send('POST'))).data;
        const map = Object.fromEntries(t.answers.map(x => [x.questionId, x.optionId]));
        setAssessment(a); setAttempt(t); setAnswers(map);
        const firstOpen = a.questions.findIndex(q => !map[q.id]);
        setIndex(firstOpen === -1 ? a.questions.length - 1 : firstOpen);
      } catch (e) { setError(errorText(e)); }
    })();
  }, []);

  if (error && !assessment) return <Screen><TopBar title="Khám phá bản thân" back="/trang-chu" /><ErrorBox text={error} /></Screen>;
  if (!assessment || !attempt) return <Screen><TopBar title="Khám phá bản thân" back="/trang-chu" /><Loading /></Screen>;

  const total = assessment.questions.length;
  const q = assessment.questions[index];
  const chosen = answers[q.id];
  const last = index === total - 1;

  const next = async () => {
    if (!chosen) return;
    setBusy(true); setError('');
    try {
      await api(`/assessment-attempts/${attempt.id}/answers`, send('PUT', { answers: [{ questionId: q.id, optionId: chosen }] }));
      if (!last) { setIndex(index + 1); window.scrollTo(0, 0); return; }
      const missing = assessment.questions.findIndex(x => !answers[x.id]);
      if (missing !== -1) { setIndex(missing); setError('Bạn còn câu chưa trả lời.'); return; }
      await api(`/assessment-attempts/${attempt.id}/complete`, send('POST'));
      go('/ket-qua', { replace: true });
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };

  return (
    <Screen>
      <TopBar title="Khám phá bản thân" subtitle="Trắc nghiệm sở thích và năng lực" back="/trang-chu" />
      <div className="between" style={{ marginBottom: 12 }}>
        <Pill>CÂU {index + 1} / {total}</Pill>
        <b style={{ color: 'var(--primary)' }}>{Math.round(((index + 1) / total) * 100)}%</b>
      </div>
      <Progress value={((index + 1) / total) * 100} />
      <h2 className="question">{q.content}</h2>
      <div role="radiogroup" aria-label={q.content}>
        {q.options.map((o, i) => (
          <button key={o.id} role="radio" aria-checked={chosen === o.id} className={`option ${chosen === o.id ? 'on' : ''}`} onClick={() => setAnswers({ ...answers, [q.id]: o.id })}>
            <span className="letter">{'ABCD'[i]}</span>
            <span><b>{o.content}</b>{o.description && <small>{o.description}</small>}</span>
          </button>
        ))}
      </div>
      {error && <ErrorBox text={error} />}
      <div className="actions">
        <Button onClick={next} disabled={!chosen || busy} arrow>{busy ? 'Đang lưu…' : last ? 'Xem kết quả' : 'Tiếp tục'}</Button>
        <div className="between">
          <button className="link-btn muted" disabled={index === 0} onClick={() => setIndex(Math.max(0, index - 1))}><ChevronLeft size={16} /> Quay lại</button>
          <Link to="/kham-pha" className="link-btn">Bỏ qua → Xem thư viện nghề</Link>
        </div>
        <p className="hint" style={{ marginTop: 0 }}>Câu trả lời được lưu tự động, bạn có thể làm tiếp sau.</p>
      </div>
    </Screen>
  );
}

/* Màn 06 – Kết quả khám phá (3 gợi ý nghề) */
export function Results() {
  const { data, error, loading, reload } = useApi<RecommendationSet>('/recommendations/latest');
  if (loading) return <Screen tab="explore"><TopBar title="Kết quả khám phá" back="/trang-chu" /><Loading /></Screen>;
  if (error) return <Screen tab="explore"><TopBar title="Kết quả khám phá" back="/trang-chu" /><ErrorBox text={error} onRetry={reload} /></Screen>;
  if (!data) return (
    <Screen tab="explore">
      <TopBar title="Kết quả khám phá" back="/trang-chu" />
      <Empty icon={<Compass />} title="Bạn chưa làm trắc nghiệm" text="Trả lời 15 câu hỏi ngắn để nhận 3 gợi ý nghề phù hợp." action={<Button to="/trac-nghiem" arrow>Làm trắc nghiệm</Button>} />
    </Screen>
  );
  const ids = data.items.map(i => i.careerId).join(',');
  return (
    <Screen tab="explore">
      <TopBar title="Kết quả khám phá" subtitle="Gợi ý dựa trên câu trả lời của bạn" back="/trang-chu" />
      <Pill tone="amber" className="upper">Mức tương thích tham khảo</Pill>
      <h2 className="title" style={{ marginTop: 16 }}>{data.summary}</h2>
      {data.items.map((item, i) => (
        <Link key={item.careerId} to={`/nghe/${item.careerId}`} className="card result-card">
          <div className="between">
            <div className="row" style={{ alignItems: 'flex-start' }}>
              <span className="rank">{String(i + 1).padStart(2, '0')}</span>
              <div><h3>{careerLabel(item.career)}</h3><p className="muted small">{item.career?.category.name} • {item.career?.code}</p></div>
            </div>
            <Pill>{item.score}%</Pill>
          </div>
          <hr />
          <p className="small">Vì sao? {item.reasons.join(' ')}</p>
        </Link>
      ))}
      <Note tone="amber">Gợi ý chỉ để tham khảo, chưa xét đủ chi phí và cơ hội thực tập — hãy xem chi tiết, so sánh trước khi quyết định.</Note>
      <p className="hint">Phần trăm là mức tương thích do quy tắc của hệ thống tính (sở thích 50% • kỹ năng 30% • bối cảnh 20%), không phải xác suất tìm được việc.</p>
      <div className="actions">
        <Button to={`/so-sanh?ids=${ids}`}>So sánh 3 nghề</Button>
        <Button kind="soft" className="center-text" to="/chon-nghe">So sánh với mong muốn gia đình</Button>
        <Link to="/trac-nghiem?lam-lai=1" className="link-btn muted" style={{ display: 'flex', justifyContent: 'center' }}>Làm lại trắc nghiệm</Link>
      </div>
    </Screen>
  );
}
