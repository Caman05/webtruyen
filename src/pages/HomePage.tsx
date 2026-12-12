import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  BookOpen,
  RefreshCw,
  Settings2,
} from 'lucide-react';
import {
  fetchHomepageLiveStories,
  fetchPublicSocialLinks,
  fetchSiteProfile,
} from '../services/personalSiteService';
import type { BookWithRelations, SiteProfile, SocialLink } from '../types/database';
import { useAuth } from '../contexts/AuthContext';
import { BookCard } from '../components/BookCard';
import { CrescentMoonMark, RoseFiligree } from '../components/GothicOrnaments';
import { SocialPlatformIcon } from '../components/SocialPlatformIcon';
import { HERO_BANNER_IMAGE } from '../lib/previewCatalog';
import { isSafeImageUrl, isValidExternalUrl } from '../lib/utils';

type StoryTab = 'featured' | 'recentlyUpdated' | 'recentlyAdded';

const SECTION_MOTION = {
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.12 },
  transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const },
};

export function HomePage() {
  const { isOwner, isConfigured } = useAuth();

  const [profile, setProfile] = useState<SiteProfile | null>(null);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([]);
  const [stories, setStories] = useState<{
    featured: BookWithRelations[];
    recentlyUpdated: BookWithRelations[];
    recentlyAdded: BookWithRelations[];
  }>({ featured: [], recentlyUpdated: [], recentlyAdded: [] });
  const [activeStoryTab, setActiveStoryTab] = useState<StoryTab>('featured');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHomepage = async () => {
    setLoading(true);
    setError(null);
    try {
      const [siteProfile, links, liveStories] = await Promise.all([
        fetchSiteProfile(),
        fetchPublicSocialLinks(),
        fetchHomepageLiveStories(),
      ]);
      setProfile(siteProfile);
      setSocialLinks(links);
      setStories(liveStories);

      // Default to whichever story collection has items
      if (liveStories.featured.length > 0) setActiveStoryTab('featured');
      else if (liveStories.recentlyUpdated.length > 0) setActiveStoryTab('recentlyUpdated');
      else setActiveStoryTab('recentlyAdded');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu trang chủ.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadHomepage();
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="h-[460px] animate-pulse rounded-2xl border border-[#F1E8EF]/8 bg-[#1C1621] lg:col-span-4" />
          <div className="h-[460px] animate-pulse rounded-2xl border border-[#F1E8EF]/8 bg-[#1C1621] lg:col-span-8" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h2 className="font-serif text-3xl text-[#F1E8EF]">Không thể kết nối dữ liệu trang chủ</h2>
        <p className="mt-3 text-sm text-[#A99AAE]">{error}</p>
        <button
          type="button"
          onClick={() => void loadHomepage()}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#C58BA8] px-5 py-2.5 text-sm font-medium text-[#100D13] hover:bg-[#D59EB9]"
        >
          <RefreshCw className="h-4 w-4" />
          Thử lại
        </button>
      </div>
    );
  }

  const hasProfileContent = Boolean(
    profile &&
      (profile.display_name ||
        profile.nickname ||
        profile.about_me ||
        profile.short_bio ||
        profile.avatar_url)
  );
  const avatarSrc = isSafeImageUrl(profile?.avatar_url) ? profile!.avatar_url! : null;
  const coverBackdrop = isSafeImageUrl(profile?.cover_url)
    ? profile!.cover_url!
    : HERO_BANNER_IMAGE;

  const activeStories = stories[activeStoryTab];
  const hasAnyStories =
    stories.featured.length > 0 ||
    stories.recentlyUpdated.length > 0 ||
    stories.recentlyAdded.length > 0;

  return (
    <div className="midnight-grain">
      {/* ================================================================
          SECTION 1: MAIN PROFILE HERO (2-Column Personal Introduction)
         ================================================================ */}
      <section className="relative overflow-hidden border-b border-[#F1E8EF]/8">
        <div className="absolute inset-0">
          <img
            src={coverBackdrop}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-25"
          />
          <div
            className="absolute inset-0 bg-gradient-to-b from-[#100D13]/80 via-[#100D13]/92 to-[#100D13]"
            aria-hidden="true"
          />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
            {/* LEFT COLUMN — PERSONAL PROFILE CARD */}
            <motion.aside
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="candle-glow rounded-2xl border border-[#C58BA8]/25 bg-[#1C1621]/92 p-6 backdrop-blur-md sm:p-7 lg:col-span-4"
            >
              {/* Framed Avatar */}
              <div className="flex flex-col items-center text-center">
                <div className="group relative rounded-2xl border border-[#C58BA8]/35 bg-[#151019] p-2 transition-transform duration-300 hover:-translate-y-0.5">
                  <div className="relative h-44 w-44 overflow-hidden rounded-xl border border-[#F1E8EF]/10 bg-gradient-to-b from-[#241B2B] to-[#151019] sm:h-48 sm:w-48">
                    {avatarSrc ? (
                      <img
                        src={avatarSrc}
                        alt={profile?.display_name || 'Ảnh đại diện chủ thư viện'}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
                        <RoseFiligree className="h-10 w-10 text-[#C58BA8]/65" />
                        <p className="mt-3 font-serif text-sm italic text-[#A99AAE]">
                          Chưa tải ảnh đại diện
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Name & Nickname */}
                <h2 className="mt-5 font-serif text-3xl font-medium text-[#F1E8EF]">
                  {profile?.display_name || 'Chủ Thư Viện Midnight'}
                </h2>

                {profile?.nickname && (
                  <p className="mt-0.5 text-xs tracking-wide text-[#C58BA8]">
                    @{profile.nickname.replace(/^@/, '')}
                  </p>
                )}

                {profile?.tagline && (
                  <p className="mt-2.5 text-sm leading-relaxed text-[#A99AAE]">{profile.tagline}</p>
                )}

                {/* Custom Owner Badges (Clean unboxed editorial markers) */}
                {profile && profile.badges.length > 0 && (
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs tracking-[0.14em] text-[#C58BA8]">
                    {profile.badges.map((badge, idx) => (
                      <span key={`${badge}-${idx}`} className="inline-flex items-center gap-2.5">
                        <span>{badge}</span>
                        {idx < profile.badges.length - 1 && (
                          <span className="text-[#684568]" aria-hidden="true">
                            ·
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Current Status */}
              {profile?.current_status && (
                <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-[#F1E8EF]/8 bg-[#151019]/85 px-4 py-3 text-xs">
                  <CrescentMoonMark className="mt-0.5 h-4 w-4 shrink-0 text-[#C58BA8]" />
                  <div>
                    <p className="text-[11px] text-[#A99AAE]">Trạng thái hiện tại</p>
                    <p className="mt-0.5 text-[#F1E8EF]">{profile.current_status}</p>
                  </div>
                </div>
              )}

              {/* Favorite Quote */}
              {profile?.favorite_quote && (
                <blockquote className="mt-6 border-y border-[#C58BA8]/18 py-4 text-center font-serif text-lg italic leading-relaxed text-[#F1E8EF]/90">
                  &ldquo;{profile.favorite_quote}&rdquo;
                </blockquote>
              )}

              {/* Personal Taste / Interest Tags */}
              {profile && profile.interests.length > 0 && (
                <div className="mt-5">
                  <p className="text-center text-[11px] tracking-[0.16em] text-[#A99AAE]">
                    Gu &amp; Sở thích
                  </p>
                  <div className="mt-2.5 flex flex-wrap justify-center gap-x-3 gap-y-1.5 text-xs text-[#C58BA8]">
                    {profile.interests.map((tag, idx) => (
                      <span key={`${tag}-${idx}`}>#{tag}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Honest Empty-Profile Hint for Owner */}
              {!hasProfileContent && (
                <div className="mt-6 rounded-xl border border-[#F1E8EF]/10 bg-[#151019] p-4 text-center text-xs leading-relaxed text-[#A99AAE]">
                  <p>
                    Hồ sơ cá nhân trên trang chủ được đồng bộ trực tiếp từ Supabase (
                    <code className="font-mono text-[#C58BA8]">site_profile</code>).
                  </p>
                  {isOwner && (
                    <Link
                      to="/admin"
                      className="mt-3 inline-flex items-center gap-1.5 font-medium text-[#C58BA8] hover:underline"
                    >
                      <Settings2 className="h-3.5 w-3.5" />
                      Thiết lập trong Admin Dashboard
                    </Link>
                  )}
                </div>
              )}
            </motion.aside>

            {/* RIGHT COLUMN — ABOUT ME & SOCIAL LINKS */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-8 lg:col-span-8"
            >
              {/* Personal Welcome Header */}
              <div className="border-b border-[#F1E8EF]/8 pb-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs tracking-[0.2em] text-[#C58BA8]">
                    Midnight Personal Sanctuary
                  </p>
                  {isOwner && (
                    <Link
                      to="/admin"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C58BA8] hover:underline"
                    >
                      <Settings2 className="h-3.5 w-3.5" />
                      Chỉnh sửa hồ sơ trang chủ
                    </Link>
                  )}
                </div>

                <h1 className="mt-3 font-serif text-4xl font-medium leading-[1.12] text-[#F1E8EF] sm:text-5xl lg:text-[3.4rem]">
                  {profile?.hero_heading || 'Welcome to my little world.'}
                </h1>

                {profile?.short_bio ? (
                  <p className="mt-4 max-w-2xl whitespace-pre-line text-base leading-relaxed text-[#F1E8EF]/82">
                    {profile.short_bio}
                  </p>
                ) : (
                  <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#A99AAE]">
                    Một góc nhỏ giữa màn đêm dành cho những câu chuyện tự viết, bản thảo Gothic
                    Romance và những giai điệu dịu nhẹ. Chủ thư viện có thể cá nhân hóa toàn bộ lời
                    chào này trong mục Quản trị → Hồ sơ Website.
                  </p>
                )}
              </div>

              {/* Structured About Me Blocks */}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="rounded-2xl border border-[#F1E8EF]/8 bg-[#151019]/80 p-6">
                  <h2 className="font-serif text-2xl font-medium text-[#F1E8EF]">
                    A little about me
                  </h2>
                  {profile?.about_me ? (
                    <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#A99AAE]">
                      {profile.about_me}
                    </p>
                  ) : (
                    <p className="mt-3 text-sm leading-relaxed text-[#A99AAE]/80">
                      Chưa có đoạn giới thiệu cá nhân. Cập nhật trong Quản trị → Hồ sơ Website để
                      độc giả hiểu thêm về chủ nhân của thư viện này.
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-[#F1E8EF]/8 bg-[#151019]/80 p-6">
                  <h2 className="font-serif text-2xl font-medium text-[#F1E8EF]">
                    What you&apos;ll find here
                  </h2>
                  {profile?.what_you_find ? (
                    <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#A99AAE]">
                      {profile.what_you_find}
                    </p>
                  ) : (
                    <p className="mt-3 text-sm leading-relaxed text-[#A99AAE]/80">
                      Tiểu thuyết cá nhân, những chương truyện dài kỳ, truyện ngắn đêm khuya và góc
                      lưu giữ cảm xúc dành riêng cho độc giả yêu văn chương u tối lãng mạn.
                    </p>
                  )}

                  {profile && profile.favorite_genres.length > 0 && (
                    <div className="mt-4 border-t border-[#F1E8EF]/8 pt-3.5 text-xs text-[#C58BA8]">
                      <span className="text-[#A99AAE]">Thể loại chính: </span>
                      {profile.favorite_genres.join(' · ')}
                    </div>
                  )}
                </div>
              </div>

              {/* Things I Love */}
              {profile && profile.interests.length > 0 && (
                <div className="rounded-2xl border border-[#F1E8EF]/8 bg-[#151019]/60 px-6 py-5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
                    <h2 className="font-serif text-2xl font-medium text-[#F1E8EF]">
                      Things I love
                    </h2>
                    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-[#A99AAE]">
                      {profile.interests.map((item, idx) => (
                        <span key={`${item}-${idx}`} className="inline-flex items-center gap-4">
                          <span className="text-[#F1E8EF]/90">{item}</span>
                          {idx < profile.interests.length - 1 && (
                            <span className="text-[#684568]" aria-hidden="true">
                              ·
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* SOCIAL LINKS CARDS */}
              <div>
                <div className="mb-4 flex items-baseline justify-between">
                  <h2 className="font-serif text-2xl font-medium text-[#F1E8EF]">
                    Kết Nối Cùng Mình
                  </h2>
                  <span className="text-xs text-[#A99AAE]">Mở trong tab mới</span>
                </div>

                {socialLinks.length > 0 ? (
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {socialLinks
                      .filter((link) => isValidExternalUrl(link.url))
                      .map((link) => (
                        <a
                          key={link.id}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group flex items-center justify-between gap-4 rounded-xl border border-[#F1E8EF]/10 bg-[#1C1621]/90 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C58BA8]/45 hover:bg-[#241B2B]"
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#C58BA8]/25 bg-[#151019] text-[#C58BA8] transition-colors group-hover:border-[#C58BA8]/50">
                              <SocialPlatformIcon platform={link.platform} className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-[#F1E8EF] transition-colors group-hover:text-[#C58BA8]">
                                {link.label}
                              </p>
                              <p className="mt-0.5 truncate text-xs text-[#A99AAE]">
                                {link.description || link.platform}
                              </p>
                            </div>
                          </div>
                          <ArrowUpRight
                            className="h-4 w-4 shrink-0 text-[#A99AAE] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#C58BA8]"
                            aria-hidden="true"
                          />
                        </a>
                      ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#F1E8EF]/8 bg-[#151019]/70 px-5 py-4 text-xs text-[#A99AAE]">
                    Chưa có liên kết mạng xã hội nào (Facebook, Discord...).{' '}
                    {isOwner ? (
                      <Link to="/admin" className="text-[#C58BA8] hover:underline">
                        Thêm liên kết trong Admin Dashboard
                      </Link>
                    ) : (
                      <span>Chủ thư viện sẽ sớm cập nhật tại đây.</span>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* ================================================================
            SECTION 2: MY STORIES (100% Live Supabase Data — Zero Fake Books)
           ================================================================ */}
        <motion.section {...SECTION_MOTION} className="py-12 sm:py-14">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs tracking-[0.2em] text-[#C58BA8]">Tác phẩm tại thư viện</p>
              <h2 className="mt-2 font-serif text-3xl font-medium text-[#F1E8EF] sm:text-4xl">
                My Stories
              </h2>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#F1E8EF]/10 bg-[#151019] p-1">
              {(
                [
                  { id: 'featured', label: 'Nổi bật', count: stories.featured.length },
                  {
                    id: 'recentlyUpdated',
                    label: 'Mới cập nhật',
                    count: stories.recentlyUpdated.length,
                  },
                  { id: 'recentlyAdded', label: 'Mới đăng', count: stories.recentlyAdded.length },
                ] as Array<{ id: StoryTab; label: string; count: number }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveStoryTab(tab.id)}
                  className={`whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    activeStoryTab === tab.id
                      ? 'bg-[#241B2B] text-[#F1E8EF]'
                      : 'text-[#A99AAE] hover:text-[#F1E8EF]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {!isConfigured ? (
            <div className="rounded-2xl border border-[#F1E8EF]/10 bg-[#151019] px-6 py-14 text-center">
              <BookOpen className="mx-auto h-7 w-7 text-[#684568]" aria-hidden="true" />
              <h3 className="mt-3 font-serif text-2xl text-[#F1E8EF]">
                Chưa kết nối cơ sở dữ liệu Supabase
              </h3>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#A99AAE]">
                Khu vực My Stories chỉ hiển thị các tác phẩm thật từ bảng{' '}
                <code className="font-mono text-[#C58BA8]">books</code> trong Supabase. Điền{' '}
                <code className="font-mono text-[#C58BA8]">VITE_SUPABASE_URL</code> và{' '}
                <code className="font-mono text-[#C58BA8]">VITE_SUPABASE_ANON_KEY</code> để tải
                truyện trực tiếp.
              </p>
            </div>
          ) : !hasAnyStories || activeStories.length === 0 ? (
            <div className="rounded-2xl border border-[#F1E8EF]/10 bg-[#151019] px-6 py-14 text-center">
              <BookOpen className="mx-auto h-7 w-7 text-[#684568]" aria-hidden="true" />
              <h3 className="mt-3 font-serif text-2xl text-[#F1E8EF]">
                {hasAnyStories
                  ? 'Chưa có truyện trong mục này'
                  : 'Thư viện đang chờ bản thảo đầu tiên'}
              </h3>
              <p className="mt-2 text-sm text-[#A99AAE]">
                {isOwner
                  ? 'Thêm và xuất bản tác phẩm mới trong Admin Dashboard để hiển thị tại đây.'
                  : 'Các tác phẩm mới sẽ xuất hiện ngay khi chủ thư viện xuất bản.'}
              </p>
              {isOwner && (
                <Link
                  to="/admin"
                  className="mt-5 inline-block rounded-lg bg-[#C58BA8] px-5 py-2 text-sm font-medium text-[#100D13]"
                >
                  Đăng truyện trong Admin
                </Link>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:grid-cols-4">
              {activeStories.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          )}
        </motion.section>
      </div>
    </div>
  );
}
