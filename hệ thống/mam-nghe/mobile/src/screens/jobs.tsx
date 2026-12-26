import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import {
  B, back, Between, Button, Card, CheckDot, Chip, ChipScroll, CompareTable, CostSummary, CourseList, Empty, ErrorBox, FooterRow, go, Hero, HeroText, Hint, Icon,
  IconButton, LinkCard, LinkText, Loading, Muted, Note, Pill, Radio, Row, Screen, Section, Segmented, Select, Sheet, T, Ticks, TopBar, useToast,
} from '@/components/ui';
import { MiniMap, type Nearby } from '@/components/art';
import { SearchBox } from '@/screens/careers';
import { useApi, useParam } from '@/lib/useApi';
import { api, errorText, send } from '@/lib/api';
import {
  formatDate, million, PROVINCES, rangeM, STATUS_CHOICES, STATUS_FLOW, STATUS_LABEL,
  type Application, type AppStatus, type CostRange, type Job, type Overview, type Ward,
} from '@/lib/domain';
import { C, R } from '@/lib/theme';

const shortTitle = (j: Job) => j.title.replace('Thực tập kiểm nghiệm chất lượng thực phẩm', 'Thực tập QC thực phẩm');
const place = (j: Job) => (j.remote ? 'Làm từ xa' : j.ward ? `${j.ward.name}, ${j.province}` : j.province);
type JobsResponse = { data: Job[]; area: { wards: { id: number; name: string; province: string }[]; radiusKm: number; home: string | null } };

/** Dòng khoảng cách + chi phí sinh hoạt ngắn gọn dưới mỗi tin. */
function JobMeta({ j }: { j: Job }) {
  const text = j.remote ? 'Làm từ xa • Không phát sinh tiền trọ'
    : `${j.distanceKm !== null && j.distanceKm !== undefined ? `Cách ${j.distanceKm} km` : j.province}${j.living ? ` • Sinh hoạt ~${million(j.living.min)}–${million(j.living.max)} tr/th` : ''}`;
  return <Row style={{ gap: 4, marginTop: 6 }}><Icon name="location-outline" size={13} color={C.primary} /><Muted style={{ fontSize: 12.5, flex: 1 }}>{text}</Muted></Row>;
}

/** Thẻ tin tuyển dụng dùng chung. */
export const JobCard = ({ j }: { j: Job }) => (
  <Card href={`/tin/${j.id}`}>
    <Between style={{ alignItems: 'flex-start' }}>
      <View style={{ flex: 1 }}>
        <B style={{ fontSize: 16 }}>{shortTitle(j)}</B>
        <Muted style={{ fontSize: 13, marginTop: 2 }}>{j.employer.name} • {place(j)}</Muted>
        <JobMeta j={j} />
      </View>
      <Icon name="chevron-forward" color={C.primary} />
    </Between>
    <Row style={{ marginTop: 12, flexWrap: 'wrap', gap: 6 }}>
      <Pill>{j.match !== null ? `Phù hợp: ${j.match}%` : 'Chưa đánh giá'}</Pill>
      {!!j.beginnerFriendly && <Pill tone="white">Người mới</Pill>}
      {(j.tags ?? []).slice(0, 1).map(t => <Pill key={t} tone="white">{t}</Pill>)}
      {!!j.isSample && <Pill tone="amber">Tin minh họa</Pill>}
      {!!j.saved && <Pill tone="amber">♥ Đã lưu</Pill>}
    </Row>
  </Card>
);

