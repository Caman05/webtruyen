import { useState } from 'react';
import { Database, X } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';

export function SetupNoticeBanner() {
  const [dismissed, setDismissed] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  if (isSupabaseConfigured || dismissed) return null;

  return (
    <>
      <div className="border-b border-[#C58BA8]/20 bg-[#1C1621]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 text-xs sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 text-[#F1E8EF]/90">
            <Database className="h-4 w-4 shrink-0 text-[#C58BA8]" aria-hidden="true" />
            <p className="leading-relaxed">
              Đang hiển thị bản xem trước giao diện. Chưa kết nối Supabase thật (thiếu{' '}
              <code className="font-mono text-[#C58BA8]">VITE_SUPABASE_URL</code> và{' '}
              <code className="font-mono text-[#C58BA8]">VITE_SUPABASE_ANON_KEY</code>).
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="whitespace-nowrap font-medium text-[#C58BA8] hover:underline"
            >
              Xem vị trí cấu hình
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Ẩn thông báo cấu hình"
              className="rounded p-1 text-[#A99AAE] hover:bg-[#241B2B] hover:text-[#F1E8EF]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {guideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#09070B]/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="setup-guide-title"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#C58BA8]/25 bg-[#1C1621] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="setup-guide-title" className="font-serif text-2xl font-medium text-[#F1E8EF]">
                  Kết nối Supabase Backend &amp; Database
                </h3>
                <p className="mt-1 text-sm text-[#A99AAE]">
                  Toàn bộ tầng tích hợp Supabase Auth, PostgreSQL RLS và Storage đã sẵn sàng trong mã nguồn.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Đóng hướng dẫn"
                className="rounded-lg p-1.5 text-[#A99AAE] hover:bg-[#241B2B] hover:text-[#F1E8EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ol className="mt-5 space-y-3 text-sm leading-relaxed text-[#F1E8EF]/90 list-decimal pl-5">
              <li>
                Tạo dự án miễn phí tại Supabase và chạy tuần tự 3 file SQL trong thư mục{' '}
                <code className="font-mono text-[#C58BA8]">supabase/migrations/</code> (001, 002, 003) trong SQL Editor.
              </li>
              <li>
                Đăng ký tài khoản chủ sở hữu, lấy User UID trong Authentication → Users, rồi chạy lệnh{' '}
                <code className="font-mono text-[#C58BA8]">SELECT public.bootstrap_owner(&apos;UID-CUA-BAN&apos;);</code> trong SQL Editor.
              </li>
              <li>
                Sao chép <code className="font-mono text-[#C58BA8]">.env.example</code> thành{' '}
                <code className="font-mono text-[#C58BA8]">.env</code> và điền{' '}
                <code className="font-mono text-[#C58BA8]">VITE_SUPABASE_URL</code> +{' '}
                <code className="font-mono text-[#C58BA8]">VITE_SUPABASE_ANON_KEY</code> (hoặc khai báo trong Cloudflare Pages).
              </li>
              <li>
                Xem hướng dẫn chi tiết từng bước bằng tiếng Việt trong file{' '}
                <code className="font-mono text-[#C58BA8]">SETUP.md</code> và{' '}
                <code className="font-mono text-[#C58BA8]">DATABASE.md</code>.
              </li>
            </ol>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="rounded-lg bg-[#C58BA8] px-4 py-2 text-sm font-medium text-[#100D13] hover:bg-[#D59EB9]"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
