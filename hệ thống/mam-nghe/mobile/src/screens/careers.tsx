import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import {
  B, Between, Button, Card, CheckDot, Chip, Chips, ChipScroll, CompareTable, Empty, ErrorBox, go, Hero, HeroText, HeroTitle, Hint, Icon,
  LinkCard, LinkText, Loading, Muted, Note, Pill, Row, Screen, Section, Stars, T, Ticks, TopBar, useToast,
} from '@/components/ui';
import { useApi, useParam } from '@/lib/useApi';
import { api, errorText, send } from '@/lib/api';
import { careerLabel, type Career, type Criterion, type Decision, type Overview, type RecommendationSet, type Resource } from '@/lib/domain';
import { C, R, shadow } from '@/lib/theme';

const CODE_ORDER = ['QC', 'RD', 'KT', 'IT', 'SX', 'NN'];
/** "Hai hướng trong nghề: A và B" / "Ba hướng trong nghề: A, B và C". */
const tracksTitle = (t: { name: string }[]) => `${['', 'Một', 'Hai', 'Ba', 'Bốn'][t.length] ?? 'Các'} hướng trong nghề: ${t.slice(0, -1).map(x => x.name).join(', ')}${t.length > 1 ? ' và ' : ''}${t[t.length - 1].name}`;
const codeColors = (tone?: string | null) => (tone === 'amber' ? { bg: C.amberBg, fg: C.amber } : tone === 'blue' ? { bg: C.blueBg, fg: C.blue } : { bg: C.mint, fg: C.primary });

/** Ô mã nghề (QC, RD, KT…) có màu theo nhóm. */
const CodeTile = ({ code, tone, size = 52 }: { code?: string | null; tone?: string | null; size?: number }) => {
  const c = codeColors(tone);
  return <View style={{ width: size, height: size, borderRadius: 14, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.fg, fontWeight: '800', fontSize: 15 }}>{code ?? '•'}</Text></View>;
};

/** Ô tìm kiếm. */
export const SearchBox = ({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.white, borderRadius: R.md, paddingHorizontal: 14, minHeight: 52, borderWidth: 1.5, borderColor: C.line }}>
    <Icon name="search" size={18} color={C.muted} />
    <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="#94A8A2" style={{ flex: 1, fontSize: 16, color: C.ink, minHeight: 48 }} accessibilityLabel={placeholder} returnKeyType="search" clearButtonMode="while-editing" />
  </View>
);

