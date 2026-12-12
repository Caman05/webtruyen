import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Disc3,
  Edit3,
  ImagePlus,
  Music2,
  Pause,
  Play,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  deleteMusicTrackAdmin,
  fetchAllMusicTracksAdmin,
  reorderMusicTracksAdmin,
  saveMusicTrackAdmin,
  uploadAudioFileAdmin,
  uploadSiteAssetAdmin,
  type MusicTrackInput,
} from '../../services/personalSiteService';
import type { MusicTrack } from '../../types/database';
import { useToast } from '../../contexts/ToastContext';
import { useMusicPlayer } from '../../contexts/MusicPlayerContext';
import { ConfirmModal } from '../ConfirmModal';
import { formatAudioTime, isSafeImageUrl, validateDirectAudioUrl } from '../../lib/utils';

const EMPTY_TRACK: MusicTrackInput = {
  title: '',
  artist: '',
  audio_url: '',
  storage_path: null,
  cover_url: null,
  cover_storage_path: null,
  duration_seconds: null,
  sort_order: 1,
  is_active: true,
};

function readAudioFileDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(audio.duration) ? Math.round(audio.duration) : null);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    audio.src = url;
  });
}

export function AdminMusicManager() {
  const { showToast } = useToast();
  const { currentTrack, isPlaying, playTrackById, refreshTracks } = useMusicPlayer();

  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<MusicTrackInput>(EMPTY_TRACK);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<MusicTrack | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadTracks = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchAllMusicTracksAdmin();
      setTracks(list);
    } catch (err) {
      showToast(
        'error',
        'Không thể tải danh sách âm nhạc',
        err instanceof Error ? err.message : 'Kiểm tra đã chạy migration 004 chưa.'
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadTracks();
  }, [loadTracks]);

  const handleAudioUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAudio(true);
    try {
      const [durationSec, uploaded] = await Promise.all([
        readAudioFileDuration(file),
        uploadAudioFileAdmin(file, form.storage_path),
      ]);
      const baseTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      setForm((prev) => ({
        ...prev,
        title: prev.title.trim() ? prev.title : baseTitle,
        audio_url: uploaded.publicUrl,
        storage_path: uploaded.storagePath,
        duration_seconds: durationSec ?? prev.duration_seconds,
      }));
      showToast('success', 'Đã tải file audio lên Supabase Storage');
    } catch (err) {
      showToast('error', 'Tải file audio thất bại', err instanceof Error ? err.message : undefined);
    } finally {
      setUploadingAudio(false);
      e.target.value = '';
    }
  };

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const uploaded = await uploadSiteAssetAdmin(file, 'track-covers', form.cover_storage_path);
      setForm((prev) => ({
        ...prev,
        cover_url: uploaded.publicUrl,
        cover_storage_path: uploaded.storagePath,
      }));
      showToast('success', 'Đã tải ảnh bìa bài hát (WebP)');
    } catch (err) {
      showToast('error', 'Tải ảnh bìa thất bại', err instanceof Error ? err.message : undefined);
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const check = validateDirectAudioUrl(form.audio_url);
    if (!check.valid) {
      showToast('error', 'URL audio không hợp lệ', check.reason);
      return;
    }

    setSaving(true);
    try {
      const nextOrder = editingId
        ? form.sort_order
        : tracks.length > 0
          ? Math.max(...tracks.map((t) => t.sort_order)) + 1
          : 1;
      await saveMusicTrackAdmin({ ...form, sort_order: nextOrder }, editingId ?? undefined);
      showToast('success', editingId ? 'Đã cập nhật bài hát' : 'Đã thêm bài hát vào Midnight Radio');
      setEditingId(null);
      setForm(EMPTY_TRACK);
      await loadTracks();
      await refreshTracks();
    } catch (err) {
      showToast('error', 'Lưu bài hát thất bại', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (track: MusicTrack) => {
    try {
      await saveMusicTrackAdmin(
        {
          title: track.title,
          artist: track.artist,
          audio_url: track.audio_url,
          storage_path: track.storage_path,
          cover_url: track.cover_url,
          cover_storage_path: track.cover_storage_path,
          duration_seconds: track.duration_seconds,
          sort_order: track.sort_order,
          is_active: !track.is_active,
        },
        track.id
      );
      showToast('success', !track.is_active ? 'Đã bật bài hát' : 'Đã tạm ẩn bài hát');
      await loadTracks();
      await refreshTracks();
    } catch (err) {
      showToast('error', 'Cập nhật thất bại', err instanceof Error ? err.message : undefined);
    }
  };

  const handleMove = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= tracks.length) return;
    const next = [...tracks];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    const reordered = next.map((t, i) => ({ ...t, sort_order: i + 1 }));
    setTracks(reordered);
    try {
      await reorderMusicTracksAdmin(reordered.map((t) => ({ id: t.id, sort_order: t.sort_order })));
      await refreshTracks();
      showToast('success', 'Đã cập nhật thứ tự phát');
    } catch (err) {
      showToast('error', 'Sắp xếp thất bại', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteMusicTrackAdmin(deleteTarget);
      if (editingId === deleteTarget.id) {
        setEditingId(null);
        setForm(EMPTY_TRACK);
      }
      setDeleteTarget(null);
      showToast('success', 'Đã xóa bài hát và tệp lưu trữ liên quan');
      await loadTracks();
      await refreshTracks();
    } catch (err) {
      showToast('error', 'Xóa bài hát thất bại', err instanceof Error ? err.message : undefined);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* ADD / EDIT TRACK FORM */}
      <form
        onSubmit={(e) => void handleSave(e)}
        className="space-y-5 rounded-2xl border border-[#F1E8EF]/10 bg-[#1C1621] p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1E8EF]/8 pb-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#F1E8EF]">
              {editingId ? 'Chỉnh Sửa Bài Hát' : 'Thêm Bài Hát Vào Midnight Radio'}
            </h2>
            <p className="mt-1 text-xs text-[#A99AAE]">
              Tải tệp MP3/M4A/OGG/WAV (≤ 15MB) lên Supabase Storage hoặc nhập URL trỏ trực tiếp tới
              file audio. Không sử dụng link trang video/chia sẻ (YouTube, Spotify...).
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_TRACK);
              }}
              className="text-xs text-[#A99AAE] hover:text-[#F1E8EF]"
            >
              Tạo bài mới
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          {/* Cover Art Column */}
          <div className="md:col-span-3">
            <div className="aspect-square overflow-hidden rounded-xl border border-[#F1E8EF]/12 bg-[#151019]">
              {isSafeImageUrl(form.cover_url) ? (
                <img
                  src={form.cover_url!}
                  alt="Ảnh bìa bài hát"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center text-[#A99AAE]">
                  <Disc3 className="h-9 w-9 text-[#C58BA8]/60" />
                  <span className="mt-2 text-xs">Ảnh bìa tùy chọn</span>
                </div>
              )}
            </div>
            <label className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#C58BA8]/35 bg-[#241B2B] px-3 py-2 text-xs font-medium text-[#F1E8EF] hover:bg-[#684568]">
              <ImagePlus className="h-3.5 w-3.5 text-[#C58BA8]" />
              <span>{uploadingCover ? 'Đang tải...' : 'Tải ảnh bìa (WebP)'}</span>
              <input
                type="file"
                accept="image/webp,image/jpeg,image/png"
                disabled={uploadingCover}
                onChange={(e) => void handleCoverUpload(e)}
                className="sr-only"
              />
            </label>
          </div>

          {/* Track Metadata & Audio Source */}
          <div className="space-y-4 md:col-span-9">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-[#A99AAE]">Tên bài hát *</label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Ví dụ: Nocturne in Velvet"
                  className="mt-1 h-10 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A99AAE]">Nghệ sĩ / Nhà soạn nhạc</label>
                <input
                  type="text"
                  maxLength={120}
                  value={form.artist}
                  onChange={(e) => setForm((p) => ({ ...p, artist: e.target.value }))}
                  placeholder="Tên nghệ sĩ"
                  className="mt-1 h-10 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
                />
              </div>
            </div>

            {/* Audio Upload OR Direct URL */}
            <div className="rounded-xl border border-[#F1E8EF]/8 bg-[#151019] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#F1E8EF]">Nguồn phát âm thanh</p>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#241B2B] px-3.5 py-1.5 text-xs font-medium text-[#C58BA8] hover:bg-[#684568] hover:text-[#F1E8EF]">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploadingAudio ? 'Đang tải file MP3...' : 'Tải file MP3 từ máy'}</span>
                  <input
                    type="file"
                    accept="audio/mpeg,audio/mp3,audio/ogg,audio/wav,audio/aac,audio/mp4,audio/webm,.mp3,.m4a,.ogg,.wav,.aac"
                    disabled={uploadingAudio}
                    onChange={(e) => void handleAudioUpload(e)}
                    className="sr-only"
                  />
                </label>
              </div>

              <div>
                <label className="block text-[11px] text-[#A99AAE]">
                  Hoặc nhập URL file audio trực tiếp (.mp3, .m4a, .ogg, .wav)
                </label>
                <input
                  type="url"
                  required
                  value={form.audio_url}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      audio_url: e.target.value,
                      storage_path: e.target.value.includes('/storage/v1/object/public/audio/')
                        ? p.storage_path
                        : null,
                    }))
                  }
                  placeholder="https://.../track.mp3"
                  className="mt-1 h-10 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#1C1621] px-3 font-mono text-xs text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
                />
              </div>
              <p className="text-[11px] text-[#A99AAE]">
                Lưu ý bản quyền: Chỉ tải lên hoặc dẫn nguồn các bản nhạc bạn có quyền sử dụng và
                chia sẻ. Nên dùng MP3 128–192kbps để tiết kiệm dung lượng Supabase Free.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#F1E8EF]">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
                  className="accent-[#C58BA8]"
                />
                <span>Hiển thị và phát trong playlist công khai</span>
              </label>

              <button
                type="submit"
                disabled={saving || uploadingAudio}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C58BA8] px-5 py-2.5 text-xs font-medium text-[#100D13] hover:bg-[#D59EB9] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                {saving ? 'Đang lưu...' : editingId ? 'Lưu bài hát' : 'Thêm vào Playlist'}
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* PLAYLIST TABLE */}
      <section className="rounded-2xl border border-[#F1E8EF]/10 bg-[#151019]">
        <div className="flex items-center justify-between border-b border-[#F1E8EF]/8 px-5 py-4">
          <h3 className="font-serif text-2xl text-[#F1E8EF]">
            Danh Sách Phát ({tracks.length} bài)
          </h3>
          <span className="text-xs text-[#A99AAE]">Sắp xếp bằng mũi tên lên / xuống</span>
        </div>

        {loading ? (
          <div className="p-6 text-xs text-[#A99AAE]">Đang tải danh sách nhạc...</div>
        ) : tracks.length === 0 ? (
          <div className="p-12 text-center">
            <Music2 className="mx-auto h-7 w-7 text-[#684568]" />
            <p className="mt-3 text-sm text-[#A99AAE]">
              Chưa có bài hát nào trong Music Library. Hãy tải file MP3 đầu tiên ở biểu mẫu trên.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#F1E8EF]/8">
            {tracks.map((track, idx) => {
              const isCurrentPlaying = currentTrack?.id === track.id && isPlaying;
              return (
                <div
                  key={track.id}
                  className={`flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center ${
                    !track.is_active ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <button
                      type="button"
                      disabled={!track.is_active}
                      onClick={() => playTrackById(track.id)}
                      aria-label={isCurrentPlaying ? 'Tạm dừng' : 'Nghe thử'}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#C58BA8]/35 bg-[#1C1621] text-[#C58BA8] hover:bg-[#C58BA8] hover:text-[#100D13] disabled:opacity-35"
                    >
                      {isCurrentPlaying ? (
                        <Pause className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5 translate-x-[1px]" />
                      )}
                    </button>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#F1E8EF]">{track.title}</p>
                      <p className="mt-0.5 truncate text-xs text-[#A99AAE] tabular-nums">
                        {track.artist || 'Chưa rõ nghệ sĩ'}
                        {track.duration_seconds ? ` · ${formatAudioTime(track.duration_seconds)}` : ''}
                        {' · '}
                        {track.storage_path ? 'Supabase Storage' : 'URL trực tiếp'}
                        {' · '}
                        <span className={track.is_active ? 'text-[#C58BA8]' : 'text-[#E07A8E]'}>
                          {track.is_active ? 'Đang bật' : 'Đã tắt'}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleToggleActive(track)}
                      className="rounded-lg border border-[#F1E8EF]/12 px-2.5 py-1.5 text-xs text-[#F1E8EF] hover:bg-[#1C1621]"
                    >
                      {track.is_active ? 'Tắt' : 'Bật'}
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => void handleMove(idx, -1)}
                      aria-label="Lên trên"
                      className="rounded p-1.5 text-[#A99AAE] hover:bg-[#1C1621] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === tracks.length - 1}
                      onClick={() => void handleMove(idx, 1)}
                      aria-label="Xuống dưới"
                      className="rounded p-1.5 text-[#A99AAE] hover:bg-[#1C1621] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(track.id);
                        setForm({
                          title: track.title,
                          artist: track.artist,
                          audio_url: track.audio_url,
                          storage_path: track.storage_path,
                          cover_url: track.cover_url,
                          cover_storage_path: track.cover_storage_path,
                          duration_seconds: track.duration_seconds,
                          sort_order: track.sort_order,
                          is_active: track.is_active,
                        });
                      }}
                      aria-label="Chỉnh sửa bài hát"
                      className="rounded p-1.5 text-[#A99AAE] hover:bg-[#1C1621] hover:text-[#F1E8EF]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(track)}
                      aria-label="Xóa bài hát"
                      className="rounded p-1.5 text-[#A99AAE] hover:bg-[#1C1621] hover:text-[#E07A8E]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Xóa bài hát này?"
        description={`Bài hát "${deleteTarget?.title ?? ''}" và tệp audio lưu trong Storage (nếu có) sẽ bị xóa vĩnh viễn.`}
        confirmLabel="Xóa bài hát"
        isLoading={deleting}
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
