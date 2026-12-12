import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Heart, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  fetchPersonalLibrary,
  removeBookmark,
  toggleFavorite,
} from '../services/libraryService';
import type {
  BookmarkItem,
  FavoriteItem,
  LibraryListType,
  ReadingHistoryItem,
} from '../types/database';
import { CoverImage } from '../components/CoverImage';
import { getLibraryListLabel } from '../lib/utils';

type LibraryTab = LibraryListType | 'favorites';

const TABS: Array<{ id: LibraryTab; label: string }> = [
  { id: 'reading', label: 'Đang đọc' },
  { id: 'want_to_read', label: 'Muốn đọc' },
  { id: 'completed', label: 'Đã hoàn thành' },
  { id: 'favorites', label: 'Yêu thích' },
  { id: 'saved', label: 'Đã lưu' },
];

export function LibraryPage() {
  const { user, isConfigured } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<LibraryTab>('reading');
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [historyByBookId, setHistoryByBookId] = useState<Record<string, ReadingHistoryItem>>({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user || !isConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetchPersonalLibrary(user.id);
      setBookmarks(res.bookmarks);
      setFavorites(res.favorites);
      setHistoryByBookId(res.historyByBookId);
    } catch (err) {
      showToast('error', 'Không thể tải tủ sách', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [user, isConfigured]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-serif text-4xl text-[#F1E8EF]">Tủ Sách Cá Nhân</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#A99AAE]">
          {isConfigured
            ? 'Đăng nhập để lưu truyện vào các danh sách Đang đọc, Muốn đọc, Đã hoàn thành và Yêu thích.'
            : 'Kết nối Supabase (VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY) và đăng nhập để đồng bộ tủ sách cá nhân.'}
        </p>
        <Link
          to="/auth"
          className="mt-6 inline-block rounded-lg bg-[#C58BA8] px-6 py-2.5 text-sm font-medium text-[#100D13] hover:bg-[#D59EB9]"
        >
          Đăng nhập tài khoản
        </Link>
      </div>
    );
  }

  const itemsForTab =
    activeTab === 'favorites'
      ? favorites
          .filter((f) => f.book)
          .map((f) => ({
            id: f.id,
            book: f.book!,
            kind: 'favorite' as const,
            note: '',
            chapterNumber: historyByBookId[f.book_id]?.chapter_number ?? 1,
            progressPercent: historyByBookId[f.book_id]?.progress_percent ?? 0,
          }))
      : bookmarks
          .filter((b) => b.list_type === activeTab && b.book)
          .map((b) => ({
            id: b.id,
            book: b.book!,
            kind: 'bookmark' as const,
            note: b.note,
            chapterNumber:
              b.chapter?.chapter_number ?? historyByBookId[b.book_id]?.chapter_number ?? 1,
            progressPercent: historyByBookId[b.book_id]?.progress_percent ?? 0,
          }));

  const handleRemove = async (id: string, kind: 'bookmark' | 'favorite', bookId: string) => {
    try {
      if (kind === 'favorite') {
        await toggleFavorite(user.id, bookId, true);
        setFavorites((prev) => prev.filter((f) => f.id !== id));
        showToast('info', 'Đã bỏ khỏi danh sách Yêu thích');
      } else {
        await removeBookmark(id);
        setBookmarks((prev) => prev.filter((b) => b.id !== id));
        showToast('info', 'Đã gỡ khỏi tủ sách');
      }
    } catch (err) {
      showToast('error', 'Không thể gỡ truyện', err instanceof Error ? err.message : undefined);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-[#F1E8EF]/8 pb-7">
        <p className="text-xs tracking-[0.2em] text-[#C58BA8]">Bộ sưu tập riêng</p>
        <h1 className="mt-2 font-serif text-4xl font-medium text-[#F1E8EF] sm:text-5xl">
          Tủ Sách Của Bạn
        </h1>

        <div className="mt-6 inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#F1E8EF]/10 bg-[#151019] p-1">
          {TABS.map((tab) => {
            const count =
              tab.id === 'favorites'
                ? favorites.length
                : bookmarks.filter((b) => b.list_type === tab.id).length;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[#241B2B] text-[#F1E8EF]'
                    : 'text-[#A99AAE] hover:text-[#F1E8EF]'
                }`}
              >
                {tab.label} <span className="ml-1 text-[#C58BA8] tabular-nums">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-8">
        {loading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-36 animate-pulse rounded-xl bg-[#1C1621]" />
            ))}
          </div>
        ) : itemsForTab.length === 0 ? (
          <div className="rounded-2xl border border-[#F1E8EF]/10 bg-[#151019] px-6 py-16 text-center">
            <Heart className="mx-auto h-7 w-7 text-[#684568]" aria-hidden="true" />
            <h2 className="mt-3 font-serif text-2xl text-[#F1E8EF]">
              Danh sách &ldquo;
              {activeTab === 'favorites' ? 'Yêu thích' : getLibraryListLabel(activeTab)}&rdquo; còn
              trống
            </h2>
            <p className="mt-2 text-sm text-[#A99AAE]">
              Khám phá thư viện và lưu những tác phẩm bạn muốn giữ bên mình.
            </p>
            <Link
              to="/explore"
              className="mt-5 inline-block rounded-lg bg-[#C58BA8] px-5 py-2 text-sm font-medium text-[#100D13]"
            >
              Khám phá truyện
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {itemsForTab.map((item) => (
              <div
                key={item.id}
                className="flex gap-4 rounded-xl border border-[#F1E8EF]/10 bg-[#1C1621] p-4"
              >
                <Link
                  to={`/book/${item.book.slug}`}
                  className="h-32 w-24 shrink-0 overflow-hidden rounded-lg border border-[#F1E8EF]/10"
                >
                  <CoverImage
                    src={item.book.cover_url}
                    alt={item.book.title}
                    title={item.book.title}
                    className="h-full w-full"
                  />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <Link
                      to={`/book/${item.book.slug}`}
                      className="font-serif text-xl font-medium text-[#F1E8EF] hover:text-[#C58BA8] line-clamp-1"
                    >
                      {item.book.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-[#A99AAE]">
                      {item.book.author_name} · Mới nhất: {item.book.chapter_count} chương
                    </p>
                    <p className="mt-2 text-xs text-[#C58BA8] tabular-nums">
                      Đang ở Chương {item.chapterNumber}
                      {item.progressPercent > 0 && ` · ${Math.round(item.progressPercent)}%`}
                    </p>
                    {item.note && (
                      <p className="mt-1 truncate text-xs italic text-[#A99AAE]">{item.note}</p>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <Link
                      to={`/read/${item.book.slug}/${item.chapterNumber}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#241B2B] px-3.5 py-1.5 text-xs font-medium text-[#F1E8EF] transition-colors hover:bg-[#684568]"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-[#C58BA8]" />
                      Đọc tiếp
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleRemove(item.id, item.kind, item.book.id)}
                      aria-label="Gỡ khỏi danh sách"
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-[#A99AAE] hover:text-[#E07A8E]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Gỡ
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