/** Khung video (chạm để xem). */
const VideoFrame = ({ onPress, title, subtitle }: { onPress: () => void; title: string; subtitle?: string }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={`Xem video: ${title}`} onPress={onPress} style={({ pressed }) => [{ backgroundColor: C.white, borderRadius: R.lg, padding: 12, ...shadow }, pressed && { opacity: 0.9 }]}>
    <View style={{ height: 170, borderRadius: 14, backgroundColor: C.dark2, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}><Icon name="play" size={28} color={C.primary} /></View>
    </View>
    <B style={{ marginTop: 10 }}>{title}</B>
    {subtitle ? <Muted style={{ fontSize: 13 }}>{subtitle}</Muted> : null}
  </Pressable>
);

/* Màn 07 – Khám phá nghề nghiệp (User flow 04: tìm kiếm, lọc). */
export function Explore() {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'major' | 'near'>('all');
  const careers = useApi<Career[]>('/careers');
  const overview = useApi<Overview>('/me/overview');
  const [pick, setPick] = useState<number[]>([]);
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
  const toggle = (id: number) => setPick(pick.includes(id) ? pick.filter(x => x !== id) : pick.length < 3 ? [...pick, id] : pick);

  return (
    <Screen tab refreshing={careers.refreshing} onRefresh={careers.refresh}
      footer={pick.length >= 2 ? <Button onPress={() => { go(`/so-sanh?ids=${pick.join(',')}`); setPick([]); }} arrow>So sánh {pick.length} nghề đã chọn</Button> : undefined}>
      <TopBar title="Khám phá nghề" subtitle="Thông tin dễ hiểu, có nguồn tham khảo" />
      <SearchBox value={q} onChange={setQ} placeholder="Tìm tên nghề, kỹ năng..." />
      <ChipScroll>
        {([['all', 'Tất cả'], ['major', 'Theo ngành'], ['near', 'Gần quê']] as const).map(([k, label]) => <Chip key={k} label={label} on={filter === k} onPress={() => setFilter(k)} />)}
      </ChipScroll>
      {filter === 'major' && !major && <Note>Bạn chưa chọn ngành học. Vào Cá nhân → Thông tin cá nhân để lọc theo ngành.</Note>}
      <Section right={<Muted style={{ fontSize: 13 }}>{list.length} nghề</Muted>}>{filter === 'major' && major ? `Nghề cho ngành ${major}` : 'Nghề dành cho bạn'}</Section>
      <Muted style={{ fontSize: 12.5, marginTop: -6, marginBottom: 10 }}>Chạm ○ để chọn 2–3 nghề và so sánh.</Muted>
      {!!careers.loading && <Loading />}
      {!!careers.error && <ErrorBox text={careers.error} onRetry={careers.reload} />}
      {list.map(c => (
        <Card key={c.id} href={`/nghe/${c.id}`} selected={pick.includes(c.id)}>
          <Row style={{ alignItems: 'flex-start', gap: 14 }}>
            <CodeTile code={c.code} tone={c.tone} />
            <View style={{ flex: 1 }}>
              <B style={{ fontSize: 16 }}>{careerLabel(c)}</B>
              <Muted style={{ fontSize: 13, marginTop: 2 }}>{c.subtitle}</Muted>
              {c.highlight ? <Pill style={{ marginTop: 8 }}>{c.highlight}</Pill> : null}
            </View>
            <Pressable accessibilityRole="checkbox" accessibilityLabel={`Chọn ${careerLabel(c)} để so sánh`} accessibilityState={{ checked: pick.includes(c.id) }} hitSlop={10} onPress={() => toggle(c.id)}>
              <CheckDot done={pick.includes(c.id)} size={26} />
            </Pressable>
          </Row>
        </Card>
      ))}
      {!careers.loading && !list.length && <Empty title="Không tìm thấy nghề phù hợp" text="Thử từ khóa khác hoặc bỏ bớt bộ lọc." />}
      {filter === 'near' && <LinkCard href="/nghe-gan-ban" tone="mint" title="Nghề đang tuyển gần bạn" text="Theo phường/xã bạn chọn, kèm khoảng cách" />}
      <LinkCard href="/goc-trai-nghiem" tone="mint" title="Góc trải nghiệm nghề" text="Xem một ngày làm việc và nguồn học kỹ năng" />
      <LinkCard href="/hoi-nguoi-di-truoc" tone="mint" title="Chưa thấy nghề bạn quan tâm (VD: marketing)?" text="Hỏi cựu SV & giảng viên – câu trả lời giúp nhóm bổ sung thư viện nghề" />
    </Screen>
  );
}

/* Màn 08 – Chi tiết nghề (User flow 03, 05): video, công việc, kỹ năng, thu nhập; lưu làm mục tiêu. */
export function CareerDetail({ id }: { id: string }) {
  const { data: c, error, loading } = useApi<Career>(`/careers/${id}`);
  const overview = useApi<Overview>('/me/overview');
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (loading) return <Screen><TopBar title="Chi tiết nghề" back /><Loading /></Screen>;
  if (error || !c) return <Screen><TopBar title="Chi tiết nghề" back /><ErrorBox text={error ?? 'Không tìm thấy nghề.'} /></Screen>;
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
    <Screen toast={toast.text} footer={isTarget
      ? <Button href="/nghe-muc-tieu" arrow>Đã là nghề mục tiêu • Tiếp tục</Button>
      : <Row><View style={{ flex: 2 }}><Button kind="outline" onPress={bookmark} icon="heart-outline">Lưu</Button></View><View style={{ flex: 5 }}><Button onPress={save} busy={busy}>Lưu làm nghề mục tiêu</Button></View></Row>}>
      <TopBar title="Chi tiết nghề" back />
      <Hero>
        <Pill tone="dark">{c.category.name.toUpperCase()}</Pill>
        <HeroTitle>{c.name}</HeroTitle>
        <HeroText>{c.description}</HeroText>
      </Hero>
      <Section>Một ngày làm việc</Section>
      <VideoFrame onPress={() => go(`/video/${c.id}`)} title={video?.title ?? 'Video minh họa quy trình làm việc'} />
      {!!c.workday && <Card><T style={{ fontSize: 14 }}>{c.workday}</T><Hint style={{ textAlign: 'left', marginTop: 6 }}>Tóm tắt bằng chữ từ chia sẻ của người đi trước • nội dung minh họa</Hint></Card>}
      <Section>Công việc chính</Section>
      <Ticks items={c.tasks ?? [c.workday]} />
      <Section>Kỹ năng cần có</Section>
      <Chips style={{ marginTop: 0 }}>{c.skills.map(s => <Pill key={s.skillId}>{s.skill.name}</Pill>)}</Chips>
      {c.tracks?.length ? <>
        <Section>{tracksTitle(c.tracks)}</Section>
        {c.tracks.map((t, i) => (
          <Card key={t.name}>
            <B style={{ fontSize: 16 }}>{t.name}</B>
            <Muted style={{ fontSize: 12.5, marginTop: 2 }}>{t.place}</Muted>
            <T style={{ fontSize: 13.5, marginTop: 8 }}><B style={{ fontSize: 13.5 }}>Hằng ngày: </B>{t.daily}</T>
            <Muted style={{ fontSize: 12.5, marginTop: 8 }}>Phần mềm cần học</Muted>
            <Chips style={{ marginTop: 6 }}>{t.software.map(s => <Pill key={s} tone={i ? 'white' : 'amber'}>{s}</Pill>)}</Chips>
          </Card>
        ))}
        <LinkText href={`/hoi-nguoi-di-truoc?nghe=${c.id}`}>Chưa chắc chọn hướng nào? Hỏi người đi trước ›</LinkText>
      </> : null}
      {(c.salaryMin || c.careerPath?.length) ? <>
        <Section>Thu nhập & triển vọng</Section>
        <Card>
          <Between style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}><Muted style={{ fontSize: 12.5 }}>Lương khởi điểm tham khảo*</Muted><B style={{ fontSize: 20, marginTop: 2 }}>{c.salaryMin} – {c.salaryMax} triệu/tháng</B></View>
            {c.stability ? <Pill>Ổn định: {c.stability}</Pill> : null}
          </Between>
          {c.careerPath?.length ? <T style={{ fontSize: 13.5, marginTop: 12 }}><B style={{ fontSize: 13.5 }}>Lộ trình: </B>{c.careerPath.join(' → ')}</T> : null}
        </Card>
      </> : null}
      {c.sources?.length
        ? <View style={{ marginTop: 10 }}>{c.sources.map(s => <LinkText key={s.id} onPress={() => Linking.openURL(s.url)}>Nguồn: {s.label} ↗</LinkText>)}</View>
        : <Hint style={{ textAlign: 'left' }}>*Nguồn: {c.salarySource ?? 'cần bổ sung liên kết kiểm chứng'}</Hint>}
      <Row style={{ marginTop: 16 }}>
        <View style={{ flex: 1 }}><Button kind="outline" href={`/hoi-nguoi-di-truoc?nghe=${c.id}`}>Hỏi cố vấn</Button></View>
        <View style={{ flex: 1 }}><Button kind="outline" href={`/co-hoi?nghe=${c.id}`}>Xem việc làm</Button></View>
      </Row>
      {!!err && <ErrorBox text={err} />}
    </Screen>
  );
}

