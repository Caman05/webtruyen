import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RotateCcw, Search } from 'lucide-react';
import { fetchCategories, fetchExploreBooks, fetchTags } from '../services/libraryService';
import type {
  AgeRating,
  BookStatus,
  BookWithRelations,
  Category,
  ExploreFilters,
  Tag,
} from '../types/database';
import { BookCard } from '../components/BookCard';

const PAGE_SIZE = 12;

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [books, setBooks] = useState<BookWithRelations[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const queryParam = searchParams.get('q') ?? '';
  const categorySlug = searchParams.get('category') ?? '';
  const tagSlug = searchParams.get('tag') ?? '';
  const status = (searchParams.get('status') as BookStatus | '') ?? '';
  const ageRating = (searchParams.get('age') as AgeRating | '') ?? '';
  const sortBy =
    (searchParams.get('sort') as ExploreFilters['sortBy']) ?? 'updated_at';
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);

  const [searchInput, setSearchInput] = useState(queryParam);

  useEffect(() => {
    setSearchInput(queryParam);
  }, [queryParam]);

  useEffect(() => {
    Promise.all([fetchCategories(), fetchTags()])
      .then(([cats, tgs]) => {
        setCategories(cats);
        setTags(tgs);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchExploreBooks({
      query: queryParam,
      categorySlug: categorySlug || undefined,
      tagSlug: tagSlug || undefined,
      status: status || undefined,
      ageRating: ageRating || undefined,
      sortBy,
      page,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        if (!active) return;
        setBooks(res.books);
        setTotal(res.total);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Lỗi tải danh sách truyện.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [queryParam, categorySlug, tagSlug, status, ageRating, sortBy, page]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    updateParam('q', searchInput.trim());
  };

  const resetFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = Boolean(queryParam || categorySlug || tagSlug || status || ageRating);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-[#F1E8EF]/8 pb-8">
        <h1 className="font-serif text-4xl font-medium text-[#F1E8EF] sm:text-5xl">
          Khám Phá Thư Viện
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#A99AAE]">
          Tìm kiếm theo tên truyện, tác giả, thể loại, thẻ chủ đề, tình trạng hoặc độ tuổi.
        </p>

        {/* Search & Filter Toolbar */}
        <form onSubmit={handleSearch} className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A99AAE]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm tên truyện, tác giả, từ khóa..."
              className="h-11 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#1C1621] pl-10 pr-4 text-sm text-[#F1E8EF] placeholder:text-[#A99AAE] focus:border-[#C58BA8] focus:outline-none"
            />
          </div>

          <select
            aria-label="Lọc theo thể loại"
            value={categorySlug}
            onChange={(e) => updateParam('category', e.target.value)}
            className="h-11 rounded-lg border border-[#F1E8EF]/12 bg-[#1C1621] px-3.5 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none md:col-span-2"
          >
            <option value="">Tất cả thể loại</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo thẻ"
            value={tagSlug}
            onChange={(e) => updateParam('tag', e.target.value)}
            className="h-11 rounded-lg border border-[#F1E8EF]/12 bg-[#1C1621] px-3.5 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none md:col-span-2"
          >
            <option value="">Tất cả thẻ</option>
            {tags.map((tag) => (
              <option key={tag.id} value={tag.slug}>
                {tag.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Sắp xếp"
            value={sortBy}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="h-11 rounded-lg border border-[#F1E8EF]/12 bg-[#1C1621] px-3.5 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none md:col-span-2"
          >
            <option value="updated_at">Cập nhật mới nhất</option>
            <option value="view_count">Lượt đọc nhiều nhất</option>
            <option value="favorite_count">Yêu thích nhiều nhất</option>
            <option value="rating_avg">Đánh giá cao nhất</option>
            <option value="created_at">Mới đăng gần đây</option>
          </select>

          <button
            type="submit"
            className="h-11 rounded-lg bg-[#C58BA8] px-4 text-sm font-medium text-[#100D13] transition-colors hover:bg-[#D59EB9] md:col-span-1"
          >
            Tìm
          </button>
        </form>

        {/* Secondary Interactive Filter Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-lg border border-[#F1E8EF]/10 bg-[#151019] p-1">
              {[
                { value: '', label: 'Mọi tình trạng' },
                { value: 'ongoing', label: 'Đang tiến hành' },
                { value: 'completed', label: 'Hoàn thành' },
                { value: 'hiatus', label: 'Tạm ngưng' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateParam('status', opt.value)}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    status === opt.value
                      ? 'bg-[#241B2B] text-[#F1E8EF]'
                      : 'text-[#A99AAE] hover:text-[#F1E8EF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center rounded-lg border border-[#F1E8EF]/10 bg-[#151019] p-1">
              {[
                { value: '', label: 'Mọi độ tuổi' },
                { value: 'general', label: 'General' },
                { value: '16+', label: '16+' },
                { value: '18+', label: '18+' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateParam('age', opt.value)}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    ageRating === opt.value
                      ? 'bg-[#241B2B] text-[#C58BA8]'
                      : 'text-[#A99AAE] hover:text-[#F1E8EF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-[#A99AAE] tabular-nums">
            <span>{total} tác phẩm phù hợp</span>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-[#C58BA8] hover:underline"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Xóa bộ lọc
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="mt-10">
        {loading ? (
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-[3/4] animate-pulse rounded-xl bg-[#1C1621]" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-[#1C1621]" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-[#1C1621]" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-[#F1E8EF]/10 bg-[#1C1621] p-10 text-center">
            <p className="text-sm text-[#E07A8E]">{error}</p>
          </div>
        ) : books.length === 0 ? (
          <div className="rounded-xl border border-[#F1E8EF]/10 bg-[#151019] px-6 py-16 text-center">
            <h2 className="font-serif text-2xl text-[#F1E8EF]">Không tìm thấy tác phẩm phù hợp</h2>
            <p className="mt-2 text-sm text-[#A99AAE]">
              Thử thay đổi từ khóa tìm kiếm hoặc bỏ bớt điều kiện lọc.
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 rounded-lg bg-[#241B2B] px-4 py-2 text-sm font-medium text-[#F1E8EF] hover:bg-[#684568]"
              >
                Hiển thị toàn bộ thư viện
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
              {books.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-12 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => updateParam('page', String(page - 1))}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#F1E8EF]/12 bg-[#1C1621] px-4 text-sm text-[#F1E8EF] transition-colors hover:bg-[#241B2B] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Trang trước
                </button>
                <span className="px-3 text-sm text-[#A99AAE] tabular-nums">
                  Trang {page} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => updateParam('page', String(page + 1))}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#F1E8EF]/12 bg-[#1C1621] px-4 text-sm text-[#F1E8EF] transition-colors hover:bg-[#241B2B] disabled:opacity-40"
                >
                  Trang sau
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