/* Tab Cơ hội – màn 14 (User flow 08): tìm kiếm, lọc khu vực/người mới/chi phí. */
export function Jobs() {
  const careerId = useParam('nghe');
  const costParam = useParam('chi-phi');
  const overview = useApi<Overview>('/me/overview');
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [province, setProvince] = useState<string | null>(null);
  const [beginner, setBeginner] = useState(false);
  const [lowCost, setLowCost] = useState(costParam === '1');
  const [remote, setRemote] = useState(false);
  const [mentor, setMentor] = useState(false);
  const [pickProvince, setPickProvince] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => { if (costParam === '1') setLowCost(true); }, [costParam]);
  useEffect(() => { const t = setTimeout(() => setDebounced(q), 300); return () => clearTimeout(t); }, [q]);
  const home = overview.data?.profile?.priorityArea ?? overview.data?.profile?.province ?? '';
  const area = province ?? home;
  const query = new URLSearchParams({ area: '1', ...(debounced ? { q: debounced } : {}), ...(area ? { province: area } : {}), ...(beginner ? { beginner: '1' } : {}), ...(lowCost ? { lowCost: '1' } : {}), ...(remote ? { remote: '1' } : {}), ...(mentor ? { mentor: '1' } : {}), ...(careerId ? { careerId } : {}) }).toString();
  const [res, setRes] = useState<JobsResponse | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => {
    if (overview.loading) return;
    let alive = true; setLoading(true); setError('');
    api<JobsResponse>(`/jobs?${query}`).then(r => alive && setRes(r)).catch(e => alive && setError(errorText(e))).finally(() => { if (alive) { setLoading(false); setRefreshing(false); } });
    return () => { alive = false; };
  }, [query, overview.loading, tick]);
  const wards = res?.area.wards ?? [];
  const areaLabel = wards.length ? `${wards[0].province} • ${wards.length === 1 ? wards[0].name.replace('Phường ', 'P. ') : `${wards.length} phường`}` : 'Chọn phường/xã';
  const clear = () => { setProvince(''); setBeginner(false); setLowCost(false); setRemote(false); setMentor(false); setQ(''); if (careerId) router.setParams({ nghe: '' }); };

  return (
    <Screen tab refreshing={refreshing} onRefresh={() => { setRefreshing(true); overview.refresh(); setTick(t => t + 1); }}>
      <TopBar title="Cơ hội gần bạn" subtitle="Tìm thực tập và việc làm phù hợp" right={<IconButton name="heart-outline" label="Đã lưu" onPress={() => go('/da-luu')} />} />
      <SearchBox value={q} onChange={setQ} placeholder="Tên vị trí, kỹ năng, phường/xã..." />
      <ChipScroll>
        <Chip icon="location-outline" label={areaLabel} on={wards.length > 0} onPress={() => go('/loc-khu-vuc')} />
        {!wards.length && <Chip icon="map-outline" label={area || 'Mọi tỉnh'} on={!!area} onPress={() => setPickProvince(true)} />}
        <Chip label="Người mới" on={beginner} onPress={() => setBeginner(!beginner)} />
        <Chip label="Chi phí thấp" on={lowCost} onPress={() => setLowCost(!lowCost)} />
        <Chip label="Từ xa" on={remote} onPress={() => setRemote(!remote)} />
        <Chip label="Có hướng dẫn" on={mentor} onPress={() => setMentor(!mentor)} />
      </ChipScroll>
      {wards.length > 0 && <Muted style={{ fontSize: 13, marginTop: 8 }}>Trong bán kính {res?.area.radiusKm} km{res?.area.home ? ` • khoảng cách tính từ ${res.area.home}` : ''}</Muted>}
      {overview.data && overview.data.applications > 0 && <LinkCard href="/ung-tuyen" tone="mint" title={`Đơn đang theo dõi (${overview.data.applications})`} text="Xem trạng thái và cập nhật hồ sơ" />}
      <Section right={<LinkText href="/nghe-gan-ban">Nghề gần bạn ›</LinkText>}>Gợi ý cơ hội</Section>
      {careerId ? <Note>Đang lọc theo nghề bạn chọn.</Note> : null}
      {careerId ? <LinkText onPress={() => router.setParams({ nghe: '' })}>Xem tất cả nghề</LinkText> : null}
      {loading && !res && <Loading />}
      {!!error && <ErrorBox text={error} onRetry={() => setTick(t => t + 1)} />}
      {res?.data.map(j => <JobCard key={j.id} j={j} />)}
      {!loading && res && !res.data.length && (
        <Empty icon="briefcase-outline" title="Chưa có cơ hội phù hợp" text="Hãy mở rộng bán kính, chọn thêm phường/xã hoặc bỏ bớt bộ lọc."
          action={<View style={{ gap: 8 }}><Button kind="soft" href="/loc-khu-vuc">Mở rộng khu vực</Button><Button kind="ghost" onPress={clear}>Xóa bộ lọc</Button></View>} />
      )}
      <Note tone="amber">Tin minh họa • thông tin cơ hội cần kiểm chứng nguồn trước khi ứng tuyển.</Note>
      <Sheet visible={pickProvince} title="Tỉnh / thành phố" onClose={() => setPickProvince(false)}>
        <ScrollView style={{ maxHeight: 420 }}>
          {['', ...PROVINCES.filter(p => p !== 'Khác')].map(p => <Radio key={p || 'all'} label={p || 'Mọi tỉnh'} checked={area === p} onPress={() => { setProvince(p); setPickProvince(false); }} />)}
        </ScrollView>
      </Sheet>
    </Screen>
  );
}