/* Màn 09 – So sánh nghề (User flow 04). */
export function Compare() {
  const idsParam = useParam('ids');
  const careers = useApi<Career[]>('/careers');
  const recs = useApi<RecommendationSet>('/recommendations/latest');
  const all = careers.data ?? [];
  const fromQuery = (idsParam ?? '').split(',').map(Number).filter(Boolean);
  const ids = (fromQuery.length ? fromQuery : recs.data?.items.map(i => i.careerId) ?? all.slice(0, 3).map(c => c.id)).slice(0, 3);
  const chosen = ids.map(i => all.find(c => c.id === i)).filter((c): c is Career => !!c);
  const score = (cid: number) => recs.data?.items.find(i => i.careerId === cid)?.score;
  const level = (s?: number) => (s === undefined ? '—' : s >= 80 ? 'Cao' : s >= 65 ? 'Khá' : 'Vừa');
  const toggle = (cid: number) => {
    const next = ids.includes(cid) ? ids.filter(x => x !== cid) : ids.length < 3 ? [...ids, cid] : ids;
    router.setParams({ ids: next.join(',') });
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
    <Screen footer={best ? <Button href={`/nghe/${best.id}`} arrow>Xem {careerLabel(best)}</Button> : undefined}>
      <TopBar title="So sánh nghề" subtitle="Chọn hướng phù hợp với ưu tiên của bạn" back />
      <Pill>{chosen.length} NGHỀ ĐÃ CHỌN</Pill>
      {(careers.loading || recs.loading) && <Loading />}
      {!!careers.error && <ErrorBox text={careers.error} />}
      {chosen.length > 0 && (
        <CompareTable
          head={chosen.map(c => <Pressable key={c.id} onPress={() => go(`/nghe/${c.id}`)}><Pill>{c.code === 'SX' ? 'Sản xuất' : c.code === 'RD' ? 'R&D' : c.code ?? careerLabel(c)}</Pill><Muted style={{ fontSize: 11.5, marginTop: 4 }} numberOfLines={2}>{careerLabel(c)}</Muted></Pressable>)}
          rows={rows.map(([label, get]) => ({ label, cells: chosen.map(get) }))} />
      )}
      {!!best && <Note>{`Gợi ý: ${careerLabel(best).toLowerCase()} ${score(best.id) !== undefined ? 'phù hợp lựa chọn của bạn nhất.' : 'là lựa chọn đáng tìm hiểu.'}`}</Note>}
      <Hint style={{ textAlign: 'left' }}>*Thu nhập khởi điểm tham khảo (triệu đồng/tháng) • số liệu minh họa, cần thay bằng nguồn kiểm chứng. Vuốt ngang bảng để xem đủ cột.</Hint>
      <LinkCard href={`/chon-nghe?ids=${ids.join(',')}`} title="So sánh theo ưu tiên & mong muốn gia đình" text="Đặt mức ưu tiên cho từng tiêu chí để ra điểm phù hợp" />
      <Section>Đổi nghề so sánh (tối đa 3)</Section>
      <Chips style={{ marginTop: 0 }}>{all.map(c => <Chip key={c.id} label={careerLabel(c)} on={ids.includes(c.id)} onPress={() => toggle(c.id)} />)}</Chips>
    </Screen>
  );
}

