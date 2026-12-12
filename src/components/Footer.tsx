import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function Footer() {
  const { isOwner } = useAuth();

  return (
    <footer className="mt-14 border-t border-[#F1E8EF]/8 bg-[#151019]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="mx-auto grid max-w-lg grid-cols-2 gap-10 sm:gap-16">
          <div>
            <h4 className="font-serif text-lg font-medium text-[#F1E8EF]">Khám phá</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-[#A99AAE]">
              <li>
                <Link to="/explore" className="transition-colors hover:text-[#C58BA8]">
                  Tất cả truyện
                </Link>
              </li>
              <li>
                <Link to="/rankings" className="transition-colors hover:text-[#C58BA8]">
                  Bảng xếp hạng
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-lg font-medium text-[#F1E8EF]">Góc độc giả</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-[#A99AAE]">
              <li>
                <Link to="/library" className="transition-colors hover:text-[#C58BA8]">
                  Tủ sách cá nhân
                </Link>
              </li>
              <li>
                <Link to="/history" className="transition-colors hover:text-[#C58BA8]">
                  Lịch sử đọc
                </Link>
              </li>
              <li>
                <Link to="/account" className="transition-colors hover:text-[#C58BA8]">
                  Tài khoản &amp; Cài đặt
                </Link>
              </li>
              {isOwner && (
                <li>
                  <Link to="/admin" className="text-[#C58BA8] transition-colors hover:underline">
                    Bảng quản trị chủ sở hữu
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
