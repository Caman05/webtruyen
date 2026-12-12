import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, Star } from 'lucide-react';
import { fetchExploreBooks } from '../services/libraryService';
import type { BookWithRelations, ExploreFilters } from '../types/database';
import { CoverImage } from '../components/CoverImage';
import { formatCompactNumber, getBookStatusLabel } from '../lib/utils';

type RankingTab = NonNullable<ExploreFilters['sortBy']>;

const TABS: Array<{ id: RankingTab; label: string }> = [
  { id: 'view_count', label: 'Đọc nhiều nhất' },
  { id: 'favorite_count', label: 'Yêu thích nhất' },
  { id: 'rating_avg', label: 'Đánh giá cao nhất' },
  { id: 'updated_at', label: 'Mới cập nhật' },
];

export function RankingsPage() {
  const [activeTab, setActiveTab] = useState<RankingTab>('view_count');
  const [books, setBooks] = useState<BookWithRelations[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetchExploreBooks({ sortBy: activeTab, page: 1, pageSize: 20 })
      .then((res) => {
        if (mounted) setBooks(res.books);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [activeTab]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-6 border-b border-[#F1E8EF]/8 pb-8 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs tracking-[0.2em] text-[#C58BA8]">Bảng vàng thư viện</p>
          <h1 className="mt-2 font-serif text-4xl font-medium text-[#F1E8EF] sm:text-5xl">
            Bảng Xếp Hạng
          </h1>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#F1E8EF]/10 bg-[#151019] p-1">
          {TABS.map((tab) => (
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
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 divide-y divide-[#F1E8EF]/8">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-5 py-6">
              <div className="h-8 w-8 animate-pulse rounded bg-[#1C1621]" />
              <div className="h-28 w-20 animate-pulse rounded-lg bg-[#1C1621]" />
              <div className="flex-1 space-y-2">
                <div className="h-5 w-1/2 animate-pulse rounded bg-[#1C1621]" />
                <div className="h-3.5 w-3/4 animate-pulse rounded bg-[#1C1621]" />
              </div>
            </div>
          ))
        ) : books.length === 0 ? (
          <p className="py-16 text-center text-sm text-[#A99AAE]">
            Chưa có dữ liệu xếp hạng trong thư viện.
          </p>
        ) : (
          books.map((book, idx) => (
            <Link
              key={book.id}
              to={`/book/${book.slug}`}
              className="group flex flex-col gap-4 py-6 transition-colors hover:bg-[#1C1621]/40 sm:flex-row sm:items-center sm:px-4 sm:rounded-xl"
            >
              <span
                className={`w-10 shrink-0 font-serif text-3xl font-medium tabular-nums ${
                  idx < 3 ? 'text-[#C58BA8]' : 'text-[#A99AAE]/60'
                }`}
              >
                {String(idx + 1).padStart(2, '0')}
              </span>

              <div className="h-32 w-24 shrink-0 overflow-hidden rounded-lg border border-[#F1E8EF]/10 bg-[#1C1621]">
                <CoverImage
                  src={book.cover_url}
                  alt={book.title}
                  title={book.title}
                  className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#A99AAE]">
                  {book.categories.map((c) => c.name).join(' / ') || 'Tiểu thuyết'} ·{' '}
                  {getBookStatusLabel(book.status)} · {book.chapter_count} chương
                </p>
                <h2 className="mt-1 font-serif text-2xl font-medium text-[#F1E8EF] transition-colors group-hover:text-[#C58BA8]">
                  {book.title}
                </h2>
                <p className="mt-1 text-xs text-[#A99AAE]">{book.author_name}</p>
                <p className="mt-2 line-clamp-2 text-sm text-[#A99AAE]/90">{book.description}</p>
              </div>

              <div className="flex shrink-0 items-center gap-5 text-xs text-[#A99AAE] tabular-nums sm:flex-col sm:items-end sm:gap-2">
                <span className="inline-flex items-center gap-1.5 text-[#C58BA8]">
                  <Star className="h-3.5 w-3.5 fill-[#C58BA8]" aria-hidden="true" />
                  {book.rating_avg > 0 ? book.rating_avg.toFixed(2) : '—'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatCompactNumber(book.view_count)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatCompactNumber(book.favorite_count)}
                </span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
