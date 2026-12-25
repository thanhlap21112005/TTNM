import { useEffect, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { session } from './services/api';
import { FamilySetup, ForgotPassword, Login, ProfileSetup, Register, Welcome } from './pages/Onboarding';
import { Home } from './pages/Home';
import { AssessmentPage, Results } from './pages/Discovery';
import { CareerDetail, Compare, CompareTargets, Experience, Explore, TargetCareer, VideoPage } from './pages/Careers';
import { Projects, RoadmapPage, SkillAssessment, SkillGaps, SkillResult } from './pages/Skills';
import { AreaFilter, ApplicationStatusPage, Applications, JobDetail, Jobs, LivingCost, NearbyCareers, Saved } from './pages/Jobs';
import { ResumeDraft, ResumePage, SavedResumes } from './pages/Resume';
import { Admin, EmailPreview, Interview, Mentors, NotificationSettingsPage, Profile } from './pages/Account';
import { DecisionPage } from './pages/Decision';

/** Các màn cần đăng nhập: chuyển về Đăng nhập và quay lại đúng màn sau khi đăng nhập. */
function RequireAuth({ children }: { children: ReactNode }) {
  const loc = useLocation();
  if (!session.token) return <Navigate to={`/dang-nhap?tiep=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  return <>{children}</>;
}

/** Bản đồ màn hình (38 màn theo Figma) ↔ đường dẫn. */
const routes: [string, ReactNode][] = [
  ['/ho-so-ban-dau', <ProfileSetup />],           // 03
  ['/gia-dinh', <FamilySetup />],                 // 37
  ['/trang-chu', <Home />],                       // 04
  ['/trac-nghiem', <AssessmentPage />],           // 05
  ['/ket-qua', <Results />],                      // 06
  ['/kham-pha', <Explore />],                     // 07
  ['/nghe/:id', <CareerDetail />],                // 08
  ['/so-sanh', <Compare />],                      // 09
  ['/nghe-muc-tieu', <TargetCareer />],           // 10
  ['/so-sanh-muc-tieu', <CompareTargets />],      // so sánh nghề mục tiêu
  ['/danh-gia-ky-nang', <SkillAssessment />],     // 11
  ['/ket-qua-ky-nang', <SkillResult />],          // 12
  ['/lo-trinh', <RoadmapPage />],                 // 13, 22
  ['/co-hoi', <Jobs />],                          // 14
  ['/co-hoi/:id', <JobDetail />],                 // 15
  ['/cv', <ResumePage />],                        // 16
  ['/ung-tuyen', <Applications />],               // 17
  ['/goc-trai-nghiem', <Experience />],           // 18
  ['/ca-nhan', <Profile />],                      // 19
  ['/cv/ban-nhap', <ResumeDraft />],              // 20
  ['/ung-tuyen/:id/trang-thai', <ApplicationStatusPage />], // 21
  ['/cai-dat-thong-bao', <NotificationSettingsPage />],     // 24
  ['/video/:id', <VideoPage />],                  // 25
  ['/du-an', <Projects />],                       // 27
  ['/hoi-nguoi-di-truoc', <Mentors />],           // 28
  ['/phong-van', <Interview />],                  // 29
  ['/da-luu', <Saved />],                         // 30
  ['/chi-phi/:id', <LivingCost />],               // 31
  ['/loc-khu-vuc', <AreaFilter />],               // 32
  ['/nghe-gan-ban', <NearbyCareers />],           // 33
  ['/cv-da-luu', <SavedResumes />],               // 34
  ['/ky-nang-con-thieu', <SkillGaps />],          // 35
  ['/email-thong-bao', <EmailPreview />],         // 36
  ['/chon-nghe', <DecisionPage />],               // 38
  ['/quan-tri', <Admin />],
];

export default function App() {
  const go = useNavigate();
  const loc = useLocation();
  useEffect(() => {
    const onLogout = () => go('/dang-nhap', { replace: true });
    window.addEventListener('mn-logout', onLogout);
    return () => window.removeEventListener('mn-logout', onLogout);
  }, [go]);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  return (
    <Routes>
      <Route path="/" element={<Welcome />} />
      <Route path="/dang-nhap" element={<Login />} />
      <Route path="/dang-ky" element={<Register />} />
      <Route path="/quen-mat-khau" element={<ForgotPassword />} />
      <Route path="/tu-van" element={<Navigate to="/hoi-nguoi-di-truoc" replace />} />
      {routes.map(([path, el]) => <Route key={path} path={path} element={<RequireAuth>{el}</RequireAuth>} />)}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
