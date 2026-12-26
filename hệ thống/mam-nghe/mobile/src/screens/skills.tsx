import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import {
  B, Between, Button, Card, CheckDot, Chips, CostSummary, CourseList, Empty, ErrorBox, go, Hero, HeroText, Hint, Icon, LinkCard, LinkText, Loading, Muted, Note,
  Pill, Progress, Row, Screen, Section, T, TopBar, useToast,
} from '@/components/ui';
import { Ring } from '@/components/art';
import { useApi, useParam } from '@/lib/useApi';
import { api, errorText, send } from '@/lib/api';
import { careerLabel, LEVELS, type Career, type Level, type Overview, type Project, type Roadmap, type SkillGap, type SkillReport } from '@/lib/domain';
import { C, R } from '@/lib/theme';

/** Nghề đang xét: ?nghe=<id> nếu có, ngược lại là nghề mục tiêu. */
function useCareerParam(overview?: Overview) {
  const fromQuery = Number(useParam('nghe')) || null;
  return { careerId: fromQuery ?? overview?.target?.id ?? null, explicit: !!fromQuery };
}

function NoTarget({ title, tab }: { title: string; tab?: boolean }) {
  return (
    <Screen tab={tab}>
      <TopBar title={title} back={tab ? undefined : true} />
      <Empty icon="flag-outline" title="Chưa có nghề mục tiêu" text="Chọn một nghề mục tiêu trước để đánh giá kỹ năng và lập lộ trình." action={<Button href="/kham-pha">Chọn nghề</Button>} />
    </Screen>
  );
}

/* Màn 11 – Đánh giá kỹ năng (User flow 06, bước 2/4). */
export function SkillAssessment() {
  const overview = useApi<Overview>('/me/overview');
  const { careerId: targetId, explicit } = useCareerParam(overview.data);
  const career = useApi<Career>(targetId ? `/careers/${targetId}` : null);
  const mine = useApi<{ skillId: number; level: Level }[]>('/skills/me');
  const [levels, setLevels] = useState<Record<number, Level> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (mine.data && !levels) setLevels(Object.fromEntries(mine.data.map(s => [s.skillId, s.level]))); }, [mine.data, levels]);

  if (overview.loading || career.loading) return <Screen><TopBar title="Đánh giá kỹ năng" back /><Loading /></Screen>;
  if (overview.error) return <Screen><TopBar title="Đánh giá kỹ năng" back /><ErrorBox text={overview.error} onRetry={overview.reload} /></Screen>;
  if (!targetId) return <NoTarget title="Đánh giá kỹ năng" />;
  const c = career.data;
  if (!c) return <Screen><TopBar title="Đánh giá kỹ năng" back /><ErrorBox text={career.error ?? 'Không tải được nghề.'} /></Screen>;
  const lv = levels ?? {};
  const rated = c.skills.filter(s => lv[s.skillId]).length;
  const submit = async () => {
    setBusy(true); setError('');
    try {
      await api('/skill-assessments', send('POST', { careerId: c.id, skills: c.skills.map(s => ({ skillId: s.skillId, level: lv[s.skillId] })) }));
      go(`/ket-qua-ky-nang${explicit ? `?nghe=${c.id}` : ''}`);
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Screen footer={<Button onPress={submit} disabled={rated < c.skills.length} busy={busy}>{rated < c.skills.length ? `Đã chọn ${rated}/${c.skills.length} kỹ năng` : 'Xem kết quả đánh giá'}</Button>}>
      <TopBar title="Đánh giá kỹ năng" subtitle={`${explicit && overview.data?.target?.id !== c.id ? 'Nghề' : 'Mục tiêu'}: ${careerLabel(c)}`} back />
      <Pill>BƯỚC 2 / 4</Pill>
      <View style={{ marginTop: 14 }}><Progress value={50} /></View>
      <T style={{ fontSize: 20, lineHeight: 27, fontWeight: '800', marginTop: 22, marginBottom: 14 }}>Bạn đang tự tin ở mức nào với các kỹ năng sau?</T>
      {c.skills.map(s => {
        const v = lv[s.skillId];
        return (
          <Card key={s.skillId}>
            <Between>
              <View style={{ flex: 1 }}><B style={{ fontSize: 16 }}>{s.skill.name}</B><Muted style={{ fontSize: 13 }}>{v ? LEVELS.find(l => l.value === v)?.hint : 'Chọn mức phù hợp với bạn'}</Muted></View>
              {v === 'KNOWN' && <CheckDot done />}
            </Between>
            <Row style={{ marginTop: 12, gap: 8 }}>
              {LEVELS.map(l => (
                <Pressable key={l.value} accessibilityRole="radio" accessibilityState={{ checked: v === l.value }} onPress={() => setLevels({ ...lv, [s.skillId]: l.value })}
                  style={{ flex: 1, minHeight: 44, borderRadius: R.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: v === l.value ? C.primary : C.mint }}>
                  <Text style={{ fontWeight: '700', fontSize: 13.5, color: v === l.value ? C.white : C.primary }}>{l.label}</Text>
                </Pressable>
              ))}
            </Row>
          </Card>
        );
      })}
      {!!error && <ErrorBox text={error} />}
      <Hint>Đánh giá chỉ mang tính tham khảo</Hint>
    </Screen>
  );
}

