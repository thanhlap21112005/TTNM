import { Link } from 'react-router-dom';
import { Bell, BookOpen, Heart, HelpCircle, MapPin, MessageCircle, PlayCircle, Sparkles, Wallet } from 'lucide-react';
import { ErrorBox, LinkCard, Loading, Pill, Progress, Screen } from '../components/ui';
import { useApi } from '../hooks/useApi';
import { careerLabel, givenName, initials, type Overview } from '../types/domain';

const NEXT: Record<string, { title: string; text: string; to: string; cta: string }> = {
  assessment: { title: 'Bắt đầu từ một mục tiêu nhỏ', text: 'Hoàn thiện trắc nghiệm để nhận 3 gợi ý nghề.', to: '/trac-nghiem', cta: 'Làm trắc nghiệm' },
  target: { title: 'Chọn một nghề để theo đuổi', text: 'Xem 3 gợi ý và lưu một nghề làm mục tiêu.', to: '/ket-qua', cta: 'Xem gợi ý nghề' },
  skills: { title: 'Biết mình đang ở đâu', text: 'Tự đánh giá kỹ năng cho nghề mục tiêu.', to: '/danh-gia-ky-nang', cta: 'Đánh giá kỹ năng' },
  roadmap: { title: 'Học đúng kỹ năng còn thiếu', text: 'Tạo lộ trình học 4 tuần dễ theo dõi.', to: '/ket-qua-ky-nang', cta: 'Tạo lộ trình' },
  apply: { title: 'Sẵn sàng thực tập', text: 'Lưu một cơ hội và chuẩn bị CV.', to: '/co-hoi', cta: 'Tìm cơ hội' },
};

/* Màn 04 – Trang chủ */
export function Home() {
  const { data, error, loading, reload } = useApi<Overview>('/me/overview');
  if (loading && !data) return <Screen tab="home"><Loading /></Screen>;
  if (error || !data) return <Screen tab="home"><ErrorBox text={error ?? 'Không tải được dữ liệu.'} onRetry={reload} /></Screen>;

  const done = data.journey.filter(s => s.done).length;
  const nextStep = data.journey.find(s => !s.done);
  const next = nextStep ? NEXT[nextStep.key] : { title: 'Bạn đã đi hết các bước chính!', text: 'Tiếp tục cập nhật lộ trình và hồ sơ ứng tuyển.', to: '/ung-tuyen', cta: 'Xem đơn ứng tuyển' };

  return (
    <Screen tab="home">
      <div className="between" style={{ marginBottom: 22 }}>
        <div>
          <h1 style={{ fontSize: 28, margin: 0, fontWeight: 800 }}>Chào {givenName(data.user.fullName)}!</h1>
          <p className="subtitle">Mỗi bước nhỏ đều đưa bạn đến gần nghề mơ ước.</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Link to="/cai-dat-thong-bao" className="icon-btn badge-wrap" aria-label={`Thông báo${data.unread ? ` (${data.unread} mới)` : ''}`}><Bell size={19} />{data.unread > 0 && <i className="badge">{data.unread}</i>}</Link>
          <Link to="/ca-nhan" className="avatar" aria-label="Hồ sơ cá nhân">{initials(data.user.fullName)}</Link>
        </div>
      </div>

      {data.assessmentDone ? (
        <Link to={data.target ? '/nghe-muc-tieu' : '/ket-qua'} className="hero" style={{ textDecoration: 'none' }}>
          <Pill tone="dark">{data.target ? 'NGHỀ MỤC TIÊU' : 'KẾT QUẢ CỦA BẠN'}</Pill>
          <h2>{data.target ? careerLabel(data.target) : 'Xem 3 nghề phù hợp với bạn'}</h2>
          <p>{data.target ? `Lộ trình: ${data.roadmapProgress ?? 0}% hoàn thành` : 'Dựa trên 15 câu trả lời của bạn'}</p>
          <span className="hero-icon"><Sparkles /></span>
        </Link>
      ) : (
        <Link to="/trac-nghiem" className="hero" style={{ textDecoration: 'none' }}>
          <Pill tone="dark">DÀNH CHO BẠN</Pill>
          <h2>Bạn đã hiểu mình hợp với nghề nào?</h2>
          <p>{data.draftAnswers ? `Đã trả lời ${data.draftAnswers}/15 câu • Tiếp tục nhé` : '15 câu hỏi • Khoảng 5 phút'}</p>
          <span className="hero-icon"><Sparkles /></span>
        </Link>
      )}

      <h3 className="section">Khám phá nhanh</h3>
      <div className="grid-2">
        <Link to={data.assessmentDone ? '/ket-qua' : '/trac-nghiem'} className="tile"><span className="tile-icon"><HelpCircle size={22} /></span><b>Trắc nghiệm</b><small>Hiểu điểm mạnh</small></Link>
        <Link to="/kham-pha" className="tile"><span className="tile-icon"><BookOpen size={20} /></span><b>Thư viện nghề</b><small>Mô tả rõ ràng</small></Link>
        <Link to="/goc-trai-nghiem" className="tile"><span className="tile-icon"><PlayCircle size={20} /></span><b>Góc trải nghiệm</b><small>Học từ người đi làm</small></Link>
        <Link to="/hoi-nguoi-di-truoc" className="tile"><span className="tile-icon"><MessageCircle size={20} /></span><b>Hỏi người đi trước</b><small>Cựu SV, giảng viên</small></Link>
      </div>

      <h3 className="section">Hành trình của bạn</h3>
      <Link to={next.to} className="card">
        <h3>{next.title}</h3>
        <p className="muted" style={{ margin: '8px 0 16px' }}>{next.text}</p>
        <Progress value={(done / 5) * 100} />
        <div className="between" style={{ marginTop: 12 }}>
          <b style={{ color: 'var(--primary)', fontSize: 14 }}>{done}/5 {done === 0 ? 'bước đầu tiên' : 'bước đã xong'}</b>
          <span className="link-btn" style={{ minHeight: 0, padding: 0 }}>{next.cta} →</span>
        </div>
      </Link>

      <div className="chips">
        <Link to="/nghe-gan-ban" className="chip"><MapPin size={15} />Gần quê</Link>
        <Link to="/co-hoi?chi-phi=1" className="chip"><Wallet size={15} />Chi phí phù hợp</Link>
        <Link to="/da-luu" className="chip"><Heart size={15} />Đã lưu ({data.saved.careers + data.saved.jobs})</Link>
      </div>
      {data.familyFilled
        ? <LinkCard to="/chon-nghe" tone="mint" title="So sánh nghề: bạn & gia đình" text="Cân nhắc sở thích, năng lực, thu nhập và mong muốn của gia đình" />
        : <LinkCard to="/gia-dinh?tu=ca-nhan" tone="mint" title="Gia đình mong muốn bạn làm nghề gì?" text="Trả lời 5 câu (không bắt buộc) để so sánh nghề sát hoàn cảnh hơn" />}
    </Screen>
  );
}
