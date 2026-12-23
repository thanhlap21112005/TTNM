import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  B, Between, Button, Card, Chip, Chips, Empty, ErrorBox, go, Grid, Hero, HeroText, HeroTitle, Hint, Icon, IconButton, LinkCard, LinkText,
  Loading, Muted, Note, Pill, Progress, replace, Row, Screen, Section, T, Tile, TopBar,
} from '@/components/ui';
import { api, errorText, send } from '@/lib/api';
import { useApi, useParam } from '@/lib/useApi';
import { careerLabel, givenName, initials, type Overview, type RecommendationSet } from '@/lib/domain';
import { C } from '@/lib/theme';

const NEXT: Record<string, { title: string; text: string; to: string; cta: string }> = {
  assessment: { title: 'Bắt đầu từ một mục tiêu nhỏ', text: 'Hoàn thiện trắc nghiệm để nhận 3 gợi ý nghề.', to: '/trac-nghiem', cta: 'Làm trắc nghiệm' },
  target: { title: 'Chọn một nghề để theo đuổi', text: 'Xem 3 gợi ý và lưu một nghề làm mục tiêu.', to: '/ket-qua', cta: 'Xem gợi ý nghề' },
  skills: { title: 'Biết mình đang ở đâu', text: 'Tự đánh giá kỹ năng cho nghề mục tiêu.', to: '/danh-gia-ky-nang', cta: 'Đánh giá kỹ năng' },
  roadmap: { title: 'Học đúng kỹ năng còn thiếu', text: 'Tạo lộ trình học 4 tuần dễ theo dõi.', to: '/ket-qua-ky-nang', cta: 'Tạo lộ trình' },
  apply: { title: 'Sẵn sàng thực tập', text: 'Lưu một cơ hội và chuẩn bị CV.', to: '/co-hoi', cta: 'Tìm cơ hội' },
};
const STEP_ICON = { assessment: 'help-circle', target: 'flag', skills: 'speedometer', roadmap: 'map', apply: 'briefcase' } as const;

