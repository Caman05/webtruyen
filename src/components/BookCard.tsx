import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import type { BookWithRelations } from '../types/database';
import { CoverImage } from './CoverImage';
import { formatCompactNumber, getBookStatusLabel } from '../lib/utils';

interface BookCardProps {
  book: BookWithRelations;
  rank?: number;
}

export function BookCard({ book, rank }: BookCardProps) {
  const primaryCategory = book.categories?.[0]?.name ?? 'Tiểu thuyết';

  return (
    <Link
      to={`/book/${book.slug}`}
      className="group flex flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C58BA8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#100D13] rounded-xl"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border border-[#F1E8EF]/10 bg-[#1C1621] transition-transform duration-200 ease-out group-hover:-translate-y-1 group-hover:border-[#C58BA8]/40">
        <CoverImage
          src={book.cover_url}
          alt={`Bìa truyện ${book.title}`}
          title={book.title}
          className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#100D13]/85 via-transparent to-transparent opacity-70 transition-opacity duration-200 group-hover:opacity-55"
          aria-hidden="true"
        />

        {typeof rank === 'number' && (
          <div className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border border-[#C58BA8]/35 bg-[#100D13]/85 font-serif text-base font-semibold text-[#F1E8EF] tabular-nums backdrop-blur-sm">
            {String(rank).padStart(2, '0')}
          </div>
        )}

        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between text-xs text-[#F1E8EF]/90">
          <span className="truncate font-medium">{getBookStatusLabel(book.status)}</span>
          {book.age_rating !== 'general' && (
            <span className="shrink-0 font-mono text-[11px] tracking-wide text-[#C58BA8]">
              {book.age_rating}
            </span>
          )}
        </div>
      </div>

      <div className="mt-3.5 flex flex-col gap-1">
        <p className="truncate text-xs text-[#A99AAE]">
          <span>{primaryCategory}</span>
          <span className="mx-1.5 text-[#684568]" aria-hidden="true">
            ·
          </span>
          <span className="tabular-nums">{book.chapter_count} chương</span>
        </p>

        <h3 className="font-serif text-xl font-medium leading-snug text-[#F1E8EF] transition-colors duration-150 group-hover:text-[#C58BA8] line-clamp-2">
          {book.title}
        </h3>

        <p className="truncate text-xs text-[#A99AAE]">{book.author_name}</p>

        <div className="mt-1 flex items-center gap-2 text-xs text-[#A99AAE] tabular-nums">
          <span className="inline-flex items-center gap-1 text-[#C58BA8]">
            <Star className="h-3.5 w-3.5 fill-[#C58BA8]/80 text-[#C58BA8]" aria-hidden="true" />
            {book.rating_avg > 0 ? book.rating_avg.toFixed(1) : 'Mới'}
          </span>
          <span className="text-[#684568]" aria-hidden="true">
            ·
          </span>
          <span>{formatCompactNumber(book.view_count)} lượt đọc</span>
        </div>
      </div>
    </Link>
  );
}
