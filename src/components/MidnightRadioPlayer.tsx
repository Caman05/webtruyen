import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ChevronDown,
  Disc3,
  ListMusic,
  Loader2,
  Music2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useMusicPlayer } from '../contexts/MusicPlayerContext';
import { useAuth } from '../contexts/AuthContext';
import { formatAudioTime, isSafeImageUrl } from '../lib/utils';

export function AudioWaveform({ active }: { active: boolean }) {
  return (
    <span className="inline-flex h-3.5 items-end gap-[2px]" aria-hidden="true">
      <span
        className={`w-[2px] rounded-full bg-[#C58BA8] ${active ? 'h-3.5 audio-wave-bar' : 'h-1.5 opacity-45'}`}
        style={{ animationDelay: '0ms' }}
      />
      <span
        className={`w-[2px] rounded-full bg-[#C58BA8] ${active ? 'h-3.5 audio-wave-bar' : 'h-2.5 opacity-45'}`}
        style={{ animationDelay: '180ms' }}
      />
      <span
        className={`w-[2px] rounded-full bg-[#9876AC] ${active ? 'h-3.5 audio-wave-bar' : 'h-1 opacity-45'}`}
        style={{ animationDelay: '340ms' }}
      />
    </span>
  );
}

function TrackThumbnail({
  src,
  title,
  size = 'sm',
}: {
  src: string | null | undefined;
  title: string;
  size?: 'sm' | 'lg';
}) {
  const safe = isSafeImageUrl(src) ? src! : null;
  const dims = size === 'lg' ? 'h-14 w-14 sm:h-20 sm:w-20 rounded-xl' : 'h-9 w-9 sm:h-10 sm:w-10 rounded-lg';

  if (safe) {
    return (
      <img
        src={safe}
        alt={title}
        referrerPolicy="no-referrer"
        className={`${dims} shrink-0 border border-[#C58BA8]/25 object-cover`}
      />
    );
  }

  return (
    <div
      className={`${dims} flex shrink-0 items-center justify-center border border-[#C58BA8]/25 bg-gradient-to-br from-[#241B2B] to-[#151019] text-[#C58BA8]`}
    >
      <Disc3 className={size === 'lg' ? 'h-6 w-6 sm:h-8 sm:w-8 opacity-80' : 'h-4 w-4 opacity-80'} />
    </div>
  );
}