/* Màn 10 – Nghề mục tiêu (User flow 03 → 06/07). */
export function TargetCareer() {
  const { data, loading, error, reload } = useApi<Overview>('/me/overview');
  if (loading) return <Screen><TopBar title="Nghề mục tiêu" back /><Loading /></Screen>;
  if (error || !data) return <Screen><TopBar title="Nghề mục tiêu" back /><ErrorBox text={error ?? ''} onRetry={reload} /></Screen>;
  const t = data.target;
  if (!t) return (
    <Screen>
      <TopBar title="Nghề mục tiêu" back />
      <Empty icon="flag-outline" title="Chưa có nghề mục tiêu" text="Hãy xem kết quả gợi ý hoặc thư viện nghề và lưu một nghề bạn muốn theo đuổi." action={<Button href={data.assessmentDone ? '/ket-qua' : '/kham-pha'}>Chọn nghề</Button>} />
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
    <Screen footer={<Button href={nextItem.to} arrow>{nextItem.title} ngay</Button>}>
      <TopBar title="Nghề mục tiêu" back />
      <Hero href={`/nghe/${t.id}`}>
        <Pill tone="dark">ĐÃ LƯU</Pill>
        <HeroTitle>{careerLabel(t)}</HeroTitle>
        <HeroText>Ngành {t.category.name}</HeroText>
        <B style={{ color: C.white, marginTop: 14 }}>Bắt đầu hành trình học kỹ năng →</B>
        <HeroText style={{ marginTop: 4 }}>Bạn có thể đổi nghề mục tiêu bất cứ lúc nào.</HeroText>
      </Hero>
      <Section>Bạn muốn làm gì tiếp theo?</Section>
      {items.map(i => (
        <Card key={i.n} href={i.to}>
          <Row style={{ gap: 14 }}>
            {i.done ? <CheckDot done size={48} /> : <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.primary, fontWeight: '800', fontSize: 16 }}>{i.n}</Text></View>}
            <View style={{ flex: 1 }}><B style={{ fontSize: 16 }}>{i.title}</B><Muted style={{ fontSize: 13 }}>{i.text}</Muted></View>
            <Icon name="chevron-forward" color={C.primary} />
          </Row>
        </Card>
      ))}
      <LinkCard href="/ky-nang-con-thieu" tone="mint" title="Kỹ năng còn thiếu của từng nghề" text="Đối chiếu với các nghề bạn đã lưu" />
      <Button kind="ghost" href="/kham-pha">Đổi nghề mục tiêu</Button>
    </Screen>
  );
}

