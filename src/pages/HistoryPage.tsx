import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  clearReadingHistory,
  deleteReadingHistoryItem,
  fetchReadingHistory,
} from '../services/libraryService';
import type { ReadingHistoryItem } from '../types/database';
import { CoverImage } from '../components/CoverImage';
import { ConfirmModal } from '../components/ConfirmModal';
import { formatRelativeTime } from '../lib/utils';

export function HistoryPage() {
  const { user, isConfigured } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState<ReadingHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    if (!user || !isConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchReadingHistory(user.id)
      .then(setItems)
      .catch((err) =>
        showToast('error', 'Không thể tải lịch sử đọc', err instanceof Error ? err.message : undefined)
      )
      .finally(() => setLoading(false));
  }, [user, isConfigured, showToast]);

  const handleDeleteOne = async (id: string) => {
    try {
      await deleteReadingHistoryItem(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      showToast('info', 'Đã xóa mục khỏi lịch sử đọc');
    } catch (err) {
      showToast('error', 'Xóa thất bại', err instanceof Error ? err.message : undefined);
    }
  };

  const handleClearAll = async () => {
    if (!user) return;
    setClearing(true);
    try {
      await clearReadingHistory(user.id);
      setItems([]);
      setConfirmClearOpen(false);
      showToast('success', 'Đã xóa toàn bộ lịch sử đọc');
    } catch (err) {
      showToast('error', 'Không thể xóa lịch sử', err instanceof Error ? err.message : undefined);
    } finally {
      setClearing(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-serif text-4xl text-[#F1E8EF]">Lịch Sử Đọc</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#A99AAE]">
          {isConfigured
            ? 'Đăng nhập để tự động lưu chương gần nhất và vị trí cuộn trang trên mọi thiết bị.'
            : 'Kết nối Supabase và đăng nhập để đồng bộ lịch sử đọc thực tế vào PostgreSQL.'}
        </p>
        <Link
          to="/auth"
          className="mt-6 inline-block rounded-lg bg-[#C58BA8] px-6 py-2.5 text-sm font-medium text-[#100D13]"
        >
          Đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#F1E8EF]/8 pb-7 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs tracking-[0.2em] text-[#C58BA8]">Dấu trang gần đây</p>
          <h1 className="mt-2 font-serif text-4xl font-medium text-[#F1E8EF] sm:text-5xl">
            Lịch Sử Đọc
          </h1>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[#E07A8E]/30 px-4 py-2 text-xs font-medium text-[#E07A8E] transition-colors hover:bg-[#8F3D52]/20 sm:self-auto"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Xóa toàn bộ lịch sử
          </button>
        )}
      </div>

      <div className="mt-8">
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl bg-[#1C1621]" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[#F1E8EF]/10 bg-[#151019] px-6 py-16 text-center">
            <Clock className="mx-auto h-7 w-7 text-[#684568]" aria-hidden="true" />
            <h2 className="mt-3 font-serif text-2xl text-[#F1E8EF]">Chưa có lịch sử đọc</h2>
            <p className="mt-2 text-sm text-[#A99AAE]">
              Khi bạn mở một chương truyện, tiến độ đọc sẽ được tự động lưu tại đây.
            </p>
            <Link
              to="/explore"
              className="mt-5 inline-block rounded-lg bg-[#C58BA8] px-5 py-2 text-sm font-medium text-[#100D13]"
            >
              Bắt đầu đọc truyện
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[#F1E8EF]/8 rounded-2xl border border-[#F1E8EF]/10 bg-[#151019]">
            {items.map((item) => {
              if (!item.book) return null;
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-4">
                    <Link
                      to={`/book/${item.book.slug}`}
                      className="h-24 w-16 shrink-0 overflow-hidden rounded-lg border border-[#F1E8EF]/10"
                    >
                      <CoverImage
                        src={item.book.cover_url}
                        alt={item.book.title}
                        title={item.book.title}
                        className="h-full w-full"
                      />
                    </Link>
                    <div className="min-w-0">
                      <Link
                        to={`/book/${item.book.slug}`}
                        className="font-serif text-xl font-medium text-[#F1E8EF] hover:text-[#C58BA8]"
                      >
                        {item.book.title}
                      </Link>
                      <p className="mt-1 text-xs text-[#C58BA8]">
                        {item.chapter?.title ?? `Chương ${item.chapter_number}`}
                      </p>
                      <p className="mt-1 text-xs text-[#A99AAE] tabular-nums">
                        Tiến độ chương: {Math.round(Number(item.progress_percent))}% · Đọc gần nhất{' '}
                        {formatRelativeTime(item.last_read_at)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <Link
                      to={`/read/${item.book.slug}/${item.chapter_number}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#C58BA8] px-4 py-2 text-xs font-medium text-[#100D13] hover:bg-[#D59EB9]"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Tiếp tục đọc
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleDeleteOne(item.id)}
                      aria-label={`Xóa lịch sử đọc ${item.book.title}`}
                      className="rounded-lg border border-[#F1E8EF]/12 p-2 text-[#A99AAE] hover:border-[#E07A8E]/40 hover:text-[#E07A8E]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmClearOpen}
        title="Xóa toàn bộ lịch sử đọc?"
        description="Thao tác này sẽ xóa tất cả tiến độ đọc đã lưu của bạn và không thể hoàn tác."
        confirmLabel="Xóa toàn bộ"
        isLoading={clearing}
        onConfirm={() => void handleClearAll()}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
