import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  List,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  fetchChapterForReading,
  fetchUserBookState,
  recordChapterView,
  upsertBookmark,
  upsertReadingHistory,
} from '../services/libraryService';
import type {
  BookWithRelations,
  Chapter,
  ChapterSummary,
  ReaderSettings,
  ReadingFont,
  ReadingMode,
  ReadingTheme,
} from '../types/database';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { CommentSection } from '../components/CommentSection';
import { estimateReadMinutes } from '../lib/utils';

const SETTINGS_STORAGE_KEY = 'midnight_reader_ui_prefs_v1';

const DEFAULT_SETTINGS: ReaderSettings = {
  fontSize: 18,
  lineHeight: 1.85,
  fontFamily: 'vietnam',
  theme: 'midnight',
  readingMode: 'scroll',
};

const THEME_STYLES: Record<
  ReadingTheme,
  {
    label: string;
    pageBg: string;
    text: string;
    muted: string;
    barBg: string;
    border: string;
    panelBg: string;
    accent: string;
  }
> = {
  midnight: {
    label: 'Midnight',
    pageBg: 'bg-[#100D13]',
    text: 'text-[#EFE6ED]',
    muted: 'text-[#A99AAE]',
    barBg: 'bg-[#151019]/95',
    border: 'border-[#F1E8EF]/10',
    panelBg: 'bg-[#1C1621]',
    accent: 'text-[#C58BA8]',
  },
  dark: {
    label: 'Dark',
    pageBg: 'bg-[#141416]',
    text: 'text-[#E6E5E8]',
    muted: 'text-[#9B99A3]',
    barBg: 'bg-[#1B1B1F]/95',
    border: 'border-white/10',
    panelBg: 'bg-[#202025]',
    accent: 'text-[#D0A1BA]',
  },
  sepia: {
    label: 'Sepia',
    pageBg: 'bg-[#F4ECD8]',
    text: 'text-[#352A21]',
    muted: 'text-[#6E5C4B]',
    barBg: 'bg-[#EBE0C6]/95',
    border: 'border-[#352A21]/12',
    panelBg: 'bg-[#EFE5CD]',
    accent: 'text-[#7C475E]',
  },
  light: {
    label: 'Light',
    pageBg: 'bg-[#FAF8F5]',
    text: 'text-[#221D26]',
    muted: 'text-[#6A5F72]',
    barBg: 'bg-[#F2EFEA]/95',
    border: 'border-[#221D26]/10',
    panelBg: 'bg-white',
    accent: 'text-[#7A4460]',
  },
};

const FONT_CLASSES: Record<ReadingFont, { label: string; className: string }> = {
  vietnam: { label: 'Be Vietnam Pro', className: 'font-sans' },
  cormorant: { label: 'Cormorant Garamond', className: 'font-serif' },
  serif: { label: 'Georgia Cổ điển', className: 'font-[Georgia,Times_New_Roman,serif]' },
};

