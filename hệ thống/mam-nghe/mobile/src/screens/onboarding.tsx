import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Redirect } from 'expo-router';
import {
  B, Between, Button, ChipGroup, ErrorBox, Field, FooterRow, H2, Hint, LinkCard, LinkText, Loading, Muted, Note, Progress,
  go, replace, resetTo, back, Screen, Select, Sheet, StepScale, T, TopBar,
} from '@/components/ui';
import { SproutArt, WelcomeArt } from '@/components/art';
import { api, errorText, send, server, session, useSession } from '@/lib/api';
import { useApi, useParam } from '@/lib/useApi';
import { FAMILY_NEAR, FAMILY_OCCUPATIONS, FAMILY_PREFERRED, FAMILY_SUPPORT, MAJORS, PROVINCES, type Profile, type Ward } from '@/lib/domain';
import { C } from '@/lib/theme';

const PHONE = /^(0|\+84)\d{9,10}$/;
const PHONE_MSG = 'Số điện thoại gồm 10–11 số, bắt đầu bằng 0 hoặc +84.';

/** Cài đặt địa chỉ máy chủ API (khi điện thoại không tự tìm thấy backend). */
function ServerSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [url, setUrl] = useState(server.base);
  const [status, setStatus] = useState('');
  useEffect(() => { if (visible) { setUrl(server.base); setStatus(''); } }, [visible]);
  const test = async () => {
    setStatus('Đang kiểm tra…');
    try {
      const r = await fetch(url.trim().replace(/\/$/, '') + '/health');
      setStatus(r.ok ? '✓ Kết nối được máy chủ.' : `Máy chủ trả lỗi ${r.status}.`);
    } catch { setStatus('✗ Không kết nối được. Kiểm tra IP, cổng 4000 và cùng mạng Wi-Fi.'); }
  };
  return (
    <Sheet visible={visible} title="Máy chủ Mầm Nghề" onClose={onClose}>
      <Field label="Địa chỉ API" value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" hint="Ví dụ: http://192.168.1.10:4000/api/v1" />
      {!!status && <Muted style={{ marginBottom: 10 }}>{status}</Muted>}
      <FooterRow>
        <Button kind="outline" onPress={test}>Kiểm tra</Button>
        <Button onPress={() => { server.set(url); onClose(); }}>Lưu</Button>
      </FooterRow>
      {!!server.isCustom && <LinkText muted onPress={() => { server.set(null); onClose(); }}>Dùng địa chỉ mặc định</LinkText>}
    </Sheet>
  );
}