/* Màn 04 – Trang chủ: lời chào, thẻ hành động chính, 5 bước hành trình, lối tắt. */
export function Home() {
  const { data, error, loading, reload, refresh, refreshing } = useApi<Overview>('/me/overview');
  if (loading && !data) return <Screen tab><Loading /></Screen>;
  if (error || !data) return <Screen tab><ErrorBox text={error ?? 'Không tải được dữ liệu.'} onRetry={reload} /></Screen>;

  const done = data.journey.filter(s => s.done).length;
  const nextStep = data.journey.find(s => !s.done);
  const next = nextStep ? NEXT[nextStep.key] : { title: 'Bạn đã đi hết các bước chính!', text: 'Tiếp tục cập nhật lộ trình và hồ sơ ứng tuyển.', to: '/ung-tuyen', cta: 'Xem đơn ứng tuyển' };

  return (
    <Screen tab refreshing={refreshing} onRefresh={refresh}>
      <Between style={{ marginBottom: 20, marginTop: 4 }}>
        <View style={{ flex: 1 }}>
          <T style={{ fontSize: 27, lineHeight: 33, fontWeight: '800' }}>Chào {givenName(data.user.fullName)}!</T>
          <Muted style={{ marginTop: 4 }}>Mỗi bước nhỏ đều đưa bạn đến gần nghề mơ ước.</Muted>
        </View>
        <Row style={{ gap: 8 }}>
          <IconButton name="notifications-outline" label={`Thông báo${data.unread ? ` (${data.unread} mới)` : ''}`} badge={data.unread} onPress={() => go('/cai-dat-thong-bao')} />
          <Pressable accessibilityRole="button" accessibilityLabel="Hồ sơ cá nhân" onPress={() => go('/ca-nhan')}
            style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: C.primary, fontWeight: '800' }}>{initials(data.user.fullName)}</Text>
          </Pressable>
        </Row>
      </Between>

      {data.assessmentDone ? (
        <Hero href={data.target ? '/nghe-muc-tieu' : '/ket-qua'}>
          <Pill tone="dark">{data.target ? 'NGHỀ MỤC TIÊU' : 'KẾT QUẢ CỦA BẠN'}</Pill>
          <HeroTitle>{data.target ? careerLabel(data.target) : 'Xem 3 nghề phù hợp với bạn'}</HeroTitle>
          <HeroText>{data.target ? `Lộ trình: ${data.roadmapProgress ?? 0}% hoàn thành` : 'Dựa trên 15 câu trả lời của bạn'}</HeroText>
          <View style={{ position: 'absolute', right: 18, top: 18 }}><Icon name="sparkles" size={26} color={C.leaf} /></View>
        </Hero>
      ) : (
        <Hero href="/trac-nghiem">
          <Pill tone="dark">DÀNH CHO BẠN</Pill>
          <HeroTitle>Bạn đã hiểu mình hợp với nghề nào?</HeroTitle>
          <HeroText>{data.draftAnswers ? `Đã trả lời ${data.draftAnswers}/15 câu • Tiếp tục nhé` : '15 câu hỏi • Khoảng 5 phút'}</HeroText>
          <View style={{ position: 'absolute', right: 18, top: 18 }}><Icon name="sparkles" size={26} color={C.leaf} /></View>
        </Hero>
      )}

      <Section right={<B style={{ color: C.primary, fontSize: 13.5 }}>{done}/5 bước</B>}>Hành trình của bạn</Section>
      <Card href={next.to}>
        <Row style={{ justifyContent: 'space-between', marginBottom: 14 }}>
          {data.journey.map(s => (
            <View key={s.key} style={{ alignItems: 'center', flex: 1 }}>
              <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: s.done ? C.primary : s.key === nextStep?.key ? C.amberBg : C.mint }}>
                <Icon name={s.done ? 'checkmark' : STEP_ICON[s.key]} size={18} color={s.done ? C.white : s.key === nextStep?.key ? C.amber : C.primary} />
              </View>
              <Muted style={{ fontSize: 10.5, marginTop: 4, textAlign: 'center' }} numberOfLines={2}>{s.label}</Muted>
            </View>
          ))}
        </Row>
        <B style={{ fontSize: 16.5 }}>{next.title}</B>
        <Muted style={{ marginTop: 6, marginBottom: 14 }}>{next.text}</Muted>
        <Progress value={(done / 5) * 100} />
        <Between style={{ marginTop: 12 }}>
          <B style={{ color: C.primary, fontSize: 14 }}>{done === 0 ? 'Bước đầu tiên' : `${done}/5 bước đã xong`}</B>
          <B style={{ color: C.primary, fontSize: 14 }}>{next.cta} →</B>
        </Between>
      </Card>

      <Section>Khám phá nhanh</Section>
      <Grid>
        <Tile icon="help-circle-outline" title="Trắc nghiệm" text="Hiểu điểm mạnh" href={data.assessmentDone ? '/ket-qua' : '/trac-nghiem'} />
        <Tile icon="book-outline" title="Thư viện nghề" text="Mô tả rõ ràng" href="/kham-pha" />
        <Tile icon="play-circle-outline" title="Góc trải nghiệm" text="Học từ người đi làm" href="/goc-trai-nghiem" />
        <Tile icon="chatbubbles-outline" title="Hỏi người đi trước" text="Cựu SV, giảng viên" href="/hoi-nguoi-di-truoc" />
      </Grid>

      <Chips style={{ marginTop: 16 }}>
        <Chip icon="location-outline" label="Gần quê" onPress={() => go('/nghe-gan-ban')} />
        <Chip icon="wallet-outline" label="Chi phí phù hợp" onPress={() => go('/co-hoi?chi-phi=1')} />
        <Chip icon="heart-outline" label={`Đã lưu (${data.saved.careers + data.saved.jobs})`} onPress={() => go('/da-luu')} />
      </Chips>
      {data.familyFilled
        ? <LinkCard href="/chon-nghe" tone="mint" title="So sánh nghề: bạn & gia đình" text="Cân nhắc sở thích, năng lực, thu nhập và mong muốn của gia đình" />
        : <LinkCard href="/gia-dinh?tu=ca-nhan" tone="mint" title="Gia đình mong muốn bạn làm nghề gì?" text="Trả lời 5 câu (không bắt buộc) để so sánh nghề sát hoàn cảnh hơn" />}
    </Screen>
  );
}

