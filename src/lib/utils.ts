import type { AgeRating, BookStatus, LibraryListType } from '../types/database';

export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function isSafeImageUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function formatCompactNumber(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

export function formatVietnameseDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'Vừa xong';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} phút trước`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} ngày trước`;
  return formatVietnameseDate(iso);
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function estimateReadMinutes(wordCount: number): number {
  return Math.max(1, Math.ceil(wordCount / 220));
}

export function getBookStatusLabel(status: BookStatus): string {
  switch (status) {
    case 'ongoing':
      return 'Đang tiến hành';
    case 'completed':
      return 'Hoàn thành';
    case 'hiatus':
      return 'Tạm ngưng';
  }
}

export function getAgeRatingLabel(rating: AgeRating): string {
  switch (rating) {
    case 'general':
      return 'Mọi lứa tuổi';
    case '16+':
      return '16+';
    case '18+':
      return '18+';
  }
}

export function getLibraryListLabel(listType: LibraryListType): string {
  switch (listType) {
    case 'reading':
      return 'Đang đọc';
    case 'want_to_read':
      return 'Muốn đọc';
    case 'completed':
      return 'Đã hoàn thành';
    case 'saved':
      return 'Đã lưu';
  }
}

/**
 * Converts a user-selected image File to optimized WebP in the browser before uploading
 * to Supabase Storage, reducing bandwidth and improving page load speed.
 */
export async function convertImageToWebP(
  file: File,
  maxWidth = 900,
  quality = 0.85
): Promise<{ blob: Blob; ext: string; mime: string }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Chỉ chấp nhận tệp hình ảnh (WebP, JPEG, PNG).');
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const width = Math.round(img.width * scale);
      const height = Math.round(img.height * scale);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ blob: file, ext: 'jpg', mime: file.type });
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob && blob.type === 'image/webp') {
            resolve({ blob, ext: 'webp', mime: 'image/webp' });
          } else {
            resolve({ blob: file, ext: 'jpg', mime: file.type || 'image/jpeg' });
          }
        },
        'image/webp',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Không thể đọc tệp hình ảnh đã chọn.'));
    };

    img.src = objectUrl;
  });
}

export function isValidExternalUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const DISALLOWED_AUDIO_HOSTS = [
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'spotify.com',
  'open.spotify.com',
  'tiktok.com',
  'www.tiktok.com',
  'vimeo.com',
  'www.vimeo.com',
  'facebook.com',
  'www.facebook.com',
  'fb.watch',
  'instagram.com',
  'www.instagram.com',
  'music.apple.com',
  'zingmp3.vn',
  'nhaccuatui.com',
];

const DIRECT_AUDIO_EXT_RE = /\.(mp3|m4a|ogg|oga|wav|aac|flac|opus|webm)(\?.*)?$/i;

/**
 * Validates that a URL points directly to a playable audio resource rather than
 * a web share/video page (YouTube, Spotify, Drive preview, etc.).
 */
export function validateDirectAudioUrl(rawUrl: string): { valid: boolean; reason?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, reason: 'Vui lòng tải lên file audio hoặc nhập URL audio trực tiếp.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'URL audio không đúng định dạng.' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false, reason: 'URL audio phải bắt đầu bằng https:// hoặc http://.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (DISALLOWED_AUDIO_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))) {
    return {
      valid: false,
      reason:
        'Không hỗ trợ trang web video/chia sẻ (YouTube, Spotify, TikTok...). Vui lòng dùng file MP3/OGG/WAV trực tiếp hoặc tải file lên Supabase Storage.',
    };
  }

  if (host === 'drive.google.com' || (host.endsWith('dropbox.com') && !parsed.search.includes('raw=1'))) {
    return {
      valid: false,
      reason: 'Liên kết chia sẻ trang web không phải file audio trực tiếp. Hãy tải file MP3 lên Supabase Storage.',
    };
  }

  const isSupabaseAudioStorage = parsed.pathname.includes('/storage/v1/object/public/audio/');
  const hasAudioExt = DIRECT_AUDIO_EXT_RE.test(parsed.pathname);

  if (!isSupabaseAudioStorage && !hasAudioExt) {
    return {
      valid: false,
      reason:
        'URL phải trỏ trực tiếp tới tệp âm thanh (.mp3, .m4a, .ogg, .wav, .aac, .webm) hoặc file trong Supabase Storage.',
    };
  }

  return { valid: true };
}

export function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

