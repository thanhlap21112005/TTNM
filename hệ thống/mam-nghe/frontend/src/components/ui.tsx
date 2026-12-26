import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Circle, Diamond, ExternalLink, GraduationCap, Home, Rows3, Star, Wallet, X } from 'lucide-react';
import { COURSE_LINK_LABEL, feeText, type CostEstimate, type Course } from '../types/domain';

export type Tab = 'home' | 'explore' | 'jobs' | 'me';
const tabs: { key: Tab; to: string; label: string; Icon: typeof Home }[] = [
  { key: 'home', to: '/trang-chu', label: 'Trang chủ', Icon: Home },
  { key: 'explore', to: '/kham-pha', label: 'Khám phá', Icon: Diamond },
  { key: 'jobs', to: '/co-hoi', label: 'Cơ hội', Icon: Rows3 },
  { key: 'me', to: '/ca-nhan', label: 'Cá nhân', Icon: Circle },
];

/** Khung một màn hình di động; `tab` bật thanh điều hướng đáy. */
export function Screen({ children, tab, className = '' }: { children: ReactNode; tab?: Tab; className?: string }) {
  return (
    <div className="app">
      <main className={`screen ${tab ? 'with-nav' : ''} ${className}`}>{children}</main>
      {tab && (
        <nav className="bottom-nav" aria-label="Điều hướng chính">
          {tabs.map(({ key, to, label, Icon }) => (
            <Link key={key} to={to} className={key === tab ? 'active' : ''} aria-current={key === tab ? 'page' : undefined}>
              <span className="nav-icon"><Icon size={20} strokeWidth={2.2} /></span>
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}

/** Tiêu đề màn hình: nút quay lại tròn + tiêu đề + phụ đề. */
export function TopBar({ title, subtitle, back, right }: { title: string; subtitle?: string; back?: string | true; right?: ReactNode }) {
  const go = useNavigate();
  return (
    <header className="topbar">
      <div className="topbar-row">
        {back && (
          // back = true: quay lại màn trước trong lịch sử (nếu mở trực tiếp thì về Trang chủ); back = '/đường-dẫn': về màn cố định.
          <button className="back-btn" aria-label="Quay lại" onClick={() => (back !== true ? go(back) : window.history.length > 1 && (window.history.state?.idx ?? 0) > 0 ? go(-1) : go('/trang-chu'))}><ChevronLeft size={22} /></button>
        )}
        <h1>{title}</h1>
        {right}
      </div>
      {subtitle && <p className="subtitle">{subtitle}</p>}
    </header>
  );
}

type BtnProps = { children: ReactNode; onClick?: () => void; type?: 'button' | 'submit'; kind?: 'primary' | 'soft' | 'ghost' | 'outline'; disabled?: boolean; arrow?: boolean; to?: string; className?: string };
export function Button({ children, onClick, type = 'button', kind = 'primary', disabled, arrow, to, className = '' }: BtnProps) {
  const content = <>{children}{arrow && <ArrowRight size={18} strokeWidth={2.4} />}</>;
  if (to && !disabled) return <Link to={to} className={`btn ${kind} ${className}`}>{content}</Link>;
  return <button type={type} onClick={onClick} disabled={disabled} className={`btn ${kind} ${className}`}>{content}</button>;
}

export const Pill = ({ children, tone = 'mint', className = '' }: { children: ReactNode; tone?: 'mint' | 'amber' | 'dark' | 'white' | 'blue'; className?: string }) => <span className={`pill ${tone} ${className}`}>{children}</span>;

export const Progress = ({ value, light }: { value: number; light?: boolean }) => (
  <div className={`progress ${light ? 'light' : ''}`} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>
);

export function Ring({ value, label }: { value: number; label: string }) {
  const r = 52, c = 2 * Math.PI * r;
  return (
    <div className="ring">
      <svg viewBox="0 0 120 120" width="150" height="150" aria-hidden>
        <circle cx="60" cy="60" r={r} fill="none" stroke="#E5F4EA" strokeWidth="9" />
        <circle cx="60" cy="60" r={r} fill="none" stroke="#087F65" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} transform="rotate(-90 60 60)" />
      </svg>
      <b>{value}%</b>
      <span>{label}</span>
    </div>
  );
}

export const CheckDot = ({ done, size = 30 }: { done: boolean; size?: number }) => (
  <span className={`check-dot ${done ? 'done' : ''}`} style={{ width: size, height: size }}>{done && <Check size={size * 0.5} strokeWidth={3} />}</span>
);

export const Loading = ({ text = 'Đang tải…' }: { text?: string }) => <div className="state"><span className="spinner" aria-hidden />{text}</div>;
export const ErrorBox = ({ text, onRetry }: { text: string; onRetry?: () => void }) => (
  <div className="error-box" role="alert"><p>{text}</p>{onRetry && <button className="link-btn" onClick={onRetry}>Thử lại</button>}</div>
);
export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text: string; action?: ReactNode }) {
  return <div className="empty">{icon && <div className="empty-icon">{icon}</div>}<h2>{title}</h2><p>{text}</p>{action}</div>;
}
export const Note = ({ children, tone = 'mint' }: { children: ReactNode; tone?: 'mint' | 'amber' }) => <div className={`note ${tone}`}>{children}</div>;

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <div className="sheet-head"><h2>{title}</h2><button className="icon-btn" aria-label="Đóng" onClick={onClose}><X size={20} /></button></div>
        {children}
      </div>
    </div>
  );
}

export const Toast = ({ text }: { text: string }) => (text ? <div className="toast" role="status">{text}</div> : null);

/** Thông báo ngắn tự ẩn sau ~2,8 giây. */
export function useToast() {
  const [text, setText] = useState('');
  return { text, show: (t: string) => { setText(t); window.setTimeout(() => setText(''), 2800); } };
}

/** Công tắc bật/tắt (màn 24). */
export const Toggle = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} className={`toggle ${on ? 'on' : ''}`} onClick={() => onChange(!on)}><i /></button>
);

