import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router-dom';
import { fetchPublicMusicTracks } from '../services/personalSiteService';
import type { MusicTrack } from '../types/database';

export type RepeatMode = 'off' | 'all' | 'one';

interface MusicPlayerContextValue {
  tracks: MusicTrack[];
  loadingTracks: boolean;
  currentTrack: MusicTrack | null;
  currentIndex: number;
  isPlaying: boolean;
  isBuffering: boolean;
  audioError: string | null;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  isExpanded: boolean;
  isCollapsed: boolean;
  togglePlay: () => void;
  playTrackById: (trackId: string) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seekTo: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
  setIsExpanded: (expanded: boolean) => void;
  setIsCollapsed: (collapsed: boolean) => void;
  refreshTracks: () => Promise<void>;
}

const VOLUME_STORAGE_KEY = 'midnight_radio_volume_v1';

const MusicPlayerContext = createContext<MusicPlayerContextValue | null>(null);

function getInitialVolume(): number {
  try {
    const raw = window.localStorage.getItem(VOLUME_STORAGE_KEY);
    if (!raw) return 0.75;
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) return parsed;
  } catch {
    // Ignore storage errors
  }
  return 0.75;
}

export function MusicPlayerProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [loadingTracks, setLoadingTracks] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const [volume, setVolumeState] = useState(getInitialVolume);
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');

  const [isExpanded, setIsExpanded] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Refs for latest state inside audio event listeners without recreating the audio element
  const tracksRef = useRef<MusicTrack[]>([]);
  const currentIndexRef = useRef(0);
  const shuffleRef = useRef(false);
  const repeatModeRef = useRef<RepeatMode>('all');
  const shouldPlayOnLoadRef = useRef(false);

  tracksRef.current = tracks;
  currentIndexRef.current = currentIndex;
  shuffleRef.current = shuffle;
  repeatModeRef.current = repeatMode;

  const currentTrack = tracks[currentIndex] ?? null;

  // Automatically collapse player when entering Reading Page to protect reading experience
  useEffect(() => {
    if (location.pathname.startsWith('/read/')) {
      setIsExpanded(false);
      setIsCollapsed(true);
    }
  }, [location.pathname]);

  const refreshTracks = useCallback(async () => {
    setLoadingTracks(true);
    try {
      const list = await fetchPublicMusicTracks();
      setTracks(list);
      setCurrentIndex((prev) => (prev < list.length ? prev : 0));
    } catch {
      // Keep existing tracks on transient error
    } finally {
      setLoadingTracks(false);
    }
  }, []);

  useEffect(() => {
    void refreshTracks();
  }, [refreshTracks]);

  const startPlayback = useCallback(async (audio: HTMLAudioElement) => {
    setAudioError(null);
    try {
      await audio.play();
    } catch (err) {
      setIsPlaying(false);
      setIsBuffering(false);
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        setAudioError('Trình duyệt yêu cầu thao tác trực tiếp để phát âm thanh.');
      } else {
        setAudioError('Không thể phát tệp âm thanh này. Kiểm tra lại URL hoặc định dạng file.');
      }
    }
  }, []);

  const loadAndOptionallyPlay = useCallback(
    (nextIdx: number, autoPlayAfterUserAction: boolean) => {
      const list = tracksRef.current;
      const target = list[nextIdx];
      const audio = audioRef.current;
      if (!target || !audio) return;

      setCurrentIndex(nextIdx);
      setCurrentTime(0);
      setDuration(target.duration_seconds ?? 0);
      setAudioError(null);
      shouldPlayOnLoadRef.current = autoPlayAfterUserAction;

      if (audio.src !== target.audio_url) {
        audio.src = target.audio_url;
        audio.load();
      } else {
        audio.currentTime = 0;
      }

      if (autoPlayAfterUserAction) {
        setIsBuffering(true);
        void startPlayback(audio);
      }
    },
    [startPlayback]
  );

  // Initialize single global HTMLAudioElement instance once
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = volume;
    audioRef.current = audio;

    const onPlay = () => {
      setIsPlaying(true);
      setAudioError(null);
    };
    const onPause = () => {
      setIsPlaying(false);
    };
    const onWaiting = () => {
      setIsBuffering(true);
    };
    const onCanPlay = () => {
      setIsBuffering(false);
    };
    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
      setIsBuffering(false);
    };
    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime || 0);
    };
    const onError = () => {
      setIsPlaying(false);
      setIsBuffering(false);
      setAudioError('Lỗi tải âm thanh. File có thể bị xóa hoặc nguồn ngoài chặn phát trực tiếp.');
    };
    const onEnded = () => {
      const list = tracksRef.current;
      if (list.length === 0) {
        setIsPlaying(false);
        return;
      }

      if (repeatModeRef.current === 'one') {
        audio.currentTime = 0;
        void startPlayback(audio);
        return;
      }

      let nextIdx = currentIndexRef.current + 1;
      if (shuffleRef.current && list.length > 1) {
        let candidate = currentIndexRef.current;
        while (candidate === currentIndexRef.current) {
          candidate = Math.floor(Math.random() * list.length);
        }
        nextIdx = candidate;
      } else if (nextIdx >= list.length) {
        if (repeatModeRef.current === 'all') {
          nextIdx = 0;
        } else {
          setIsPlaying(false);
          return;
        }
      }

      loadAndOptionallyPlay(nextIdx, true);
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('error', onError);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.pause();
      audio.src = '';
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('error', onError);
      audio.removeEventListener('ended', onEnded);
      audioRef.current = null;
    };
  }, [loadAndOptionallyPlay, startPlayback]);

  // Keep volume & mute synchronized
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    const track = tracksRef.current[currentIndexRef.current];
    if (!audio || !track) return;

    if (!audio.paused) {
      audio.pause();
      return;
    }

    if (audio.src !== track.audio_url) {
      audio.src = track.audio_url;
      audio.load();
    }
    setIsBuffering(true);
    void startPlayback(audio);
  }, [startPlayback]);

  const playTrackById = useCallback(
    (trackId: string) => {
      const idx = tracksRef.current.findIndex((t) => t.id === trackId);
      if (idx < 0) return;

      const audio = audioRef.current;
      if (idx === currentIndexRef.current && audio && audio.src === tracksRef.current[idx].audio_url) {
        if (!audio.paused) {
          audio.pause();
        } else {
          void startPlayback(audio);
        }
        return;
      }
      setIsCollapsed(false);
      loadAndOptionallyPlay(idx, true);
    },
    [loadAndOptionallyPlay, startPlayback]
  );

  const nextTrack = useCallback(() => {
    const list = tracksRef.current;
    if (list.length === 0) return;
    let nextIdx = (currentIndexRef.current + 1) % list.length;
    if (shuffleRef.current && list.length > 1) {
      let candidate = currentIndexRef.current;
      while (candidate === currentIndexRef.current) {
        candidate = Math.floor(Math.random() * list.length);
      }
      nextIdx = candidate;
    }
    loadAndOptionallyPlay(nextIdx, true);
  }, [loadAndOptionallyPlay]);

  const prevTrack = useCallback(() => {
    const list = tracksRef.current;
    const audio = audioRef.current;
    if (list.length === 0) return;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    const prevIdx = (currentIndexRef.current - 1 + list.length) % list.length;
    loadAndOptionallyPlay(prevIdx, true);
  }, [loadAndOptionallyPlay]);

  const seekTo = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const clamped = Math.max(0, Math.min(seconds, Number.isFinite(audio.duration) ? audio.duration : seconds));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const setVolume = useCallback((nextVol: number) => {
    const clamped = Math.max(0, Math.min(1, nextVol));
    setVolumeState(clamped);
    if (clamped > 0) setIsMuted(false);
    try {
      window.localStorage.setItem(VOLUME_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => !prev);
  }, []);

  const cycleRepeatMode = useCallback(() => {
    setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  return (
    <MusicPlayerContext.Provider
      value={{
        tracks,
        loadingTracks,
        currentTrack,
        currentIndex,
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
        refreshTracks,
      }}
    >
      {children}
    </MusicPlayerContext.Provider>
  );
}

export function useMusicPlayer() {
  const ctx = useContext(MusicPlayerContext);
  if (!ctx) throw new Error('useMusicPlayer must be used within MusicPlayerProvider');
  return ctx;
}
