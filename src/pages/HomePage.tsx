import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, RefreshCw, Star } from 'lucide-react';
import { fetchHomepageCollections } from '../services/libraryService';
import type { BookWithRelations } from '../types/database';
import { BookCard } from '../components/BookCard';
import { CoverImage } from '../components/CoverImage';
import { LaceDivider } from '../components/GothicOrnaments';
import { HERO_BANNER_IMAGE } from '../lib/previewCatalog';
import { formatCompactNumber, getAgeRatingLabel, getBookStatusLabel } from '../lib/utils';

interface SectionProps {
  title: string;
  subtitle?: string;
  books: BookWithRelations[];
  viewAllTo?: string;
  ranked?: boolean;
}

function BookSection({ title, subtitle, books, viewAllTo, ranked = false }: SectionProps) {
  if (books.length === 0) return null;

  return (
    <section className="py-10">
      <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-serif text-3xl font-medium tracking-tight text-[#F1E8EF] sm:text-4xl">
            {title}
          </h2>
          {subtitle && <p className="mt-1.5 text-sm text-[#A99AAE]">{subtitle}</p>}
        </div>
        {viewAllTo && (
          <Link
            to={viewAllTo}
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-[#C58BA8] transition-colors hover:text-[#F1E8EF]"
          >
            <span>Xem tất cả</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {books.slice(0, 5).map((book, idx) => (
          <BookCard key={book.id} book={book} rank={ranked ? idx + 1 : undefined} />
        ))}
      </div>
    </section>
  );
}

export function HomePage() {
  const [data, setData] = useState<Awaited<ReturnType<typeof fetchHomepageCollections>> | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchHomepageCollections();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách truyện.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-[460px] animate-pulse rounded-2xl border border-[#F1E8EF]/8 bg-[#1C1621]" />
        <div className="mt-14 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <div className="aspect-[3/4] animate-pulse rounded-xl bg-[#1C1621]" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-[#1C1621]" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-[#1C1621]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h2 className="font-serif text-3xl text-[#F1E8EF]">Không thể kết nối thư viện</h2>
        <p className="mt-3 text-sm text-[#A99AAE]">{error}</p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#C58BA8] px-5 py-2.5 text-sm font-medium text-[#100D13] hover:bg-[#D59EB9]"
        >
          <RefreshCw className="h-4 w-4" />
          Thử lại
        </button>
      </div>
    );
  }

  const heroBook =
    data?.featured[0] ?? data?.recentlyUpdated[0] ?? data?.recentlyAdded[0] ?? null;

  return (
    <div className="midnight-grain">
      {/* Hero Banner */}
      <section className="relative overflow-hidden border-b border-[#F1E8EF]/8">
        <div className="absolute inset-0">
          <img
            src={HERO_BANNER_IMAGE}
            alt="Thư viện Midnight giữa màn đêm"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-40"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#100D13] via-[#100D13]/88 to-[#100D13]/65"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#100D13] via-transparent to-[#100D13]/40"
            aria-hidden="true"
          />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          {heroBook ? (
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-7">
                <p className="text-xs tracking-[0.2em] text-[#C58BA8]">
                  Tác phẩm nổi bật · Thư viện Midnight
                </p>

                <h1 className="mt-4 font-serif text-4xl font-medium leading-[1.1] text-[#F1E8EF] sm:text-5xl lg:text-6xl">
                  {heroBook.title}
                </h1>

                <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#A99AAE]">
                  <span className="text-[#F1E8EF]">{heroBook.author_name}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {heroBook.categories.map((c) => c.name).join(' / ') || 'Gothic Literature'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{getBookStatusLabel(heroBook.status)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{getAgeRatingLabel(heroBook.age_rating)}</span>
                </div>

                <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#F1E8EF]/80">
                  {heroBook.description}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-5 text-sm text-[#A99AAE] tabular-nums">
                  <span className="inline-flex items-center gap-1.5 text-[#C58BA8]">
                    <Star className="h-4 w-4 fill-[#C58BA8] text-[#C58BA8]" aria-hidden="true" />
                    {heroBook.rating_avg > 0 ? heroBook.rating_avg.toFixed(2) : 'Mới'}
                  </span>
                  <span>{heroBook.chapter_count} chương đã đăng</span>
                  <span>{formatCompactNumber(heroBook.view_count)} lượt đọc</span>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <Link
                    to={`/read/${heroBook.slug}/1`}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#C58BA8] px-6 py-3 text-sm font-medium text-[#100D13] transition-colors hover:bg-[#D59EB9]"
                  >
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    <span>Đọc ngay</span>
                  </Link>
                  <Link
                    to={`/book/${heroBook.slug}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#F1E8EF]/20 bg-[#1C1621]/70 px-6 py-3 text-sm font-medium text-[#F1E8EF] transition-colors hover:border-[#C58BA8]/50 hover:bg-[#241B2B]"
                  >
                    <span>Thông tin truyện</span>
                  </Link>
                </div>
              </div>

              <div className="flex justify-center lg:col-span-5 lg:justify-end">
                <Link
                  to={`/book/${heroBook.slug}`}
                  className="group relative block w-64 sm:w-72 lg:w-80"
                >
                  <div className="candle-glow aspect-[3/4] overflow-hidden rounded-2xl border border-[#C58BA8]/30 bg-[#1C1621] transition-transform duration-300 group-hover:-translate-y-1">
                    <CoverImage
                      src={heroBook.cover_url}
                      alt={`Bìa ${heroBook.title}`}
                      title={heroBook.title}
                      priority
                      className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                </Link>
              </div>
            </div>
          ) : (
            <div className="max-w-2xl py-16">
              <p className="text-xs tracking-[0.2em] text-[#C58BA8]">MIDNIGHT ARCHIVE</p>
              <h1 className="mt-4 font-serif text-5xl font-medium text-[#F1E8EF]">
                Thư viện tiểu thuyết giữa màn đêm
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[#A99AAE]">
                Chưa có tác phẩm nào được xuất bản trong cơ sở dữ liệu. Chủ sở hữu có thể đăng nhập
                và thêm truyện đầu tiên tại trang Quản trị.
              </p>
              <div className="mt-8 flex gap-3">
                <Link
                  to="/admin"
                  className="rounded-lg bg-[#C58BA8] px-5 py-2.5 text-sm font-medium text-[#100D13] hover:bg-[#D59EB9]"
                >
                  Mở trang Quản trị
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Collections */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <BookSection
          title="Truyện Nổi Bật"
          subtitle="Những tác phẩm tiêu biểu được đặt trên kệ chính của thư viện Midnight"
          books={data?.featured ?? []}
          viewAllTo="/explore"
        />

        <LaceDivider />

        <BookSection
          title="Mới Cập Nhật"
          subtitle="Các chương truyện vừa hoàn thiện dưới ánh nến đêm qua"
          books={data?.recentlyUpdated ?? []}
          viewAllTo="/explore?sort=updated_at"
        />

        <BookSection
          title="Đọc Nhiều Hiện Tại"
          subtitle="Những câu chuyện được độc giả tìm đọc nhiều nhất"
          books={data?.trending ?? []}
          viewAllTo="/rankings"
          ranked
        />

        <LaceDivider label="Tuyển chọn biên tập" />

        <BookSection
          title="Tuyển Chọn Của Chủ Thư Viện"
          subtitle="Những bản thảo tâm đắc nhất dành cho đêm tĩnh lặng"
          books={data?.editorsChoice ?? []}
          viewAllTo="/explore?sort=rating_avg"
        />

        {/* Dark Romance Collection Band */}
        {(data?.darkRomance.length ?? 0) > 0 && (
          <section className="my-12 rounded-2xl border border-[#C58BA8]/18 bg-[#151019] px-6 py-10 sm:px-10">
            <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs tracking-[0.18em] text-[#C58BA8]">Bộ sưu tập tuyển chọn</p>
                <h2 className="mt-2 font-serif text-3xl font-medium text-[#F1E8EF] sm:text-4xl">
                  Dark Romance Collection
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#A99AAE]">
                  Lãng mạn u tối, giằng xé nội tâm và những giao ước cấm kỵ dưới bóng trăng khuyết.
                </p>
              </div>
              <Link
                to="/explore?category=dark-romance"
                className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-[#C58BA8] hover:text-[#F1E8EF]"
              >
                <span>Khám phá bộ sưu tập</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:grid-cols-4">
              {(data?.darkRomance ?? []).slice(0, 4).map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          </section>
        )}

        <BookSection
          title="Truyện Đã Hoàn Thành"
          subtitle="Đọc trọn vẹn từ chương đầu đến dòng cuối không cần chờ đợi"
          books={data?.completed ?? []}
          viewAllTo="/explore?status=completed"
        />

        <LaceDivider />

        <BookSection
          title="Mới Thêm Vào Thư Viện"
          subtitle="Những tựa sách mới nhất vừa lên kệ"
          books={data?.recentlyAdded ?? []}
          viewAllTo="/explore?sort=created_at"
        />
      </div>
    </div>
  );
}