/* Màn 12 – Kết quả kỹ năng: % phù hợp, kỹ năng cần tập trung (User flow 06). */
export function SkillResult() {
  const overview = useApi<Overview>('/me/overview');
  const { careerId: targetId, explicit } = useCareerParam(overview.data);
  const report = useApi<SkillReport>(targetId ? `/skill-assessments/${targetId}` : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (overview.loading || report.loading) return <Screen><TopBar title="Kết quả kỹ năng" back /><Loading /></Screen>;
  if (!targetId) return <NoTarget title="Kết quả kỹ năng" />;
  const r = report.data;
  if (!r) return <Screen><TopBar title="Kết quả kỹ năng" back /><ErrorBox text={report.error ?? 'Không tải được kết quả.'} onRetry={report.reload} /></Screen>;
  if (r.score === null) return (
    <Screen>
      <TopBar title="Kết quả kỹ năng" back />
      <Empty icon="speedometer-outline" title="Bạn chưa đánh giá kỹ năng" text="Tự đánh giá các kỹ năng chính để biết mức phù hợp hiện tại." action={<Button href={`/danh-gia-ky-nang${explicit ? `?nghe=${targetId}` : ''}`}>Đánh giá ngay</Button>} />
    </Screen>
  );
  const create = async () => {
    setBusy(true); setError('');
    try { await api('/roadmaps', send('POST', { careerId: targetId })); go(`/lo-trinh${explicit ? `?nghe=${targetId}` : ''}`); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const enough = r.score >= 80;
  return (
    <Screen footer={<>
      <Button onPress={create} busy={busy} arrow>Tạo lộ trình học 4 tuần</Button>
      {!!enough && <Button kind="soft" href="/co-hoi">Đã khá vững • Tìm cơ hội phù hợp</Button>}
    </>}>
      <TopBar title="Kết quả kỹ năng" subtitle={`Mục tiêu: ${r.careerName}`} back />
      <Pill tone="amber">TỰ ĐÁNH GIÁ</Pill>
      <Card style={{ marginTop: 16, alignItems: 'center' }}><Ring value={r.score} label="Mức độ phù hợp hiện tại" /></Card>
      <Section>Bạn nên tập trung vào</Section>
      {r.items.map(i => (
        <Card key={i.skillId}>
          <B style={{ fontSize: 15.5 }}>{i.focusTitle}</B>
          <Muted style={{ fontSize: 13, marginTop: 2, marginBottom: 12 }}>{i.focusHint}</Muted>
          <Progress value={i.points} />
          {!!i.courses?.length && <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.line }}>
            <Muted style={{ fontSize: 12.5 }}>Khóa học gợi ý để bổ sung {i.name}:</Muted>
            <CourseList courses={i.courses} />
          </View>}
        </Card>
      ))}
      <CostSummary cost={r.cost} />
      <LinkCard href={`/du-an?nghe=${targetId}`} tone="mint" title="Bù kỹ năng còn thiếu bằng dự án thực hành" text="Dự án ngắn 1–2 tuần, có sản phẩm đưa vào CV" />
      <LinkCard href="/ky-nang-con-thieu" title="Kỹ năng còn thiếu của các nghề khác" />
      {!!error && <ErrorBox text={error} />}
    </Screen>
  );
}

/* Tab Lộ trình – màn 13 & 22 (User flow 07): tuần, checklist, cập nhật tiến độ; kèm lối tắt kỹ năng. */
export function RoadmapPage() {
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
  const refresh = () => { overview.refresh(); maps.refresh(); };

  if ((overview.loading || maps.loading) && !maps.data) return <Screen tab><TopBar title="Lộ trình của tôi" /><Loading /></Screen>;
  if (maps.error) return <Screen tab><TopBar title="Lộ trình của tôi" /><ErrorBox text={maps.error} onRetry={maps.reload} /></Screen>;
  if (!roadmap) {
    if (!targetId) return <NoTarget title="Lộ trình của tôi" tab />;
    const create = async () => { setBusy(true); try { await api('/roadmaps', send('POST', { careerId: targetId })); maps.reload(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); } };
    return (
      <Screen tab>
        <TopBar title="Lộ trình của tôi" />
        <Empty icon="map-outline" title="Chưa có lộ trình" text={`Tạo lộ trình 4 tuần cho nghề ${careerLabel(overview.data?.target)}. Nên đánh giá kỹ năng trước để lộ trình sát hơn.`}
          action={<View style={{ gap: 8 }}><Button onPress={create} busy={busy}>Tạo lộ trình 4 tuần</Button><Button kind="soft" href="/danh-gia-ky-nang">Đánh giá kỹ năng trước</Button></View>} />
        {!!error && <ErrorBox text={error} />}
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
    <Screen tab refreshing={maps.refreshing} onRefresh={refresh}
      footer={dirty.length > 0
        ? <Button onPress={save} busy={busy}>Cập nhật tiến độ ({dirty.length})</Button>
        : pct > 0 ? <Button href="/co-hoi" arrow>Tìm cơ hội phù hợp</Button> : undefined}>
      <TopBar title="Lộ trình của tôi" subtitle={`Mục tiêu: sẵn sàng thực tập ${careerLabel(roadmap.career).toLowerCase()}`} />
      <Hero>
        <B style={{ color: C.leaf, fontSize: 14 }}>Tuần {currentWeek} / {weeks.length}</B>
        <Text style={{ color: C.white, fontSize: 28, fontWeight: '800', marginTop: 8, marginBottom: 14 }}>{pct}% hoàn thành</Text>
        <Progress value={pct} light />
        {justSaved
          ? <HeroText style={{ marginTop: 12 }}>{pct === 100 ? '🎉 Chúc mừng bạn đã hoàn thành lộ trình! Hãy đánh giá lại kỹ năng.' : '✓ Đã lưu tiến độ. Tiếp tục nhé!'}</HeroText>
          : <HeroText style={{ marginTop: 12 }}>Tiến độ đã cập nhật được lưu lại • bận mùa gặt, quay lại vẫn học tiếp từ đây.</HeroText>}
      </Hero>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, marginTop: 16 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
        {weeks.map(w => {
          const doneW = steps.filter(s => s.week === w).every(s => s.completed);
          const on = w === shownWeek;
          return (
            <Pressable key={w} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setWeek(w)}
              style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.primary : doneW ? C.mint : C.white, borderWidth: 1.5, borderColor: on ? C.primary : C.line }}>
              <Text style={{ fontWeight: '700', color: on ? C.white : C.primary }}>Tuần {w}{doneW ? ' ✓' : ''}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <Section>{shownWeek === currentWeek ? 'Việc cần làm tuần này' : `Việc cần làm tuần ${shownWeek}`}</Section>
      {steps.filter(s => s.week === shownWeek).map(s => {
        const changed = draft[s.id] !== undefined && draft[s.id] !== roadmap.steps.find(x => x.id === s.id)?.completed;
        return (
          <Pressable key={s.id} accessibilityRole="checkbox" accessibilityState={{ checked: s.completed }} onPress={() => { setJustSaved(false); setDraft({ ...draft, [s.id]: !s.completed }); }}
            style={({ pressed }) => [{ flexDirection: 'row', gap: 14, alignItems: 'flex-start', backgroundColor: changed ? C.amberBg : C.white, borderRadius: R.lg, padding: 16, marginBottom: 10, borderWidth: 1.5, borderColor: changed ? '#EBCB9C' : 'transparent' }, pressed && { opacity: 0.85 }]}>
            <CheckDot done={s.completed} size={32} />
            <View style={{ flex: 1 }}>
              <B style={[{ fontSize: 15.5 }, s.completed && { color: C.muted, textDecorationLine: 'line-through' }]}>{s.title}</B>
              {s.detail ? <Muted style={{ fontSize: 13, marginTop: 2 }}>{s.detail}</Muted> : null}
              {s.projectId ? <Pill tone="amber" style={{ marginTop: 6 }}>Dự án thực hành</Pill> : null}
            </View>
          </Pressable>
        );
      })}
      {!!error && <ErrorBox text={error} />}
      <Section>Kỹ năng & minh chứng</Section>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[
          { icon: 'speedometer-outline' as const, label: 'Kết quả\nkỹ năng', to: `/ket-qua-ky-nang?nghe=${roadmap.careerId}` },
          { icon: 'construct-outline' as const, label: 'Dự án\nthực hành', to: `/du-an?nghe=${roadmap.careerId}` },
          { icon: 'git-compare-outline' as const, label: 'Kỹ năng\ncòn thiếu', to: '/ky-nang-con-thieu' },
        ].map(x => (
          <Pressable key={x.to} accessibilityRole="button" onPress={() => go(x.to)} style={({ pressed }) => [{ flex: 1, backgroundColor: C.white, borderRadius: R.lg, padding: 14, alignItems: 'center', gap: 8 }, pressed && { opacity: 0.85 }]}>
            <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}><Icon name={x.icon} size={20} color={C.primary} /></View>
            <Text style={{ fontWeight: '700', fontSize: 12.5, color: C.ink, textAlign: 'center' }}>{x.label}</Text>
          </Pressable>
        ))}
      </View>
      <LinkCard href="/danh-gia-ky-nang" tone="mint" title="Đánh giá lại kỹ năng" text="Sau mỗi tuần để thấy mức phù hợp tăng lên" />
    </Screen>
  );
}

/* Màn 35 – Kỹ năng còn thiếu theo từng nghề. */
export function SkillGaps() {
  const { data, loading, error, reload, refresh, refreshing } = useApi<SkillGap[]>('/skill-gaps');
  const [open, setOpen] = useState<number | null>(null);
  const color = (v: number | null) => (v === null ? C.muted : v >= 60 ? C.primary : v >= 40 ? C.amber : C.danger);
  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <TopBar title="Kỹ năng còn thiếu" subtitle="Đối chiếu kỹ năng hiện tại với từng nghề bạn quan tâm" back />
      <Pill>THEO BÀI TỰ ĐÁNH GIÁ GẦN NHẤT</Pill>
      {!!loading && <Loading />}
      {!!error && <ErrorBox text={error} onRetry={reload} />}
      {data && !data.length && <Empty icon="flag-outline" title="Chưa có nghề để đối chiếu" text="Làm trắc nghiệm hoặc lưu một vài nghề để xem kỹ năng còn thiếu." action={<Button href="/kham-pha">Khám phá nghề</Button>} />}
      <View style={{ height: 12 }} />
      {data?.map(g => (
        <Card key={g.careerId}>
          <Between><B style={{ fontSize: 16, flex: 1 }}>{g.shortName ?? g.name}</B><B style={{ color: color(g.readiness) }}>{g.readiness === null ? 'Chưa ĐG' : `${g.readiness}%`}</B></Between>
          <View style={{ marginVertical: 10 }}><Progress value={g.readiness ?? 0} /></View>
          {g.missing.length ? <>
            <Muted style={{ fontSize: 13, marginBottom: 8 }}>Còn thiếu {g.missing.length} kỹ năng{g.rated < g.total ? ` • ${g.total - g.rated} kỹ năng chưa tự đánh giá` : ''}:</Muted>
            <Chips style={{ marginTop: 0 }}>{g.missing.map(m => <Pill key={m.skillId} tone="amber">{m.name}{m.unrated ? ' (chưa ĐG)' : ''}</Pill>)}</Chips>
            <CostSummary cost={g.cost} />
            <LinkText onPress={() => setOpen(open === g.careerId ? null : g.careerId)}>{open === g.careerId ? 'Ẩn khóa học gợi ý ▴' : 'Xem khóa học gợi ý (miễn phí & mất phí) ▾'}</LinkText>
            {open === g.careerId && g.missing.map(m => (
              <View key={m.skillId} style={{ marginTop: 10 }}><B style={{ fontSize: 14.5 }}>{m.name}</B><CourseList courses={m.courses ?? []} /></View>
            ))}
          </> : <B style={{ color: C.primary, fontSize: 13.5 }}>Bạn đã đáp ứng các kỹ năng chính của nghề này.</B>}
          <Between style={{ marginTop: 8 }}>
            <LinkText muted href={`/danh-gia-ky-nang?nghe=${g.careerId}`}>{g.rated ? 'Đánh giá lại' : 'Tự đánh giá'}</LinkText>
            {g.suggestion.type === 'projects' && <LinkText href={`/du-an?nghe=${g.careerId}`}>{g.suggestion.count} dự án thực hành ›</LinkText>}
            {g.suggestion.type === 'resources' && <LinkText href="/goc-trai-nghiem">Nguồn học ›</LinkText>}
            {g.suggestion.type === 'roadmap' && <LinkText href={`/lo-trinh?nghe=${g.careerId}`}>Lộ trình ›</LinkText>}
          </Between>
        </Card>
      ))}
      <Hint>Kỹ năng còn thiếu tính theo mức yêu cầu phổ biến trong tin tuyển dụng của từng nghề • học phí là mức tham khảo • dữ liệu minh họa.</Hint>
    </Screen>
  );
}