/* Màn 15 – Chi tiết cơ hội (User flow 08, 10): yêu cầu, % phù hợp, kỹ năng thiếu, chi phí, nguồn; lưu / chuẩn bị ứng tuyển. */
export function JobDetail({ id }: { id: string }) {
  const { data: j, loading, error, setData } = useApi<Job>(`/jobs/${id}`);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (loading) return <Screen><TopBar title="Chi tiết cơ hội" back /><Loading /></Screen>;
  if (error || !j) return <Screen><TopBar title="Chi tiết cơ hội" back /><ErrorBox text={error ?? 'Không tìm thấy cơ hội.'} /></Screen>;
  const m = j.match;
  const sm = j.skillMatch;
  const enough = !sm?.missing?.length;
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
    <Screen toast={toast.text} footer={<Row>
      <View style={{ flex: 2 }}><Button kind="outline" onPress={toggleSave} icon={j.saved ? 'heart' : 'heart-outline'}>{j.saved ? 'Đã lưu' : 'Lưu tin'}</Button></View>
      <View style={{ flex: 3 }}>{j.application
        ? <Button href={`/cv?co-hoi=${j.id}`} arrow>Chuẩn bị CV</Button>
        : <Button onPress={prepare} busy={busy} arrow>Ứng tuyển</Button>}</View>
    </Row>}>
      <TopBar title="Chi tiết cơ hội" back />
      <Card>
        <Pill>{j.type.toUpperCase()}</Pill>
        <T style={{ fontSize: 22, lineHeight: 28, fontWeight: '800', marginTop: 12, marginBottom: 8 }}>{j.title}</T>
        <Muted>{j.employer.name} • {place(j)}</Muted>
        {j.distanceKm !== null && j.distanceKm !== undefined && <Row style={{ gap: 4, marginTop: 6 }}><Icon name="location-outline" size={14} color={C.primary} /><Muted style={{ fontSize: 13 }}>Cách nơi bạn ở {j.distanceKm} km</Muted></Row>}
      </Card>
      <View style={{ backgroundColor: C.mint, borderRadius: R.lg, padding: 18 }}>
        <Row><Text style={{ fontSize: 34, fontWeight: '800', color: C.primary }}>{m ?? '—'}{m !== null && '%'}</Text><B style={{ color: C.primary, fontSize: 14, flex: 1 }}>Độ phù hợp {j.isSample ? 'minh họa' : 'ước tính'}</B></Row>
        <T style={{ fontSize: 13.5, marginTop: 8 }}>{matchText}</T>
      </View>
      <Section>Yêu cầu công việc</Section>
      <Ticks items={j.requirements ?? [j.description]} />
      {!enough && <>
        <Section icon="school-outline">Kỹ năng cần bổ sung • khóa học & chi phí</Section>
        {sm?.missing?.map(x => (
          <Card key={x.skillId}>
            <Row style={{ alignItems: 'flex-start' }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: C.amberBg, alignItems: 'center', justifyContent: 'center' }}><B style={{ color: C.amber }}>!</B></View>
              <View style={{ flex: 1 }}><B>{x.name}</B><Muted style={{ fontSize: 13 }}>{x.unrated ? 'Bạn chưa tự đánh giá' : 'Bạn còn thiếu'}</Muted></View>
            </Row>
            <CourseList courses={x.courses ?? []} />
            <LinkText href={j.career ? `/du-an?nghe=${j.career.id}` : '/lo-trinh'}>+ Thêm kỹ năng này vào lộ trình ›</LinkText>
          </Card>
        ))}
        <CostSummary cost={sm?.cost} />
      </>}
      {(company.industry || company.benefits?.length) ? <>
        <Section>Về đơn vị tuyển dụng</Section>
        <Card>
          <B style={{ fontSize: 16 }}>{j.employer.name}</B>
          <Muted style={{ fontSize: 13 }}>{[company.industry, company.size, j.province].filter(Boolean).join(' • ')}</Muted>
          {company.benefits?.length ? <B style={{ color: C.primary, fontSize: 13.5, marginTop: 8 }}>{company.benefits.map(b => `✓ ${b}`).join('   ')}</B> : null}
          <Muted style={{ fontSize: 13, marginTop: 6 }}>{j.publishedAt ? `Ngày đăng ${formatDate(j.publishedAt)}` : ''}{j.deadline ? ` • Hạn nộp ${formatDate(j.deadline)}` : ''}{j.stipend ? ` • ${j.type === 'Việc làm' ? 'Lương' : 'Phụ cấp'} ~${million(j.stipend)} tr/tháng` : ''}</Muted>
        </Card>
      </> : null}
      <Section>Chi phí sinh hoạt tại nơi làm</Section>
      {j.remote ? <Card><B>Làm từ xa</B><Muted style={{ fontSize: 13 }}>Không phát sinh tiền trọ tại nơi làm.</Muted></Card> : (
        <Card href={`/chi-phi/${j.id}`}>
          <B>{j.living ? `Ước tính ${rangeM(j.living)}/tháng nếu thuê trọ` : 'Chưa có dữ liệu chi phí cho khu vực này'}</B>
          <Muted style={{ fontSize: 13, marginTop: 2 }}>{j.stipend ? `${j.type === 'Việc làm' ? 'Lương' : 'Phụ cấp'} ~${million(j.stipend)} tr` : 'Chưa rõ phụ cấp'}{j.commute ? ` • Đi về từ nhà ~${million(j.commute.min)}–${million(j.commute.max)} tr/tháng` : ''}</Muted>
          <B style={{ color: C.primary, fontSize: 13.5, marginTop: 8 }}>Xem chi tiết chi phí ›</B>
        </Card>
      )}
      {j.isSample ? <Hint style={{ textAlign: 'left' }}>Nguồn tin: ví dụ thiết kế, chưa đăng tuyển thực tế</Hint>
        : j.sourceUrl ? <LinkText onPress={() => Linking.openURL(j.sourceUrl!)}>Xem nguồn tin gốc ↗</LinkText>
          : <Hint style={{ textAlign: 'left' }}>Nguồn tin đã được quản trị viên xác minh</Hint>}
      {!enough && <LinkCard href={j.career ? `/lo-trinh?nghe=${j.career.id}` : '/lo-trinh'} tone="amber" title="Chưa đủ kỹ năng? Xem lộ trình bổ sung" text="Bạn vẫn có thể ứng tuyển, nhưng nên luyện thêm các kỹ năng còn thiếu" />}
      {!!err && <ErrorBox text={err} />}
    </Screen>
  );
}

