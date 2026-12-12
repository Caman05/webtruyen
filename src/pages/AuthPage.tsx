import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { CrescentMoonMark } from '../components/GothicOrnaments';

type AuthMode = 'login' | 'register' | 'forgot';

export function AuthPage() {
  const { user, isConfigured, signIn, signUp, sendPasswordReset } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/account" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isConfigured) {
      showToast(
        'error',
        'Chưa kết nối Supabase',
        'Điền VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY để kích hoạt đăng nhập thật.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const { error } = await signIn(email, password);
        if (error) {
          showToast('error', 'Đăng nhập thất bại', error);
        } else {
          showToast('success', 'Chào mừng trở lại thư viện Midnight');
          navigate('/');
        }
      } else if (mode === 'register') {
        if (password.length < 6) {
          showToast('error', 'Mật khẩu phải có ít nhất 6 ký tự');
          setSubmitting(false);
          return;
        }
        const { error } = await signUp(email, password, displayName || 'Độc giả Midnight');
        if (error) {
          showToast('error', 'Đăng ký thất bại', error);
        } else {
          showToast(
            'success',
            'Đăng ký thành công',
            'Kiểm tra hộp thư của bạn nếu Supabase yêu cầu xác nhận email.'
          );
          setMode('login');
        }
      } else {
        const { error } = await sendPasswordReset(email);
        if (error) {
          showToast('error', 'Không thể gửi email đặt lại mật khẩu', error);
        } else {
          showToast('success', 'Đã gửi liên kết đặt lại mật khẩu đến email của bạn');
          setMode('login');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-14">
      <div className="rounded-2xl border border-[#C58BA8]/20 bg-[#1C1621] p-7 sm:p-8">
        <div className="text-center">
          <CrescentMoonMark className="mx-auto h-7 w-7 text-[#C58BA8]" />
          <h1 className="mt-3 font-serif text-3xl font-medium text-[#F1E8EF]">
            {mode === 'login'
              ? 'Đăng Nhập Thư Viện'
              : mode === 'register'
                ? 'Tạo Tài Khoản Độc Giả'
                : 'Quên Mật Khẩu'}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[#A99AAE]">
            {mode === 'login'
              ? 'Đăng nhập để đồng bộ tủ sách, lịch sử đọc và bình luận.'
              : mode === 'register'
                ? 'Tài khoản độc giả miễn phí — chỉ chủ sở hữu mới có quyền đăng truyện.'
                : 'Nhập email đã đăng ký để nhận liên kết khôi phục mật khẩu.'}
          </p>
        </div>

        {!isConfigured && (
          <div className="mt-5 rounded-xl border border-[#C58BA8]/25 bg-[#151019] p-3.5 text-xs leading-relaxed text-[#A99AAE]">
            Xác thực sử dụng <strong className="text-[#F1E8EF]">Supabase Auth</strong>. Vui lòng
            điền <code className="font-mono text-[#C58BA8]">VITE_SUPABASE_URL</code> và{' '}
            <code className="font-mono text-[#C58BA8]">VITE_SUPABASE_ANON_KEY</code> theo hướng dẫn
            trong <code className="font-mono text-[#C58BA8]">SETUP.md</code>.
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="displayName" className="block text-xs font-medium text-[#A99AAE]">
                Tên hiển thị
              </label>
              <input
                id="displayName"
                type="text"
                required
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ví dụ: Minh Nguyệt"
                className="mt-1.5 h-11 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3.5 text-sm text-[#F1E8EF] placeholder:text-[#A99AAE]/60 focus:border-[#C58BA8] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-xs font-medium text-[#A99AAE]">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ban@example.com"
              className="mt-1.5 h-11 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3.5 text-sm text-[#F1E8EF] placeholder:text-[#A99AAE]/60 focus:border-[#C58BA8] focus:outline-none"
            />
          </div>

          {mode !== 'forgot' && (
            <div>
              <label htmlFor="password" className="block text-xs font-medium text-[#A99AAE]">
                Mật khẩu
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                className="mt-1.5 h-11 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3.5 text-sm text-[#F1E8EF] placeholder:text-[#A99AAE]/60 focus:border-[#C58BA8] focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 h-11 w-full rounded-lg bg-[#C58BA8] text-sm font-medium text-[#100D13] transition-colors hover:bg-[#D59EB9] disabled:opacity-50"
          >
            {submitting
              ? 'Đang xử lý...'
              : mode === 'login'
                ? 'Đăng nhập'
                : mode === 'register'
                  ? 'Đăng ký tài khoản'
                  : 'Gửi email khôi phục'}
          </button>
        </form>

        <div className="mt-6 flex flex-col items-center gap-2 border-t border-[#F1E8EF]/8 pt-5 text-xs text-[#A99AAE]">
          {mode === 'login' && (
            <>
              <button
                type="button"
                onClick={() => setMode('forgot')}
                className="hover:text-[#C58BA8]"
              >
                Quên mật khẩu?
              </button>
              <p>
                Chưa có tài khoản?{' '}
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="font-medium text-[#C58BA8] hover:underline"
                >
                  Đăng ký ngay
                </button>
              </p>
            </>
          )}
          {mode !== 'login' && (
            <p>
              Đã có tài khoản?{' '}
              <button
                type="button"
                onClick={() => setMode('login')}
                className="font-medium text-[#C58BA8] hover:underline"
              >
                Quay lại đăng nhập
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
