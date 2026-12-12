import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  Check,
  Heart,
  Share2,
  Star,
} from 'lucide-react';
import {
  fetchBookBySlug,
  fetchUserBookState,
  recordBookView,
  removeBookmark,
  toggleFavorite,
  upsertBookmark,
  upsertRating,
} from '../services/libraryService';
import type {
  BookmarkItem,
  BookWithRelations,
  ChapterSummary,
  LibraryListType,
  RatingItem,
  ReadingHistoryItem,
} from '../types/database';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { CoverImage } from '../components/CoverImage';
import { BookCard } from '../components/BookCard';
import { CommentSection } from '../components/CommentSection';
import { LaceDivider } from '../components/GothicOrnaments';
import {
  estimateReadMinutes,
  formatCompactNumber,
  formatVietnameseDate,
  getAgeRatingLabel,
  getBookStatusLabel,
  getLibraryListLabel,
} from '../lib/utils';

const LIST_OPTIONS: LibraryListType[] = ['reading', 'want_to_read', 'completed', 'saved'];

export function BookDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user, isConfigured } = useAuth();
  const { showToast } = useToast();

  const [book, setBook] = useState<BookWithRelations | null>(null);
  const [chapters, setChapters] = useState<ChapterSummary[]>([]);
  const [similarBooks, setSimilarBooks] = useState<BookWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isFavorite, setIsFavorite] = useState(false);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [userRating, setUserRating] = useState<RatingItem | null>(null);
  const [history, setHistory] = useState<ReadingHistoryItem | null>(null);
  const [libraryMenuOpen, setLibraryMenuOpen] = useState(false);
  const [hoverStar, setHoverStar] = useState(0);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError(null);

    fetchBookBySlug(slug)
      .then((res) => {
        if (!active) return;
        setBook(res.book);
        setChapters(res.chapters);
        setSimilarBooks(res.similarBooks);
        if (res.book && isConfigured) {
          void recordBookView(res.book.id);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Không thể tải thông tin truyện.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, isConfigured]);

  useEffect(() => {
    if (!user || !book || !isConfigured) return;
    fetchUserBookState(user.id, book.id)
      .then((state) => {
        setIsFavorite(state.isFavorite);
        setBookmarks(state.bookmarks);
        setUserRating(state.userRating);
        setHistory(state.history);
      })
      .catch(() => {});
  }, [user, book, isConfigured]);

  const handleFavorite = async () => {
    if (!book) return;
    if (!user) {
      showToast('info', 'Vui lòng đăng nhập để yêu thích truyện.');
      return;
    }
    try {
      const next = await toggleFavorite(user.id, book.id, isFavorite);
      setIsFavorite(next);
      setBook((prev) =>
        prev
          ? { ...prev, favorite_count: Math.max(0, prev.favorite_count + (next ? 1 : -1)) }
          : prev
      );
      showToast('success', next ? 'Đã thêm vào danh sách Yêu thích' : 'Đã bỏ Yêu thích');
    } catch (err) {
      showToast('error', 'Thao tác thất bại', err instanceof Error ? err.message : undefined);
    }
  };

  const handleToggleList = async (listType: LibraryListType) => {
    if (!book) return;
    if (!user) {
      showToast('info', 'Vui lòng đăng nhập để lưu vào tủ sách.');
      return;
    }
    const existing = bookmarks.find((b) => b.list_type === listType);
    try {
      if (existing) {
        await removeBookmark(existing.id);
        setBookmarks((prev) => prev.filter((b) => b.id !== existing.id));
        showToast('info', `Đã gỡ khỏi danh sách "${getLibraryListLabel(listType)}"`);
      } else {
        const created = await upsertBookmark({
          userId: user.id,
          bookId: book.id,
          listType,
          chapterId: history?.chapter_id ?? chapters[0]?.id ?? null,
        });
        setBookmarks((prev) => [...prev, created]);
        showToast('success', `Đã lưu vào "${getLibraryListLabel(listType)}"`);
      }
    } catch (err) {
      showToast('error', 'Không thể cập nhật tủ sách', err instanceof Error ? err.message : undefined);
    }
  };

  const handleRate = async (score: number) => {
    if (!book) return;
    if (!user) {
      showToast('info', 'Vui lòng đăng nhập để đánh giá truyện.');
      return;
    }
    try {
      const saved = await upsertRating(user.id, book.id, score);
      setUserRating(saved);
      showToast('success', `Bạn đã đánh giá ${score} sao cho tác phẩm`);
    } catch (err) {
      showToast('error', 'Không thể lưu đánh giá', err instanceof Error ? err.message : undefined);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('success', 'Đã sao chép liên kết truyện');
    } catch {
      showToast('info', 'Sao chép liên kết từ thanh địa chỉ trình duyệt');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="aspect-[3/4] animate-pulse rounded-2xl bg-[#1C1621] md:col-span-4" />
          <div className="space-y-4 md:col-span-8">
            <div className="h-10 w-2/3 animate-pulse rounded bg-[#1C1621]" />
            <div className="h-4 w-1/3 animate-pulse rounded bg-[#1C1621]" />
            <div className="h-32 w-full animate-pulse rounded bg-[#1C1621]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-serif text-3xl text-[#F1E8EF]">Không tìm thấy tác phẩm</h1>
        <p className="mt-2 text-sm text-[#A99AAE]">
          {error ?? 'Truyện có thể đã bị ẩn hoặc không tồn tại trong thư viện.'}
        </p>
        <Link
          to="/explore"
          className="mt-6 inline-block rounded-lg bg-[#C58BA8] px-5 py-2.5 text-sm font-medium text-[#100D13]"
        >
          Quay lại Khám phá
        </Link>
      </div>
    );
  }

  const firstChapter = chapters[0];
  const continueChapterNum = history?.chapter_number ?? firstChapter?.chapter_number ?? 1;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Book Header */}
      <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
        <div className="md:col-span-4">
          <div className="candle-glow aspect-[3/4] overflow-hidden rounded-2xl border border-[#C58BA8]/25 bg-[#1C1621]">
            <CoverImage
              src={book.cover_url}
              alt={book.title}
              title={book.title}
              priority
              className="h-full w-full"
            />
          </div>
        </div>

        <div className="flex flex-col md:col-span-8">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#C58BA8]">
            {book.categories.map((cat, idx) => (
              <span key={cat.id}>
                <Link
                  to={`/explore?category=${encodeURIComponent(cat.slug)}`}
                  className="hover:underline"
                >
                  {cat.name}
                </Link>
                {idx < book.categories.length - 1 && (
                  <span className="ml-2.5 text-[#684568]" aria-hidden="true">
                    /
                  </span>
                )}
              </span>
            ))}
            <span className="text-[#684568]" aria-hidden="true">
              ·
            </span>
            <span className="text-[#A99AAE]">{getBookStatusLabel(book.status)}</span>
            <span className="text-[#684568]" aria-hidden="true">
              ·
            </span>
            <span className="text-[#A99AAE]">{getAgeRatingLabel(book.age_rating)}</span>
          </div>

          <h1 className="mt-3 font-serif text-4xl font-medium leading-tight text-[#F1E8EF] sm:text-5xl">
            {book.title}
          </h1>

          <p className="mt-2 text-sm text-[#A99AAE]">
            Tác giả: <span className="text-[#F1E8EF]">{book.author_name}</span>
          </p>

          {/* Metrics Row */}
          <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-[#F1E8EF]/8 py-4 sm:grid-cols-4 tabular-nums">
            <div>
              <dt className="text-xs text-[#A99AAE]">Tổng số chương</dt>
              <dd className="mt-1 font-serif text-2xl text-[#F1E8EF]">{chapters.length}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#A99AAE]">Lượt đọc</dt>
              <dd className="mt-1 font-serif text-2xl text-[#F1E8EF]">
                {formatCompactNumber(book.view_count)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#A99AAE]">Yêu thích</dt>
              <dd className="mt-1 font-serif text-2xl text-[#F1E8EF]">
                {formatCompactNumber(book.favorite_count)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#A99AAE]">Đánh giá</dt>
              <dd className="mt-1 flex items-center gap-1.5 font-serif text-2xl text-[#C58BA8]">
                <Star className="h-4 w-4 fill-[#C58BA8]" aria-hidden="true" />
                <span>{book.rating_avg > 0 ? book.rating_avg.toFixed(2) : '—'}</span>
                <span className="font-sans text-xs text-[#A99AAE]">({book.rating_count})</span>
              </dd>
            </div>
          </dl>

          {/* Synopsis */}
          <p className="mt-6 whitespace-pre-line text-sm leading-7 text-[#F1E8EF]/85">
            {book.description}
          </p>

          {/* Tags & Dates */}
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#A99AAE]">
            {book.tags.map((tag) => (
              <Link
                key={tag.id}
                to={`/explore?tag=${encodeURIComponent(tag.slug)}`}
                className="text-[#9876AC] transition-colors hover:text-[#C58BA8]"
              >
                #{tag.name}
              </Link>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#A99AAE] tabular-nums">
            <span>Ngày đăng: {formatVietnameseDate(book.published_at || book.created_at)}</span>
            <span>Cập nhật: {formatVietnameseDate(book.updated_at)}</span>
          </div>

          {/* Content Warning */}
          {book.content_warning && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#C58BA8]/25 bg-[#151019] p-4">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#C58BA8]"
                aria-hidden="true"
              />
              <div>
                <p className="text-xs font-medium text-[#C58BA8]">Lưu ý nội dung (Content Warning)</p>
                <p className="mt-1 text-xs leading-relaxed text-[#A99AAE]">
                  {book.content_warning}
                </p>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            {chapters.length > 0 && (
              <Link
                to={`/read/${book.slug}/${continueChapterNum}`}
                className="inline-flex items-center gap-2 rounded-lg bg-[#C58BA8] px-6 py-2.5 text-sm font-medium text-[#100D13] transition-colors hover:bg-[#D59EB9]"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>
                  {history ? `Đọc tiếp (Chương ${history.chapter_number})` : 'Bắt đầu đọc'}
                </span>
              </Link>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setLibraryMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#F1E8EF]/18 bg-[#1C1621] px-4 py-2.5 text-sm font-medium text-[#F1E8EF] transition-colors hover:border-[#C58BA8]/45 hover:bg-[#241B2B]"
              >
                <Bookmark className="h-4 w-4 text-[#C58BA8]" aria-hidden="true" />
                <span>
                  {bookmarks.length > 0 ? `Trong tủ sách (${bookmarks.length})` : 'Thêm vào tủ sách'}
                </span>
              </button>

              {libraryMenuOpen && (
                <div className="absolute left-0 top-12 z-20 w-56 rounded-xl border border-[#C58BA8]/25 bg-[#1C1621] p-2 shadow-2xl">
                  {LIST_OPTIONS.map((listType) => {
                    const active = bookmarks.some((b) => b.list_type === listType);
                    return (
                      <button
                        key={listType}
                        type="button"
                        onClick={() => void handleToggleList(listType)}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-[#F1E8EF] transition-colors hover:bg-[#241B2B]"
                      >
                        <span>{getLibraryListLabel(listType)}</span>
                        {active && <Check className="h-4 w-4 text-[#C58BA8]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleFavorite()}
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
                isFavorite
                  ? 'border-[#C58BA8]/50 bg-[#684568]/35 text-[#F1E8EF]'
                  : 'border-[#F1E8EF]/18 bg-[#1C1621] text-[#F1E8EF] hover:bg-[#241B2B]'
              }`}
            >
              <Heart
                className={`h-4 w-4 ${isFavorite ? 'fill-[#C58BA8] text-[#C58BA8]' : ''}`}
                aria-hidden="true"
              />
              <span>{isFavorite ? 'Đã yêu thích' : 'Yêu thích'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-2 rounded-lg border border-[#F1E8EF]/18 bg-[#1C1621] px-4 py-2.5 text-sm text-[#A99AAE] transition-colors hover:bg-[#241B2B] hover:text-[#F1E8EF]"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>Chia sẻ</span>
            </button>
          </div>

          {/* Interactive Star Rating */}
          <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-[#A99AAE]">
            <span>Đánh giá của bạn:</span>
            <div className="flex items-center gap-1" onMouseLeave={() => setHoverStar(0)}>
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = (hoverStar || userRating?.score || 0) >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Đánh giá ${star} sao`}
                    onMouseEnter={() => setHoverStar(star)}
                    onClick={() => void handleRate(star)}
                    className="p-1 transition-transform hover:scale-110"
                  >
                    <Star
                      className={`h-4.5 w-4.5 ${
                        filled ? 'fill-[#C58BA8] text-[#C58BA8]' : 'text-[#684568]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            {userRating && <span className="text-[#C58BA8]">({userRating.score}/5 sao)</span>}
          </div>
        </div>
      </div>

      <LaceDivider />

      {/* Chapter List */}
      <section>
        <div className="mb-6 flex items-baseline justify-between">
          <h2 className="font-serif text-3xl font-medium text-[#F1E8EF]">Danh Sách Chương</h2>
          <span className="text-xs text-[#A99AAE] tabular-nums">{chapters.length} chương</span>
        </div>

        {chapters.length === 0 ? (
          <div className="rounded-xl border border-[#F1E8EF]/10 bg-[#151019] p-10 text-center text-sm text-[#A99AAE]">
            Truyện hiện chưa có chương nào được xuất bản.
          </div>
        ) : (
          <div className="divide-y divide-[#F1E8EF]/8 rounded-2xl border border-[#F1E8EF]/10 bg-[#151019]">
            {chapters.map((ch) => {
              const isLastRead = history?.chapter_id === ch.id;
              return (
                <Link
                  key={ch.id}
                  to={`/read/${book.slug}/${ch.chapter_number}`}
                  className="flex flex-col justify-between gap-2 px-5 py-4 transition-colors hover:bg-[#1C1621] sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs text-[#C58BA8] tabular-nums">
                        {String(ch.chapter_number).padStart(2, '0')}
                      </span>
                      <span className="truncate text-sm font-medium text-[#F1E8EF]">
                        {ch.title}
                      </span>
                      {isLastRead && (
                        <span className="shrink-0 text-xs text-[#C58BA8]">· Đang đọc dở</span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-4 text-xs text-[#A99AAE] tabular-nums">
                    <span>{estimateReadMinutes(ch.word_count)} phút đọc</span>
                    <span>{formatVietnameseDate(ch.published_at || ch.created_at)}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Book Comments */}
      <CommentSection bookId={book.id} chapterId={null} heading="Bình Luận Về Truyện" />

      {/* Similar Stories */}
      {similarBooks.length > 0 && (
        <>
          <LaceDivider />
          <section>
            <h2 className="mb-7 font-serif text-3xl font-medium text-[#F1E8EF]">
              Truyện Tương Tự
            </h2>
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
              {similarBooks.map((item) => (
                <BookCard key={item.id} book={item} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