/* Màn 18 – Góc trải nghiệm nghề (User flow 05). */
export function Experience() {
  const [careerId, setCareerId] = useState<number | null>(null);
  const toast = useToast();
  const { data, loading, error } = useApi<{ careerId: number; careers: { id: number; shortName: string | null; name: string; code: string | null }[]; video: Resource | null; resources: Resource[] }>(`/experience${careerId ? `?careerId=${careerId}` : ''}`);
  // Chia sẻ của người đi trước cho nghề đang chọn (câu trả lời được đánh giá hữu ích nhất).
  const sharing = useApi<{ answered: { id: number; question: string; answer: string | null; mentorName: string | null }[] }>(data ? `/mentors?careerId=${data.careerId}` : null);
  const story = sharing.data?.answered.find(a => a.answer);
  const tones = [C.mint, C.amberBg, C.blueBg];
  const internal = (title: string) => (/phỏng vấn/i.test(title) ? `/phong-van?nghe=${data?.careerId}` : /portfolio|dự án|nhật ký/i.test(title) ? `/du-an?nghe=${data?.careerId}` : null);
  return (
    <Screen toast={toast.text}>
      <TopBar title="Góc trải nghiệm nghề" subtitle="Học từ người đã đi làm" back />
      {!!data && <ChipScroll>{data.careers.map(c => <Chip key={c.id} label={c.code ?? careerLabel(c)} on={data.careerId === c.id} onPress={() => setCareerId(c.id)} />)}</ChipScroll>}
      {loading && !data && <Loading />}
      {!!error && <ErrorBox text={error} />}
      {!!data && <>
        <Section>Một ngày làm việc</Section>
        <VideoFrame onPress={() => go(`/video/${data.careerId}`)} title={data.video?.title ?? 'Một ngày làm việc'} subtitle={data.video?.subtitle ?? 'Video giới thiệu nghề • Nội dung minh họa'} />
        <Section>Nguồn học kỹ năng</Section>
        {data.resources.map((r, i) => (
          <Card key={r.id} onPress={() => { const to = internal(r.title); if (to) go(to); else if (r.url) Linking.openURL(r.url); else toast.show('Nội dung đang được cố vấn bổ sung liên kết kiểm chứng.'); }}>
            <Row style={{ gap: 14 }}>
              <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: tones[i % 3], alignItems: 'center', justifyContent: 'center' }}><B style={{ color: C.primary }}>{'ABCDEF'[i]}</B></View>
              <View style={{ flex: 1 }}><B>{r.title}</B>{r.subtitle ? <Muted style={{ fontSize: 13 }}>{r.subtitle}</Muted> : null}</View>
              <Icon name={r.url ? 'open-outline' : 'chevron-forward'} size={18} color={C.primary} />
            </Row>
          </Card>
        ))}
        {!!story && <>
          <Section>Chia sẻ từ người đi trước</Section>
          <Card>
            <Muted style={{ fontSize: 13 }}>Hỏi: {story.question}</Muted>
            <T style={{ fontSize: 14, marginTop: 8 }}>“{story.answer}”</T>
            <Muted style={{ fontSize: 12.5, marginTop: 8 }}>— {story.mentorName ?? 'Người đi trước'} • nội dung minh họa</Muted>
          </Card>
        </>}
        <LinkCard href={`/hoi-nguoi-di-truoc?nghe=${data.careerId}`} tone="dark" title="Hỏi người đi trước" text="Cựu SV & giảng viên trả lời câu hỏi của bạn" />
      </>}
    </Screen>
  );
}

