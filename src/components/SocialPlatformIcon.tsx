import { Globe, MessageCircle, Music, PlaySquare, Share2 } from 'lucide-react';

export function SocialPlatformIcon({
  platform,
  className = 'h-4.5 w-4.5',
}: {
  platform: string;
  className?: string;
}) {
  const key = platform.toLowerCase();

  if (key === 'facebook') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M14 8h2.5V4.5H14c-2.5 0-4 1.5-4 4V11H7.5v3.5H10V20h3.5v-5.5h2.6l.4-3.5h-3V8.7c0-.4.2-.7.5-.7Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (key === 'discord') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M18.9 6.3a14 14 0 0 0-3.4-1.1l-.4.8a13 13 0 0 0-6.2 0l-.4-.8a14 14 0 0 0-3.4 1.1C3 9.5 2.4 12.6 2.7 15.7a14.4 14.4 0 0 0 4.3 2.2l.9-1.4a9.2 9.2 0 0 1-1.5-.7l.4-.3a10 10 0 0 0 10.4 0l.4.3c-.5.3-1 .5-1.5.7l.9 1.4a14.4 14.4 0 0 0 4.3-2.2c.4-3.5-.6-6.6-2.4-9.4Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <circle cx="9.2" cy="12.2" r="1.1" fill="currentColor" />
        <circle cx="14.8" cy="12.2" r="1.1" fill="currentColor" />
      </svg>
    );
  }

  if (key === 'instagram') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="12" cy="12" r="3.8" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="17.2" cy="6.8" r="1" fill="currentColor" />
      </svg>
    );
  }

  if (key === 'x' || key === 'twitter') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M4.5 4.5 19.5 19.5M19.5 4.5 4.5 19.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (key === 'spotify') {
    return <Music className={className} aria-hidden="true" />;
  }
  if (key === 'youtube' || key === 'tiktok') {
    return <PlaySquare className={className} aria-hidden="true" />;
  }
  if (key === 'threads') {
    return <MessageCircle className={className} aria-hidden="true" />;
  }
  if (key === 'website') {
    return <Globe className={className} aria-hidden="true" />;
  }
  return <Share2 className={className} aria-hidden="true" />;
}