/* Màn 01 – Chào mừng */
export function Welcome() {
  const [cfg, setCfg] = useState(false);
  const token = useSession();
  if (token) return <Redirect href="/trang-chu" />;
  return (
    <Screen footer={<>
      <Button href="/dang-ky" arrow>Bắt đầu khám phá</Button>
      <Button kind="ghost" href="/dang-nhap">Đã có tài khoản? Đăng nhập</Button>
    </>}>
      <View style={{ alignSelf: 'flex-start', backgroundColor: C.mint, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
        <B style={{ color: C.primary, fontSize: 12, letterSpacing: 1 }}>MẦM NGHỀ</B>
      </View>
      <T style={{ fontSize: 30, lineHeight: 37, fontWeight: '800', marginTop: 18 }}>Hành trình nghề nghiệp bắt đầu từ chính bạn.</T>
      <Muted style={{ fontSize: 16, lineHeight: 23, marginTop: 12 }}>Khám phá thế mạnh, hiểu nghề và tìm cơ hội phù hợp với hoàn cảnh của mình.</Muted>
      <View style={{ alignItems: 'center', marginTop: 20, flex: 1, justifyContent: 'center' }}><WelcomeArt /></View>
      <Hint style={{ fontWeight: '700', color: C.primary }}>Lựa chọn có cơ sở • Học đúng kỹ năng</Hint>
      <LinkText muted style={{ textAlign: 'center', fontSize: 12.5 }} onPress={() => setCfg(true)}>Cài đặt máy chủ</LinkText>
      <ServerSheet visible={cfg} onClose={() => setCfg(false)} />
    </Screen>
  );
}

/* Màn 02 – Đăng nhập */
export function Login() {
  const reset = useParam('da-doi-mat-khau');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState(reset ? 'Đã đặt lại mật khẩu. Hãy đăng nhập bằng mật khẩu mới.' : '');
  const [busy, setBusy] = useState(false);
  const [alreadyIn] = useState(() => !!session.token);
  if (alreadyIn) return <Redirect href="/trang-chu" />;
  const submit = async () => {
    setError('');
    if (!PHONE.test(phone.trim())) return setError(PHONE_MSG);
    if (password.length < 8) return setError('Mật khẩu cần ít nhất 8 ký tự.');
    setBusy(true);
    try {
      const r = await api<{ token: string }>('/auth/login', send('POST', { phone: phone.trim(), password }));
      session.set(r.token);
      resetTo('/trang-chu');
    } catch (x) { setError(errorText(x)); } finally { setBusy(false); }
  };
  return (
    <Screen footer={<>
      <Button onPress={submit} busy={busy}>Đăng nhập</Button>
      <Button kind="ghost" href="/dang-ky">Chưa có tài khoản? Đăng ký nhanh</Button>
    </>}>
      <TopBar title="Chào mừng quay lại!" subtitle="Tiếp tục hành trình nghề nghiệp của bạn" back="/" />
      <View style={{ alignItems: 'center' }}><SproutArt size={96} /></View>
      <H2 style={{ marginTop: 14 }}>Đăng nhập</H2>
      <Field label="Số điện thoại" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" placeholder="Nhập số điện thoại" />
      <Field label="Mật khẩu" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" placeholder="Ít nhất 8 ký tự" onSubmitEditing={submit} returnKeyType="go" />
      <View style={{ alignItems: 'flex-end', marginTop: -8 }}><LinkText href="/quen-mat-khau">Quên mật khẩu?</LinkText></View>
      {!!info && <Note>{info}</Note>}
      {!!error && <ErrorBox text={error} />}
      <Button kind="outline" icon="logo-google" style={{ marginTop: 16 }} onPress={() => setInfo('Đăng nhập Google sẽ khả dụng khi nhà trường cấu hình OAuth. Hiện bạn có thể dùng số điện thoại.')}>Tiếp tục với Google</Button>
    </Screen>
  );
}

/* Màn 26 – Tạo tài khoản (bước 1/3) */
export function Register() {
  const [f, setF] = useState({ fullName: '', phone: '', password: '', password2: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [alreadyIn] = useState(() => !!session.token);
  if (alreadyIn) return <Redirect href="/trang-chu" />;
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const submit = async () => {
    setError('');
    if (f.fullName.trim().length < 2) return setError('Vui lòng nhập họ và tên.');
    if (!PHONE.test(f.phone.trim())) return setError(PHONE_MSG);
    if (f.password.length < 8) return setError('Mật khẩu cần ít nhất 8 ký tự.');
    if (f.password !== f.password2) return setError('Hai lần nhập mật khẩu chưa khớp.');
    setBusy(true);
    try {
      const r = await api<{ token: string }>('/auth/register', send('POST', { phone: f.phone.trim(), password: f.password, fullName: f.fullName.trim() }));
      session.set(r.token);
      replace('/ho-so-ban-dau');
    } catch (x) { setError(errorText(x)); } finally { setBusy(false); }
  };
  return (
    <Screen footer={<Button onPress={submit} busy={busy}>Đăng ký</Button>}>
      <TopBar title="Tạo tài khoản" subtitle="Bước 1/3 • Chỉ mất khoảng 1 phút" back />
      <Progress value={33} />
      <H2 style={{ marginTop: 22 }}>Đăng ký bằng số điện thoại</H2>
      <Field label="Họ và tên" value={f.fullName} onChangeText={set('fullName')} autoComplete="name" textContentType="name" placeholder="Ví dụ: Nguyễn Ngọc Hân" />
      <Field label="Số điện thoại" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" autoComplete="tel" placeholder="Nhập số điện thoại" />
      <Field label="Tạo mật khẩu" value={f.password} onChangeText={set('password')} secureTextEntry autoComplete="new-password" textContentType="newPassword" placeholder="Mật khẩu gồm chữ và số" hint="Tối thiểu 8 ký tự" />
      <Field label="Nhập lại mật khẩu" value={f.password2} onChangeText={set('password2')} secureTextEntry autoComplete="new-password" />
      {!!error && <ErrorBox text={error} />}
      <LinkText href="/dang-nhap" style={{ textAlign: 'center' }}>Đã có tài khoản? Đăng nhập</LinkText>
      <Hint>Bằng việc đăng ký, bạn đồng ý Điều khoản sử dụng và Chính sách bảo vệ dữ liệu cá nhân.</Hint>
    </Screen>
  );
}

/* Màn 23 – Quên mật khẩu: gửi mã OTP → nhập mã + mật khẩu mới */
export function ForgotPassword() {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [sent, setSent] = useState(false);
  const [wait, setWait] = useState(0);
  const [dev, setDev] = useState<{ code: string; note: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!wait) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [wait]);
  const request = async () => {
    setError('');
    if (!PHONE.test(phone.trim())) return setError(PHONE_MSG);
    setBusy(true);
    try {
      const r = await api<{ resendAfter: number; devOtp?: string; devNote?: string }>('/auth/forgot', send('POST', { phone: phone.trim() }));
      setSent(true); setWait(r.resendAfter); setDev(r.devOtp ? { code: r.devOtp, note: r.devNote ?? '' } : null);
    } catch (x) { setError(errorText(x)); } finally { setBusy(false); }
  };
  const reset = async () => {
    setError('');
    if (!/^\d{6}$/.test(code.trim())) return setError('Mã xác nhận gồm 6 số.');
    if (password.length < 8) return setError('Mật khẩu cần ít nhất 8 ký tự.');
    setBusy(true);
    try {
      await api('/auth/reset', send('POST', { phone: phone.trim(), code: code.trim(), password }));
      replace('/dang-nhap?da-doi-mat-khau=1');
    } catch (x) { setError(errorText(x)); } finally { setBusy(false); }
  };
  return (
    <Screen footer={sent ? <Button onPress={reset} busy={busy}>Đặt lại mật khẩu</Button> : <Button onPress={request} busy={busy}>Gửi mã xác nhận</Button>}>
      <TopBar title="Quên mật khẩu?" subtitle="Nhập số điện thoại đã đăng ký để nhận mã xác nhận" back />
      <View style={{ alignItems: 'center' }}><SproutArt size={92} /></View>
      <H2 style={{ marginTop: 12 }}>Khôi phục mật khẩu</H2>
      {!sent ? (
        <Field label="Số điện thoại" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" placeholder="Nhập số điện thoại" />
      ) : (
        <>
          <Note>{`Nếu số ${phone} đã đăng ký, mã gồm 6 số đã được gửi qua SMS (hiệu lực 5 phút).`}</Note>
          {!!dev && <Note tone="amber" title={`Mã thử nghiệm: ${dev.code}`}>{dev.note}</Note>}
          <View style={{ height: 16 }} />
          <Field label="Mã xác nhận (OTP)" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} placeholder="Nhập mã 6 số" />
          <View style={{ alignItems: 'flex-end', marginTop: -8 }}>
            <LinkText muted={wait > 0} onPress={() => wait === 0 && !busy && request()}>{wait > 0 ? `Gửi lại mã (${wait}s)` : 'Gửi lại mã'}</LinkText>
          </View>
          <Field label="Mật khẩu mới" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" placeholder="Ít nhất 8 ký tự" />
        </>
      )}
      {!!error && <ErrorBox text={error} />}
      <LinkText href="/dang-nhap" style={{ textAlign: 'center' }}>Quay lại đăng nhập</LinkText>
      <Hint>Cần hỗ trợ? Liên hệ phòng Công tác sinh viên.</Hint>
    </Screen>
  );
}

/* Màn 03 – Một chút về bạn (bước 2/3) */
export function ProfileSetup() {
  const me = useApi<{ profile: Profile | null }>('/profiles/me');
  const wards = useApi<Ward[]>('/wards');
  const [form, setForm] = useState<{ major: string; schoolYear: number; province: string; homeWardId: number | null } | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (form || me.loading || me.error) return;
    const p = me.data?.profile;
    setForm({ major: p?.major ?? MAJORS[0], schoolYear: p?.schoolYear ?? 1, province: p?.province ?? PROVINCES[0], homeWardId: p?.homeWardId ?? null });
  }, [form, me.loading, me.error, me.data]);
  if (!form) return <Screen><TopBar title="Một chút về bạn" />{me.error ? <ErrorBox text={me.error} onRetry={me.reload} /> : <Loading />}</Screen>;
  const provinceWards = (wards.data ?? []).filter(w => w.province === form.province);
  const submit = async () => {
    setError(''); setSaving(true);
    try {
      await api('/profiles/me', send('PUT', { major: form.major, schoolYear: form.schoolYear, province: form.province, priorityArea: form.province, homeWardId: form.homeWardId }));
      if (form.homeWardId) await api('/me/area', send('PUT', { wardIds: [form.homeWardId], radiusKm: 10 }));
      replace('/gia-dinh');
    } catch (x) { setError(errorText(x)); } finally { setSaving(false); }
  };
  return (
    <Screen footer={<>
      <Button onPress={submit} busy={saving} arrow>Lưu và tiếp tục</Button>
      <Button kind="ghost" onPress={() => resetTo('/trang-chu')}>Bỏ qua • Hoàn thiện sau</Button>
    </>}>
      <TopBar title="Một chút về bạn" subtitle="Bước 2/3 • Không quá 1 phút" />
      <Progress value={66} />
      <H2 style={{ marginTop: 22 }}>Gợi ý nghề phù hợp hơn khi biết bạn đang học gì và ở đâu.</H2>
      <Select label="Ngành học" value={form.major} options={MAJORS.map(m => ({ value: m, label: m }))} onChange={major => setForm({ ...form, major })} />
      <Select label="Năm học" value={form.schoolYear} options={[1, 2, 3, 4, 5].map(y => ({ value: y, label: `Năm ${y}` }))} onChange={schoolYear => setForm({ ...form, schoolYear })} />
      <Select label="Tỉnh / thành phố" value={form.province} options={PROVINCES.map(m => ({ value: m, label: m }))} onChange={province => setForm({ ...form, province, homeWardId: null })} />
      <Select label="Phường / xã nơi bạn ở (không bắt buộc)" value={form.homeWardId} placeholder="Chưa chọn"
        options={provinceWards.map(w => ({ value: w.id, label: w.name }))} onChange={homeWardId => setForm({ ...form, homeWardId })}
        hint={provinceWards.length ? 'Dùng để tính khoảng cách tới nơi làm và chi phí đi về.' : 'Chưa có danh sách phường/xã cho tỉnh này.'} />
      <Note title="Tôn trọng sự riêng tư">Bạn có thể thay đổi thông tin bất kỳ lúc nào.</Note>
      {!!error && <ErrorBox text={error} />}
    </Screen>
  );
}