/* Màn 31 – Chi phí sinh hoạt tại nơi làm việc: thuê trọ vs đi về từ nhà. */
type LivingResponse = {
  job: { id: number; title: string; employer: string; remote: boolean; stipend?: number | null };
  ward?: { id: number; name: string; province: string }; living: (CostRange & { items: (CostRange & { key: string; label: string })[]; source: string }) | null;
  stipend?: number; commute?: (CostRange & { km: number; minutesOneWay: number; feasible: boolean; from: string }) | null;
  compare?: (CostRange & { province: string })[]; message?: string;
};
export function LivingCost({ id }: { id: string }) {
  const { data, loading, error } = useApi<LivingResponse>(`/jobs/${id}/living-cost`);
  const [mode, setMode] = useState<'rent' | 'commute'>('rent');
  if (loading) return <Screen><TopBar title="Chi phí sinh hoạt" back /><Loading /></Screen>;
  if (error || !data) return <Screen><TopBar title="Chi phí sinh hoạt" back /><ErrorBox text={error ?? 'Không tải được dữ liệu.'} /></Screen>;
  if (!data.living) return <Screen><TopBar title="Chi phí sinh hoạt" subtitle={data.job.title} back /><Empty icon="home-outline" title="Làm từ xa" text={data.message ?? 'Không phát sinh tiền trọ tại nơi làm.'} /></Screen>;
  const l = data.living; const c = data.commute;
  const stipend = data.stipend ?? 0;
  const total = mode === 'rent' || !c ? l : c;
  const gap = { min: Math.max(0, total.min - stipend), max: Math.max(0, total.max - stipend) };
  const maxBar = Math.max(...(data.compare ?? []).map(x => x.max), l.max);
  const CostRow = ({ label, value, alt }: { label: string; value: string; alt?: boolean }) => (
    <Between style={{ backgroundColor: alt ? C.mint2 : C.white, paddingHorizontal: 14, minHeight: 48, borderRadius: R.sm }}><T style={{ flex: 1, fontSize: 14 }}>{label}</T><B style={{ fontSize: 14 }}>{value}</B></Between>
  );
  return (
    <Screen footer={<FooterRow>
      <Button kind="outline" href="/da-luu">So sánh tin</Button>
      <Button onPress={() => back()} arrow>Ứng tuyển</Button>
    </FooterRow>}>
      <TopBar title="Chi phí sinh hoạt" subtitle={`Nơi làm việc: ${data.job.employer} • ${data.ward?.name}, ${data.ward?.province}`} back />
      <Segmented value={mode} onChange={setMode} options={[{ value: 'rent', label: 'Thuê trọ gần nơi làm' }, { value: 'commute', label: c ? `Đi về từ nhà (${c.km} km)` : 'Đi về từ nhà' }]} />
      {mode === 'commute' && !c && <><Note>Hãy chọn phường/xã nơi bạn ở để tính chi phí đi về.</Note><LinkText href="/loc-khu-vuc">Chọn nơi ở ›</LinkText></>}
      <Hero style={{ marginTop: 14 }}>
        <B style={{ color: '#C5EADB', fontSize: 12, letterSpacing: 0.5 }}>ƯỚC TÍNH MỖI THÁNG</B>
        <Text style={{ color: C.white, fontSize: 28, fontWeight: '800', marginVertical: 8 }}>{rangeM(total)}</Text>
        <HeroText>{stipend ? `Phụ cấp/lương ${million(stipend)} triệu → ${gap.max ? `cần thêm ~${million(gap.min)}–${million(gap.max)} triệu` : 'đủ trang trải'}` : 'Chưa rõ phụ cấp – hãy hỏi đơn vị tuyển dụng'}</HeroText>
      </Hero>
      {mode === 'rent' || !c ? <>
        <Section>Chi tiết ước tính</Section>
        {l.items.map((i, k) => <CostRow key={i.key} alt={k % 2 === 1} label={i.label} value={`${million(i.min)} – ${million(i.max)} tr`} />)}
      </> : <>
        <Section>Đi về hằng ngày từ {c.from}</Section>
        <CostRow label="Quãng đường mỗi chiều" value={`${c.km} km • ~${c.minutesOneWay} phút`} />
        <CostRow alt label="Xăng + ăn trưa (22 ngày)" value={`${million(c.min)} – ${million(c.max)} tr`} />
        {!c.feasible && <Note tone="amber">Quãng đường khá xa để đi về mỗi ngày – nên cân nhắc thuê trọ.</Note>}
      </>}
      {(data.compare?.length ?? 0) > 0 && <>
        <Section>So với nơi khác</Section>
        {data.compare!.map(x => {
          const on = x.province === data.ward?.province;
          return (
            <Row key={x.province} style={{ marginBottom: 10 }}>
              <T style={{ width: 96, fontSize: 13, fontWeight: on ? '800' : '400' }} numberOfLines={1}>{x.province}</T>
              <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: C.mint }}><View style={{ width: `${(x.max / maxBar) * 100}%`, height: '100%', borderRadius: 5, backgroundColor: on ? C.primary : '#9CCBB7' }} /></View>
              <B style={{ fontSize: 12.5, width: 64, textAlign: 'right' }}>{million(x.min)}–{million(x.max)}</B>
            </Row>
          );
        })}
      </>}
      {c && c.feasible && mode === 'rent' && c.max < l.min && <Note tone="amber" title="Gợi ý: đi về từ nhà tiết kiệm hơn">{`Nhà cách ${c.km} km → xăng + ăn trưa ~${million(c.min)}–${million(c.max)} triệu/tháng, khoảng ${c.minutesOneWay} phút mỗi chiều.`}</Note>}
      <Hint style={{ textAlign: 'left' }}>{l.source}</Hint>
    </Screen>
  );
}

