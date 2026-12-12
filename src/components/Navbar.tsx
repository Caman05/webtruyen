import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, Search, Shield, User, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { CrescentMoonMark } from './GothicOrnaments';

const NAV_ITEMS = [
  { to: '/', label: 'Trang chủ', end: true },
  { to: '/explore', label: 'Khám phá', end: false },
  { to: '/rankings', label: 'Xếp hạng', end: false },
  { to: '/library', label: 'Tủ sách', end: false },
  { to: '/history', label: 'Lịch sử', end: false },
];

export function Navbar() {
  const { user, profile, isOwner } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(trimmed ? `/explore?q=${encodeURIComponent(trimmed)}` : '/explore');
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full overflow-x-hidden border-b border-[#F1E8EF]/8 bg-[#100D13]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-6 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/"
            className="inline-flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-2.5 whitespace-nowrap font-serif text-lg sm:text-2xl font-semibold tracking-[0.08em] sm:tracking-[0.14em] text-[#F1E8EF] transition-colors hover:text-[#C58BA8]"
          >
            <CrescentMoonMark className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-[#C58BA8]" />
            <span>MIDNIGHT</span>
          </Link>

          {/* Zone 2: Primary Text Navigation */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden lg:flex items-center gap-6 text-sm text-[#A99AAE]"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    isActive
                      ? 'text-[#F1E8EF] after:absolute after:inset-x-0 after:-bottom-1 after:h-px after:bg-[#C58BA8]'
                      : 'hover:text-[#F1E8EF]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            {isOwner && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 py-1 whitespace-nowrap shrink-0 transition-colors ${
                    isActive ? 'text-[#C58BA8]' : 'text-[#C58BA8]/80 hover:text-[#C58BA8]'
                  }`
                }
              >
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Quản trị</span>
              </NavLink>
            )}
          </nav>

          {/* Zone 3: Search & Account Action */}
          <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Tìm kiếm truyện"
              className="inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg text-[#A99AAE] transition-colors hover:bg-[#1C1621] hover:text-[#F1E8EF]"
            >
              <Search className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
            </button>

            {user ? (
              <Link
                to="/account"
                className="inline-flex h-9 sm:h-10 min-w-0 items-center gap-1.5 sm:gap-2 whitespace-nowrap rounded-lg border border-[#C58BA8]/25 bg-[#1C1621] px-2.5 py-1.5 sm:px-3.5 text-sm font-medium text-[#F1E8EF] transition-colors hover:border-[#C58BA8]/50 hover:bg-[#241B2B]"
              >
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.display_name}
                    referrerPolicy="no-referrer"
                    className="h-5 w-5 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <User className="h-4 w-4 shrink-0 text-[#C58BA8]" aria-hidden="true" />
                )}
                <span className="max-w-[72px] sm:max-w-[120px] truncate">
                  {profile?.display_name || 'Hồ sơ'}
                </span>
              </Link>
            ) : (
              <Link
                to="/auth"
                className="inline-flex h-9 sm:h-10 shrink-0 items-center whitespace-nowrap rounded-lg bg-[#C58BA8] px-3 py-1.5 sm:px-4 text-sm font-medium text-[#100D13] transition-colors hover:bg-[#D49EB9]"
              >
                Đăng nhập
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={mobileOpen}
              className="inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg text-[#F1E8EF] hover:bg-[#1C1621] lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-[#F1E8EF]/8 bg-[#151019] px-4 py-4 lg:hidden">
            <form onSubmit={handleSearchSubmit} className="mb-4 flex gap-2">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên truyện, tác giả..."
                className="h-11 flex-1 rounded-lg border border-[#F1E8EF]/12 bg-[#1C1621] px-3.5 text-sm text-[#F1E8EF] placeholder:text-[#A99AAE] focus:border-[#C58BA8] focus:outline-none"
              />
              <button
                type="submit"
                className="h-11 rounded-lg bg-[#684568] px-4 text-sm font-medium text-[#F1E8EF]"
              >
                Tìm
              </button>
            </form>
            <nav className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#241B2B] text-[#C58BA8]'
                        : 'text-[#F1E8EF]/85 hover:bg-[#1C1621]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              {isOwner && (
                <NavLink
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#C58BA8] hover:bg-[#1C1621]"
                >
                  Bảng quản trị (Owner)
                </NavLink>
              )}
            </nav>
          </div>
        )}
      </header>

      {/* Search Overlay Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#09070B]/80 px-4 pt-24 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Tìm kiếm trong thư viện"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-[#C58BA8]/25 bg-[#1C1621] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-3">
              <Search className="h-5 w-5 shrink-0 text-[#C58BA8]" aria-hidden="true" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Nhập tên truyện, tác giả hoặc từ khóa..."
                className="h-11 flex-1 bg-transparent text-base text-[#F1E8EF] placeholder:text-[#A99AAE] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Đóng tìm kiếm"
                className="rounded-lg p-1.5 text-[#A99AAE] hover:bg-[#241B2B] hover:text-[#F1E8EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
            <div className="mt-4 flex items-center justify-between border-t border-[#F1E8EF]/8 pt-3 text-xs text-[#A99AAE]">
              <span>Nhấn Enter để lọc toàn bộ thư viện</span>
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  navigate('/explore');
                }}
                className="text-[#C58BA8] hover:underline"
              >
                Mở bộ lọc nâng cao
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