/* Màn 37 – Gia đình & định hướng (bước 3/3, không bắt buộc). Mở lại từ Hồ sơ bằng ?tu=ca-nhan. */
export function FamilySetup() {
  const fromProfile = useParam('tu') === 'ca-nhan';
  const me = useApi<{ profile: Profile | null }>('/profiles/me');
  const [form, setForm] = useState<{ occ: string[]; support: string[]; preferred: string[]; near: string[]; influence: number } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (form || !me.data) return;
    const p = me.data.profile;
    setForm({ occ: p?.familyOccupations ?? [], support: p?.familySupport ? [p.familySupport] : [], preferred: p?.familyPreferred ?? [], near: p?.familyNearHome ? [p.familyNearHome] : [], influence: p?.familyInfluence ?? 50 });
  }, [me.data, form]);
  const finish = () => (fromProfile ? back('/ca-nhan') : resetTo('/trang-chu'));
  if (!form) return <Screen><TopBar title="Gia đình & định hướng" back />{me.error ? <ErrorBox text={me.error} onRetry={me.reload} /> : <Loading />}</Screen>;
  const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch });
  const influenceLabel = form.influence >= 80 ? 'Quyết định thay' : form.influence >= 60 ? 'Khá nhiều' : form.influence >= 30 ? 'Vừa phải' : 'Ít';
  const save = async (then?: string) => {
    setBusy(true); setError('');
    try {
      await api('/profiles/me', send('PUT', {
        familyOccupations: form.occ.length ? form.occ : null, familySupport: form.support[0] ?? null,
        familyPreferred: form.preferred.length ? form.preferred : null, familyNearHome: form.near[0] ?? null, familyInfluence: form.influence,
        familyContext: form.occ.length ? 'Gia đình làm nông nghiệp' : undefined,
      }));
      if (then) go(then); else finish();
    } catch (x) { setError(errorText(x)); } finally { setBusy(false); }
  };
  const Q = ({ children }: { children: string }) => <B style={{ fontSize: 16, marginTop: 22 }}>{children}</B>;
  return (
    <Screen footer={<FooterRow>
      <Button kind="outline" onPress={finish}>{fromProfile ? 'Hủy' : 'Bỏ qua'}</Button>
      <Button onPress={() => save()} busy={busy} arrow>{fromProfile ? 'Lưu' : 'Lưu & tiếp tục'}</Button>
    </FooterRow>}>
      <TopBar title="Gia đình & định hướng" subtitle={`${fromProfile ? '' : 'Bước 3/3 • '}Không bắt buộc • giúp gợi ý sát hoàn cảnh hơn`} back={fromProfile ? true : undefined} />
      {!fromProfile && <Progress value={100} />}
      <Q>Gia đình bạn chủ yếu làm gì?</Q>
      <ChipGroup multi options={FAMILY_OCCUPATIONS} value={form.occ} onChange={occ => set({ occ })} />
      <Q>Gia đình có thể hỗ trợ chi phí học tập thế nào?</Q>
      <ChipGroup options={FAMILY_SUPPORT} value={form.support} onChange={support => set({ support })} />
      <Q>Gia đình mong muốn bạn làm nghề gì?</Q>
      <ChipGroup multi options={FAMILY_PREFERRED} value={form.preferred}
        onChange={preferred => set({ preferred: preferred.includes('Để con tự chọn') && !form.preferred.includes('Để con tự chọn') ? ['Để con tự chọn'] : preferred.filter(x => x !== 'Để con tự chọn' || preferred.length === 1) })} />
      <Q>Gia đình muốn bạn làm gần nhà không?</Q>
      <ChipGroup options={FAMILY_NEAR} value={form.near} onChange={near => set({ near })} />
      <Between style={{ marginTop: 22 }}>
        <B style={{ fontSize: 16, flex: 1 }}>Ý kiến gia đình ảnh hưởng đến lựa chọn của bạn</B>
        <B style={{ color: C.primary, fontSize: 13.5 }}>{influenceLabel}</B>
      </Between>
      <StepScale value={form.influence} onChange={influence => set({ influence })} label="Mức ảnh hưởng của gia đình" />
      <Between style={{ marginTop: 6 }}><Muted style={{ fontSize: 12.5 }}>Ít</Muted><Muted style={{ fontSize: 12.5 }}>Quyết định thay</Muted></Between>
      <Note title="🛡 Riêng tư">Chỉ dùng để gợi ý và so sánh nghề, không chia sẻ với nhà tuyển dụng. Không hỏi thu nhập gia đình. Bạn có thể sửa hoặc xóa trong Hồ sơ.</Note>
      <LinkCard tone="mint" onPress={() => !busy && save('/chon-nghe')} title="So sánh nghề bạn thích với nghề gia đình mong muốn" text="Lưu câu trả lời và mở bảng so sánh" />
      {!!error && <ErrorBox text={error} />}
    </Screen>
  );
}