/* Màn 32 – Lọc theo phường/xã (User flow 08: mở rộng khu vực). */
export function AreaFilter() {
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
  const preview = useApi<Job[]>(state && state.wardIds.length ? `/jobs?wards=${state.wardIds.join(',')}&radiusKm=${state.radiusKm}` : null);
  if (!state || !all.data) return <Screen><TopBar title="Lọc theo khu vực" back />{all.error || mine.error ? <ErrorBox text={all.error ?? mine.error ?? ''} /> : <Loading />}</Screen>;
  const list = all.data.filter(w => w.province === state.province && w.name.toLowerCase().includes(q.trim().toLowerCase()));
  const toggle = (id: number) => setState({ ...state, wardIds: state.wardIds.includes(id) ? state.wardIds.filter(x => x !== id) : [...state.wardIds, id] });
  const radii: [string, number][] = [['≤ 5 km', 5], ['≤ 10 km', 10], ['≤ 20 km', 20], ['Cả tỉnh', 100]];
  const count = state.wardIds.length ? (preview.data?.length ?? null) : null;
  const save = async (wardIds = state.wardIds) => {
    setBusy(true); setError('');
    try { await api('/me/area', send('PUT', { wardIds, radiusKm: state.radiusKm, homeWardId: state.homeWardId })); back('/co-hoi'); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Screen footer={<FooterRow>
      <Button kind="outline" onPress={() => { setState({ ...state, wardIds: [] }); save([]); }} disabled={busy}>Xóa lọc</Button>
      <Button onPress={() => save()} busy={busy} arrow>{`Áp dụng${count !== null ? ` • ${count} tin` : ''}`}</Button>
    </FooterRow>}>
      <TopBar title="Lọc theo khu vực" subtitle="Chọn phường/xã để tìm việc gần nơi bạn ở" back />
      <Select label="Tỉnh / thành phố" value={state.province} options={provinces.map(p => ({ value: p, label: p }))} onChange={province => setState({ ...state, province })} />
      <SearchBox value={q} onChange={setQ} placeholder="Tìm phường / xã…" />
      <B style={{ fontSize: 16, marginTop: 20 }}>Khoảng cách tối đa</B>
      <ChipScroll>{radii.map(([label, r]) => <Chip key={r} label={label} on={state.radiusKm === r} onPress={() => setState({ ...state, radiusKm: r })} />)}</ChipScroll>
      <Between style={{ marginTop: 20, marginBottom: 10 }}><B style={{ fontSize: 16 }}>Phường / xã (chọn nhiều)</B><B style={{ color: C.primary, fontSize: 13.5 }}>Đã chọn {state.wardIds.length}</B></Between>
      {list.map(w => {
        const on = state.wardIds.includes(w.id);
        return (
          <Pressable key={w.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => toggle(w.id)}
            style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 14, borderRadius: R.md, marginBottom: 6, backgroundColor: on ? C.mint : C.white, borderWidth: 1.5, borderColor: on ? C.primary : C.line }, pressed && { opacity: 0.85 }]}>
            <CheckDot done={on} size={22} /><T style={{ flex: 1 }}>{w.name}</T><Muted style={{ fontSize: 12.5 }}>{mine.data?.jobCounts[w.id] ?? 0} tin</Muted>
          </Pressable>
        );
      })}
      {!list.length && <Muted style={{ fontSize: 13 }}>Không có phường/xã phù hợp.</Muted>}
      <View style={{ height: 12 }} />
      <Select label="Nơi bạn ở (để tính khoảng cách & chi phí đi về)" value={state.homeWardId} placeholder="Chưa chọn"
        options={all.data.map(w => ({ value: w.id, label: `${w.name} – ${w.province}` }))} onChange={homeWardId => setState({ ...state, homeWardId })} />
      <Hint style={{ textAlign: 'left', marginTop: 0 }}>Theo đơn vị hành chính cấp xã mới (2 cấp) • danh sách minh họa.</Hint>
      <LinkCard href={`/nghe-gan-ban?wards=${state.wardIds.join(',')}&r=${state.radiusKm}`} tone="mint" title="Xem nghề đang tuyển gần các phường đã chọn" />
      {!!error && <ErrorBox text={error} />}
    </Screen>
  );
}

