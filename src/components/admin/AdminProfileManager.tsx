import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  ExternalLink,
  ImagePlus,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteSiteAssetAdmin,
  deleteSocialLinkAdmin,
  fetchAllSocialLinksAdmin,
  fetchSiteProfile,
  reorderSocialLinksAdmin,
  saveSocialLinkAdmin,
  uploadSiteAssetAdmin,
  upsertSiteProfileAdmin,
  type SiteProfileInput,
  type SocialLinkInput,
} from '../../services/personalSiteService';
import type { CurrentlyIntoItem, SocialLink } from '../../types/database';
import { useToast } from '../../contexts/ToastContext';
import { SocialPlatformIcon } from '../SocialPlatformIcon';
import { ConfirmModal } from '../ConfirmModal';
import { isSafeImageUrl } from '../../lib/utils';

const EMPTY_PROFILE: SiteProfileInput = {
  display_name: '',
  nickname: '',
  avatar_url: null,
  avatar_storage_path: null,
  cover_url: null,
  cover_storage_path: null,
  tagline: '',
  hero_heading: '',
  short_bio: '',
  about_me: '',
  what_you_find: '',
  little_world_intro: '',
  current_status: '',
  favorite_quote: '',
  badges: [],
  interests: [],
  favorite_genres: [],
  currently_into: [],
};

const PLATFORM_OPTIONS = [
  { value: 'facebook', label: 'Facebook / Fanpage' },
  { value: 'discord', label: 'Discord' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'threads', label: 'Threads' },
  { value: 'x', label: 'X (Twitter)' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'spotify', label: 'Spotify' },
  { value: 'website', label: 'Website / Khác' },
];

const EMPTY_SOCIAL: SocialLinkInput = {
  platform: 'facebook',
  label: '',
  description: '',
  url: '',
  sort_order: 1,
  is_active: true,
};

