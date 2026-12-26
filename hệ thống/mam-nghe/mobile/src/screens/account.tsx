import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  B, Between, Button, Card, Checkbox, CheckDot, ChipGroup, Empty, ErrorBox, Field, go, Grid, Hero, HeroText, HeroTitle, Hint, Icon,
  LinkText, Loading, Muted, Note, Pill, PrefRow, Progress, resetTo, Row, Screen, Section, Select, Sheet, T, Toggle, TopBar, useToast, type IconName,
} from '@/components/ui';
import { useApi, useParam } from '@/lib/useApi';
import { api, errorText, send, session } from '@/lib/api';
import { careerLabel, formatDate, initials, MAJORS, type Digest, type NotificationSettings, type Overview } from '@/lib/domain';
import { C, R } from '@/lib/theme';

const OPPORTUNITIES = ['Thực tập gần quê', 'Thực tập ở thành phố lớn', 'Việc làm bán thời gian', 'Làm từ xa'];

/* Tab Cá nhân – màn 19: hồ sơ, ưu tiên hướng nghiệp, hành trình, đăng xuất. */
export function Profile() {
  const { data, loading, error, reload, refresh, refreshing } = useApi<Overview>('/me/overview');
  const [edit, setEdit] = useState<'info' | 'opportunity' | null>(null);
  const [info, setInfo] = useState({ fullName: '', major: MAJORS[0], schoolYear: 1 });
  const [opp, setOpp] = useState({ desiredOpportunity: OPPORTUNITIES[0], nearHome: false, lowCost: false });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (loading && !data) return <Screen tab><Loading /></Screen>;
  if (error || !data) return <Screen tab><ErrorBox text={error ?? ''} onRetry={reload} /></Screen>;
  const p = data.profile ?? {};
  const prefs = data.preferences ?? { nearHome: false, lowCost: false, notificationEnabled: true };
  const open = (k: 'info' | 'opportunity') => {
    setErr('');
    if (k === 'info') setInfo({ fullName: data.user.fullName, major: p.major ?? MAJORS[0], schoolYear: p.schoolYear ?? 1 });
    else setOpp({ desiredOpportunity: p.desiredOpportunity ?? OPPORTUNITIES[0], nearHome: prefs.nearHome, lowCost: prefs.lowCost });
    setEdit(k);
  };
  const submit = async () => {
    if (edit === 'info' && info.fullName.trim().length < 2) return setErr('Vui lòng nhập họ và tên.');
    setBusy(true); setErr('');
    try { await api('/profiles/me', send('PUT', edit === 'info' ? { ...info, fullName: info.fullName.trim() } : opp)); setEdit(null); reload(); } catch (x) { setErr(errorText(x)); } finally { setBusy(false); }
  };
  const logout = () => { session.clear(); resetTo('/'); };
  const family = [p.familyOccupations?.join(', '), p.familyPreferred?.length ? `Mong muốn: ${p.familyPreferred.join(', ')}` : ''].filter(Boolean).join(' • ');
  return (
    <Screen tab refreshing={refreshing} onRefresh={refresh}>
      <TopBar title="Hồ sơ của tôi" />
      <Card onPress={() => open('info')}>
        <Row style={{ gap: 16 }}>
          <View style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.primary, fontWeight: '800', fontSize: 22 }}>{initials(data.user.fullName)}</Text></View>
          <View style={{ flex: 1 }}>
            <B style={{ fontSize: 18 }}>{data.user.fullName}</B>
            <Muted style={{ fontSize: 13 }}>Năm {p.schoolYear ?? '?'} • {p.major ?? 'Chưa chọn ngành'}</Muted>
            {p.familyContext ? <Pill style={{ marginTop: 6 }}>{p.familyContext}</Pill> : <B style={{ color: C.primary, fontSize: 13.5, marginTop: 4 }}>Hoàn thiện hồ sơ ›</B>}
          </View>
          <Icon name="create-outline" color={C.primary} />
        </Row>
      </Card>

      <Section>Ưu tiên hướng nghiệp</Section>
      <PrefRow href="/loc-khu-vuc" label="Khu vực ưu tiên" value={data.homeWard ? `${data.homeWard.name}, ${data.homeWard.province}` : p.priorityArea || p.province || 'Chưa chọn'} />
      <PrefRow href="/nghe-muc-tieu" label="Mục tiêu" value={careerLabel(data.target) || 'Chưa chọn nghề mục tiêu'} />
      <PrefRow onPress={() => open('opportunity')} label="Cơ hội mong muốn" value={p.desiredOpportunity || 'Thực tập gần quê'} />

      <Section icon="people-outline">Gia đình & định hướng</Section>
      <Card href="/gia-dinh?tu=ca-nhan" style={family ? undefined : { borderColor: '#F0D2A6', borderStyle: 'dashed' }}>
        <Row style={{ gap: 14, alignItems: 'center' }}>
          <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: C.amberBg, alignItems: 'center', justifyContent: 'center' }}><Icon name="home-outline" size={24} color={C.amber} /></View>
          <View style={{ flex: 1, gap: 8 }}>
            {family ? <>
              {!!p.familyOccupations?.length && <View><Muted style={{ fontSize: 12.5 }}>Gia đình làm</Muted><B>{p.familyOccupations.join(', ')}</B></View>}
              {!!p.familyPreferred?.length && <View><Muted style={{ fontSize: 12.5 }}>Mong muốn bạn làm</Muted><B>{p.familyPreferred.join(', ')}</B></View>}
              {!!p.familySupport && <View><Muted style={{ fontSize: 12.5 }}>Hỗ trợ chi phí học</Muted><B>{p.familySupport}</B></View>}
              {!!p.familyNearHome && <View><Muted style={{ fontSize: 12.5 }}>Làm gần nhà</Muted><B>{p.familyNearHome}</B></View>}
            </> : <View><B>Chưa trả lời</B><Muted style={{ fontSize: 12.5 }}>Không bắt buộc • trả lời 5 câu để so sánh nghề sát hoàn cảnh hơn</Muted></View>}
          </View>
          <Icon name="chevron-forward" size={20} color={C.primary} />
        </Row>
      </Card>

      <Section icon="notifications-outline">Thông báo</Section>
      <Card href="/cai-dat-thong-bao">
        <Row style={{ gap: 14, alignItems: 'center' }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: prefs.notificationEnabled ? C.primary : '#EEF1EF', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={prefs.notificationEnabled ? 'notifications' : 'notifications-off-outline'} size={24} color={prefs.notificationEnabled ? C.white : C.muted} />
            {data.unread > 0 && <View style={{ position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: C.danger, borderWidth: 2, borderColor: C.white, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.white, fontSize: 10, fontWeight: '800' }}>{data.unread}</Text></View>}
          </View>
          <View style={{ flex: 1 }}>
            <Between><B style={{ fontSize: 16, flex: 1 }}>Cài đặt thông báo</B><Pill tone={prefs.notificationEnabled ? 'mint' : 'amber'}>{prefs.notificationEnabled ? '● ĐANG BẬT' : '○ ĐANG TẮT'}</Pill></Between>
            <Muted style={{ fontSize: 13, marginTop: 4 }}>{prefs.notificationEnabled ? 'Nhắc tiến độ lộ trình • nghề & cơ hội mới • trạng thái hồ sơ' : 'Bạn sẽ không nhận nhắc nhở hay tin mới'}</Muted>
            {data.unread > 0 && <B style={{ fontSize: 13, color: C.danger, marginTop: 2 }}>{data.unread} thông báo chưa đọc</B>}
          </View>
          <Icon name="chevron-forward" size={20} color={C.primary} />
        </Row>
      </Card>
      <LinkText href="/email-thong-bao">✉ Xem mẫu email thông báo ›</LinkText>

      <Section>Hành trình của tôi</Section>
      <PrefRow href="/lo-trinh" label="Lộ trình của tôi" value={data.roadmapProgress !== null ? `${data.roadmapProgress}% hoàn thành` : 'Chưa tạo'} />
      <PrefRow href="/da-luu" label="Đã lưu & ứng tuyển" value={`${data.saved.careers} nghề • ${data.saved.jobs} cơ hội • ${data.applications} đơn`} />
      <PrefRow href="/ung-tuyen" label="Đơn ứng tuyển" value={data.applications ? `${data.applications} đơn đang theo dõi` : 'Chưa có đơn'} />
      <PrefRow href="/cv-da-luu" label="CV của tôi" value={data.resumeVersions ? `${data.resumeVersions} phiên bản đã lưu` : data.hasResume ? 'Có bản nháp, chưa lưu phiên bản' : 'Chưa chuẩn bị'} />
      <PrefRow href="/ky-nang-con-thieu" label="Kỹ năng còn thiếu" value="Theo từng nghề bạn quan tâm" />
      <PrefRow href="/phong-van" label="Luyện phỏng vấn" value="Câu hỏi thường gặp & gợi ý trả lời" />
      <PrefRow href="/hoi-nguoi-di-truoc" label="Hỏi người đi trước" value="Cựu SV & giảng viên trả lời" />
      {data.user.role === 'ADMIN' && <PrefRow href="/quan-tri" label="Bảng điều khiển" value="Quản trị" />}
      <Button kind="outline" icon="log-out-outline" style={{ marginTop: 18 }} onPress={logout}>Đăng xuất</Button>
      <Hint>Mầm Nghề • phiên bản di động 1.0</Hint>

      <Sheet visible={!!edit} title={edit === 'info' ? 'Thông tin cá nhân' : 'Cơ hội mong muốn'} onClose={() => setEdit(null)}>
        {edit === 'info' ? <>
          <Field label="Họ và tên" value={info.fullName} onChangeText={fullName => setInfo({ ...info, fullName })} autoComplete="name" />
          <Select label="Ngành học" value={info.major} options={MAJORS.map(m => ({ value: m, label: m }))} onChange={major => setInfo({ ...info, major })} />
          <Select label="Năm học" value={info.schoolYear} options={[1, 2, 3, 4, 5].map(y => ({ value: y, label: `Năm ${y}` }))} onChange={schoolYear => setInfo({ ...info, schoolYear })} />
          <LinkText onPress={() => { setEdit(null); go('/gia-dinh?tu=ca-nhan'); }}>Thông tin gia đình (không bắt buộc) ›</LinkText>
        </> : <>
          <Select label="Cơ hội mong muốn" value={opp.desiredOpportunity} options={OPPORTUNITIES.map(x => ({ value: x, label: x }))} onChange={desiredOpportunity => setOpp({ ...opp, desiredOpportunity })} />
          <Checkbox checked={opp.nearHome} onChange={nearHome => setOpp({ ...opp, nearHome })} label="Ưu tiên nghề và cơ hội gần quê" />
          <Checkbox checked={opp.lowCost} onChange={lowCost => setOpp({ ...opp, lowCost })} label="Ưu tiên chi phí di chuyển, lưu trú thấp" />
        </>}
        {!!err && <ErrorBox text={err} />}
        <View style={{ marginTop: 14 }}><Button onPress={submit} busy={busy}>Lưu thay đổi</Button></View>
      </Sheet>
    </Screen>
  );
}