/* Màn 33 – Nghề gần bạn: bản đồ minh họa + nhóm nghề đang tuyển. */
export function NearbyCareers() {
  const wards = useParam('wards');
  const r = useParam('r');
  const { width } = useWindowDimensions();
  const q = new URLSearchParams({ ...(wards ? { wards } : {}), ...(r ? { radiusKm: r } : {}) }).toString();
  const { data, loading, error } = useApi<Nearby>(`/jobs/nearby-careers${q ? `?${q}` : ''}`);
  return (
    <Screen footer={<FooterRow><Button kind="outline" href="/loc-khu-vuc">Đổi khu vực</Button><Button href="/co-hoi" arrow>Xem việc làm</Button></FooterRow>}>
      <TopBar title="Nghề gần bạn" subtitle={data?.wards.length ? `Quanh ${data.wards.map(w => w.name.replace('Phường ', 'P. ')).slice(0, 3).join(', ')} • bán kính ${data.radiusKm} km` : 'Theo khu vực bạn chọn'} back />
      {!!loading && <Loading />}
      {!!error && <ErrorBox text={error} />}
      {data && !data.center && <Empty icon="location-outline" title="Chưa chọn khu vực" text="Chọn phường/xã nơi bạn ở hoặc muốn làm việc để xem nghề đang tuyển gần đó." action={<Button href="/loc-khu-vuc">Chọn khu vực</Button>} />}
      {data?.center && <>
        <MiniMap d={data} width={width - 40} />
        <Section>Nghề đang tuyển nhiều gần bạn</Section>
        {data.groups.map(g => (
          <Card key={g.careerId} href={`/co-hoi?nghe=${g.careerId}`}>
            <Between><B style={{ fontSize: 16, flex: 1 }}>{g.name}</B><Pill tone={g.tag === 'Hợp ngành' ? 'dark' : g.tag === 'Ngành khác' ? 'white' : 'mint'}>{g.tag}</Pill></Between>
            <Between style={{ marginTop: 4 }}><Muted style={{ fontSize: 13, flex: 1 }}>{g.count} tin{g.minKm !== null ? ` • cách ${g.minKm === g.maxKm ? g.minKm : `${g.minKm}–${g.maxKm}`} km` : ''}{g.remote ? ' • có thể làm từ xa' : ''}</Muted><Icon name="chevron-forward" size={18} color={C.primary} /></Between>
          </Card>
        ))}
        {!data.groups.length && <Empty title="Chưa có tin trong bán kính này" text="Hãy mở rộng bán kính hoặc chọn thêm phường/xã." />}
        <Hint>Số tin tổng hợp theo phường/xã đã chọn • dữ liệu minh họa.</Hint>
      </>}
    </Screen>
  );
}