export function AdminProfileManager() {
  const { showToast } = useToast();

  const [form, setForm] = useState<SiteProfileInput>(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  // Chip/array input helpers
  const [badgeInput, setBadgeInput] = useState('');
  const [interestInput, setInterestInput] = useState('');
  const [genreInput, setGenreInput] = useState('');

  // Currently Into item draft
  const [intoDraft, setIntoDraft] = useState<CurrentlyIntoItem>({
    category: '',
    title: '',
    note: '',
  });

  // Social links state
  const [socials, setSocials] = useState<SocialLink[]>([]);
  const [editingSocialId, setEditingSocialId] = useState<string | null>(null);
  const [socialForm, setSocialForm] = useState<SocialLinkInput>(EMPTY_SOCIAL);
  const [savingSocial, setSavingSocial] = useState(false);
  const [deleteSocialTarget, setDeleteSocialTarget] = useState<SocialLink | null>(null);
  const [deletingSocial, setDeletingSocial] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [profile, links] = await Promise.all([
        fetchSiteProfile(),
        fetchAllSocialLinksAdmin(),
      ]);
      if (profile) {
        setForm({
          display_name: profile.display_name,
          nickname: profile.nickname,
          avatar_url: profile.avatar_url,
          avatar_storage_path: profile.avatar_storage_path,
          cover_url: profile.cover_url,
          cover_storage_path: profile.cover_storage_path,
          tagline: profile.tagline,
          hero_heading: profile.hero_heading,
          short_bio: profile.short_bio,
          about_me: profile.about_me,
          what_you_find: profile.what_you_find,
          little_world_intro: profile.little_world_intro,
          current_status: profile.current_status,
          favorite_quote: profile.favorite_quote,
          badges: profile.badges,
          interests: profile.interests,
          favorite_genres: profile.favorite_genres,
          currently_into: profile.currently_into,
        });
      }
      setSocials(links);
    } catch (err) {
      showToast(
        'error',
        'Không thể tải hồ sơ website',
        err instanceof Error ? err.message : 'Kiểm tra đã chạy migration 004 chưa.'
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const { publicUrl, storagePath } = await uploadSiteAssetAdmin(
        file,
        'owner-avatar',
        form.avatar_storage_path
      );
      const next = { ...form, avatar_url: publicUrl, avatar_storage_path: storagePath };
      setForm(next);
      await upsertSiteProfileAdmin(next);
      showToast('success', 'Đã tải và lưu ảnh đại diện mới (WebP)');
    } catch (err) {
      showToast('error', 'Tải ảnh đại diện thất bại', err instanceof Error ? err.message : undefined);
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    try {
      if (form.avatar_storage_path) {
        await deleteSiteAssetAdmin(form.avatar_storage_path);
      }
      const next = { ...form, avatar_url: null, avatar_storage_path: null };
      setForm(next);
      await upsertSiteProfileAdmin(next);
      showToast('info', 'Đã xóa ảnh đại diện khỏi Supabase Storage');
    } catch (err) {
      showToast('error', 'Không thể xóa ảnh đại diện', err instanceof Error ? err.message : undefined);
    }
  };

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const { publicUrl, storagePath } = await uploadSiteAssetAdmin(
        file,
        'owner-cover',
        form.cover_storage_path
      );
      const next = { ...form, cover_url: publicUrl, cover_storage_path: storagePath };
      setForm(next);
      await upsertSiteProfileAdmin(next);
      showToast('success', 'Đã cập nhật ảnh bìa trang chủ (WebP)');
    } catch (err) {
      showToast('error', 'Tải ảnh bìa thất bại', err instanceof Error ? err.message : undefined);
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleRemoveCover = async () => {
    try {
      if (form.cover_storage_path) {
        await deleteSiteAssetAdmin(form.cover_storage_path);
      }
      const next = { ...form, cover_url: null, cover_storage_path: null };
      setForm(next);
      await upsertSiteProfileAdmin(next);
      showToast('info', 'Đã gỡ ảnh bìa tùy chỉnh');
    } catch (err) {
      showToast('error', 'Không thể gỡ ảnh bìa', err instanceof Error ? err.message : undefined);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await upsertSiteProfileAdmin(form);
      showToast('success', 'Đã lưu hồ sơ cá nhân lên trang chủ');
    } catch (err) {
      showToast('error', 'Lưu hồ sơ thất bại', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const addStringItem = (
    field: 'badges' | 'interests' | 'favorite_genres',
    value: string,
    clearFn: (v: string) => void
  ) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (form[field].includes(trimmed)) {
      clearFn('');
      return;
    }
    setForm((prev) => ({ ...prev, [field]: [...prev[field], trimmed] }));
    clearFn('');
  };

  const removeStringItem = (field: 'badges' | 'interests' | 'favorite_genres', idx: number) => {
    setForm((prev) => ({ ...prev, [field]: prev[field].filter((_, i) => i !== idx) }));
  };

  const addCurrentlyInto = () => {
    if (!intoDraft.title.trim()) return;
    setForm((prev) => ({
      ...prev,
      currently_into: [
        ...prev.currently_into,
        {
          category: intoDraft.category.trim(),
          title: intoDraft.title.trim(),
          note: intoDraft.note.trim(),
        },
      ],
    }));
    setIntoDraft({ category: '', title: '', note: '' });
  };

  const handleSaveSocial = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSocial(true);
    try {
      const nextOrder = editingSocialId
        ? socialForm.sort_order
        : socials.length > 0
          ? Math.max(...socials.map((s) => s.sort_order)) + 1
          : 1;
      await saveSocialLinkAdmin(
        { ...socialForm, sort_order: nextOrder },
        editingSocialId ?? undefined
      );
      showToast('success', editingSocialId ? 'Đã cập nhật liên kết' : 'Đã thêm liên kết mạng xã hội');
      setEditingSocialId(null);
      setSocialForm(EMPTY_SOCIAL);
      const updated = await fetchAllSocialLinksAdmin();
      setSocials(updated);
    } catch (err) {
      showToast('error', 'Lưu liên kết thất bại', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingSocial(false);
    }
  };

  const handleMoveSocial = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= socials.length) return;
    const next = [...socials];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    const reordered = next.map((s, i) => ({ ...s, sort_order: i + 1 }));
    setSocials(reordered);
    try {
      await reorderSocialLinksAdmin(reordered.map((s) => ({ id: s.id, sort_order: s.sort_order })));
      showToast('success', 'Đã cập nhật thứ tự liên kết');
    } catch (err) {
      showToast('error', 'Sắp xếp thất bại', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDeleteSocialConfirm = async () => {
    if (!deleteSocialTarget) return;
    setDeletingSocial(true);
    try {
      await deleteSocialLinkAdmin(deleteSocialTarget.id);
      setSocials((prev) => prev.filter((s) => s.id !== deleteSocialTarget.id));
      setDeleteSocialTarget(null);
      showToast('success', 'Đã xóa liên kết mạng xã hội');
    } catch (err) {
      showToast('error', 'Xóa liên kết thất bại', err instanceof Error ? err.message : undefined);
    } finally {
      setDeletingSocial(false);
    }
  };

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-[#1C1621]" />;
  }

  return (
    <div className="space-y-8">
      {/* PART A: SITE PROFILE FORM */}
      <form
        onSubmit={(e) => void handleSaveProfile(e)}
        className="space-y-6 rounded-2xl border border-[#F1E8EF]/10 bg-[#1C1621] p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1E8EF]/8 pb-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#F1E8EF]">
              Hồ Sơ Cá Nhân Trên Trang Chủ
            </h2>
            <p className="mt-1 text-xs text-[#A99AAE]">
              Thông tin công khai hiển thị trong khu vực Profile Hero và About Me. Ảnh được nén WebP
              và lưu trực tiếp trên Supabase Storage (không dùng Base64).
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#C58BA8] px-5 py-2.5 text-xs font-medium text-[#100D13] hover:bg-[#D59EB9] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Đang lưu...' : 'Lưu hồ sơ'}
          </button>
        </div>

        {/* Avatar & Cover Uploads */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-[#F1E8EF]/8 bg-[#151019] p-4">
            <p className="text-xs font-medium text-[#F1E8EF]">Ảnh đại diện cá nhân (Avatar)</p>
            <div className="mt-3 flex items-center gap-4">
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[#C58BA8]/30 bg-[#1C1621]">
                {isSafeImageUrl(form.avatar_url) ? (
                  <img
                    src={form.avatar_url!}
                    alt="Avatar xem trước"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-[#A99AAE]">
                    Chưa có ảnh
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#C58BA8]/35 bg-[#241B2B] px-3.5 py-2 text-xs font-medium text-[#F1E8EF] hover:bg-[#684568]">
                  <ImagePlus className="h-3.5 w-3.5 text-[#C58BA8]" />
                  <span>{uploadingAvatar ? 'Đang tải...' : 'Tải / Đổi Avatar'}</span>
                  <input
                    type="file"
                    accept="image/webp,image/jpeg,image/png"
                    disabled={uploadingAvatar}
                    onChange={(e) => void handleAvatarUpload(e)}
                    className="sr-only"
                  />
                </label>
                {form.avatar_url && (
                  <button
                    type="button"
                    onClick={() => void handleRemoveAvatar()}
                    className="block text-xs text-[#E07A8E] hover:underline"
                  >
                    Xóa ảnh đại diện
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#F1E8EF]/8 bg-[#151019] p-4">
            <p className="text-xs font-medium text-[#F1E8EF]">Ảnh nền Hero tùy chọn (Cover)</p>
            <div className="mt-3 flex items-center gap-4">
              <div className="h-24 w-40 shrink-0 overflow-hidden rounded-xl border border-[#F1E8EF]/12 bg-[#1C1621]">
                {isSafeImageUrl(form.cover_url) ? (
                  <img
                    src={form.cover_url!}
                    alt="Ảnh cover xem trước"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-[#A99AAE]">
                    Mặc định
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#C58BA8]/35 bg-[#241B2B] px-3.5 py-2 text-xs font-medium text-[#F1E8EF] hover:bg-[#684568]">
                  <ImagePlus className="h-3.5 w-3.5 text-[#C58BA8]" />
                  <span>{uploadingCover ? 'Đang tải...' : 'Tải ảnh nền'}</span>
                  <input
                    type="file"
                    accept="image/webp,image/jpeg,image/png"
                    disabled={uploadingCover}
                    onChange={(e) => void handleCoverUpload(e)}
                    className="sr-only"
                  />
                </label>
                {form.cover_url && (
                  <button
                    type="button"
                    onClick={() => void handleRemoveCover()}
                    className="block text-xs text-[#E07A8E] hover:underline"
                  >
                    Gỡ ảnh nền tùy chỉnh
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Basic Identity Fields */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs text-[#A99AAE]">Tên hiển thị (Display name)</label>
            <input
              type="text"
              value={form.display_name}
              onChange={(e) => setForm((p) => ({ ...p, display_name: e.target.value }))}
              placeholder="Tên tác giả / chủ thư viện"
              className="mt-1 h-10 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A99AAE]">Nickname</label>
            <input
              type="text"
              value={form.nickname}
              onChange={(e) => setForm((p) => ({ ...p, nickname: e.target.value }))}
              placeholder="ví dụ: midnight_writer"
              className="mt-1 h-10 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A99AAE]">Trạng thái hiện tại</label>
            <input
              type="text"
              maxLength={160}
              value={form.current_status}
              onChange={(e) => setForm((p) => ({ ...p, current_status: e.target.value }))}
              placeholder="Ví dụ: Đang viết chương mới dưới ánh nến..."
              className="mt-1 h-10 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs text-[#A99AAE]">Tiêu đề chào mừng (Hero Heading)</label>
            <input
              type="text"
              value={form.hero_heading}
              onChange={(e) => setForm((p) => ({ ...p, hero_heading: e.target.value }))}
              placeholder="Welcome to my little world."
              className="mt-1 h-10 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A99AAE]">Tagline (1 dòng ngắn trên thẻ Profile)</label>
            <input
              type="text"
              maxLength={240}
              value={form.tagline}
              onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
              placeholder="Dòng mô tả ngắn dưới tên..."
              className="mt-1 h-10 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#A99AAE]">Câu quote yêu thích</label>
          <input
            type="text"
            maxLength={400}
            value={form.favorite_quote}
            onChange={(e) => setForm((p) => ({ ...p, favorite_quote: e.target.value }))}
            placeholder="Trích dẫn văn chương yêu thích hiển thị trên thẻ Profile..."
            className="mt-1 h-10 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs text-[#A99AAE]">Giới thiệu ngắn (dưới Hero Heading)</label>
            <textarea
              rows={3}
              value={form.short_bio}
              onChange={(e) => setForm((p) => ({ ...p, short_bio: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] p-3 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A99AAE]">Giới thiệu chi tiết (A little about me)</label>
            <textarea
              rows={3}
              value={form.about_me}
              onChange={(e) => setForm((p) => ({ ...p, about_me: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] p-3 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A99AAE]">
              Nội dung trên website (What you&apos;ll find here)
            </label>
            <textarea
              rows={3}
              value={form.what_you_find}
              onChange={(e) => setForm((p) => ({ ...p, what_you_find: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] p-3 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A99AAE]">Đoạn mở đầu mục My Little World</label>
            <textarea
              rows={3}
              value={form.little_world_intro}
              onChange={(e) => setForm((p) => ({ ...p, little_world_intro: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] p-3 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
            />
          </div>
        </div>

        {/* Dynamic Tag Lists: Badges, Interests, Favorite Genres */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {/* Badges */}
          <div className="rounded-xl border border-[#F1E8EF]/8 bg-[#151019] p-4">
            <label className="block text-xs font-medium text-[#F1E8EF]">
              Badge cá nhân (VD: OWNER, WRITER, 18+)
            </label>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={badgeInput}
                onChange={(e) => setBadgeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addStringItem('badges', badgeInput, setBadgeInput);
                  }
                }}
                placeholder="Nhập badge..."
                className="h-9 flex-1 rounded-lg border border-[#F1E8EF]/12 bg-[#1C1621] px-2.5 text-xs text-[#F1E8EF]"
              />
              <button
                type="button"
                onClick={() => addStringItem('badges', badgeInput, setBadgeInput)}
                className="rounded-lg bg-[#241B2B] px-3 text-xs text-[#C58BA8] hover:bg-[#684568] hover:text-[#F1E8EF]"
              >
                Thêm
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {form.badges.map((b, i) => (
                <span
                  key={`${b}-${i}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#C58BA8]/30 bg-[#1C1621] px-2 py-1 text-xs text-[#F1E8EF]"
                >
                  {b}
                  <button
                    type="button"
                    onClick={() => removeStringItem('badges', i)}
                    aria-label={`Xóa ${b}`}
                    className="text-[#A99AAE] hover:text-[#E07A8E]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Interests */}
          <div className="rounded-xl border border-[#F1E8EF]/8 bg-[#151019] p-4">
            <label className="block text-xs font-medium text-[#F1E8EF]">
              Sở thích / Gu cá nhân (Things I love)
            </label>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={interestInput}
                onChange={(e) => setInterestInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addStringItem('interests', interestInput, setInterestInput);
                  }
                }}
                placeholder="VD: Dark Coquette, Trà đen..."
                className="h-9 flex-1 rounded-lg border border-[#F1E8EF]/12 bg-[#1C1621] px-2.5 text-xs text-[#F1E8EF]"
              />
              <button
                type="button"
                onClick={() => addStringItem('interests', interestInput, setInterestInput)}
                className="rounded-lg bg-[#241B2B] px-3 text-xs text-[#C58BA8] hover:bg-[#684568] hover:text-[#F1E8EF]"
              >
                Thêm
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {form.interests.map((item, i) => (
                <span
                  key={`${item}-${i}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#F1E8EF]/12 bg-[#1C1621] px-2 py-1 text-xs text-[#F1E8EF]"
                >
                  {item}
                  <button
                    type="button"
                    onClick={() => removeStringItem('interests', i)}
                    aria-label={`Xóa ${item}`}
                    className="text-[#A99AAE] hover:text-[#E07A8E]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Favorite Genres */}
          <div className="rounded-xl border border-[#F1E8EF]/8 bg-[#151019] p-4">
            <label className="block text-xs font-medium text-[#F1E8EF]">
              Thể loại truyện yêu thích
            </label>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={genreInput}
                onChange={(e) => setGenreInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addStringItem('favorite_genres', genreInput, setGenreInput);
                  }
                }}
                placeholder="VD: Dark Romance, Gothic..."
                className="h-9 flex-1 rounded-lg border border-[#F1E8EF]/12 bg-[#1C1621] px-2.5 text-xs text-[#F1E8EF]"
              />
              <button
                type="button"
                onClick={() => addStringItem('favorite_genres', genreInput, setGenreInput)}
                className="rounded-lg bg-[#241B2B] px-3 text-xs text-[#C58BA8] hover:bg-[#684568] hover:text-[#F1E8EF]"
              >
                Thêm
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {form.favorite_genres.map((g, i) => (
                <span
                  key={`${g}-${i}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#F1E8EF]/12 bg-[#1C1621] px-2 py-1 text-xs text-[#F1E8EF]"
                >
                  {g}
                  <button
                    type="button"
                    onClick={() => removeStringItem('favorite_genres', i)}
                    aria-label={`Xóa ${g}`}
                    className="text-[#A99AAE] hover:text-[#E07A8E]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Currently Into Items */}
        <div className="rounded-xl border border-[#F1E8EF]/8 bg-[#151019] p-4">
          <p className="text-xs font-medium text-[#F1E8EF]">
            Mục &ldquo;Currently Into&rdquo; (sở thích, sách, nhạc đang mê)
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
            <input
              type="text"
              value={intoDraft.category}
              onChange={(e) => setIntoDraft((p) => ({ ...p, category: e.target.value }))}
              placeholder="Nhóm (VD: Âm nhạc, Sách)"
              className="h-9 rounded-lg border border-[#F1E8EF]/12 bg-[#1C1621] px-3 text-xs text-[#F1E8EF] sm:col-span-3"
            />
            <input
              type="text"
              value={intoDraft.title}
              onChange={(e) => setIntoDraft((p) => ({ ...p, title: e.target.value }))}
              placeholder="Tên mục đang yêu thích"
              className="h-9 rounded-lg border border-[#F1E8EF]/12 bg-[#1C1621] px-3 text-xs text-[#F1E8EF] sm:col-span-4"
            />
            <input
              type="text"
              value={intoDraft.note}
              onChange={(e) => setIntoDraft((p) => ({ ...p, note: e.target.value }))}
              placeholder="Ghi chú ngắn (tùy chọn)"
              className="h-9 rounded-lg border border-[#F1E8EF]/12 bg-[#1C1621] px-3 text-xs text-[#F1E8EF] sm:col-span-4"
            />
            <button
              type="button"
              onClick={addCurrentlyInto}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-[#241B2B] px-3 text-xs font-medium text-[#C58BA8] hover:bg-[#684568] hover:text-[#F1E8EF] sm:col-span-1"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {form.currently_into.length > 0 && (
            <div className="mt-4 divide-y divide-[#F1E8EF]/8">
              {form.currently_into.map((item, idx) => (
                <div key={`${item.title}-${idx}`} className="flex items-center justify-between py-2.5">
                  <div className="text-xs">
                    <span className="text-[#C58BA8]">{item.category || 'Ghi chú'}</span>
                    <span className="mx-2 text-[#684568]">·</span>
                    <span className="font-medium text-[#F1E8EF]">{item.title}</span>
                    {item.note && <span className="ml-2 text-[#A99AAE]">— {item.note}</span>}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        currently_into: prev.currently_into.filter((_, i) => i !== idx),
                      }))
                    }
                    className="rounded p-1 text-[#A99AAE] hover:text-[#E07A8E]"
                    aria-label="Xóa mục"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </form>

      {/* PART B: SOCIAL LINKS MANAGER */}
      <section className="rounded-2xl border border-[#F1E8EF]/10 bg-[#1C1621] p-6">
        <div className="border-b border-[#F1E8EF]/8 pb-4">
          <h2 className="font-serif text-2xl font-medium text-[#F1E8EF]">
            Quản Lý Liên Kết Mạng Xã Hội ({socials.length})
          </h2>
          <p className="mt-1 text-xs text-[#A99AAE]">
            Thêm Facebook / Fanpage, Discord hoặc các kênh cá nhân khác. Liên kết ngoài luôn mở
            trong tab mới và được kiểm tra URL hợp lệ.
          </p>
        </div>

        <form onSubmit={(e) => void handleSaveSocial(e)} className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <select
            value={socialForm.platform}
            onChange={(e) => setSocialForm((p) => ({ ...p, platform: e.target.value }))}
            className="h-10 rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-xs text-[#F1E8EF] sm:col-span-3"
          >
            {PLATFORM_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <input
            type="text"
            required
            maxLength={80}
            value={socialForm.label}
            onChange={(e) => setSocialForm((p) => ({ ...p, label: e.target.value }))}
            placeholder="Tên hiển thị (VD: Fanpage Midnight)"
            className="h-10 rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-xs text-[#F1E8EF] sm:col-span-3"
          />

          <input
            type="url"
            required
            value={socialForm.url}
            onChange={(e) => setSocialForm((p) => ({ ...p, url: e.target.value }))}
            placeholder="https://facebook.com/..."
            className="h-10 rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-xs text-[#F1E8EF] sm:col-span-6"
          />

          <input
            type="text"
            maxLength={160}
            value={socialForm.description}
            onChange={(e) => setSocialForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Mô tả ngắn hiển thị dưới tên nền tảng (tùy chọn)"
            className="h-10 rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-xs text-[#F1E8EF] sm:col-span-8"
          />

          <div className="flex items-center justify-end gap-2 sm:col-span-4">
            {editingSocialId && (
              <button
                type="button"
                onClick={() => {
                  setEditingSocialId(null);
                  setSocialForm(EMPTY_SOCIAL);
                }}
                className="h-10 rounded-lg border border-[#F1E8EF]/15 px-3 text-xs text-[#A99AAE]"
              >
                Hủy
              </button>
            )}
            <button
              type="submit"
              disabled={savingSocial}
              className="h-10 rounded-lg bg-[#C58BA8] px-4 text-xs font-medium text-[#100D13] hover:bg-[#D59EB9] disabled:opacity-50"
            >
              {savingSocial ? 'Đang lưu...' : editingSocialId ? 'Cập nhật liên kết' : 'Thêm liên kết'}
            </button>
          </div>
        </form>

        <div className="mt-6 divide-y divide-[#F1E8EF]/8 rounded-xl border border-[#F1E8EF]/8 bg-[#151019]">
          {socials.length === 0 ? (
            <p className="p-8 text-center text-xs text-[#A99AAE]">
              Chưa có liên kết mạng xã hội nào.
            </p>
          ) : (
            socials.map((item, idx) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#C58BA8]/25 bg-[#1C1621] text-[#C58BA8]">
                    <SocialPlatformIcon platform={item.platform} className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#F1E8EF]">{item.label}</p>
                    <p className="truncate text-xs text-[#A99AAE]">
                      {item.description ? `${item.description} · ` : ''}
                      {item.url}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Mở liên kết"
                    className="rounded p-1.5 text-[#A99AAE] hover:bg-[#1C1621] hover:text-[#C58BA8]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void handleMoveSocial(idx, -1)}
                    aria-label="Lên trên"
                    className="rounded p-1.5 text-[#A99AAE] hover:bg-[#1C1621] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === socials.length - 1}
                    onClick={() => void handleMoveSocial(idx, 1)}
                    aria-label="Xuống dưới"
                    className="rounded p-1.5 text-[#A99AAE] hover:bg-[#1C1621] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSocialId(item.id);
                      setSocialForm({
                        platform: item.platform,
                        label: item.label,
                        description: item.description,
                        url: item.url,
                        sort_order: item.sort_order,
                        is_active: item.is_active,
                      });
                    }}
                    aria-label="Sửa liên kết"
                    className="rounded p-1.5 text-[#A99AAE] hover:bg-[#1C1621] hover:text-[#F1E8EF]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteSocialTarget(item)}
                    aria-label="Xóa liên kết"
                    className="rounded p-1.5 text-[#A99AAE] hover:bg-[#1C1621] hover:text-[#E07A8E]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <ConfirmModal
        open={Boolean(deleteSocialTarget)}
        title="Xóa liên kết mạng xã hội?"
        description={`Liên kết "${deleteSocialTarget?.label ?? ''}" sẽ bị gỡ khỏi trang chủ.`}
        confirmLabel="Xóa liên kết"
        isLoading={deletingSocial}
        onConfirm={() => void handleDeleteSocialConfirm()}
        onCancel={() => setDeleteSocialTarget(null)}
      />
    </div>
  );
}