/* Màn 27 – Dự án thực hành bù kỹ năng còn thiếu; thêm vào lộ trình, lưu minh chứng. */
export function Projects() {
  const careerId = useParam('nghe');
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
    <Screen toast={toast.text} footer={data?.career ? <>
      <Button href={`/lo-trinh?nghe=${data.career.id}`} arrow>Xem lộ trình đã cập nhật</Button>
      <Button kind="ghost" href="/cv">Đưa dự án vào CV</Button>
    </> : undefined}>
      <TopBar title="Dự án thực hành" subtitle={data?.career ? `Nghề: ${careerLabel(data.career)} • Bù kỹ năng còn thiếu` : 'Bù kỹ năng còn thiếu'} back />
      <Chips style={{ marginTop: 0 }}><Pill>Người mới</Pill><Pill>1–2 tuần</Pill><Pill>Làm ở lab / ở nhà</Pill></Chips>
      {!!loading && <Loading />}
      {!!error && <ErrorBox text={error} onRetry={reload} />}
      {data && !data.career && <Empty icon="folder-open-outline" title="Chưa chọn nghề" text="Chọn nghề mục tiêu để nhận gợi ý dự án." action={<Button href="/kham-pha">Chọn nghề</Button>} />}
      {data?.career && <Section>Gợi ý cho bạn</Section>}
      {data?.projects.map(p => (
        <Card key={p.id}>
          <Between>
            <Pill tone={p.level === 'Dễ' ? 'mint' : 'amber'}>{p.level.toUpperCase()} • {p.weeks} TUẦN</Pill>
            {p.status === 'DONE' ? <Pill tone="dark">Đã hoàn thành</Pill> : p.status === 'PLANNED' ? <Pill tone="white">Trong lộ trình</Pill>
              : <Button kind="soft" style={{ minHeight: 40, paddingHorizontal: 14 }} onPress={() => add(p)} busy={busy === p.id}>+ Lộ trình</Button>}
          </Between>
          <B style={{ fontSize: 16, marginTop: 12 }}>{p.title}</B>
          <Muted style={{ fontSize: 13, marginTop: 4 }}>Rèn: {p.skills.join(' • ')}{p.fillsGap.length ? ` (bù kỹ năng còn thiếu: ${p.fillsGap.join(', ')})` : ''}</Muted>
          <T style={{ fontSize: 13.5, marginTop: 4 }}>Sản phẩm: {p.output}</T>
          {p.status === 'PLANNED' && (
            <Row style={{ marginTop: 12 }}>
              <TextInput value={evidence[p.id] ?? ''} onChangeText={v => setEvidence({ ...evidence, [p.id]: v })} placeholder="Liên kết minh chứng (Drive, GitHub…)" placeholderTextColor="#94A8A2"
                autoCapitalize="none" keyboardType="url" accessibilityLabel="Liên kết minh chứng"
                style={{ flex: 1, minHeight: 44, borderRadius: R.sm, borderWidth: 1.5, borderColor: C.line, paddingHorizontal: 12, color: C.ink, backgroundColor: C.white }} />
              <Button style={{ minHeight: 44, paddingHorizontal: 16 }} onPress={() => finish(p)} busy={busy === p.id}>Xong</Button>
            </Row>
          )}
          {p.evidenceUrl ? <LinkText onPress={() => Linking.openURL(p.evidenceUrl!)}>Xem minh chứng ↗</LinkText> : null}
        </Card>
      ))}
      {data?.career && <Note title="Lưu minh chứng vào CV">Đính kèm ảnh, báo cáo hoặc liên kết sau khi hoàn thành, rồi thêm vào mục Dự án của CV.</Note>}
    </Screen>
  );
}