/* Màn 30 – Đã lưu: nghề + cơ hội, so sánh nhanh 2 tin. */
type SavedCareer = { id: number; name: string; shortName?: string | null; code?: string | null; label: string; savedAt: string; isTarget: boolean; progress: number | null };
export function Saved() {
  const careers = useApi<SavedCareer[]>('/me/saved-careers');
  const jobs = useApi<Job[]>('/jobs/saved');
  const apps = useApi<Application[]>('/applications');
  const toast = useToast();
  const [pick, setPick] = useState<number[]>([]);
  const list = jobs.data ?? [];
  const chosen = (pick.length ? pick : list.slice(0, 2).map(j => j.id)).map(i => list.find(j => j.id === i)).filter((j): j is Job => !!j);
  const unsaveCareer = async (id: number) => { try { await api(`/careers/${id}/save`, send('DELETE')); careers.reload(); } catch (e) { toast.show(errorText(e)); } };
  const unsaveJob = async (id: number) => { try { await api(`/jobs/${id}/save`, send('DELETE')); setPick(pick.filter(x => x !== id)); jobs.reload(); } catch (e) { toast.show(errorText(e)); } };
  const prepare = async (j: Job) => {
    try { await api('/applications', send('POST', { jobId: j.id })); go(`/cv?co-hoi=${j.id}`); } catch (e) { toast.show(errorText(e)); }
  };
  const rows: [string, (j: Job) => string][] = [
    ['Địa điểm', j => (j.remote ? 'Từ xa' : j.ward?.name.replace('Phường ', 'P. ') ?? j.province)],
    ['Khoảng cách', j => (j.remote ? '—' : j.distanceKm !== null && j.distanceKm !== undefined ? `${j.distanceKm} km` : '—')],
    ['Sinh hoạt/tháng', j => (j.living ? `~${million(j.living.min)}–${million(j.living.max)} tr` : j.remote ? 'Không trọ' : '—')],
    ['Phụ cấp/lương', j => (j.stipend ? `${million(j.stipend)} tr` : '—')],
    ['Kỹ năng đáp ứng', j => (j.skillMatch?.total ? `${j.skillMatch.met}/${j.skillMatch.total}` : '—')],
    ['Hỗ trợ', j => j.company?.benefits?.[0] ?? (j.tags ?? [])[0] ?? '—'],
    ['Độ phù hợp', j => (j.match !== null ? `${j.match}%` : '—')],
    ['Hạn nộp', j => (j.deadline ? formatDate(j.deadline) : '—')],
  ];
  return (
    <Screen toast={toast.text} refreshing={jobs.refreshing} onRefresh={() => { careers.refresh(); jobs.refresh(); apps.refresh(); }} footer={<>
      {!!chosen[0] && <Button onPress={() => prepare(chosen[0])} arrow>Ứng tuyển Tin A</Button>}
      <Button kind="ghost" href="/ung-tuyen">Xem đơn ứng tuyển ({apps.data?.length ?? 0})</Button>
    </>}>
      <TopBar title="Đã lưu" subtitle="Nghề và cơ hội bạn quan tâm" back />
      <Section>Nghề đã lưu ({careers.data?.length ?? 0})</Section>
      {!!careers.loading && <Loading />}
      {careers.data?.length === 0 && <><Muted style={{ fontSize: 13 }}>Chưa lưu nghề nào.</Muted><LinkText href="/kham-pha">Khám phá nghề ›</LinkText></>}
      {careers.data?.map(c => (
        <Card key={c.id} href={c.isTarget ? '/nghe-muc-tieu' : `/nghe/${c.id}`}>
          <Row>
            <View style={{ flex: 1 }}><B>{c.label}</B><Muted style={{ fontSize: 12.5 }}>{c.isTarget ? `Nghề mục tiêu${c.progress !== null ? ` • Lộ trình ${c.progress}%` : ''}` : `Đã lưu ${formatDate(c.savedAt)} • có thể đổi mục tiêu`}</Muted></View>
            {!c.isTarget && <LinkText muted onPress={() => unsaveCareer(c.id)}>Bỏ lưu</LinkText>}
            <Icon name="chevron-forward" color={C.primary} />
          </Row>
        </Card>
      ))}
      <Section>Cơ hội đã lưu • so sánh nhanh</Section>
      {!!jobs.loading && <Loading />}
      {!!jobs.error && <ErrorBox text={jobs.error} />}
      {list.length === 0 && !jobs.loading && <Empty icon="heart-outline" title="Chưa lưu cơ hội nào" text="Bấm “Lưu tin” ở trang chi tiết cơ hội để so sánh tại đây." action={<Button href="/co-hoi">Tìm cơ hội</Button>} />}
      {list.length > 2 && <ChipScroll>{list.map(j => {
        const on = chosen.some(c => c.id === j.id);
        return <Chip key={j.id} label={shortTitle(j)} on={on} onPress={() => setPick(on ? chosen.filter(c => c.id !== j.id).map(c => c.id) : [...chosen.map(c => c.id), j.id].slice(-2))} />;
      })}</ChipScroll>}
      {chosen.length > 0 && (
        <CompareTable firstWidth={118} colWidth={130}
          head={chosen.map((j, i) => <Pressable key={j.id} onPress={() => go(`/tin/${j.id}`)}><Pill>Tin {'AB'[i]} • {j.career?.code ?? ''}</Pill><Muted style={{ fontSize: 11.5, marginTop: 4 }} numberOfLines={2}>{shortTitle(j)}</Muted></Pressable>)}
          rows={rows.map(([label, get]) => ({ label, cells: chosen.map(get) }))} />
      )}
      {chosen.length > 0 && <Row style={{ justifyContent: 'space-between' }}>
        <Hint style={{ textAlign: 'left', flex: 1 }}>Dữ liệu chuẩn hóa từ tin tuyển dụng • minh họa.</Hint>
        <LinkText muted onPress={() => unsaveJob(chosen[chosen.length - 1].id)}>Bỏ lưu tin {'AB'[chosen.length - 1]}</LinkText>
      </Row>}
    </Screen>
  );
}

