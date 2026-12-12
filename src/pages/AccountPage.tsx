import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Bell, BookMarked, Camera, Clock, LogOut, Shield } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { supabase } from '../lib/supabase';
import {
  fetchUserNotifications,
  markNotificationRead,
  updateUserProfile,
  uploadUserAvatar,
} from '../services/libraryService';
import type { NotificationItem } from '../types/database';
import { formatRelativeTime } from '../lib/utils';

export function AccountPage() {
  const { user, profile, isOwner, isLoading, signOut, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name);
      setUsername(profile.username ?? '');
      setBio(profile.bio ?? '');
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    fetchUserNotifications(user.id).then(setNotifications).catch(() => {});
  }, [user]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <div className="h-64 animate-pulse rounded-2xl bg-[#1C1621]" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      showToast('error', 'Tên hiển thị không được để trống.');
      return;
    }
    setSavingProfile(true);
    try {
      await updateUserProfile(user.id, {
        display_name: displayName,
        username: username || null,
        bio,
      });
      await refreshProfile();
      showToast('success', 'Đã cập nhật hồ sơ cá nhân');
    } catch (err) {
      showToast('error', 'Không thể lưu hồ sơ', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const publicUrl = await uploadUserAvatar(user.id, file);
      await updateUserProfile(user.id, {
        display_name: displayName || profile?.display_name || 'Độc giả Midnight',
        username: username || null,
        bio,
        avatar_url: publicUrl,
      });
      await refreshProfile();
      showToast('success', 'Đã cập nhật ảnh đại diện (tối ưu WebP)');
    } catch (err) {
      showToast('error', 'Tải ảnh đại diện thất bại', err instanceof Error ? err.message : undefined);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleUpdatePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || newPassword.length < 6) {
      showToast('error', 'Mật khẩu mới cần ít nhất 6 ký tự.');
      return;
    }
    setUpdatingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw new Error(error.message);
      setNewPassword('');
      showToast('success', 'Đã đổi mật khẩu thành công');
    } catch (err) {
      showToast('error', 'Đổi mật khẩu thất bại', err instanceof Error ? err.message : undefined);
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    showToast('info', 'Đã đăng xuất khỏi tài khoản');
    navigate('/');
  };

  const handleReadNotif = async (notif: NotificationItem) => {
    if (!notif.is_read) {
      await markNotificationRead(notif.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
      );
    }
    if (notif.link) navigate(notif.link);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#F1E8EF]/8 pb-7 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs tracking-[0.2em] text-[#C58BA8]">
            {isOwner ? 'Tài khoản Chủ sở hữu' : 'Tài khoản Độc giả'}
          </p>
          <h1 className="mt-2 font-serif text-4xl font-medium text-[#F1E8EF]">
            Hồ Sơ &amp; Cài Đặt
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {isOwner && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C58BA8] px-4 py-2 text-xs font-medium text-[#100D13] hover:bg-[#D59EB9]"
            >
              <Shield className="h-3.5 w-3.5" />
              Bảng quản trị
            </Link>
          )}
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#F1E8EF]/15 px-4 py-2 text-xs font-medium text-[#F1E8EF] hover:bg-[#1C1621]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Đăng xuất
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Profile Form */}
        <div className="space-y-8 lg:col-span-7">
          <section className="rounded-2xl border border-[#F1E8EF]/10 bg-[#1C1621] p-6">
            <h2 className="font-serif text-2xl font-medium text-[#F1E8EF]">Thông tin cá nhân</h2>

            {/* Avatar Upload */}
            <div className="mt-5 flex items-center gap-5">
              <div className="relative h-20 w-20 overflow-hidden rounded-full border border-[#C58BA8]/35 bg-[#241B2B]">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.display_name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center font-serif text-2xl text-[#C58BA8]">
                    {(profile?.display_name?.[0] ?? 'M').toUpperCase()}
                  </div>
                )}
              </div>
              <div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#C58BA8]/35 bg-[#241B2B] px-3.5 py-2 text-xs font-medium text-[#F1E8EF] transition-colors hover:bg-[#684568]/60">
                  <Camera className="h-3.5 w-3.5 text-[#C58BA8]" />
                  <span>{uploadingAvatar ? 'Đang tải lên...' : 'Đổi ảnh đại diện'}</span>
                  <input
                    type="file"
                    accept="image/webp,image/jpeg,image/png"
                    disabled={uploadingAvatar}
                    onChange={(e) => void handleAvatarChange(e)}
                    className="sr-only"
                  />
                </label>
                <p className="mt-1.5 text-xs text-[#A99AAE]">
                  Tự động nén WebP, lưu trong Supabase Storage (tối đa 2MB).
                </p>
              </div>
            </div>

            <form onSubmit={(e) => void handleSaveProfile(e)} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#A99AAE]">Email đăng nhập</label>
                <input
                  type="email"
                  disabled
                  value={user.email ?? ''}
                  className="mt-1.5 h-11 w-full rounded-lg border border-[#F1E8EF]/8 bg-[#151019] px-3.5 text-sm text-[#A99AAE]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="acc-display" className="block text-xs font-medium text-[#A99AAE]">
                    Tên hiển thị
                  </label>
                  <input
                    id="acc-display"
                    type="text"
                    required
                    maxLength={80}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3.5 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="acc-username" className="block text-xs font-medium text-[#A99AAE]">
                    Username (tùy chọn)
                  </label>
                  <input
                    id="acc-username"
                    type="text"
                    maxLength={32}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="minhnguyet"
                    className="mt-1.5 h-11 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3.5 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="acc-bio" className="block text-xs font-medium text-[#A99AAE]">
                  Giới thiệu ngắn (Bio)
                </label>
                <textarea
                  id="acc-bio"
                  rows={3}
                  maxLength={500}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Vài dòng về sở thích đọc truyện của bạn..."
                  className="mt-1.5 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] p-3.5 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-lg bg-[#C58BA8] px-5 py-2.5 text-sm font-medium text-[#100D13] hover:bg-[#D59EB9] disabled:opacity-50"
              >
                {savingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </form>
          </section>

          {/* Security / Password Change */}
          <section className="rounded-2xl border border-[#F1E8EF]/10 bg-[#1C1621] p-6">
            <h2 className="font-serif text-2xl font-medium text-[#F1E8EF]">Đổi mật khẩu</h2>
            <form onSubmit={(e) => void handleUpdatePassword(e)} className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input
                type="password"
                minLength={6}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
                className="h-11 flex-1 rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3.5 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
              />
              <button
                type="submit"
                disabled={updatingPassword}
                className="h-11 rounded-lg border border-[#C58BA8]/40 bg-[#241B2B] px-5 text-sm font-medium text-[#F1E8EF] hover:bg-[#684568]"
              >
                {updatingPassword ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
              </button>
            </form>
          </section>
        </div>

        {/* Right Column: Quick Links & Notifications */}
        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-2xl border border-[#F1E8EF]/10 bg-[#151019] p-6">
            <h2 className="font-serif text-2xl font-medium text-[#F1E8EF]">Quản lý nhanh</h2>
            <div className="mt-4 space-y-2.5">
              <Link
                to="/library"
                className="flex items-center gap-3 rounded-xl border border-[#F1E8EF]/8 bg-[#1C1621] px-4 py-3 text-sm text-[#F1E8EF] transition-colors hover:border-[#C58BA8]/35"
              >
                <BookMarked className="h-4 w-4 text-[#C58BA8]" />
                <span>Mở tủ sách cá nhân</span>
              </Link>
              <Link
                to="/history"
                className="flex items-center gap-3 rounded-xl border border-[#F1E8EF]/8 bg-[#1C1621] px-4 py-3 text-sm text-[#F1E8EF] transition-colors hover:border-[#C58BA8]/35"
              >
                <Clock className="h-4 w-4 text-[#C58BA8]" />
                <span>Xem lịch sử đọc gần đây</span>
              </Link>
            </div>
          </section>

          <section className="rounded-2xl border border-[#F1E8EF]/10 bg-[#151019] p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-medium text-[#F1E8EF]">Thông báo</h2>
              <Bell className="h-4 w-4 text-[#A99AAE]" aria-hidden="true" />
            </div>
            {notifications.length === 0 ? (
              <p className="mt-4 text-xs text-[#A99AAE]">Hiện chưa có thông báo mới.</p>
            ) : (
              <div className="mt-4 divide-y divide-[#F1E8EF]/8">
                {notifications.map((notif) => (
                  <button
                    key={notif.id}
                    type="button"
                    onClick={() => void handleReadNotif(notif)}
                    className={`w-full py-3 text-left transition-opacity ${
                      notif.is_read ? 'opacity-65' : ''
                    }`}
                  >
                    <p className="text-sm font-medium text-[#F1E8EF]">{notif.title}</p>
                    {notif.body && <p className="mt-0.5 text-xs text-[#A99AAE]">{notif.body}</p>}
                    <p className="mt-1 text-[11px] text-[#A99AAE]/80">
                      {formatRelativeTime(notif.created_at)}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
