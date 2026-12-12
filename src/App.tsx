import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { MusicPlayerProvider, useMusicPlayer } from './contexts/MusicPlayerContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { SetupNoticeBanner } from './components/SetupNoticeBanner';
import { MidnightRadioPlayer } from './components/MidnightRadioPlayer';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { RankingsPage } from './pages/RankingsPage';
import { BookDetailPage } from './pages/BookDetailPage';
import { ReadingPage } from './pages/ReadingPage';
import { LibraryPage } from './pages/LibraryPage';
import { HistoryPage } from './pages/HistoryPage';
import { AuthPage } from './pages/AuthPage';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-28 text-center">
      <p className="font-mono text-xs text-[#C58BA8]">404</p>
      <h1 className="mt-3 font-serif text-4xl font-medium text-[#F1E8EF]">
        Trang Không Tồn Tại
      </h1>
      <p className="mt-3 text-sm text-[#A99AAE]">
        Trang bạn đang tìm có thể đã đổi địa chỉ hoặc không nằm trong thư viện Midnight.
      </p>
      <Link
        to="/"
        className="mt-7 inline-block rounded-lg bg-[#C58BA8] px-6 py-2.5 text-sm font-medium text-[#100D13] hover:bg-[#D59EB9]"
      >
        Quay về trang chủ
      </Link>
    </div>
  );
}

function AppShell() {
  const location = useLocation();
  const { isCollapsed } = useMusicPlayer();
  const isReadingRoute = location.pathname.startsWith('/read/');

  return (
    <div className={`flex min-h-screen w-full flex-col overflow-x-clip ${!isReadingRoute && !isCollapsed ? 'pb-24' : ''}`}>
      {!isReadingRoute && <SetupNoticeBanner />}
      {!isReadingRoute && <Navbar />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/rankings" element={<RankingsPage />} />
          <Route path="/book/:slug" element={<BookDetailPage />} />
          <Route path="/read/:slug/:chapterNum" element={<ReadingPage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      {!isReadingRoute && <Footer />}
      <MidnightRadioPlayer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <MusicPlayerProvider>
            <AppShell />
          </MusicPlayerProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