/* Màn 17 – Đơn ứng tuyển của tôi (User flow 10: theo dõi trạng thái). */
export function Applications() {
  const { data, loading, error, reload, refresh, refreshing } = useApi<Application[]>('/applications');
  const [selected, setSelected] = useState<number | null>(null);
  if (loading) return <Screen><TopBar title="Đơn ứng tuyển" back /><Loading /></Screen>;
  if (error) return <Screen><TopBar title="Đơn ứng tuyển" back /><ErrorBox text={error} onRetry={reload} /></Screen>;
  if (!data?.length) return (
    <Screen>
      <TopBar title="Đơn ứng tuyển" subtitle="Tự cập nhật sau khi nộp hồ sơ" back />
      <Empty icon="briefcase-outline" title="Chưa theo dõi cơ hội nào" text="Khi bạn chuẩn bị ứng tuyển một cơ hội, quá trình và trạng thái sẽ hiển thị tại đây." action={<Button href="/co-hoi">Tìm cơ hội</Button>} />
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
  const needsCv = app.status === 'SAVED' || app.status === 'PREPARING';
  return (
    <Screen refreshing={refreshing} onRefresh={refresh} footer={<>
      {!!needsCv && <Button href={`/cv?co-hoi=${app.jobId}`} arrow>Hoàn thiện CV & nộp hồ sơ</Button>}
      <Button kind={needsCv ? 'ghost' : 'primary'} href={`/trang-thai/${app.id}`}>Cập nhật trạng thái</Button>
    </>}>
      <TopBar title="Đơn ứng tuyển" subtitle="Tự cập nhật sau khi nộp hồ sơ" back />
      <Hero>
        <Between style={{ alignItems: 'flex-start' }}>
          <View><Text style={{ color: C.white, fontSize: 44, fontWeight: '800', lineHeight: 48 }}>{String(data.length).padStart(2, '0')}</Text><HeroText style={{ marginTop: 4 }}>Đơn đang theo dõi</HeroText></View>
          <Pill tone="dark">{STATUS_LABEL[app.status].toUpperCase()}</Pill>
        </Between>
      </Hero>
      {data.length > 1 && <ChipScroll>{data.map(a => <Chip key={a.id} label={a.job ? shortTitle(a.job) : `Hồ sơ #${a.id}`} on={a.id === app.id} onPress={() => setSelected(a.id)} />)}</ChipScroll>}
      <Card href={`/tin/${app.jobId}`} style={{ marginTop: 14 }}>
        <B>{app.job?.title}</B>
        <Muted style={{ fontSize: 13 }}>{app.job?.employer.name}</Muted>
      </Card>
      <Section>Lịch sử hồ sơ</Section>
      <View>
        {visible.map((s, i) => {
          const done = i <= currentIdx;
          return (
            <Row key={s} style={{ alignItems: 'flex-start', gap: 14 }}>
              <View style={{ alignItems: 'center' }}>
                {done ? <CheckDot done size={28} /> : <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: '#B8C7C1' }} />}
                {i < visible.length - 1 && <View style={{ width: 2, height: 30, backgroundColor: done ? C.primary : C.line }} />}
              </View>
              <View style={{ flex: 1, paddingBottom: 12 }}><B style={!done ? { color: C.muted } : undefined}>{STATUS_LABEL[s]}</B><Muted style={{ fontSize: 12.5 }}>{detail(s, done)}</Muted></View>
            </Row>
          );
        })}
      </View>
      <LinkCard href={`/phong-van${app.job?.career ? `?nghe=${app.job.career.id}` : ''}`} tone="mint" title="Chuẩn bị phỏng vấn" text="Câu hỏi thường gặp cho vị trí này và cách trả lời" />
    </Screen>
  );
}

/* Màn 21 – Cập nhật trạng thái (ghi nhận thủ công). */
export function ApplicationStatusPage({ id }: { id: string }) {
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
    try { await api(`/applications/${app.id}/status`, send('PATCH', { status: value })); back('/ung-tuyen'); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Screen footer={<FooterRow>
      <Button kind="outline" onPress={() => back('/ung-tuyen')}>Hủy</Button>
      <Button onPress={save} disabled={value === app.status} busy={busy}>Lưu trạng thái</Button>
    </FooterRow>}>
      <TopBar title="Cập nhật trạng thái" subtitle="Ghi nhận thủ công để theo dõi hồ sơ" back />
      <Card>
        <B style={{ color: C.primary, fontSize: 12.5, letterSpacing: 0.5 }}>HỒ SƠ ĐÃ CHỌN</B>
        <B style={{ fontSize: 17, marginTop: 10 }}>{app.job?.title}</B>
        <Muted style={{ fontSize: 13.5 }}>{app.job?.employer.name} • {app.job ? place(app.job) : ''}</Muted>
        <View style={{ height: 1, backgroundColor: C.line, marginVertical: 14 }} />
        <B style={{ fontSize: 16, marginBottom: 4 }}>Chọn trạng thái mới</B>
        {STATUS_CHOICES.map(s => <Radio key={s} label={STATUS_LABEL[s]} checked={value === s} onPress={() => setStatus(s)} />)}
      </Card>
      {!!err && <ErrorBox text={err} />}
      <Muted style={{ fontSize: 13 }}>Đây là thao tác ghi nhận thủ công; không kết nối hệ thống tuyển dụng.</Muted>
    </Screen>
  );
}