/* Màn 24 – Cài đặt thông báo (nội dung + kênh: thông báo đẩy, email). */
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
  const items: [keyof NotificationSettings, string, string, IconName, boolean?][] = [
    ['notifyRoadmap', 'Nhắc lộ trình học', 'Việc cần làm trong tuần và hạn hoàn thành', 'calendar-outline'],
    ['notifyNewJobs', 'Cơ hội thực tập mới', 'Ưu tiên gần quê, phù hợp nghề mục tiêu', 'briefcase-outline'],
    ['notifyApplication', 'Trạng thái ứng tuyển', 'Khi đơn có cập nhật hoặc sắp đến hạn', 'document-text-outline'],
    ['notifyNewCareers', 'Nghề mới phù hợp', 'Báo khi có nghề/cơ hội mới trong ngành và khu vực của bạn', 'sparkles-outline', true],
  ];
  const typeIcon = (name: IconName, on: boolean) => (
    <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.mint : '#EEF1EF' }}><Icon name={name} size={20} color={on ? C.primary : C.muted} /></View>
  );
  return (
    <Screen toast={toast.text} footer={<Button onPress={save} busy={busy}>Lưu cài đặt</Button>}>
      <TopBar title="Cài đặt thông báo" back />
      <Hero>
        <Between><Row style={{ gap: 10 }}><View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)' }}><Icon name={s.notificationEnabled ? 'notifications' : 'notifications-off-outline'} size={22} color={C.white} /></View><Pill tone="dark">{s.notificationEnabled ? 'ĐANG BẬT' : 'ĐANG TẮT'}</Pill></Row><Toggle on={s.notificationEnabled} onChange={v => set({ notificationEnabled: v })} label="Bật thông báo" /></Between>
        <HeroTitle>Nhắc tiến độ mỗi tuần</HeroTitle>
        <HeroText>Thứ Hai hằng tuần • 08:00 sáng</HeroText>
      </Hero>
      <Section>Chọn nội dung muốn nhận</Section>
      {items.map(([key, title, text, icon, isNew]) => (
        <Pressable key={key} accessibilityRole="checkbox" accessibilityState={{ checked: !!s[key], disabled: !s.notificationEnabled }} disabled={!s.notificationEnabled}
          onPress={() => set({ [key]: !s[key] } as Partial<NotificationSettings>)}
          style={({ pressed }) => [{ flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: C.white, borderRadius: R.lg, padding: 16, marginBottom: 10, opacity: s.notificationEnabled ? 1 : 0.5 }, pressed && { opacity: 0.8 }]}>
          {typeIcon(icon, !!s[key])}
          <View style={{ flex: 1 }}>
            <Row style={{ gap: 6 }}><B>{title}</B>{!!isNew && <Pill tone="amber">MỚI</Pill>}</Row>
            <Muted style={{ fontSize: 13 }}>{text}</Muted>
          </View>
          <CheckDot done={!!s[key]} size={26} />
        </Pressable>
      ))}
      <Section>Kênh nhận thông báo</Section>
      <Card>
        <Between><Row style={{ flex: 1, gap: 10 }}>{typeIcon('phone-portrait-outline', s.pushEnabled)}<B style={{ flex: 1 }}>Thông báo đẩy trên điện thoại</B></Row><Toggle on={s.pushEnabled} onChange={v => set({ pushEnabled: v })} label="Thông báo đẩy" /></Between>
        <View style={{ height: 1, backgroundColor: C.line, marginVertical: 12 }} />
        <Between><Row style={{ flex: 1, gap: 10 }}>{typeIcon('mail-outline', s.emailEnabled)}<View style={{ flex: 1 }}><B>Email</B><Muted style={{ fontSize: 12.5 }}>Nghề mới, cơ hội mới • tối đa 1 email/tuần</Muted></View></Row><Toggle on={s.emailEnabled} onChange={v => set({ emailEnabled: v })} label="Nhận email" /></Between>
      </Card>
      <Field label="Email nhận thông báo" value={s.notifyEmail ?? ''} onChangeText={v => set({ notifyEmail: v })} keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholder="ten@email.com" />
      {!!s.lastEmail && <Muted style={{ fontSize: 13, marginTop: -8 }}>Email gần nhất: “{s.lastEmail.subject}” • {formatDate(s.lastEmail.createdAt)}</Muted>}
      <View style={{ alignItems: 'flex-end' }}><LinkText href="/email-thong-bao">✉ Xem mẫu email ›</LinkText></View>
      {!!err && <ErrorBox text={err} />}
    </Screen>
  );
}

