import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button, ErrorBox, LinkCard, Loading, Note, Pill, Screen, Stars, Toast, TopBar, useToast } from '../components/ui';
import { useApi } from '../hooks/useApi';
import { api, errorText, send } from '../services/api';
import { careerLabel, type Criterion, type Decision } from '../types/domain';

/* Màn 38 – So sánh để chọn nghề: bạn thích • gia đình muốn • gợi ý thêm, theo mức ưu tiên do bạn đặt */
export function DecisionPage() {
  const [params] = useSearchParams();
  const ids = params.get('ids');
  const { data, loading, error } = useApi<Decision>(`/decision${ids ? `?ids=${ids}` : ''}`);
  const [w, setW] = useState<Record<Criterion, number> | null>(null);
  const toast = useToast();
  useEffect(() => { if (data && !w) setW(data.weights); }, [data, w]);
  if (loading || !data || !w) return <Screen><TopBar title="So sánh để chọn nghề" back />{error ? <ErrorBox text={error} /> : <Loading />}</Screen>;
  const score = (c: Decision['careers'][number]) => {
    const total = data.criteria.reduce((s, k) => s + w[k.key], 0);
    return total ? Math.round(data.criteria.reduce((s, k) => s + w[k.key] * c.values[k.key].value, 0) / total) : 0;
  };
  const ranked = [...data.careers].sort((a, b) => score(b) - score(a));
  const best = ranked[0];
  const setWeight = async (k: Criterion, v: number) => {
    const next = { ...w, [k]: v }; setW(next);
    try { await api('/me/decision-weights', send('PUT', { weights: next })); } catch (e) { toast.show(errorText(e)); }
  };
  return (
    <Screen>
      <TopBar title="So sánh để chọn nghề" subtitle="Nghề bạn thích, nghề gia đình mong muốn và gợi ý dung hòa" back />
      {!data.familyFilled && <LinkCard to="/gia-dinh?tu=ca-nhan" tone="amber" title="Chưa có mong muốn của gia đình" text="Trả lời vài câu để tiêu chí “Gia đình đồng ý” chính xác hơn" />}
      <table className="compare decision">
        <thead><tr><th>Tiêu chí (ưu tiên)</th>{data.careers.map(c => <th key={c.careerId}><Link to={`/nghe/${c.careerId}`} className={`pill ${c.role === 'Gia đình muốn' ? 'amber' : 'mint'}`}>{c.code ?? careerLabel(c)}</Link><small className="role">{c.role}</small></th>)}</tr></thead>
        <tbody>
          {data.criteria.map(k => (
            <tr key={k.key}><td>{k.label}<Stars value={w[k.key]} onChange={v => setWeight(k.key, v)} label={k.label} /></td>{data.careers.map(c => <td key={c.careerId}>{c.values[k.key].label}</td>)}</tr>
          ))}
          <tr className="score-row"><td>Điểm phù hợp</td>{data.careers.map(c => <td key={c.careerId} className={c.careerId === best?.careerId ? 'best' : ''}>{score(c)}</td>)}</tr>
        </tbody>
      </table>
      {best && <Note tone="amber">Gợi ý: <b style={{ display: 'inline' }}>{careerLabel(best)}</b> hợp nhất với mức ưu tiên hiện tại của bạn. {best.role !== 'Gia đình muốn' && data.familyFilled ? 'Nên trao đổi thêm với gia đình về thu nhập, độ ổn định và lộ trình thăng tiến.' : ''}</Note>}
      <p className="hint">Chạm vào sao để đổi mức ưu tiên (0–3). Điểm là trung bình có trọng số, chỉ để tham khảo • thu nhập là số liệu minh họa.</p>
      <div className="actions">
        <Button kind="outline" to="/gia-dinh?tu=ca-nhan">Sửa mong muốn của gia đình</Button>
        {best && <Button to={`/nghe/${best.careerId}`} arrow>Xem {careerLabel(best)} & lưu mục tiêu</Button>}
      </div>
      <Pill className="small">Đã chọn {data.careers.length} nghề</Pill>
      <Toast text={toast.text} />
    </Screen>
  );
}