/* Màn 25 – Video trải nghiệm nghề (mở video gốc hoặc xem tóm tắt bằng chữ). */
export function VideoPage({ id }: { id: string }) {
  const { data: c, loading, error } = useApi<Career>(`/careers/${id}`);
  const overview = useApi<Overview>('/me/overview');
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (loading) return <Screen><TopBar title="Video trải nghiệm" back /><Loading /></Screen>;
  if (error || !c) return <Screen><TopBar title="Video trải nghiệm" back /><ErrorBox text={error ?? 'Không tìm thấy nghề.'} /></Screen>;
  const video = c.resources?.find(r => r.type === 'video');
  const isTarget = overview.data?.profile?.targetCareerId === c.id;
  const save = async () => {
    setBusy(true); setErr('');
    try { await api(`/careers/${c.id}/target`, send('PUT')); go('/nghe-muc-tieu'); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Screen footer={<>
      {isTarget ? <Button href="/nghe-muc-tieu" arrow>Đã là nghề mục tiêu</Button> : <Button onPress={save} busy={busy}>Lưu làm nghề mục tiêu</Button>}
      <Button kind="ghost" href="/goc-trai-nghiem">Xem thêm ở Góc trải nghiệm</Button>
    </>}>
      <TopBar title="Video trải nghiệm" back />
      <Hero>
        <Pill tone="dark">VIDEO • {careerLabel(c).toUpperCase()}</Pill>
        <HeroTitle>{video?.title ?? `Một ngày làm việc – ${careerLabel(c)}`}</HeroTitle>
        <HeroText>{video?.subtitle ?? 'Chia sẻ từ người đang làm nghề • Nội dung minh họa'}</HeroText>
      </Hero>
      <View style={{ height: 16 }} />
      <VideoFrame onPress={() => (video?.url ? Linking.openURL(video.url) : setPlaying(!playing))}
        title={video?.url ? 'Mở video (trình phát của máy)' : playing ? 'Đang hiển thị bản tóm tắt bằng chữ' : 'Video minh họa quy trình làm việc'} />
      {(playing || !video?.url) && <Card style={{ marginTop: 12 }}><T style={{ fontSize: 14.5 }}>{c.workday}</T></Card>}
      <Section>Bạn sẽ thấy trong video</Section>
      <Ticks items={c.tasks ?? []} />
      <Section>Kỹ năng cần có</Section>
      <Chips style={{ marginTop: 0 }}>{c.skills.map(s => <Pill key={s.skillId}>{s.skill.name}</Pill>)}</Chips>
      <Hint style={{ textAlign: 'left' }}>{video?.url ? 'Nguồn: video do cựu sinh viên chia sẻ, đã được giảng viên bộ môn xác nhận.' : 'Nguồn: chưa có video gốc — đang hiển thị tóm tắt bằng chữ (nội dung minh họa).'}</Hint>
      {!!err && <ErrorBox text={err} />}
    </Screen>
  );
}

/* Màn 38 – So sánh để chọn nghề: bạn thích • gia đình muốn • gợi ý dung hòa, theo mức ưu tiên do bạn đặt. */
export function DecisionPage() {
  const ids = useParam('ids');
  const { data, loading, error } = useApi<Decision>(`/decision${ids ? `?ids=${ids}` : ''}`);
  const [w, setW] = useState<Record<Criterion, number> | null>(null);
  const toast = useToast();
  useEffect(() => { if (data && !w) setW(data.weights); }, [data, w]);
  if (loading || !data || !w) return <Screen><TopBar title="So sánh để chọn nghề" back />{error ? <ErrorBox text={error} /> : <Loading />}</Screen>;
  const score = (c: Decision['careers'][number]) => {
    const total = data.criteria.reduce((s, k) => s + w[k.key], 0);
    return total ? Math.round(data.criteria.reduce((s, k) => s + w[k.key] * c.values[k.key].value, 0) / total) : 0;
  };
  const best = [...data.careers].sort((a, b) => score(b) - score(a))[0];
  const setWeight = async (k: Criterion, v: number) => {
    const next = { ...w, [k]: v }; setW(next);
    try { await api('/me/decision-weights', send('PUT', { weights: next })); } catch (e) { toast.show(errorText(e)); }
  };
  return (
    <Screen toast={toast.text} footer={<>
      {!!best && <Button href={`/nghe/${best.careerId}`} arrow>Xem {careerLabel(best)} & lưu mục tiêu</Button>}
      <Button kind="ghost" href="/gia-dinh?tu=ca-nhan">Sửa mong muốn của gia đình</Button>
    </>}>
      <TopBar title="So sánh để chọn nghề" subtitle="Nghề bạn thích, nghề gia đình mong muốn và gợi ý dung hòa" back />
      {!data.familyFilled && <LinkCard href="/gia-dinh?tu=ca-nhan" tone="amber" title="Chưa có mong muốn của gia đình" text="Trả lời vài câu để tiêu chí “Gia đình đồng ý” chính xác hơn" />}
      <CompareTable firstWidth={132} colWidth={104}
        head={data.careers.map(c => (
          <Pressable key={c.careerId} onPress={() => go(`/nghe/${c.careerId}`)}>
            <Pill tone={c.role === 'Gia đình muốn' ? 'amber' : 'mint'}>{c.code ?? careerLabel(c)}</Pill>
            <Muted style={{ fontSize: 11, marginTop: 4 }}>{c.role}</Muted>
          </Pressable>
        ))}
        rows={[
          ...data.criteria.map(k => ({ label: <View><Text style={{ fontWeight: '800', fontSize: 13, color: C.ink }}>{k.label}</Text><Stars value={w[k.key]} onChange={v => setWeight(k.key, v)} label={k.label} /></View>, cells: data.careers.map(c => c.values[k.key].label) })),
          { label: 'Điểm phù hợp', highlight: true, cells: data.careers.map(c => <Text key={c.careerId} style={{ fontWeight: '800', fontSize: 18, color: c.careerId === best?.careerId ? C.primary : C.ink }}>{score(c)}{c.careerId === best?.careerId ? ' ★' : ''}</Text>) },
        ]} />
      {!!best && <Note tone="amber">{`Gợi ý: ${careerLabel(best)} hợp nhất với mức ưu tiên hiện tại của bạn.${best.role !== 'Gia đình muốn' && data.familyFilled ? ' Nên trao đổi thêm với gia đình về thu nhập, độ ổn định và lộ trình thăng tiến.' : ''}`}</Note>}
      <Hint>Chạm vào sao để đổi mức ưu tiên (0–3). Điểm là trung bình có trọng số, chỉ để tham khảo • thu nhập là số liệu minh họa.</Hint>
      <Row style={{ justifyContent: 'center', marginTop: 8 }}><Pill>Đã chọn {data.careers.length} nghề</Pill></Row>
    </Screen>
  );
}