/** Nhóm chip chọn một hoặc nhiều (màn 32, 37). */
export function ChipGroup({ options, value, onChange, multi, label }: { options: string[]; value: string[]; onChange: (v: string[]) => void; multi?: boolean; label: string }) {
  const toggle = (o: string) => onChange(multi ? (value.includes(o) ? value.filter(x => x !== o) : [...value, o]) : value.includes(o) ? [] : [o]);
  return (
    <div className="chips" role="group" aria-label={label} style={{ marginTop: 8 }}>
      {options.map(o => <button key={o} type="button" className={`chip opt ${value.includes(o) ? 'on' : ''}`} aria-pressed={value.includes(o)} onClick={() => toggle(o)}>{value.includes(o) && <Check size={14} strokeWidth={3} />}{o}</button>)}
    </div>
  );
}

/** Mức ưu tiên 0–3 sao (màn 38); chạm lại sao đang chọn để giảm về 0. */
export function Stars({ value, onChange, label }: { value: number; onChange?: (v: number) => void; label: string }) {
  return (
    <span className="stars" role={onChange ? 'radiogroup' : undefined} aria-label={`${label}: ${value}/3`}>
      {[1, 2, 3].map(n => onChange
        ? <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} sao`} className={n <= value ? 'on' : ''} onClick={() => onChange(value === n ? 0 : n)}><Star size={13} /></button>
        : <i key={n} className={n <= value ? 'on' : ''}><Star size={11} /></i>)}
    </span>
  );
}

/** Thanh chọn 2–3 lựa chọn (màn 31). */
export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="segmented" role="tablist">
      {options.map(o => <button key={o.value} type="button" role="tab" aria-selected={o.value === value} className={o.value === value ? 'on' : ''} onClick={() => onChange(o.value)}>{o.label}</button>)}
    </div>
  );
}

/** Dòng liên kết dạng thẻ có mũi tên (dùng nhiều trên các màn mới). */
export const LinkCard = ({ to, title, text, tone = 'white' }: { to: string; title: string; text?: string; tone?: 'white' | 'mint' | 'dark' | 'amber' }) => (
  <Link to={to} className={`link-card ${tone}`}><span><b>{title}</b>{text && <small>{text}</small>}</span><ChevronRight size={20} /></Link>
);

/** Danh sách khóa học gợi ý cho một kỹ năng: nhãn Miễn phí / Mất phí + học phí tham khảo. */
export function CourseList({ courses }: { courses: Course[] }) {
  if (!courses.length) return null;
  return (
    <ul className="courses">
      {courses.map(c => {
        const body = <>
          <span className={`course-tag ${c.free ? 'free' : 'paid'}`}>{c.free ? 'Miễn phí' : 'Mất phí'}</span>
          <span className="course-main">
            <b>{c.title}{c.linkKind !== 'internal' && <ExternalLink size={12} style={{ marginLeft: 4, verticalAlign: -1 }} />}</b>
            <small>{c.provider} • {c.format} • {c.duration}</small>
            {c.note && <small>{c.note}</small>}
            <span className="course-go">{COURSE_LINK_LABEL[c.linkKind]}</span>
          </span>
          <span className={`course-fee ${c.free ? 'free' : ''}`}>{c.free ? '0 đ' : `~${feeText(c.feeMin, c.feeMax)}`}</span>
        </>;
        const label = `${c.title} – ${c.free ? 'miễn phí' : 'mất phí'}: ${COURSE_LINK_LABEL[c.linkKind].replace(/[↗›]/g, '').trim()}`;
        return <li key={c.title}>{c.linkKind === 'internal'
          ? <Link className="course" to={c.url} aria-label={label}>{body}</Link>
          : <a className="course" href={c.url} target="_blank" rel="noopener noreferrer" aria-label={label}>{body}</a>}</li>;
      })}
    </ul>
  );
}

/** Tổng chi phí ước tính để bù các kỹ năng còn thiếu. */
export function CostSummary({ cost }: { cost?: CostEstimate }) {
  if (!cost || !cost.skills) return null;
  return (
    <div className="cost-summary">
      <span className="cost-icon"><Wallet size={20} /></span>
      <div>
        <b>Chi phí ước tính để bù {cost.skills} kỹ năng</b>
        <div className="cost-lines">
          <span><i className="dot free" />Tiết kiệm nhất: <b>{cost.min ? `~${feeText(cost.min)}` : '0 đ'}</b>{cost.freeSkills ? ` • ${cost.freeSkills}/${cost.skills} kỹ năng có khóa miễn phí` : ''}</span>
          {cost.max > cost.min && <span><i className="dot paid" />Nếu chọn khóa mất phí: <b>tối đa ~{feeText(cost.max)}</b></span>}
        </div>
        <small><GraduationCap size={12} style={{ verticalAlign: -2 }} /> Học phí tham khảo • kiểm tra lại trên trang khóa học trước khi đăng ký.</small>
      </div>
    </div>
  );
}
