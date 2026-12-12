import { useState } from 'react';
import { isSafeImageUrl } from '../lib/utils';
import { RoseFiligree } from './GothicOrnaments';

interface CoverImageProps {
  src: string | null | undefined;
  alt: string;
  title?: string;
  className?: string;
  priority?: boolean;
}

export function CoverImage({
  src,
  alt,
  title,
  className = '',
  priority = false,
}: CoverImageProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = !failed && isSafeImageUrl(src) ? src! : null;

  if (!validSrc) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#241B2B] via-[#1C1621] to-[#151019] p-5 text-center ${className}`}
      >
        <div
          className="pointer-events-none absolute inset-3 rounded-sm border border-[#C58BA8]/20"
          aria-hidden="true"
        />
        <RoseFiligree className="mb-3 h-7 w-7 text-[#C58BA8]/65" />
        <p className="font-serif text-base font-medium leading-snug text-[#F1E8EF]/90 line-clamp-3">
          {title || alt}
        </p>
        <span className="mt-2 font-serif text-xs italic text-[#A99AAE]">Midnight Archive</span>
      </div>
    );
  }

  return (
    <img
      src={validSrc}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