type Question = { id: number; content: string; position: number; options: { id: number; content: string; description?: string | null }[] };
type Assessment = { id: number; title: string; questions: Question[] };
type Attempt = { id: number; answers: { questionId: number; optionId: number }[] };

/* Màn 05 – Trắc nghiệm 15 câu (User flow 02): lưu từng câu vào máy chủ để làm tiếp sau. */
export function AssessmentPage() {
  const fresh = useParam('lam-lai') === '1';
  const [assessment, setAssessment] = useState<Assessment>();
  const [attempt, setAttempt] = useState<Attempt>();
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [index, setIndex] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      try {
        const a = (await api<{ data: Assessment }>('/assessments/active')).data;
        const t = (await api<{ data: Attempt }>(`/assessments/${a.id}/attempts${fresh ? '?fresh=1' : ''}`, send('POST'))).data;
        const map = Object.fromEntries(t.answers.map(x => [x.questionId, x.optionId]));
        setAssessment(a); setAttempt(t); setAnswers(map);
        const firstOpen = a.questions.findIndex(q => !map[q.id]);
        setIndex(firstOpen === -1 ? a.questions.length - 1 : firstOpen);
      } catch (e) { setError(errorText(e)); }
    })();
  }, [fresh]);

  if (!assessment || !attempt) return <Screen><TopBar title="Khám phá bản thân" back />{error ? <ErrorBox text={error} /> : <Loading />}</Screen>;

  const total = assessment.questions.length;
  const q = assessment.questions[index];
  const chosen = answers[q.id];
  const last = index === total - 1;

  const next = async () => {
    if (!chosen) return;
    setBusy(true); setError('');
    try {
      await api(`/assessment-attempts/${attempt.id}/answers`, send('PUT', { answers: [{ questionId: q.id, optionId: chosen }] }));
      if (!last) { setIndex(index + 1); return; }
      const missing = assessment.questions.findIndex(x => !answers[x.id]);
      if (missing !== -1) { setIndex(missing); setError('Bạn còn câu chưa trả lời.'); return; }
      await api(`/assessment-attempts/${attempt.id}/complete`, send('POST'));
      replace('/ket-qua');
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };

  return (
    <Screen footer={<>
      <Button onPress={next} disabled={!chosen} busy={busy} arrow>{last ? 'Xem kết quả' : 'Tiếp tục'}</Button>
      <Between>
        <LinkText muted onPress={() => setIndex(Math.max(0, index - 1))}>{index > 0 ? '‹ Câu trước' : ' '}</LinkText>
        <LinkText href="/kham-pha">Bỏ qua → Thư viện nghề</LinkText>
      </Between>
    </>}>
      <TopBar title="Khám phá bản thân" subtitle="Trắc nghiệm sở thích và năng lực" back />
      <Between style={{ marginBottom: 12 }}>
        <Pill>CÂU {index + 1} / {total}</Pill>
        <B style={{ color: C.primary }}>{Math.round(((index + 1) / total) * 100)}%</B>
      </Between>
      <Progress value={((index + 1) / total) * 100} />
      <T style={{ fontSize: 21, lineHeight: 28, fontWeight: '800', marginTop: 24, marginBottom: 18 }}>{q.content}</T>
      <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
        {q.options.map((o, i) => {
          const on = chosen === o.id;
          return (
            <Pressable key={o.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setAnswers({ ...answers, [q.id]: o.id })}
              style={({ pressed }) => [{ flexDirection: 'row', gap: 14, alignItems: 'center', padding: 16, borderRadius: 16, backgroundColor: on ? C.mint : C.white, borderWidth: 2, borderColor: on ? C.primary : C.line, minHeight: 64 }, pressed && { opacity: 0.85 }]}>
              <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.primary : C.mint }}>
                <Text style={{ fontWeight: '800', color: on ? C.white : C.primary }}>{'ABCD'[i]}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <B style={{ fontSize: 15.5 }}>{o.content}</B>
                {o.description ? <Muted style={{ fontSize: 13, marginTop: 2 }}>{o.description}</Muted> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      {!!error && <ErrorBox text={error} />}
      <Hint>Câu trả lời được lưu tự động, bạn có thể làm tiếp sau.</Hint>
    </Screen>
  );
}

/* Màn 06 – Kết quả khám phá: 3 nghề phù hợp + lý do (User flow 02 → 03). */
export function Results() {
  const { data, error, loading, reload, refresh, refreshing } = useApi<RecommendationSet>('/recommendations/latest');
  if (loading) return <Screen><TopBar title="Kết quả khám phá" back /><Loading /></Screen>;
  if (error) return <Screen><TopBar title="Kết quả khám phá" back /><ErrorBox text={error} onRetry={reload} /></Screen>;
  if (!data) return (
    <Screen>
      <TopBar title="Kết quả khám phá" back />
      <Empty icon="compass-outline" title="Bạn chưa làm trắc nghiệm" text="Trả lời 15 câu hỏi ngắn để nhận 3 gợi ý nghề phù hợp." action={<Button href="/trac-nghiem" arrow>Làm trắc nghiệm</Button>} />
    </Screen>
  );
  const ids = data.items.map(i => i.careerId).join(',');
  return (
    <Screen refreshing={refreshing} onRefresh={refresh} footer={<>
      <Button href={`/so-sanh?ids=${ids}`}>So sánh 3 nghề</Button>
      <Button kind="soft" href="/chon-nghe">So sánh với mong muốn gia đình</Button>
    </>}>
      <TopBar title="Kết quả khám phá" subtitle="Gợi ý dựa trên câu trả lời của bạn" back />
      <Pill tone="amber">MỨC TƯƠNG THÍCH THAM KHẢO</Pill>
      <T style={{ fontSize: 20, lineHeight: 27, fontWeight: '800', marginTop: 14, marginBottom: 14 }}>{data.summary}</T>
      {data.items.map((item, i) => (
        <Card key={item.careerId} href={`/nghe/${item.careerId}`}>
          <Between style={{ alignItems: 'flex-start' }}>
            <Row style={{ alignItems: 'flex-start', flex: 1 }}>
              <Text style={{ fontSize: 22, fontWeight: '800', color: C.primary, width: 34 }}>{String(i + 1).padStart(2, '0')}</Text>
              <View style={{ flex: 1 }}>
                <B style={{ fontSize: 16.5 }}>{careerLabel(item.career)}</B>
                <Muted style={{ fontSize: 13 }}>{item.career?.category.name} • {item.career?.code}</Muted>
              </View>
            </Row>
            <Pill>{item.score}%</Pill>
          </Between>
          <View style={{ height: 10 }} />
          <Progress value={item.score} />
          <T style={{ fontSize: 13.5, marginTop: 10 }}><B style={{ fontSize: 13.5 }}>Vì sao? </B>{item.reasons.join(' ')}</T>
          {item.improvements?.[0] ? <Muted style={{ fontSize: 13, marginTop: 4 }}>Cần bổ sung: {item.improvements[0]}</Muted> : null}
        </Card>
      ))}
      <Note tone="amber">Gợi ý chỉ để tham khảo, chưa xét đủ chi phí và cơ hội thực tập — hãy xem chi tiết, so sánh trước khi quyết định.</Note>
      <Hint>Phần trăm là mức tương thích do quy tắc của hệ thống tính (sở thích 50% • kỹ năng 30% • bối cảnh 20%), không phải xác suất tìm được việc.</Hint>
      <LinkText muted href="/trac-nghiem?lam-lai=1" style={{ textAlign: 'center' }}>Làm lại trắc nghiệm</LinkText>
    </Screen>
  );
}
