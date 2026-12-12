import { Link } from 'react-router-dom';
import { CrescentMoonMark } from './GothicOrnaments';
import { useAuth } from '../contexts/AuthContext';

export function Footer() {
  const { isOwner } = useAuth();

  return (
    <footer className="mt-24 border-t border-[#F1E8EF]/8 bg-[#151019]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 font-serif text-2xl font-semibold tracking-[0.14em] text-[#F1E8EF]"
            >
              <CrescentMoonMark className="h-5 w-5 text-[#C58BA8]" />
              <span>MIDNIGHT</span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#A99AAE]">
              Thư viện tiểu thuyết cá nhân giữa màn đêm — nơi lưu giữ những bản thảo lãng mạn,
              huyền ảo và đậm sắc văn chương Gothic dưới ánh nến.
            </p>
          </div>

          <div className="md:col-span-3">
            <h4 className="font-serif text-lg font-medium text-[#F1E8EF]">Khám phá</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-[#A99AAE]">
              <li>
                <Link to="/explore" className="transition-colors hover:text-[#C58BA8]">
                  Tất cả truyện
                </Link>
              </li>
              <li>
                <Link to="/categories" className="transition-colors hover:text-[#C58BA8]">
                  Thể loại &amp; Thẻ
                </Link>
              </li>
              <li>
                <Link to="/rankings" className="transition-colors hover:text-[#C58BA8]">
                  Bảng xếp hạng
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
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

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#F1E8EF]/8 pt-6 text-xs text-[#A99AAE] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} MIDNIGHT Personal Fiction Library. Bản quyền nội dung thuộc chủ sở hữu thư viện.</p>
          <p className="font-serif italic text-[#A99AAE]/80">
            Dark Coquette · Midnight Romance · Gothic Literature
          </p>
        </div>
      </div>
    </footer>
  );
}
