import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Send, Trash2 } from 'lucide-react';
import {
  deleteChapterAdmin,
  fetchChaptersForAdmin,
  reorderChaptersAdmin,
  saveChapterAdmin,
} from '../../services/libraryService';
import type { BookWithRelations, Chapter, ChapterStatus } from '../../types/database';
import { useToast } from '../../contexts/ToastContext';
import { countWords, estimateReadMinutes } from '../../lib/utils';
import { ConfirmModal } from '../ConfirmModal';

interface AdminChapterEditorProps {
  books: BookWithRelations[];
  initialBookId?: string;
  onChanged: () => void;
}

export function AdminChapterEditor({
  books,
  initialBookId,
  onChanged,
}: AdminChapterEditorProps) {
  const { showToast } = useToast();

  const [selectedBookId, setSelectedBookId] = useState<string>(
    initialBookId || books[0]?.id || ''
  );
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [chapterNumber, setChapterNumber] = useState(1);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [authorNote, setAuthorNote] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Chapter | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (initialBookId) setSelectedBookId(initialBookId);
    else if (!selectedBookId && books[0]?.id) setSelectedBookId(books[0].id);
  }, [initialBookId, books, selectedBookId]);

  const loadChapters = useCallback(
    async (bookId: string) => {
      if (!bookId) {
        setChapters([]);
        return;
      }
      setLoading(true);
      try {
        const list = await fetchChaptersForAdmin(bookId);
        setChapters(list);
      } catch (err) {
        showToast('error', 'Không thể tải danh sách chương', err instanceof Error ? err.message : undefined);
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    void loadChapters(selectedBookId);
  }, [selectedBookId, loadChapters]);

  // Warn browser tab close / reload when there are unsaved changes
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const runWithDirtyCheck = (action: () => void) => {
    if (isDirty) {
      setPendingAction(() => action);
    } else {
      action();
    }
  };

  const resetForNewChapter = (list: Chapter[]) => {
    const nextNum =
      list.length > 0 ? Math.max(...list.map((c) => c.chapter_number)) + 1 : 1;
    const nextSort =
      list.length > 0 ? Math.max(...list.map((c) => c.sort_order)) + 1 : 1;
    setEditingId(null);
    setChapterNumber(nextNum);
    setSortOrder(nextSort);
    setTitle(`Chương ${nextNum}: `);
    setContent('');
    setAuthorNote('');
    setIsDirty(false);
  };

  const selectChapter = (ch: Chapter) => {
    runWithDirtyCheck(() => {
      setEditingId(ch.id);
      setChapterNumber(ch.chapter_number);
      setSortOrder(ch.sort_order);
      setTitle(ch.title);
      setContent(ch.content);
      setAuthorNote(ch.author_note || '');
      setIsDirty(false);
    });
  };

  const handleSave = async (status: ChapterStatus) => {
    if (!selectedBookId) {
      showToast('error', 'Vui lòng chọn truyện trước.');
      return;
    }
    if (!title.trim()) {
      showToast('error', 'Vui lòng nhập tiêu đề chương.');
      return;
    }
    setSaving(true);
    try {
      const saved = await saveChapterAdmin(
        {
          book_id: selectedBookId,
          chapter_number: chapterNumber,
          title,
          content,
          status,
          author_note: authorNote,
          sort_order: sortOrder,
        },
        editingId ?? undefined
      );
      setEditingId(saved.id);
      setIsDirty(false);
      showToast(
        'success',
        status === 'published' ? 'Đã xuất bản chương truyện' : 'Đã lưu bản nháp'
      );
      await loadChapters(selectedBookId);
      onChanged();
    } catch (err) {
      showToast('error', 'Lưu chương thất bại', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= chapters.length) return;
    const next = [...chapters];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    const reordered = next.map((c, i) => ({ ...c, sort_order: i + 1 }));
    setChapters(reordered);
    try {
      await reorderChaptersAdmin(reordered.map((c) => ({ id: c.id, sort_order: c.sort_order })));
      showToast('success', 'Đã cập nhật thứ tự chương');
    } catch (err) {
      showToast('error', 'Không thể sắp xếp chương', err instanceof Error ? err.message : undefined);
      await loadChapters(selectedBookId);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteChapterAdmin(deleteTarget.id);
      if (editingId === deleteTarget.id) {
        setEditingId(null);
        setTitle('');
        setContent('');
        setAuthorNote('');
        setIsDirty(false);
      }
      setDeleteTarget(null);
      showToast('success', 'Đã xóa chương truyện');
      await loadChapters(selectedBookId);
      onChanged();
    } catch (err) {
      showToast('error', 'Xóa chương thất bại', err instanceof Error ? err.message : undefined);
    } finally {
      setDeleting(false);
    }
  };

  const words = countWords(content);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Sidebar: Book Picker & Chapter Order */}
      <div className="space-y-4 lg:col-span-4">
        <div className="rounded-2xl border border-[#F1E8EF]/10 bg-[#1C1621] p-5">
          <label htmlFor="chapter-book-select" className="block text-xs font-medium text-[#A99AAE]">
            Chọn truyện quản lý chương
          </label>
          <select
            id="chapter-book-select"
            value={selectedBookId}
            onChange={(e) => {
              const nextId = e.target.value;
              runWithDirtyCheck(() => {
                setSelectedBookId(nextId);
                setEditingId(null);
                setTitle('');
                setContent('');
                setAuthorNote('');
                setIsDirty(false);
              });
            }}
            className="mt-2 h-11 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
          >
            {books.length === 0 && <option value="">Chưa có truyện nào</option>}
            {books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={!selectedBookId}
            onClick={() => runWithDirtyCheck(() => resetForNewChapter(chapters))}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#C58BA8] px-4 py-2.5 text-sm font-medium text-[#100D13] hover:bg-[#D59EB9] disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            Viết chương mới
          </button>
        </div>

        <div className="rounded-2xl border border-[#F1E8EF]/10 bg-[#151019]">
          <div className="flex items-center justify-between border-b border-[#F1E8EF]/8 px-5 py-3.5">
            <h3 className="font-serif text-lg text-[#F1E8EF]">Danh sách chương</h3>
            <span className="text-xs text-[#A99AAE] tabular-nums">{chapters.length} chương</span>
          </div>

          {loading ? (
            <div className="p-5 text-xs text-[#A99AAE]">Đang tải chương...</div>
          ) : chapters.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#A99AAE]">
              Truyện này chưa có chương nào.
            </div>
          ) : (
            <div className="max-h-[520px] divide-y divide-[#F1E8EF]/8 overflow-y-auto">
              {chapters.map((ch, idx) => (
                <div
                  key={ch.id}
                  className={`flex items-center justify-between gap-2 px-4 py-3 transition-colors ${
                    editingId === ch.id ? 'bg-[#241B2B]' : 'hover:bg-[#1C1621]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => selectChapter(ch)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-sm font-medium text-[#F1E8EF]">{ch.title}</p>
                    <p className="mt-0.5 text-xs text-[#A99AAE] tabular-nums">
                      Chương {ch.chapter_number} ·{' '}
                      <span className={ch.status === 'published' ? 'text-[#C58BA8]' : 'text-[#A99AAE]'}>
                        {ch.status === 'published' ? 'Đã xuất bản' : 'Bản nháp'}
                      </span>{' '}
                      · {ch.word_count} chữ
                    </p>
                  </button>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => void handleMove(idx, -1)}
                      aria-label="Di chuyển lên"
                      className="rounded p-1.5 text-[#A99AAE] hover:bg-[#151019] hover:text-[#F1E8EF] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === chapters.length - 1}
                      onClick={() => void handleMove(idx, 1)}
                      aria-label="Di chuyển xuống"
                      className="rounded p-1.5 text-[#A99AAE] hover:bg-[#151019] hover:text-[#F1E8EF] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(ch)}
                      aria-label={`Xóa ${ch.title}`}
                      className="rounded p-1.5 text-[#A99AAE] hover:bg-[#151019] hover:text-[#E07A8E]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Main Area: Long-Form Manuscript Editor */}
      <div className="rounded-2xl border border-[#F1E8EF]/10 bg-[#1C1621] p-6 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1E8EF]/8 pb-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#F1E8EF]">
              {editingId ? 'Chỉnh sửa chương' : 'Soạn thảo chương mới'}
            </h2>
            <p className="mt-0.5 text-xs text-[#A99AAE] tabular-nums">
              {words.toLocaleString('vi-VN')} chữ · ~{estimateReadMinutes(words)} phút đọc
              {isDirty && <span className="ml-2 text-[#C58BA8]">· Có thay đổi chưa lưu</span>}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={saving || !selectedBookId}
              onClick={() => void handleSave('draft')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#F1E8EF]/18 bg-[#151019] px-4 py-2 text-xs font-medium text-[#F1E8EF] hover:bg-[#241B2B] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              Lưu bản nháp
            </button>
            <button
              type="button"
              disabled={saving || !selectedBookId}
              onClick={() => void handleSave('published')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C58BA8] px-4 py-2 text-xs font-medium text-[#100D13] hover:bg-[#D59EB9] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              Xuất bản chương
            </button>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-[#A99AAE]">Số chương</label>
              <input
                type="number"
                min={1}
                value={chapterNumber}
                onChange={(e) => {
                  setChapterNumber(Math.max(1, Number(e.target.value) || 1));
                  setIsDirty(true);
                }}
                className="mt-1.5 h-11 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-sm text-[#F1E8EF] tabular-nums focus:border-[#C58BA8] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-9">
              <label className="block text-xs font-medium text-[#A99AAE]">Tiêu đề chương</label>
              <input
                type="text"
                maxLength={200}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="Chương 1: Khúc Dạ Khúc Bên Thềm Nhung"
                className="mt-1.5 h-11 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3.5 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A99AAE]">
              Nội dung chương (hỗ trợ văn bản dài, mỗi đoạn cách nhau bằng dòng trống)
            </label>
            <textarea
              rows={18}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                setIsDirty(true);
              }}
              placeholder="Bắt đầu viết bản thảo của bạn tại đây..."
              className="mt-1.5 w-full resize-y rounded-xl border border-[#F1E8EF]/12 bg-[#100D13] p-5 text-[15px] leading-8 text-[#F1E8EF] placeholder:text-[#A99AAE]/50 focus:border-[#C58BA8] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A99AAE]">
              Lời tác giả cuối chương (tùy chọn)
            </label>
            <textarea
              rows={2}
              value={authorNote}
              onChange={(e) => {
                setAuthorNote(e.target.value);
                setIsDirty(true);
              }}
              placeholder="Nhắn gửi đôi lời tới độc giả..."
              className="mt-1.5 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] p-3 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
            />
          </div>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(pendingAction)}
        title="Rời khỏi bản thảo chưa lưu?"
        description="Bạn có thay đổi chưa được lưu ở chương hiện tại. Nếu chuyển sang mục khác, nội dung chưa lưu sẽ bị mất."
        confirmLabel="Bỏ thay đổi"
        cancelLabel="Tiếp tục chỉnh sửa"
        onConfirm={() => {
          const fn = pendingAction;
          setPendingAction(null);
          setIsDirty(false);
          fn?.();
        }}
        onCancel={() => setPendingAction(null)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Xóa chương truyện?"
        description={`Chương "${deleteTarget?.title ?? ''}" sẽ bị xóa vĩnh viễn khỏi cơ sở dữ liệu.`}
        confirmLabel="Xóa chương"
        isLoading={deleting}
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