function loadReaderSettings(): ReaderSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function ReadingPage() {
  const { slug, chapterNum } = useParams<{ slug: string; chapterNum: string }>();
  const navigate = useNavigate();
  const { user, isConfigured } = useAuth();
  const { showToast } = useToast();

  const numericChapter = Math.max(1, Number(chapterNum ?? '1') || 1);

  const [book, setBook] = useState<BookWithRelations | null>(null);
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [allChapters, setAllChapters] = useState<ChapterSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [settings, setSettings] = useState<ReaderSettings>(loadReaderSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);

  const saveTimerRef = useRef<number | null>(null);
  const restoredRef = useRef(false);

  const updateSettings = (patch: Partial<ReaderSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors for UI prefs
      }
      return next;
    });
  };

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError(null);
    setPageIndex(0);
    restoredRef.current = false;

    fetchChapterForReading(slug, numericChapter)
      .then(async (res) => {
        if (!active) return;
        setBook(res.book);
        setChapter(res.chapter);
        setAllChapters(res.allChapters);

        if (res.chapter && isConfigured) {
          void recordChapterView(res.chapter.id);
        }

        if (res.book && res.chapter && user && isConfigured) {
          try {
            const state = await fetchUserBookState(user.id, res.book.id);
            if (
              active &&
              state.history &&
              state.history.chapter_id === res.chapter.id &&
              state.history.scroll_position > 120 &&
              !restoredRef.current
            ) {
              restoredRef.current = true;
              window.setTimeout(() => {
                window.scrollTo({ top: state.history!.scroll_position, behavior: 'smooth' });
              }, 160);
            }
          } catch {
            // Non-blocking history restore
          }
        } else {
          window.scrollTo({ top: 0 });
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Không thể tải nội dung chương.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, numericChapter, user, isConfigured]);

  const paragraphs = useMemo(() => {
    if (!chapter?.content) return [];
    return chapter.content
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);
  }, [chapter?.content]);

  // Group paragraphs into comfortable pages for Paginated mode
  const paginatedChunks = useMemo(() => {
    const pages: string[][] = [];
    let current: string[] = [];
    let charCount = 0;
    const targetChars = settings.fontSize >= 20 ? 1100 : 1500;

    for (const para of paragraphs) {
      if (current.length > 0 && charCount + para.length > targetChars) {
        pages.push(current);
        current = [para];
        charCount = para.length;
      } else {
        current.push(para);
        charCount += para.length;
      }
    }
    if (current.length > 0) pages.push(current);
    return pages.length > 0 ? pages : [[]];
  }, [paragraphs, settings.fontSize]);

  const currentIdx = allChapters.findIndex((c) => c.chapter_number === chapter?.chapter_number);
  const prevChapter = currentIdx > 0 ? allChapters[currentIdx - 1] : null;
  const nextChapter =
    currentIdx >= 0 && currentIdx < allChapters.length - 1 ? allChapters[currentIdx + 1] : null;

  const persistProgress = useCallback(
    (scrollY: number, pct: number) => {
      if (!user || !book || !chapter || !isConfigured) return;
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(() => {
        void upsertReadingHistory({
          userId: user.id,
          bookId: book.id,
          chapterId: chapter.id,
          chapterNumber: chapter.chapter_number,
          scrollPosition: scrollY,
          progressPercent: pct,
        });
      }, 900);
    },
    [user, book, chapter, isConfigured]
  );

  // Track scroll reading progress
  useEffect(() => {
    if (settings.readingMode === 'paginated') {
      const pct = ((pageIndex + 1) / paginatedChunks.length) * 100;
      setProgress(pct);
      persistProgress(0, pct);
      return;
    }

    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)) : 100;
      setProgress(pct);
      persistProgress(window.scrollY, pct);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [settings.readingMode, pageIndex, paginatedChunks.length, persistProgress]);

  // Keyboard shortcuts for chapter / page navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') {
        if (settings.readingMode === 'paginated' && pageIndex > 0) {
          setPageIndex((p) => p - 1);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (prevChapter && book) {
          navigate(`/read/${book.slug}/${prevChapter.chapter_number}`);
        }
      } else if (e.key === 'ArrowRight') {
        if (settings.readingMode === 'paginated' && pageIndex < paginatedChunks.length - 1) {
          setPageIndex((p) => p + 1);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (nextChapter && book) {
          navigate(`/read/${book.slug}/${nextChapter.chapter_number}`);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settings.readingMode, pageIndex, paginatedChunks.length, prevChapter, nextChapter, book, navigate]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      showToast('info', 'Trình duyệt không hỗ trợ chế độ toàn màn hình ở khung xem này.');
    }
  };

  const handleBookmarkPage = async () => {
    if (!book || !chapter) return;
    if (!user) {
      showToast('info', 'Đăng nhập để đánh dấu trang đọc.');
      return;
    }
    try {
      await upsertBookmark({
        userId: user.id,
        bookId: book.id,
        listType: 'reading',
        chapterId: chapter.id,
        scrollPosition: Math.round(window.scrollY),
        note: `Đánh dấu tại ${chapter.title}`,
      });
      showToast('success', 'Đã đánh dấu vị trí đọc hiện tại vào tủ sách');
    } catch (err) {
      showToast('error', 'Không thể đánh dấu trang', err instanceof Error ? err.message : undefined);
    }
  };

  const theme = THEME_STYLES[settings.theme];
  const font = FONT_CLASSES[settings.fontFamily];

  if (loading) {
    return (
      <div className={`min-h-screen ${theme.pageBg} px-4 py-20`}>
        <div className="mx-auto max-w-2xl space-y-5">
          <div className="h-8 w-2/3 animate-pulse rounded bg-[#1C1621]" />
          <div className="h-4 w-full animate-pulse rounded bg-[#1C1621]" />
          <div className="h-4 w-11/12 animate-pulse rounded bg-[#1C1621]" />
          <div className="h-4 w-4/5 animate-pulse rounded bg-[#1C1621]" />
        </div>
      </div>
    );
  }

  if (error || !book || !chapter) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-serif text-3xl text-[#F1E8EF]">Không tìm thấy chương truyện</h1>
        <p className="mt-2 text-sm text-[#A99AAE]">
          {error ?? 'Chương này chưa được xuất bản hoặc không tồn tại.'}
        </p>
        <Link
          to={slug ? `/book/${slug}` : '/explore'}
          className="mt-6 inline-block rounded-lg bg-[#C58BA8] px-5 py-2.5 text-sm font-medium text-[#100D13]"
        >
          Quay lại trang truyện
        </Link>
      </div>
    );
  }

  const visibleParagraphs =
    settings.readingMode === 'paginated' ? (paginatedChunks[pageIndex] ?? []) : paragraphs;

  return (
    <div className={`min-h-screen transition-colors duration-200 ${theme.pageBg} ${theme.text}`}>
      {/* Thin Top Reading Progress Bar */}
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 bg-transparent">
        <div
          className="h-full bg-[#C58BA8] transition-[width] duration-150"
          style={{ width: `${Math.round(progress)}%` }}
        />
      </div>

      {/* Minimal Sticky Reader Toolbar */}
      <header className={`sticky top-0 z-40 border-b ${theme.border} ${theme.barBg} backdrop-blur-md`}>
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to={`/book/${book.slug}`}
              aria-label="Quay lại thông tin truyện"
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-black/10 ${theme.muted}`}
            >
              <ArrowLeft className="h-4.5 w-4.5" />
            </Link>
            <div className="min-w-0">
              <p className={`truncate text-xs ${theme.muted}`}>{book.title}</p>
              <p className="truncate text-sm font-medium">{chapter.title}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => void handleBookmarkPage()}
              aria-label="Đánh dấu trang"
              title="Đánh dấu trang"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-black/10 ${theme.muted}`}
            >
              <Bookmark className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setTocOpen(true)}
              aria-label="Danh sách chương"
              title="Danh sách chương"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-black/10 ${theme.muted}`}
            >
              <List className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              aria-label="Tùy chỉnh hiển thị đọc"
              title="Cài đặt đọc"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-black/10 ${
                settingsOpen ? theme.accent : theme.muted
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
              title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
              className={`hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-black/10 ${theme.muted}`}
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Inline Reader Settings Popover */}
        {settingsOpen && (
          <div className={`border-t ${theme.border} ${theme.panelBg}`}>
            <div className="mx-auto grid max-w-4xl grid-cols-1 gap-5 px-4 py-5 sm:grid-cols-2 lg:grid-cols-4">
              {/* Theme */}
              <div>
                <p className={`mb-2 text-xs font-medium ${theme.muted}`}>Nền đọc</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['midnight', 'dark', 'sepia', 'light'] as ReadingTheme[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => updateSettings({ theme: t })}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        settings.theme === t
                          ? 'border-[#C58BA8] bg-[#C58BA8]/15'
                          : `${theme.border} opacity-75 hover:opacity-100`
                      }`}
                    >
                      {THEME_STYLES[t].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Family */}
              <div>
                <p className={`mb-2 text-xs font-medium ${theme.muted}`}>Font chữ</p>
                <div className="flex flex-col gap-1.5">
                  {(['vietnam', 'cormorant', 'serif'] as ReadingFont[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => updateSettings({ fontFamily: f })}
                      className={`rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                        settings.fontFamily === f
                          ? 'border-[#C58BA8] bg-[#C58BA8]/15 font-medium'
                          : `${theme.border} opacity-75 hover:opacity-100`
                      }`}
                    >
                      {FONT_CLASSES[f].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Size & Line Height */}
              <div className="space-y-3">
                <div>
                  <div className={`mb-1 flex justify-between text-xs ${theme.muted}`}>
                    <span>Cỡ chữ</span>
                    <span className="tabular-nums">{settings.fontSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={24}
                    step={1}
                    value={settings.fontSize}
                    onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })}
                    className="w-full accent-[#C58BA8]"
                  />
                </div>
                <div>
                  <div className={`mb-1 flex justify-between text-xs ${theme.muted}`}>
                    <span>Giãn dòng</span>
                    <span className="tabular-nums">{settings.lineHeight.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={1.6}
                    max={2.2}
                    step={0.05}
                    value={settings.lineHeight}
                    onChange={(e) => updateSettings({ lineHeight: Number(e.target.value) })}
                    className="w-full accent-[#C58BA8]"
                  />
                </div>
              </div>

              {/* Scroll vs Paginated Mode */}
              <div>
                <p className={`mb-2 text-xs font-medium ${theme.muted}`}>Chế độ đọc</p>
                <div className="flex flex-col gap-1.5">
                  {(
                    [
                      { id: 'scroll', label: 'Cuộn liên tục' },
                      { id: 'paginated', label: 'Phân trang từng tờ' },
                    ] as Array<{ id: ReadingMode; label: string }>
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        setPageIndex(0);
                        updateSettings({ readingMode: mode.id });
                      }}
                      className={`rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                        settings.readingMode === mode.id
                          ? 'border-[#C58BA8] bg-[#C58BA8]/15 font-medium'
                          : `${theme.border} opacity-75 hover:opacity-100`
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Distraction-Free Reading Column */}
      <main className="mx-auto max-w-[70ch] px-5 py-12 sm:px-8 sm:py-16">
        <header className={`border-b pb-8 text-center ${theme.border}`}>
          <Link
            to={`/book/${book.slug}`}
            className={`text-xs tracking-[0.18em] transition-opacity hover:opacity-100 opacity-85 ${theme.accent}`}
          >
            {book.title}
          </Link>
          <h1 className="mt-3 font-serif text-3xl font-medium leading-tight sm:text-4xl">
            {chapter.title}
          </h1>
          <p className={`mt-3 text-xs tabular-nums ${theme.muted}`}>
            {book.author_name} · {chapter.word_count.toLocaleString('vi-VN')} chữ ·{' '}
            {estimateReadMinutes(chapter.word_count)} phút đọc · Tiến độ {Math.round(progress)}%
          </p>
        </header>

        <article
          className={`mt-10 space-y-6 ${font.className}`}
          style={{
            fontSize: `${settings.fontSize}px`,
            lineHeight: settings.lineHeight,
          }}
        >
          {visibleParagraphs.length === 0 ? (
            <p className={`italic ${theme.muted}`}>Chương này hiện chưa có nội dung.</p>
          ) : (
            visibleParagraphs.map((para, idx) => (
              <p
                key={idx}
                className={
                  idx === 0 && pageIndex === 0 && settings.fontFamily !== 'vietnam'
                    ? 'first-letter:float-left first-letter:mr-2.5 first-letter:font-serif first-letter:text-5xl first-letter:leading-none'
                    : ''
                }
              >
                {para}
              </p>
            ))
          )}
        </article>

        {/* Paginated Mode Page Switcher */}
        {settings.readingMode === 'paginated' && paginatedChunks.length > 1 && (
          <div className={`mt-10 flex items-center justify-between border-t pt-6 ${theme.border}`}>
            <button
              type="button"
              disabled={pageIndex <= 0}
              onClick={() => {
                setPageIndex((p) => p - 1);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-medium disabled:opacity-35 ${theme.border}`}
            >
              <ChevronLeft className="h-4 w-4" />
              Trang trước
            </button>
            <span className={`text-xs tabular-nums ${theme.muted}`}>
              Trang {pageIndex + 1} / {paginatedChunks.length}
            </span>
            <button
              type="button"
              disabled={pageIndex >= paginatedChunks.length - 1}
              onClick={() => {
                setPageIndex((p) => p + 1);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-medium disabled:opacity-35 ${theme.border}`}
            >
              Trang sau
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Author Note */}
        {chapter.author_note && (
          <aside className={`mt-12 rounded-xl border p-5 ${theme.border} ${theme.panelBg}`}>
            <p className={`text-xs font-medium ${theme.accent}`}>Đôi lời của tác giả</p>
            <p className={`mt-2 whitespace-pre-line text-sm leading-relaxed ${theme.muted}`}>
              {chapter.author_note}
            </p>
          </aside>
        )}

        {/* Chapter Navigation Footer */}
        <nav
          aria-label="Chuyển chương"
          className={`mt-12 flex items-center justify-between gap-3 border-t pt-8 ${theme.border}`}
        >
          {prevChapter ? (
            <Link
              to={`/read/${book.slug}/${prevChapter.chapter_number}`}
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-opacity hover:opacity-90 ${theme.border}`}
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Chương trước</span>
            </Link>
          ) : (
            <span className={`text-xs ${theme.muted}`}>Chương đầu tiên</span>
          )}

          <button
            type="button"
            onClick={() => setTocOpen(true)}
            className={`rounded-lg border px-4 py-2.5 text-sm ${theme.border} ${theme.muted}`}
          >
            Mục lục
          </button>

          {nextChapter ? (
            <Link
              to={`/read/${book.slug}/${nextChapter.chapter_number}`}
              className="inline-flex items-center gap-2 rounded-lg bg-[#C58BA8] px-4 py-2.5 text-sm font-medium text-[#100D13] transition-colors hover:bg-[#D59EB9]"
            >
              <span>Chương tiếp</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link
              to={`/book/${book.slug}`}
              className={`text-xs font-medium ${theme.accent} hover:underline`}
            >
              Đã đến chương mới nhất
            </Link>
          )}
        </nav>

        {/* Chapter-level Comments */}
        <div className="mt-10 text-[#F1E8EF]">
          <div className="rounded-2xl border border-[#F1E8EF]/10 bg-[#151019] px-5 pb-8 sm:px-7">
            <CommentSection
              bookId={book.id}
              chapterId={chapter.id}
              heading={`Thảo Luận — Chương ${chapter.chapter_number}`}
            />
          </div>
        </div>
      </main>

      {/* Chapter List Drawer */}
      {tocOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#09070B]/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setTocOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-sm flex-col border-l border-[#C58BA8]/20 bg-[#151019] text-[#F1E8EF]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F1E8EF]/10 px-5 py-4">
              <div>
                <h2 className="font-serif text-xl font-medium">Danh sách chương</h2>
                <p className="text-xs text-[#A99AAE]">{allChapters.length} chương</p>
              </div>
              <button
                type="button"
                onClick={() => setTocOpen(false)}
                aria-label="Đóng danh sách chương"
                className="rounded-lg p-1.5 text-[#A99AAE] hover:bg-[#241B2B] hover:text-[#F1E8EF]"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-[#F1E8EF]/8">
              {allChapters.map((ch) => {
                const active = ch.chapter_number === chapter.chapter_number;
                return (
                  <Link
                    key={ch.id}
                    to={`/read/${book.slug}/${ch.chapter_number}`}
                    onClick={() => setTocOpen(false)}
                    className={`flex items-center gap-3 px-5 py-3.5 text-sm transition-colors ${
                      active
                        ? 'bg-[#241B2B] text-[#C58BA8] font-medium'
                        : 'text-[#F1E8EF]/85 hover:bg-[#1C1621]'
                    }`}
                  >
                    <span className="font-mono text-xs text-[#A99AAE] tabular-nums">
                      {String(ch.chapter_number).padStart(2, '0')}
                    </span>
                    <span className="truncate">{ch.title}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