/* Màn 36 – Mẫu email thông báo nghề / cơ hội mới. */
export function EmailPreview() {
  const { data, loading, error } = useApi<Digest>('/me/email-digest');
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const sendNow = async () => {
    setBusy(true);
    try { const r = await api<{ message: string }>('/me/email-digest', send('POST')); toast.show(r.message); } catch (e) { toast.show(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Screen toast={toast.text} footer={data?.to ? <Button kind="outline" onPress={sendNow} busy={busy}>Gửi thử email này cho tôi</Button> : undefined}>
      <TopBar title="Mẫu email thông báo" subtitle="Gửi khi có nghề hoặc cơ hội mới phù hợp với bạn" back />
      {!!loading && <Loading />}
      {!!error && <ErrorBox text={error} />}
      {!!data && (
        <Card>
          <Row>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}><B style={{ color: C.primary }}>MN</B></View>
            <View style={{ flex: 1 }}><B>Mầm Nghề • Thông báo</B><Muted style={{ fontSize: 12.5 }}>đến: {data.to ?? 'chưa nhập email'}</Muted></View>
          </Row>
          <B style={{ fontSize: 17, marginTop: 14 }}>{data.subject}</B>
          <View style={{ height: 1, backgroundColor: C.line, marginVertical: 12 }} />
          <T style={{ fontSize: 14 }}>{data.greeting} {data.intro}</T>
          {data.items.map(i => (
            <Pressable key={`${i.kind}${i.id}`} onPress={() => go(i.kind === 'career' ? `/nghe/${i.id}` : `/tin/${i.id}`)}
              style={({ pressed }) => [{ backgroundColor: C.mint2, borderRadius: R.md, padding: 14, marginTop: 10 }, pressed && { opacity: 0.8 }]}>
              <B style={{ color: C.primary, fontSize: 11.5, letterSpacing: 0.5 }}>{i.kind === 'career' ? 'NGHỀ MỚI' : 'CƠ HỘI MỚI'}</B>
              <B style={{ marginTop: 2 }}>{i.title}</B>
              <Muted style={{ fontSize: 13 }}>{i.detail}</Muted>
            </Pressable>
          ))}
          <View style={{ marginTop: 14 }}><Button href="/nghe-gan-ban" arrow>Xem trong ứng dụng</Button></View>
          <Muted style={{ fontSize: 12.5, marginTop: 12 }}>Bạn nhận email này vì đã bật “Nghề mới phù hợp”.</Muted>
          <LinkText href="/cai-dat-thong-bao">Đổi tần suất hoặc hủy nhận ›</LinkText>
        </Card>
      )}
      <Hint>Mẫu minh họa • tối đa 1 email/tuần, không gửi quảng cáo.</Hint>
    </Screen>
  );
}

/* Màn 28 – Hỏi người đi trước (User flow 05: hỏi cố vấn). */
type QA = { id: number; question: string; answer: string | null; helpful: number; status: string; mentorName: string | null; createdAt: string; mine: boolean };
type MentorData = { career: { id: number; name: string; shortName?: string | null } | null; mentors: { id: number; name: string; role: string; bio: string; responseDays: number; isSample: boolean }[]; answered: QA[]; mine: QA[] };
export function Mentors() {
  const careerId = useParam('nghe');
  const { data, loading, error, reload } = useApi<MentorData>(`/mentors${careerId ? `?careerId=${careerId}` : ''}`);
  const [mentorId, setMentorId] = useState<number | null>(null);
  const [anonymous, setAnonymous] = useState(true);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const toast = useToast();
  const ask = async () => {
    setBusy(true); setErr('');
    try {
      const r = await api<{ message: string }>('/mentor-questions', send('POST', { question: text.trim(), mentorId, careerId: data?.career?.id ?? null, anonymous }));
      setText(''); toast.show(r.message); reload();
    } catch (x) { setErr(errorText(x)); } finally { setBusy(false); }
  };
  const helpful = async (q: QA) => { try { const r = await api<{ message: string }>(`/mentor-questions/${q.id}/helpful`, send('POST')); toast.show(r.message); reload(); } catch (x) { toast.show(errorText(x)); } };
  return (
    <Screen toast={toast.text}>
      <TopBar title="Hỏi người đi trước" subtitle="Cựu sinh viên & giảng viên • nội dung minh họa" back />
      {data?.career && <Pill>Nghề: {careerLabel(data.career)}</Pill>}
      {!!loading && <Loading />}
      {!!error && <ErrorBox text={error} onRetry={reload} />}
      {!!data && <>
        <Section>Người có thể trả lời</Section>
        {data.mentors.map(m => (
          <Card key={m.id} selected={mentorId === m.id} onPress={() => setMentorId(mentorId === m.id ? null : m.id)}>
            <Row style={{ gap: 12 }}>
              <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}><B style={{ color: C.primary }}>{m.name.split(' ').pop()?.[0]}</B></View>
              <View style={{ flex: 1 }}><B>{m.name} • {m.role}</B><Muted style={{ fontSize: 12.5 }}>{m.bio} • trả lời ~{m.responseDays} ngày</Muted></View>
              <Pill tone={mentorId === m.id ? 'dark' : 'mint'}>{mentorId === m.id ? '✓ Đã chọn' : 'Hỏi'}</Pill>
            </Row>
          </Card>
        ))}
        <Section>Câu hỏi đã được trả lời</Section>
        {!data.answered.length && <Muted style={{ fontSize: 13 }}>Chưa có câu hỏi nào cho nghề này.</Muted>}
        {data.answered.map(q => (
          <Card key={q.id}>
            <B>{q.question}</B>
            <Muted style={{ fontSize: 13, marginTop: 6 }}>“{q.answer}” — {q.mentorName}</Muted>
            <LinkText onPress={() => helpful(q)}>👍 {q.helpful} bạn thấy hữu ích</LinkText>
          </Card>
        ))}
        {data.mine.length > 0 && <>
          <Section>Câu hỏi của bạn</Section>
          {data.mine.map(q => (
            <Card key={q.id}>
              <Between style={{ alignItems: 'flex-start' }}><B style={{ flex: 1 }}>{q.question}</B><Pill tone={q.status === 'ANSWERED' ? 'mint' : 'amber'}>{q.status === 'ANSWERED' ? 'Đã trả lời' : 'Chờ trả lời'}</Pill></Between>
              {!!q.answer && <Muted style={{ fontSize: 13, marginTop: 4 }}>“{q.answer}” — {q.mentorName}</Muted>}
              <Muted style={{ fontSize: 12.5, marginTop: 4 }}>Gửi ngày {formatDate(q.createdAt)}</Muted>
            </Card>
          ))}
        </>}
        <Section>Đặt câu hỏi</Section>
        <Field label={`Câu hỏi của bạn${mentorId ? ` cho ${data.mentors.find(m => m.id === mentorId)?.name}` : ''}`} value={text} onChangeText={setText} multiline maxLength={1000} placeholder="VD: Làm QC có phải làm ca đêm không?" hint={`${text.trim().length}/1000 • tối thiểu 10 ký tự`} />
        <Checkbox checked={anonymous} onChange={setAnonymous} label="Ẩn danh tên của bạn • bạn sẽ nhận thông báo khi có trả lời" />
        {!!err && <ErrorBox text={err} />}
        <View style={{ marginTop: 12 }}><Button onPress={ask} disabled={text.trim().length < 10} busy={busy} icon="send">Gửi câu hỏi</Button></View>
      </>}
    </Screen>
  );
}

