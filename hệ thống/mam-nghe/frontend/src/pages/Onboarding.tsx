import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Button, ChipGroup, ErrorBox, Loading, Note, Progress, Screen, TopBar } from '../components/ui';
import { api, errorText, send, session } from '../services/api';
import { useApi } from '../hooks/useApi';
import { FAMILY_NEAR, FAMILY_OCCUPATIONS, FAMILY_PREFERRED, FAMILY_SUPPORT, MAJORS, PROVINCES, type Profile, type Ward } from '../types/domain';

/* Minh họa đơn giản theo thiết kế: người đứng giữa vòng tròn, thẻ “Đúng nghề ✓”. */
function WelcomeArt() {
  return (
    <svg viewBox="0 0 320 300" width="100%" style={{ maxWidth: 300 }} role="img" aria-label="Minh họa sinh viên tìm đúng nghề">
      <circle cx="160" cy="150" r="146" fill="#E5F4EA" />
      <circle cx="160" cy="150" r="120" fill="#C7E6D1" opacity=".7" />
      <rect x="22" y="160" width="66" height="66" rx="14" fill="#3E9A71" />
      <rect x="34" y="172" width="42" height="42" rx="8" fill="#C6E0B8" />
      <rect x="112" y="66" width="80" height="210" rx="40" fill="#fff" />
      <circle cx="152" cy="80" r="26" fill="#1D5749" />
      <rect x="128" y="100" width="56" height="70" rx="26" fill="#F4C59D" />
      <rect x="110" y="140" width="88" height="80" rx="24" fill="#133D31" />
      <rect x="136" y="222" width="14" height="44" rx="7" fill="#087F65" />
      <rect x="156" y="222" width="14" height="44" rx="7" fill="#087F65" />
      <rect x="208" y="132" width="88" height="70" rx="14" fill="#fff" />
      <text x="252" y="158" textAnchor="middle" fontSize="10" fontWeight="800" fill="#087F65" fontFamily="Inter, sans-serif">ĐÚNG NGHỀ</text>
      <path d="M240 176l8 8 16-16" stroke="#087F65" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function SproutArt({ size = 110 }: { size?: number }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden>
      <circle cx="60" cy="60" r="60" fill="#DDEFE4" />
      <rect x="57" y="38" width="5" height="70" rx="2.5" fill="#087F65" />
      <rect x="64" y="28" width="42" height="22" rx="11" fill="#087F65" />
      <rect x="20" y="44" width="42" height="20" rx="10" fill="#3E9A71" />
      <rect x="64" y="62" width="38" height="20" rx="10" fill="#087F65" />
      <rect x="14" y="76" width="38" height="18" rx="9" fill="#3E9A71" />
    </svg>
  );
}
const PHONE_PATTERN = '(0|\\+84)\\d{9,10}';
const PHONE_TITLE = 'Số điện thoại gồm 10–11 số, bắt đầu bằng 0 hoặc +84';

/* Màn 01 – Chào mừng */
export function Welcome() {
  if (session.token) return <Navigate to="/trang-chu" replace />;
  return (
    <Screen className="welcome">
      <span className="brand-tag">MẦM NGHỀ</span>
      <h1>Hành trình nghề nghiệp bắt đầu từ chính bạn.</h1>
      <p className="lead">Khám phá thế mạnh, hiểu nghề và tìm cơ hội phù hợp với hoàn cảnh của mình.</p>
      <div className="illustration grow"><WelcomeArt /></div>
      <p className="tagline">Lựa chọn có cơ sở • Học đúng kỹ năng</p>
      <Button to="/dang-ky" arrow>Bắt đầu khám phá</Button>
      <Link to="/dang-nhap" className="link-btn" style={{ alignSelf: 'center', marginTop: 8 }}>Đã có tài khoản? Đăng nhập</Link>
    </Screen>
  );
}

/* Màn 02 – Đăng nhập */
export function Login() {
  const go = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState('');
  const [info, setInfo] = useState(params.get('da-doi-mat-khau') ? 'Đã đặt lại mật khẩu. Hãy đăng nhập bằng mật khẩu mới.' : '');
  const [busy, setBusy] = useState(false);
  const [alreadyIn] = useState(() => !!session.token);
  if (alreadyIn) return <Navigate to="/trang-chu" replace />;
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setError(''); setBusy(true);
    const f = new FormData(e.currentTarget);
    try {
      const r = await api<{ token: string }>('/auth/login', send('POST', { phone: String(f.get('phone')).trim(), password: f.get('password') }));
      session.set(r.token);
      go(params.get('tiep') ?? '/trang-chu', { replace: true });
    } catch (x) { setError(errorText(x)); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <TopBar title="Chào mừng quay lại!" subtitle="Tiếp tục hành trình nghề nghiệp của bạn" />
      <div className="illustration"><SproutArt /></div>
      <h2 className="title" style={{ marginTop: 14 }}>Đăng nhập</h2>
      <form onSubmit={submit}>
        <label className="field"><span>Số điện thoại</span><input name="phone" inputMode="tel" autoComplete="tel" placeholder="Nhập số điện thoại" required pattern={PHONE_PATTERN} title={PHONE_TITLE} /></label>
        <label className="field"><span>Mật khẩu</span><input name="password" type="password" autoComplete="current-password" placeholder="Ít nhất 8 ký tự" minLength={8} required /></label>
        <div style={{ textAlign: 'right', marginTop: -10 }}><Link to="/quen-mat-khau" className="link-btn">Quên mật khẩu?</Link></div>
        {info && <Note>{info}</Note>}
        {error && <ErrorBox text={error} />}
        <Button type="submit" disabled={busy}>{busy ? 'Đang xử lý…' : 'Đăng nhập'}</Button>
      </form>
      <div className="divider">hoặc</div>
      <Button kind="outline" onClick={() => setInfo('Đăng nhập Google sẽ khả dụng khi nhà trường cấu hình OAuth. Hiện bạn có thể dùng số điện thoại.')}>Tiếp tục với Google</Button>
      <Link to="/dang-ky" className="link-btn" style={{ alignSelf: 'center', marginTop: 16 }}>Chưa có tài khoản? Đăng ký nhanh</Link>
    </Screen>
  );
}

/* Màn 26 – Tạo tài khoản (bước 1/3) */
export function Register() {
  const go = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [alreadyIn] = useState(() => !!session.token);
  if (alreadyIn) return <Navigate to="/trang-chu" replace />;
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setError(''); setBusy(true);
    const f = new FormData(e.currentTarget);
    if (f.get('password') !== f.get('password2')) { setError('Hai lần nhập mật khẩu chưa khớp.'); setBusy(false); return; }
    try {
      const r = await api<{ token: string }>('/auth/register', send('POST', { phone: String(f.get('phone')).trim(), password: f.get('password'), fullName: String(f.get('fullName')).trim() }));
      session.set(r.token);
      go('/ho-so-ban-dau', { replace: true });
    } catch (x) { setError(errorText(x)); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <TopBar title="Tạo tài khoản" subtitle="Bước 1/3 • Chỉ mất khoảng 1 phút" back="/" />
      <Progress value={33} />
      <div className="illustration" style={{ marginTop: 18 }}><SproutArt size={92} /></div>
      <h2 className="title" style={{ marginTop: 12 }}>Đăng ký bằng số điện thoại</h2>
      <form onSubmit={submit}>
        <label className="field"><span>Họ và tên</span><input name="fullName" autoComplete="name" placeholder="Ví dụ: Nguyễn Ngọc Hân" required minLength={2} /></label>
        <label className="field"><span>Số điện thoại</span><input name="phone" inputMode="tel" autoComplete="tel" placeholder="Nhập số điện thoại" required pattern={PHONE_PATTERN} title={PHONE_TITLE} /></label>
        <label className="field"><span>Tạo mật khẩu</span><input name="password" type="password" autoComplete="new-password" placeholder="Mật khẩu gồm chữ và số" minLength={8} required /><small>Tối thiểu 8 ký tự</small></label>
        <label className="field"><span>Nhập lại mật khẩu</span><input name="password2" type="password" autoComplete="new-password" minLength={8} required /></label>
        {error && <ErrorBox text={error} />}
        <Button type="submit" disabled={busy}>{busy ? 'Đang tạo tài khoản…' : 'Đăng ký'}</Button>
      </form>
      <Link to="/dang-nhap" className="link-btn" style={{ alignSelf: 'center', marginTop: 12 }}>Đã có tài khoản? Đăng nhập</Link>
      <p className="hint">Bằng việc đăng ký, bạn đồng ý Điều khoản sử dụng và Chính sách bảo vệ dữ liệu cá nhân.</p>
    </Screen>
  );
}

/* Màn 23 – Quên mật khẩu: gửi mã OTP → nhập mã + mật khẩu mới */
export function ForgotPassword() {
  const go = useNavigate();
  const [phone, setPhone] = useState('');
  const [sent, setSent] = useState(false);
  const [wait, setWait] = useState(0);
  const [dev, setDev] = useState<{ code: string; note: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!wait) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [wait]);
  const request = async () => {
    setError(''); setBusy(true);
    try {
      const r = await api<{ message: string; resendAfter: number; devOtp?: string; devNote?: string }>('/auth/forgot', send('POST', { phone: phone.trim() }));
      setSent(true); setWait(r.resendAfter); setDev(r.devOtp ? { code: r.devOtp, note: r.devNote ?? '' } : null);
    } catch (x) { setError(errorText(x)); } finally { setBusy(false); }
  };
  const reset = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setError(''); setBusy(true);
    const f = new FormData(e.currentTarget);
    try {
      await api('/auth/reset', send('POST', { phone: phone.trim(), code: String(f.get('code')).trim(), password: f.get('password') }));
      go('/dang-nhap?da-doi-mat-khau=1', { replace: true });
    } catch (x) { setError(errorText(x)); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <TopBar title="Quên mật khẩu?" subtitle="Nhập số điện thoại đã đăng ký để nhận mã xác nhận" back="/dang-nhap" />
      <div className="illustration"><SproutArt size={96} /></div>
      <h2 className="title" style={{ marginTop: 12 }}>Khôi phục mật khẩu</h2>
      {!sent ? (
        <form onSubmit={e => { e.preventDefault(); request(); }}>
          <label className="field"><span>Số điện thoại</span><input value={phone} onChange={e => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="Nhập số điện thoại" required pattern={PHONE_PATTERN} title={PHONE_TITLE} /></label>
          {error && <ErrorBox text={error} />}
          <Button type="submit" disabled={busy}>{busy ? 'Đang gửi…' : 'Gửi mã xác nhận'}</Button>
        </form>
      ) : (
        <form onSubmit={reset}>
          <Note>Nếu số {phone} đã đăng ký, mã gồm 6 số đã được gửi qua SMS (hiệu lực 5 phút).</Note>
          {dev && <Note tone="amber"><b>Mã thử nghiệm: {dev.code}</b><span>{dev.note}</span></Note>}
          <label className="field" style={{ marginTop: 16 }}><span>Mã xác nhận (OTP)</span><input name="code" inputMode="numeric" autoComplete="one-time-code" placeholder="Nhập mã 6 số" pattern="\d{6}" maxLength={6} required /></label>
          <div style={{ textAlign: 'right', marginTop: -10 }}><button type="button" className="link-btn" disabled={wait > 0 || busy} onClick={request}>{wait > 0 ? `Gửi lại mã (${wait}s)` : 'Gửi lại mã'}</button></div>
          <label className="field"><span>Mật khẩu mới</span><input name="password" type="password" autoComplete="new-password" minLength={8} placeholder="Ít nhất 8 ký tự" required /></label>
          {error && <ErrorBox text={error} />}
          <Button type="submit" disabled={busy}>{busy ? 'Đang đặt lại…' : 'Đặt lại mật khẩu'}</Button>
        </form>
      )}
      <div className="divider">hoặc</div>
      <Button kind="outline" to="/dang-nhap">Quay lại đăng nhập</Button>
      <p className="hint">Cần hỗ trợ? Liên hệ phòng Công tác sinh viên.</p>
    </Screen>
  );
}

/* Màn 03 – Một chút về bạn (bước 2/3) */
export function ProfileSetup() {
  const go = useNavigate();
  const me = useApi<{ profile: Profile | null }>('/profiles/me');
  const [province, setProvince] = useState<string | null>(null);
  const wards = useApi<Ward[]>('/wards');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  if (me.loading) return <Screen><TopBar title="Một chút về bạn" /><Loading /></Screen>;
  const p = me.data?.profile;
  const prov = province ?? p?.province ?? PROVINCES[0];
  const provinceWards = (wards.data ?? []).filter(w => w.province === prov);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setError(''); setSaving(true);
    const f = new FormData(e.currentTarget);
    const ward = Number(f.get('homeWardId')) || null;
    try {
      await api('/profiles/me', send('PUT', { major: String(f.get('major')), schoolYear: Number(f.get('schoolYear')), province: prov, priorityArea: prov, homeWardId: ward }));
      if (ward) await api('/me/area', send('PUT', { wardIds: [ward], radiusKm: 10 }));
      go('/gia-dinh');
    } catch (x) { setError(errorText(x)); } finally { setSaving(false); }
  };
  return (
    <Screen>
      <TopBar title="Một chút về bạn" subtitle="Bước 2/3 • Không quá 1 phút" back="/trang-chu" />
      <Progress value={66} />
      <h2 className="title" style={{ marginTop: 24 }}>Gợi ý nghề phù hợp hơn khi biết bạn đang học gì và ở đâu.</h2>
      <form onSubmit={submit} className="grow" style={{ display: 'flex', flexDirection: 'column' }}>
        <label className="field"><span>Ngành học</span><select name="major" defaultValue={p?.major ?? MAJORS[0]}>{MAJORS.map(m => <option key={m}>{m}</option>)}</select></label>
        <label className="field"><span>Năm học</span><select name="schoolYear" defaultValue={p?.schoolYear ?? 1}>{[1, 2, 3, 4, 5].map(y => <option key={y} value={y}>Năm {y}</option>)}</select></label>
        <label className="field"><span>Tỉnh / thành phố</span><select value={prov} onChange={e => setProvince(e.target.value)}>{PROVINCES.map(m => <option key={m}>{m}</option>)}</select></label>
        <label className="field"><span>Phường / xã nơi bạn ở <small style={{ display: 'inline' }}>(không bắt buộc)</small></span>
          <select name="homeWardId" defaultValue={p?.homeWardId ?? ''} key={prov}>
            <option value="">Chưa chọn</option>{provinceWards.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          <small>Dùng để tính khoảng cách tới nơi làm và chi phí đi về.</small></label>
        <Note><b>Tôn trọng sự riêng tư</b><span>Bạn có thể thay đổi thông tin bất kỳ lúc nào.</span></Note>
        {error && <ErrorBox text={error} />}
        <div className="actions">
          <Button type="submit" arrow disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu và tiếp tục'}</Button>
          <Link to="/trang-chu" className="link-btn muted" style={{ display: 'flex', justifyContent: 'center', marginTop: 8 }}>Bỏ qua • Hoàn thiện sau</Link>
        </div>
      </form>
    </Screen>
  );
}

/* Màn 37 – Gia đình & định hướng (bước 3/3, không bắt buộc). Mở lại từ Hồ sơ bằng ?tu=ca-nhan. */
export function FamilySetup() {
  const go = useNavigate();
  const [params] = useSearchParams();
  const fromProfile = params.get('tu') === 'ca-nhan';
  const me = useApi<{ profile: Profile | null }>('/profiles/me');
  const [form, setForm] = useState<{ occ: string[]; support: string[]; preferred: string[]; near: string[]; influence: number } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (form || !me.data) return;
    const p = me.data.profile;
    setForm({ occ: p?.familyOccupations ?? [], support: p?.familySupport ? [p.familySupport] : [], preferred: p?.familyPreferred ?? [], near: p?.familyNearHome ? [p.familyNearHome] : [], influence: p?.familyInfluence ?? 50 });
  }, [me.data, form]);
  const done = fromProfile ? '/ca-nhan' : '/trang-chu';
  if (!form) return <Screen><TopBar title="Gia đình & định hướng" back /><Loading /></Screen>;
  const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch });
  const influenceLabel = form.influence >= 80 ? 'Quyết định thay' : form.influence >= 60 ? 'Khá nhiều' : form.influence >= 30 ? 'Vừa phải' : 'Ít';
  const save = async (then: string) => {
    setBusy(true); setError('');
    try {
      await api('/profiles/me', send('PUT', {
        familyOccupations: form.occ.length ? form.occ : null, familySupport: form.support[0] ?? null,
        familyPreferred: form.preferred.length ? form.preferred : null, familyNearHome: form.near[0] ?? null, familyInfluence: form.influence,
        familyContext: form.occ.length ? 'Gia đình làm nông nghiệp' : undefined,
      }));
      go(then);
    } catch (x) { setError(errorText(x)); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <TopBar title="Gia đình & định hướng" subtitle={fromProfile ? 'Không bắt buộc • giúp gợi ý sát hoàn cảnh hơn' : 'Bước 3/3 • Không bắt buộc • giúp gợi ý sát hoàn cảnh hơn'} back />
      {!fromProfile && <Progress value={100} />}
      <h3 className="q-title">Gia đình bạn chủ yếu làm gì?</h3>
      <ChipGroup label="Nghề của gia đình" multi options={FAMILY_OCCUPATIONS} value={form.occ} onChange={occ => set({ occ })} />
      <h3 className="q-title">Gia đình có thể hỗ trợ chi phí học tập thế nào?</h3>
      <ChipGroup label="Mức hỗ trợ" options={FAMILY_SUPPORT} value={form.support} onChange={support => set({ support })} />
      <h3 className="q-title">Gia đình mong muốn bạn làm nghề gì?</h3>
      <ChipGroup label="Nghề gia đình mong muốn" multi options={FAMILY_PREFERRED} value={form.preferred} onChange={preferred => set({ preferred: preferred.includes('Để con tự chọn') && !form.preferred.includes('Để con tự chọn') ? ['Để con tự chọn'] : preferred.filter(x => x !== 'Để con tự chọn' || preferred.length === 1) })} />
      <h3 className="q-title">Gia đình muốn bạn làm gần nhà không?</h3>
      <ChipGroup label="Làm gần nhà" options={FAMILY_NEAR} value={form.near} onChange={near => set({ near })} />
      <div className="between" style={{ marginTop: 22 }}><h3 className="q-title" style={{ margin: 0 }}>Ý kiến gia đình ảnh hưởng đến lựa chọn của bạn</h3><b className="small" style={{ color: 'var(--primary)', whiteSpace: 'nowrap' }}>{influenceLabel}</b></div>
      <input type="range" min={0} max={100} step={10} value={form.influence} onChange={e => set({ influence: Number(e.target.value) })} className="range" aria-label="Mức ảnh hưởng của gia đình" />
      <div className="between muted small"><span>Ít</span><span>Quyết định thay</span></div>
      <Note><b><ShieldCheck size={16} style={{ verticalAlign: -3 }} /> Riêng tư</b><span>Chỉ dùng để gợi ý và so sánh nghề, không chia sẻ với nhà tuyển dụng. Không hỏi thu nhập gia đình. Bạn có thể sửa hoặc xóa trong Hồ sơ.</span></Note>
      <button type="button" className="link-card mint" style={{ marginTop: 14 }} onClick={() => save('/chon-nghe')} disabled={busy}>
        <span><b>So sánh nghề bạn thích với nghề gia đình mong muốn</b><small>Lưu câu trả lời và mở bảng so sánh</small></span>›
      </button>
      {error && <ErrorBox text={error} />}
      <div className="actions row-actions">
        <Button kind="outline" to={done}>{fromProfile ? 'Hủy' : 'Bỏ qua'}</Button>
        <Button onClick={() => save(done)} disabled={busy} arrow>{busy ? 'Đang lưu…' : fromProfile ? 'Lưu' : 'Lưu và tiếp tục'}</Button>
      </div>
    </Screen>
  );
}