export function MidnightRadioPlayer() {
  const {
    tracks,
    loadingTracks,
    currentTrack,
    isPlaying,
    isBuffering,
    audioError,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeatMode,
    isExpanded,
    isCollapsed,
    togglePlay,
    playTrackById,
    nextTrack,
    prevTrack,
    seekTo,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeatMode,
    setIsExpanded,
    setIsCollapsed,
  } = useMusicPlayer();
  const { isOwner } = useAuth();

  const progressMax = duration > 0 ? duration : 100;
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  // Collapsed Floating Trigger: compact circular music-note button
  if (isCollapsed) {
    return (
      <button
        type="button"
        onClick={() => setIsCollapsed(false)}
        aria-label={
          isPlaying && currentTrack
            ? `Đang phát ${currentTrack.title} — Mở Midnight Radio`
            : 'Mở trình phát nhạc Midnight Radio'
        }
        title={
          isPlaying && currentTrack
            ? `Đang phát: ${currentTrack.title}`
            : 'Mở Midnight Radio'
        }
        className={`group fixed bottom-4 right-4 z-40 inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border bg-[#151019]/92 shadow-lg backdrop-blur-md opacity-80 transition-all duration-200 hover:opacity-100 focus-visible:opacity-100 ${
          isPlaying
            ? 'border-[#C58BA8]/80 text-[#F1E8EF] ring-2 ring-[#C58BA8]/35 shadow-[0_0_16px_rgba(197,139,168,0.4)]'
            : 'border-[#C58BA8]/35 text-[#C58BA8] hover:border-[#C58BA8]/65 hover:text-[#F1E8EF]'
        }`}
      >
        {isPlaying && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full border border-[#C58BA8]/55 motion-safe:animate-ping opacity-35"
          />
        )}
        <Music2
          className={`relative h-4 w-4 sm:h-[18px] sm:w-[18px] transition-transform duration-200 group-hover:scale-105 ${
            isPlaying ? 'text-[#C58BA8] motion-safe:animate-pulse' : ''
          }`}
          aria-hidden="true"
        />
      </button>
    );
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 pointer-events-none px-2.5 pb-2.5 sm:px-5 sm:pb-4">
      <div className="mx-auto max-w-4xl pointer-events-auto">
        {/* Expanded Music Player Drawer */}
        {isExpanded && (
          <div
            role="region"
            aria-label="Midnight Radio — Trình phát nhạc mở rộng"
            className="mb-2 flex max-h-[72vh] flex-col overflow-hidden rounded-2xl border border-[#C58BA8]/30 bg-[#151019]/95 shadow-2xl backdrop-blur-xl transition-all duration-200"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-[#F1E8EF]/8 px-4 py-2.5 sm:px-5 sm:py-3">
              <div className="flex items-center gap-2">
                <AudioWaveform active={isPlaying} />
                <span className="font-serif text-base sm:text-lg tracking-wide text-[#F1E8EF]">
                  Midnight Radio
                </span>
                <span className="text-xs text-[#A99AAE] tabular-nums">
                  · {tracks.length} bài hát
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                aria-label="Thu gọn danh sách phát"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#A99AAE] hover:bg-[#241B2B] hover:text-[#F1E8EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {loadingTracks ? (
              <div className="p-8 text-center text-xs text-[#A99AAE]">Đang tải danh sách nhạc...</div>
            ) : tracks.length === 0 ? (
              <div className="p-8 text-center">
                <Music2 className="mx-auto h-7 w-7 text-[#684568]" aria-hidden="true" />
                <p className="mt-3 font-serif text-xl text-[#F1E8EF]">
                  Danh sách Midnight Radio đang trống
                </p>
                <p className="mt-1.5 text-xs text-[#A99AAE]">
                  Chủ thư viện có thể tải file MP3 hoặc thêm URL audio trực tiếp trong Quản trị → Âm
                  nhạc.
                </p>
                {isOwner && (
                  <Link
                    to="/admin"
                    onClick={() => setIsExpanded(false)}
                    className="mt-4 inline-block rounded-lg bg-[#C58BA8] px-4 py-2 text-xs font-medium text-[#100D13]"
                  >
                    Thêm bài hát trong Admin
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 divide-y divide-[#F1E8EF]/8 overflow-y-auto md:grid-cols-12 md:divide-x md:divide-y-0">
                {/* Now Playing Column */}
                <div className="p-3.5 sm:p-5 md:col-span-5">
                  {currentTrack && (
                    <>
                      <div className="flex items-center gap-3 sm:gap-4">
                        <TrackThumbnail
                          src={currentTrack.cover_url}
                          title={currentTrack.title}
                          size="lg"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] sm:text-xs text-[#C58BA8]">
                            {isBuffering
                              ? 'Đang tải âm thanh...'
                              : isPlaying
                                ? 'Đang phát'
                                : 'Tạm dừng'}
                          </p>
                          <h3 className="mt-0.5 truncate font-serif text-lg sm:text-2xl font-medium text-[#F1E8EF]">
                            {currentTrack.title}
                          </h3>
                          <p className="truncate text-xs text-[#A99AAE]">
                            {currentTrack.artist || 'Nghệ sĩ chưa cập nhật'}
                          </p>
                        </div>
                      </div>

                      {audioError && (
                        <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#E07A8E]/30 bg-[#8F3D52]/15 p-2.5 text-xs text-[#E07A8E]">
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{audioError}</span>
                        </div>
                      )}

                      {/* Expanded Seek Bar */}
                      <div className="mt-3.5 sm:mt-5">
                        <input
                          type="range"
                          aria-label="Tua thời gian bài hát"
                          min={0}
                          max={progressMax}
                          step={0.5}
                          value={Math.min(currentTime, progressMax)}
                          onChange={(e) => seekTo(Number(e.target.value))}
                          className="h-1.5 w-full cursor-pointer accent-[#C58BA8]"
                        />
                        <div className="mt-1 flex justify-between text-[11px] text-[#A99AAE] tabular-nums">
                          <span>{formatAudioTime(currentTime)}</span>
                          <span>{formatAudioTime(duration)}</span>
                        </div>
                      </div>

                      {/* Playback Controls */}
                      <div className="mt-3 sm:mt-4 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={toggleShuffle}
                          aria-label="Phát ngẫu nhiên"
                          title="Phát ngẫu nhiên"
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                            shuffle
                              ? 'bg-[#684568]/45 text-[#C58BA8]'
                              : 'text-[#A99AAE] hover:bg-[#241B2B] hover:text-[#F1E8EF]'
                          }`}
                        >
                          <Shuffle className="h-4 w-4" />
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={prevTrack}
                            aria-label="Bài trước"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#F1E8EF] hover:bg-[#241B2B]"
                          >
                            <SkipBack className="h-4.5 w-4.5" />
                          </button>
                          <button
                            type="button"
                            onClick={togglePlay}
                            aria-label={isPlaying ? 'Tạm dừng' : 'Phát nhạc'}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#C58BA8] text-[#100D13] transition-colors hover:bg-[#D59EB9]"
                          >
                            {isBuffering ? (
                              <Loader2 className="h-5 w-5 animate-spin" />
                            ) : isPlaying ? (
                              <Pause className="h-5 w-5" />
                            ) : (
                              <Play className="h-5 w-5 translate-x-[1px]" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={nextTrack}
                            aria-label="Bài tiếp theo"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#F1E8EF] hover:bg-[#241B2B]"
                          >
                            <SkipForward className="h-4.5 w-4.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={cycleRepeatMode}
                          aria-label={`Chế độ lặp: ${repeatMode}`}
                          title={
                            repeatMode === 'one'
                              ? 'Lặp 1 bài'
                              : repeatMode === 'all'
                                ? 'Lặp toàn bộ danh sách'
                                : 'Tắt lặp'
                          }
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                            repeatMode !== 'off'
                              ? 'bg-[#684568]/45 text-[#C58BA8]'
                              : 'text-[#A99AAE] hover:bg-[#241B2B] hover:text-[#F1E8EF]'
                          }`}
                        >
                          {repeatMode === 'one' ? (
                            <Repeat1 className="h-4 w-4" />
                          ) : (
                            <Repeat className="h-4 w-4" />
                          )}
                        </button>
                      </div>

                      {/* Volume Row */}
                      <div className="mt-3.5 flex items-center gap-3 border-t border-[#F1E8EF]/8 pt-3 sm:mt-5 sm:pt-4">
                        <button
                          type="button"
                          onClick={toggleMute}
                          aria-label={isMuted ? 'Bật tiếng' : 'Tắt tiếng'}
                          className="text-[#A99AAE] hover:text-[#F1E8EF]"
                        >
                          {isMuted || volume === 0 ? (
                            <VolumeX className="h-4 w-4" />
                          ) : (
                            <Volume2 className="h-4 w-4" />
                          )}
                        </button>
                        <input
                          type="range"
                          aria-label="Âm lượng"
                          min={0}
                          max={1}
                          step={0.02}
                          value={isMuted ? 0 : volume}
                          onChange={(e) => setVolume(Number(e.target.value))}
                          className="h-1 flex-1 cursor-pointer accent-[#C58BA8]"
                        />
                        <span className="w-8 text-right text-[11px] text-[#A99AAE] tabular-nums">
                          {Math.round((isMuted ? 0 : volume) * 100)}%
                        </span>
                      </div>
                    </>
                  )}
                </div>

                {/* Playlist Column */}
                <div className="flex max-h-44 flex-col sm:max-h-64 md:col-span-7 md:max-h-72">
                  <div className="border-b border-[#F1E8EF]/8 px-4 py-2 text-xs text-[#A99AAE] sm:px-5 sm:py-2.5">
                    Danh sách phát
                  </div>
                  <div className="flex-1 divide-y divide-[#F1E8EF]/6 overflow-y-auto">
                    {tracks.map((track, idx) => {
                      const active = currentTrack?.id === track.id;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => playTrackById(track.id)}
                          className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors sm:gap-3.5 sm:px-5 sm:py-3 ${
                            active
                              ? 'bg-[#241B2B]/85 text-[#F1E8EF]'
                              : 'text-[#F1E8EF]/80 hover:bg-[#1C1621]'
                          }`}
                        >
                          <span className="w-5 shrink-0 font-mono text-xs text-[#A99AAE] tabular-nums">
                            {active && isPlaying ? (
                              <AudioWaveform active />
                            ) : (
                              String(idx + 1).padStart(2, '0')
                            )}
                          </span>
                          <TrackThumbnail src={track.cover_url} title={track.title} size="sm" />
                          <div className="min-w-0 flex-1">
                            <p
                              className={`truncate text-sm font-medium ${
                                active ? 'text-[#C58BA8]' : 'text-[#F1E8EF]'
                              }`}
                            >
                              {track.title}
                            </p>
                            <p className="truncate text-xs text-[#A99AAE]">
                              {track.artist || 'Midnight Radio'}
                            </p>
                          </div>
                          {track.duration_seconds ? (
                            <span className="shrink-0 text-xs text-[#A99AAE] tabular-nums">
                              {formatAudioTime(track.duration_seconds)}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Compact Floating Bottom Bar */}
        <div className="relative overflow-hidden rounded-2xl border border-[#C58BA8]/30 bg-[#151019]/92 shadow-2xl backdrop-blur-xl">
          {/* Hairline top seek visual indicator */}
          <div className="h-[2px] w-full bg-[#241B2B]">
            <div
              className="h-full bg-[#C58BA8] transition-[width] duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-2 px-2.5 py-2 sm:gap-3 sm:px-4 sm:py-2.5">
            {/* Left: Track Info */}
            <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:max-w-[260px] sm:gap-3">
              <TrackThumbnail
                src={currentTrack?.cover_url}
                title={currentTrack?.title ?? 'Midnight Radio'}
                size="sm"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <p className="truncate text-xs sm:text-sm font-medium text-[#F1E8EF]">
                    {currentTrack ? currentTrack.title : 'Midnight Radio'}
                  </p>
                  {isPlaying && <AudioWaveform active />}
                </div>
                <p className="truncate text-[11px] sm:text-xs text-[#A99AAE]">
                  {audioError
                    ? 'Lỗi âm thanh'
                    : currentTrack
                      ? currentTrack.artist || 'Midnight Library'
                      : 'Chưa có bài hát'}
                </p>
              </div>
            </div>

            {/* Center: Controls + Desktop Seek Slider */}
            <div className="flex items-center gap-1 sm:flex-1 sm:flex-col sm:gap-1">
              <div className="flex items-center gap-0.5 sm:gap-2">
                <button
                  type="button"
                  disabled={tracks.length === 0}
                  onClick={prevTrack}
                  aria-label="Bài trước"
                  className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg text-[#A99AAE] transition-colors hover:bg-[#241B2B] hover:text-[#F1E8EF] disabled:opacity-35"
                >
                  <SkipBack className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>

                <button
                  type="button"
                  disabled={tracks.length === 0}
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Tạm dừng' : 'Phát nhạc'}
                  className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-[#C58BA8] text-[#100D13] transition-colors hover:bg-[#D59EB9] disabled:opacity-35"
                >
                  {isBuffering ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4 translate-x-[1px]" />
                  )}
                </button>

                <button
                  type="button"
                  disabled={tracks.length === 0}
                  onClick={nextTrack}
                  aria-label="Bài tiếp theo"
                  className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg text-[#A99AAE] transition-colors hover:bg-[#241B2B] hover:text-[#F1E8EF] disabled:opacity-35"
                >
                  <SkipForward className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
              </div>

              {/* Desktop inline seek */}
              <div className="hidden w-full max-w-md items-center gap-2.5 sm:flex">
                <span className="w-9 text-right text-[11px] text-[#A99AAE] tabular-nums">
                  {formatAudioTime(currentTime)}
                </span>
                <input
                  type="range"
                  aria-label="Tiến độ bài hát"
                  disabled={tracks.length === 0}
                  min={0}
                  max={progressMax}
                  step={0.5}
                  value={Math.min(currentTime, progressMax)}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  className="h-1 flex-1 cursor-pointer accent-[#C58BA8] disabled:opacity-30"
                />
                <span className="w-9 text-[11px] text-[#A99AAE] tabular-nums">
                  {formatAudioTime(duration)}
                </span>
              </div>
            </div>

            {/* Right: Volume + Playlist + Minimize */}
            <div className="flex shrink-0 items-center gap-0.5 sm:gap-1.5">
              <div className="hidden items-center gap-2 lg:flex">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'Bật tiếng' : 'Tắt tiếng'}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#A99AAE] hover:bg-[#241B2B] hover:text-[#F1E8EF]"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
                <input
                  type="range"
                  aria-label="Điều chỉnh âm lượng"
                  min={0}
                  max={1}
                  step={0.02}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="h-1 w-20 cursor-pointer accent-[#C58BA8]"
                />
              </div>

              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                aria-label={isExpanded ? 'Đóng danh sách phát' : 'Mở danh sách phát'}
                title="Danh sách phát"
                className={`inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg transition-colors ${
                  isExpanded
                    ? 'bg-[#241B2B] text-[#C58BA8]'
                    : 'text-[#A99AAE] hover:bg-[#241B2B] hover:text-[#F1E8EF]'
                }`}
              >
                <ListMusic className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsExpanded(false);
                  setIsCollapsed(true);
                }}
                aria-label="Thu gọn trình phát nhạc"
                title="Thu gọn"
                className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg text-[#A99AAE] transition-colors hover:bg-[#241B2B] hover:text-[#F1E8EF]"
              >
                <ChevronDown className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