/* Màn 29 – Luyện phỏng vấn. */
type IQ = { id: number; category: string; content: string; tip: string; practiced: boolean; note: string | null };
export function Interview() {
  const careerId = useParam('nghe');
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
    <Screen toast={toast.text}>
      <TopBar title="Luyện phỏng vấn" subtitle={data?.career ? `Vị trí: thực tập ${careerLabel(data.career).toLowerCase()}` : 'Câu hỏi thường gặp khi phỏng vấn'} back />
      {!!loading && <Loading />}
      {!!error && <ErrorBox text={error} onRetry={reload} />}
      {!!data && <>
        <Hero>
          <HeroTitle style={{ marginTop: 0 }}>{data.practiced} / {data.total} câu đã luyện</HeroTitle>
          <HeroText style={{ marginBottom: 14 }}>Luyện 2 câu mỗi ngày để tự tin hơn khi phỏng vấn</HeroText>
          <Progress value={data.total ? (data.practiced / data.total) * 100 : 0} light />
        </Hero>
        <ChipGroup multi options={cats} value={cat} onChange={setCat} />
        <View style={{ height: 12 }} />
        {list.map(q => (
          <View key={q.id} style={{ backgroundColor: C.white, borderRadius: R.lg, marginBottom: 10 }}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === q.id }} onPress={() => setOpen(open === q.id ? null : q.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.primary, fontWeight: '800', fontSize: 11.5, letterSpacing: 0.5 }}>{q.category.toUpperCase()}</Text>
                <B style={{ marginTop: 4 }}>{q.content}</B>
              </View>
              {q.practiced ? <CheckDot done size={26} /> : <Icon name={open === q.id ? 'chevron-up' : 'chevron-down'} color={C.primary} />}
            </Pressable>
            {open === q.id && (
              <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
                <Note title="Gợi ý trả lời">{q.tip}</Note>
                <View style={{ height: 12 }} />
                <Field label="Câu trả lời nháp của bạn" value={notes[q.id] ?? q.note ?? ''} onChangeText={v => setNotes({ ...notes, [q.id]: v })} multiline placeholder="Ghi ý chính, tập nói to trong 1–2 phút" />
                <Row>
                  {!!q.practiced && <View style={{ flex: 1 }}><Button kind="outline" onPress={() => mark(q, false)}>Bỏ đánh dấu</Button></View>}
                  <View style={{ flex: 1 }}><Button onPress={() => mark(q, true)}>{q.practiced ? 'Cập nhật' : 'Đã luyện câu này'}</Button></View>
                </Row>
              </View>
            )}
          </View>
        ))}
        {!list.length && <Empty title="Không có câu hỏi" text="Thử bỏ bộ lọc." />}
        <Note tone="amber" title="Mẹo: trả lời theo mô hình STAR">Tình huống → Nhiệm vụ → Hành động → Kết quả; mỗi câu khoảng 1–2 phút.</Note>
      </>}
    </Screen>
  );
}

/* Quản trị (chỉ vai trò ADMIN) */
export function Admin() {
  const { data, error, loading } = useApi<{ users: number; careers: number; jobs: number; requests: number }>('/admin/dashboard');
  return (
    <Screen>
      <TopBar title="Bảng điều khiển" subtitle="Quản trị Mầm Nghề" back />
      {!!loading && <Loading />}
      {!!error && <ErrorBox text={error} />}
      {!!data && (
        <Grid>
          {([['Người dùng', data.users], ['Nghề nghiệp', data.careers], ['Cơ hội', data.jobs], ['Yêu cầu tư vấn', data.requests]] as const).map(([label, n]) => (
            <View key={label} style={{ width: '48%', flexGrow: 1, backgroundColor: C.white, borderRadius: R.lg, padding: 18 }}>
              <Text style={{ fontSize: 30, fontWeight: '800', color: C.primary }}>{n}</Text><Muted>{label}</Muted>
            </View>
          ))}
        </Grid>
      )}
      <Hint>API từ chối các vai trò không phải Quản trị viên.</Hint>
    </Screen>
  );
}
