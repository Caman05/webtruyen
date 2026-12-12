import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Edit3,
  EyeOff,
  FileText,
  Flag,
  LayoutDashboard,
  Music2,
  Plus,
  RotateCcw,
  ShieldAlert,
  Tags,
  Trash2,
  Upload,
  UserCircle2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  createCategoryAdmin,
  createTagAdmin,
  deleteBookAdmin,
  deleteCategoryAdmin,
  deleteTagAdmin,
  fetchAdminStats,
  fetchAllBooksForAdmin,
  fetchCategories,
  fetchCommentsForAdmin,
  fetchTags,
  moderateCommentAdmin,
  saveBookAdmin,
  uploadBookCover,
  type BookInputPayload,
} from '../services/libraryService';
import type {
  AdminDashboardStats,
  AgeRating,
  BookStatus,
  BookWithRelations,
  Category,
  CommentItem,
  Tag,
} from '../types/database';
import { CoverImage } from '../components/CoverImage';
import { ConfirmModal } from '../components/ConfirmModal';
import { AdminChapterEditor } from '../components/admin/AdminChapterEditor';
import { AdminProfileManager } from '../components/admin/AdminProfileManager';
import { AdminMusicManager } from '../components/admin/AdminMusicManager';
import { formatCompactNumber, formatRelativeTime, getBookStatusLabel, slugify } from '../lib/utils';

type AdminTab = 'overview' | 'books' | 'chapters' | 'taxonomy' | 'comments' | 'profile' | 'music';

const EMPTY_BOOK_FORM: BookInputPayload = {
  title: '',
  slug: '',
  author_name: '',
  description: '',
  cover_url: null,
  status: 'ongoing',
  age_rating: '16+',
  content_warning: '',
  is_featured: false,
  is_editors_choice: false,
  is_dark_romance_collection: false,
  is_published: false,
  categoryIds: [],
  tagIds: [],
};

export function AdminDashboardPage() {
  const { user, isOwner, isLoading, isConfigured } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [books, setBooks] = useState<BookWithRelations[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [onlyReported, setOnlyReported] = useState(false);

  const [chapterBookId, setChapterBookId] = useState<string | undefined>(undefined);

  // Book editor state
  const [bookFormOpen, setBookFormOpen] = useState(false);
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [bookForm, setBookForm] = useState<BookInputPayload>(EMPTY_BOOK_FORM);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [savingBook, setSavingBook] = useState(false);

  // Taxonomy inputs
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newTagName, setNewTagName] = useState('');

  // Confirm delete modal
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    description: string;
    action: () => Promise<void>;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    if (!isOwner || !isConfigured) return;
    try {
      const [s, b, c, t, cm] = await Promise.all([
        fetchAdminStats(),
        fetchAllBooksForAdmin(),
        fetchCategories(),
        fetchTags(),
        fetchCommentsForAdmin(onlyReported),
      ]);
      setStats(s);
      setBooks(b);
      setCategories(c);
      setTags(t);
      setComments(cm);
    } catch (err) {
      showToast('error', 'Không thể tải dữ liệu quản trị', err instanceof Error ? err.message : undefined);
    }
  }, [isOwner, isConfigured, onlyReported, showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16">
        <div className="h-64 animate-pulse rounded-2xl bg-[#1C1621]" />
      </div>
    );
  }

  if (!isConfigured) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20">
        <div className="rounded-2xl border border-[#C58BA8]/25 bg-[#1C1621] p-8">
          <ShieldAlert className="h-8 w-8 text-[#C58BA8]" />
          <h1 className="mt-4 font-serif text-3xl font-medium text-[#F1E8EF]">
            Bảng Quản Trị Chủ Sở Hữu (/admin)
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#A99AAE]">
            Trang quản trị được bảo vệ thực sự ở tầng cơ sở dữ liệu bằng Supabase Row Level Security
            (RLS) và hàm <code className="font-mono text-[#C58BA8]">public.is_owner()</code> kiểm tra{' '}
            <code className="font-mono text-[#C58BA8]">private.owner_config</code>.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[#A99AAE]">
            Hiện chưa có biến môi trường{' '}
            <code className="font-mono text-[#C58BA8]">VITE_SUPABASE_URL</code> và{' '}
            <code className="font-mono text-[#C58BA8]">VITE_SUPABASE_ANON_KEY</code>. Vui lòng hoàn
            tất cấu hình theo file <code className="font-mono text-[#C58BA8]">SETUP.md</code>, chạy
            SQL <code className="font-mono text-[#C58BA8]">SELECT public.bootstrap_owner(&apos;UID&apos;);</code> và
            đăng nhập bằng tài khoản OWNER để mở quyền quản trị.
          </p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-lg bg-[#C58BA8] px-5 py-2.5 text-sm font-medium text-[#100D13]"
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  if (!user || !isOwner) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <ShieldAlert className="mx-auto h-9 w-9 text-[#E07A8E]" />
        <h1 className="mt-4 font-serif text-3xl font-medium text-[#F1E8EF]">
          Không Có Quyền Truy Cập
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#A99AAE]">
          Khu vực này chỉ dành riêng cho tài khoản Chủ sở hữu (OWNER) duy nhất của thư viện
          Midnight.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/"
            className="rounded-lg border border-[#F1E8EF]/15 px-5 py-2.5 text-sm text-[#F1E8EF]"
          >
            Về trang chủ
          </Link>
          {!user && (
            <Link
              to="/auth"
              className="rounded-lg bg-[#C58BA8] px-5 py-2.5 text-sm font-medium text-[#100D13]"
            >
              Đăng nhập
            </Link>
          )}
        </div>
      </div>
    );
  }

  const openCreateBook = () => {
    setEditingBookId(null);
    setBookForm(EMPTY_BOOK_FORM);
    setBookFormOpen(true);
  };

  const openEditBook = (book: BookWithRelations) => {
    setEditingBookId(book.id);
    setBookForm({
      title: book.title,
      slug: book.slug,
      author_name: book.author_name,
      description: book.description,
      cover_url: book.cover_url,
      status: book.status,
      age_rating: book.age_rating,
      content_warning: book.content_warning || '',
      is_featured: book.is_featured,
      is_editors_choice: book.is_editors_choice,
      is_dark_romance_collection: book.is_dark_romance_collection,
      is_published: book.is_published,
      categoryIds: book.categories.map((c) => c.id),
      tagIds: book.tags.map((t) => t.id),
    });
    setBookFormOpen(true);
  };

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const url = await uploadBookCover(file);
      setBookForm((prev) => ({ ...prev, cover_url: url }));
      showToast('success', 'Đã tải ảnh bìa (tối ưu WebP) lên Supabase Storage');
    } catch (err) {
      showToast('error', 'Tải ảnh bìa thất bại', err instanceof Error ? err.message : undefined);
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSaveBook = async (e: FormEvent) => {
    e.preventDefault();
    if (!bookForm.title.trim() || !bookForm.author_name.trim()) {
      showToast('error', 'Vui lòng nhập đầy đủ tên truyện và tác giả.');
      return;
    }
    setSavingBook(true);
    try {
      await saveBookAdmin(bookForm, editingBookId ?? undefined);
      showToast('success', editingBookId ? 'Đã cập nhật truyện' : 'Đã tạo truyện mới');
      setBookFormOpen(false);
      await loadAll();
    } catch (err) {
      showToast('error', 'Lưu truyện thất bại', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingBook(false);
    }
  };

  const toggleIdInArray = (arr: string[], id: string) =>
    arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await createCategoryAdmin(newCatName, newCatDesc);
      setNewCatName('');
      setNewCatDesc('');
      showToast('success', 'Đã thêm thể loại mới');
      await loadAll();
    } catch (err) {
      showToast('error', 'Thêm thể loại thất bại', err instanceof Error ? err.message : undefined);
    }
  };

  const handleAddTag = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTagName.trim()) return;
    try {
      await createTagAdmin(newTagName);
      setNewTagName('');
      showToast('success', 'Đã thêm thẻ mới');
      await loadAll();
    } catch (err) {
      showToast('error', 'Thêm thẻ thất bại', err instanceof Error ? err.message : undefined);
    }
  };

  const handleModerate = async (
    commentId: string,
    action: 'hide' | 'restore' | 'delete' | 'clear_report'
  ) => {
    try {
      await moderateCommentAdmin(commentId, action);
      showToast('success', 'Đã cập nhật trạng thái bình luận');
      await loadAll();
    } catch (err) {
      showToast('error', 'Thao tác thất bại', err instanceof Error ? err.message : undefined);
    }
  };

  const executeDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await confirmDelete.action();
      setConfirmDelete(null);
      await loadAll();
    } catch (err) {
      showToast('error', 'Xóa thất bại', err instanceof Error ? err.message : undefined);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#F1E8EF]/8 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs tracking-[0.2em] text-[#C58BA8]">Quản trị thư viện cá nhân</p>
          <h1 className="mt-2 font-serif text-4xl font-medium text-[#F1E8EF]">
            Owner Studio
          </h1>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#F1E8EF]/10 bg-[#151019] p-1">
          {(
            [
              { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
              { id: 'books', label: 'Truyện', icon: BookOpen },
              { id: 'chapters', label: 'Chương', icon: FileText },
              { id: 'taxonomy', label: 'Thể loại & Thẻ', icon: Tags },
              { id: 'comments', label: 'Bình luận', icon: Flag },
              { id: 'profile', label: 'Hồ sơ Website', icon: UserCircle2 },
              { id: 'music', label: 'Âm nhạc', icon: Music2 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[#241B2B] text-[#F1E8EF]'
                    : 'text-[#A99AAE] hover:text-[#F1E8EF]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 text-[#C58BA8]" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="mt-8 space-y-8">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {[
              {
                label: 'Tổng số truyện',
                value: stats?.total_books ?? 0,
                sub: `${stats?.published_books ?? 0} đã xuất bản`,
              },
              {
                label: 'Tổng số chương',
                value: stats?.total_chapters ?? 0,
                sub: `${stats?.draft_chapters ?? 0} bản nháp`,
              },
              {
                label: 'Tổng lượt đọc',
                value: formatCompactNumber(stats?.total_views ?? 0),
                sub: 'Trên toàn thư viện',
              },
              {
                label: 'Độc giả đăng ký',
                value: stats?.total_readers ?? 0,
                sub: `${stats?.total_favorites ?? 0} lượt yêu thích`,
              },
              {
                label: 'Bình luận',
                value: stats?.total_comments ?? 0,
                sub: `${stats?.reported_comments ?? 0} báo cáo chờ duyệt`,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-[#F1E8EF]/10 bg-[#1C1621] p-5"
              >
                <p className="text-xs text-[#A99AAE]">{item.label}</p>
                <p className="mt-2 font-serif text-3xl font-medium text-[#F1E8EF] tabular-nums">
                  {item.value}
                </p>
                <p className="mt-1 text-xs text-[#C58BA8] tabular-nums">{item.sub}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveTab('books');
                openCreateBook();
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#C58BA8] px-5 py-2.5 text-sm font-medium text-[#100D13] hover:bg-[#D59EB9]"
            >
              <Plus className="h-4 w-4" />
              Thêm truyện mới
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('chapters')}
              className="inline-flex items-center gap-2 rounded-lg border border-[#F1E8EF]/15 bg-[#1C1621] px-5 py-2.5 text-sm font-medium text-[#F1E8EF] hover:bg-[#241B2B]"
            >
              <FileText className="h-4 w-4 text-[#C58BA8]" />
              Mở trình viết chương
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: BOOKS MANAGER */}
      {activeTab === 'books' && (
        <div className="mt-8 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl text-[#F1E8EF]">
              Danh sách truyện ({books.length})
            </h2>
            <button
              type="button"
              onClick={openCreateBook}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C58BA8] px-4 py-2 text-xs font-medium text-[#100D13] hover:bg-[#D59EB9]"
            >
              <Plus className="h-4 w-4" />
              Thêm truyện mới
            </button>
          </div>

          {bookFormOpen && (
            <form
              onSubmit={(e) => void handleSaveBook(e)}
              className="rounded-2xl border border-[#C58BA8]/30 bg-[#1C1621] p-6 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-[#F1E8EF]/8 pb-4">
                <h3 className="font-serif text-2xl text-[#F1E8EF]">
                  {editingBookId ? 'Chỉnh sửa thông tin truyện' : 'Tạo tác phẩm mới'}
                </h3>
                <button
                  type="button"
                  onClick={() => setBookFormOpen(false)}
                  className="text-xs text-[#A99AAE] hover:text-[#F1E8EF]"
                >
                  Đóng
                </button>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
                {/* Cover Upload */}
                <div className="md:col-span-3">
                  <div className="aspect-[3/4] overflow-hidden rounded-xl border border-[#F1E8EF]/12 bg-[#151019]">
                    <CoverImage
                      src={bookForm.cover_url}
                      alt={bookForm.title || 'Bìa truyện'}
                      title={bookForm.title || 'Bìa truyện'}
                      className="h-full w-full"
                    />
                  </div>
                  <label className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#C58BA8]/35 bg-[#241B2B] px-3 py-2 text-xs font-medium text-[#F1E8EF] hover:bg-[#684568]">
                    <Upload className="h-3.5 w-3.5 text-[#C58BA8]" />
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

                {/* Metadata Fields */}
                <div className="space-y-4 md:col-span-9">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs text-[#A99AAE]">Tên truyện *</label>
                      <input
                        type="text"
                        required
                        value={bookForm.title}
                        onChange={(e) =>
                          setBookForm((prev) => ({
                            ...prev,
                            title: e.target.value,
                            slug: editingBookId ? prev.slug : slugify(e.target.value),
                          }))
                        }
                        className="mt-1 h-10 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#A99AAE]">Đường dẫn (Slug)</label>
                      <input
                        type="text"
                        value={bookForm.slug}
                        onChange={(e) =>
                          setBookForm((prev) => ({ ...prev, slug: slugify(e.target.value) }))
                        }
                        className="mt-1 h-10 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 font-mono text-xs text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs text-[#A99AAE]">Tác giả *</label>
                      <input
                        type="text"
                        required
                        value={bookForm.author_name}
                        onChange={(e) =>
                          setBookForm((prev) => ({ ...prev, author_name: e.target.value }))
                        }
                        className="mt-1 h-10 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#A99AAE]">Tình trạng</label>
                      <select
                        value={bookForm.status}
                        onChange={(e) =>
                          setBookForm((prev) => ({ ...prev, status: e.target.value as BookStatus }))
                        }
                        className="mt-1 h-10 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-sm text-[#F1E8EF]"
                      >
                        <option value="ongoing">Đang tiến hành</option>
                        <option value="completed">Hoàn thành</option>
                        <option value="hiatus">Tạm ngưng</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-[#A99AAE]">Độ tuổi</label>
                      <select
                        value={bookForm.age_rating}
                        onChange={(e) =>
                          setBookForm((prev) => ({
                            ...prev,
                            age_rating: e.target.value as AgeRating,
                          }))
                        }
                        className="mt-1 h-10 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-sm text-[#F1E8EF]"
                      >
                        <option value="general">General</option>
                        <option value="16+">16+</option>
                        <option value="18+">18+</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-[#A99AAE]">Mô tả / Giới thiệu truyện</label>
                    <textarea
                      rows={4}
                      value={bookForm.description}
                      onChange={(e) =>
                        setBookForm((prev) => ({ ...prev, description: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] p-3 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#A99AAE]">
                      Cảnh báo nội dung (Content Warning — để trống nếu không có)
                    </label>
                    <input
                      type="text"
                      value={bookForm.content_warning}
                      onChange={(e) =>
                        setBookForm((prev) => ({ ...prev, content_warning: e.target.value }))
                      }
                      className="mt-1 h-10 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-sm text-[#F1E8EF] focus:border-[#C58BA8] focus:outline-none"
                    />
                  </div>

                  {/* Categories & Tags */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <p className="mb-2 text-xs text-[#A99AAE]">Thể loại</p>
                      <div className="flex flex-wrap gap-2">
                        {categories.map((cat) => {
                          const selected = bookForm.categoryIds.includes(cat.id);
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() =>
                                setBookForm((prev) => ({
                                  ...prev,
                                  categoryIds: toggleIdInArray(prev.categoryIds, cat.id),
                                }))
                              }
                              className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                                selected
                                  ? 'border-[#C58BA8] bg-[#684568]/50 text-[#F1E8EF]'
                                  : 'border-[#F1E8EF]/12 bg-[#151019] text-[#A99AAE]'
                              }`}
                            >
                              {cat.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div>
                      <p className="mb-2 text-xs text-[#A99AAE]">Thẻ (Tags)</p>
                      <div className="flex flex-wrap gap-2">
                        {tags.map((tag) => {
                          const selected = bookForm.tagIds.includes(tag.id);
                          return (
                            <button
                              key={tag.id}
                              type="button"
                              onClick={() =>
                                setBookForm((prev) => ({
                                  ...prev,
                                  tagIds: toggleIdInArray(prev.tagIds, tag.id),
                                }))
                              }
                              className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                                selected
                                  ? 'border-[#C58BA8] bg-[#684568]/50 text-[#F1E8EF]'
                                  : 'border-[#F1E8EF]/12 bg-[#151019] text-[#A99AAE]'
                              }`}
                            >
                              #{tag.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Visibility Flags */}
                  <div className="flex flex-wrap gap-5 pt-2 text-xs text-[#F1E8EF]">
                    {[
                      { key: 'is_published', label: 'Xuất bản công khai' },
                      { key: 'is_featured', label: 'Featured Stories' },
                      { key: 'is_editors_choice', label: "Editor's Choice" },
                      { key: 'is_dark_romance_collection', label: 'Dark Romance Collection' },
                    ].map((flag) => (
                      <label key={flag.key} className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={Boolean(bookForm[flag.key as keyof BookInputPayload])}
                          onChange={(e) =>
                            setBookForm((prev) => ({ ...prev, [flag.key]: e.target.checked }))
                          }
                          className="accent-[#C58BA8]"
                        />
                        <span>{flag.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-[#F1E8EF]/8 pt-4">
                <button
                  type="button"
                  onClick={() => setBookFormOpen(false)}
                  className="rounded-lg border border-[#F1E8EF]/15 px-4 py-2 text-sm text-[#F1E8EF]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingBook}
                  className="rounded-lg bg-[#C58BA8] px-5 py-2 text-sm font-medium text-[#100D13] hover:bg-[#D59EB9] disabled:opacity-50"
                >
                  {savingBook ? 'Đang lưu...' : editingBookId ? 'Lưu cập nhật' : 'Tạo truyện'}
                </button>
              </div>
            </form>
          )}

          {/* Books Table */}
          <div className="divide-y divide-[#F1E8EF]/8 rounded-2xl border border-[#F1E8EF]/10 bg-[#151019]">
            {books.length === 0 ? (
              <div className="p-12 text-center text-sm text-[#A99AAE]">
                Chưa có tác phẩm nào. Nhấn &ldquo;Thêm truyện mới&rdquo; để bắt đầu.
              </div>
            ) : (
              books.map((book) => (
                <div
                  key={book.id}
                  className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-20 w-14 shrink-0 overflow-hidden rounded-md border border-[#F1E8EF]/10">
                      <CoverImage
                        src={book.cover_url}
                        alt={book.title}
                        title={book.title}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-serif text-xl text-[#F1E8EF]">{book.title}</p>
                      <p className="mt-0.5 text-xs text-[#A99AAE] tabular-nums">
                        {book.author_name} · {getBookStatusLabel(book.status)} ·{' '}
                        {book.chapter_count} chương · {formatCompactNumber(book.view_count)} lượt đọc ·{' '}
                        <span className={book.is_published ? 'text-[#C58BA8]' : 'text-[#E07A8E]'}>
                          {book.is_published ? 'Công khai' : 'Bản nháp (Ẩn)'}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setChapterBookId(book.id);
                        setActiveTab('chapters');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#F1E8EF]/15 px-3 py-1.5 text-xs text-[#F1E8EF] hover:bg-[#1C1621]"
                    >
                      <FileText className="h-3.5 w-3.5 text-[#C58BA8]" />
                      Chương
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditBook(book)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#F1E8EF]/15 px-3 py-1.5 text-xs text-[#F1E8EF] hover:bg-[#1C1621]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({
                          title: 'Xóa truyện này?',
                          description: `Toàn bộ chương, bình luận và dữ liệu liên quan đến "${book.title}" sẽ bị xóa vĩnh viễn.`,
                          action: async () => {
                            await deleteBookAdmin(book.id);
                            showToast('success', 'Đã xóa truyện');
                          },
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E07A8E]/25 px-3 py-1.5 text-xs text-[#E07A8E] hover:bg-[#8F3D52]/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Xóa
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: CHAPTER EDITOR */}
      {activeTab === 'chapters' && (
        <div className="mt-8">
          <AdminChapterEditor
            books={books}
            initialBookId={chapterBookId}
            onChanged={() => void loadAll()}
          />
        </div>
      )}

      {/* TAB 4: TAXONOMY */}
      {activeTab === 'taxonomy' && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <section className="rounded-2xl border border-[#F1E8EF]/10 bg-[#1C1621] p-6">
            <h2 className="font-serif text-2xl text-[#F1E8EF]">Thể loại ({categories.length})</h2>
            <form onSubmit={(e) => void handleAddCategory(e)} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Tên thể loại mới..."
                className="h-10 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-sm text-[#F1E8EF]"
              />
              <input
                type="text"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Mô tả ngắn (tùy chọn)"
                className="h-10 w-full rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-sm text-[#F1E8EF]"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#C58BA8] px-4 py-2 text-xs font-medium text-[#100D13]"
              >
                Thêm thể loại
              </button>
            </form>
            <div className="mt-5 divide-y divide-[#F1E8EF]/8">
              {categories.map((cat) => (
                <div key={cat.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-medium text-[#F1E8EF]">{cat.name}</p>
                    <p className="text-xs text-[#A99AAE]">{cat.description || cat.slug}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDelete({
                        title: `Xóa thể loại "${cat.name}"?`,
                        description: 'Thể loại sẽ bị gỡ khỏi tất cả truyện liên quan.',
                        action: async () => {
                          await deleteCategoryAdmin(cat.id);
                          showToast('success', 'Đã xóa thể loại');
                        },
                      })
                    }
                    className="rounded p-1.5 text-[#A99AAE] hover:text-[#E07A8E]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-[#F1E8EF]/10 bg-[#1C1621] p-6">
            <h2 className="font-serif text-2xl text-[#F1E8EF]">Thẻ / Tags ({tags.length})</h2>
            <form onSubmit={(e) => void handleAddTag(e)} className="mt-4 flex gap-2">
              <input
                type="text"
                required
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                placeholder="Tên thẻ mới (ví dụ: Slow Burn)"
                className="h-10 flex-1 rounded-lg border border-[#F1E8EF]/12 bg-[#151019] px-3 text-sm text-[#F1E8EF]"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#C58BA8] px-4 py-2 text-xs font-medium text-[#100D13]"
              >
                Thêm thẻ
              </button>
            </form>
            <div className="mt-5 divide-y divide-[#F1E8EF]/8">
              {tags.map((tag) => (
                <div key={tag.id} className="flex items-center justify-between py-2.5">
                  <span className="text-sm text-[#F1E8EF]">#{tag.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDelete({
                        title: `Xóa thẻ "#${tag.name}"?`,
                        description: 'Thẻ này sẽ bị gỡ khỏi các truyện đang gắn.',
                        action: async () => {
                          await deleteTagAdmin(tag.id);
                          showToast('success', 'Đã xóa thẻ');
                        },
                      })
                    }
                    className="rounded p-1.5 text-[#A99AAE] hover:text-[#E07A8E]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: COMMENTS MODERATION */}
      {activeTab === 'comments' && (
        <div className="mt-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-2xl text-[#F1E8EF]">
              Kiểm duyệt bình luận ({comments.length})
            </h2>
            <div className="inline-flex rounded-lg border border-[#F1E8EF]/10 bg-[#151019] p-1">
              <button
                type="button"
                onClick={() => setOnlyReported(false)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                  !onlyReported ? 'bg-[#241B2B] text-[#F1E8EF]' : 'text-[#A99AAE]'
                }`}
              >
                Tất cả bình luận
              </button>
              <button
                type="button"
                onClick={() => setOnlyReported(true)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                  onlyReported ? 'bg-[#241B2B] text-[#E07A8E]' : 'text-[#A99AAE]'
                }`}
              >
                Bị báo cáo
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#F1E8EF]/8 rounded-2xl border border-[#F1E8EF]/10 bg-[#151019]">
            {comments.length === 0 ? (
              <div className="p-12 text-center text-sm text-[#A99AAE]">
                Không có bình luận nào trong danh sách này.
              </div>
            ) : (
              comments.map((cm) => (
                <div key={cm.id} className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A99AAE]">
                    <div>
                      <span className="font-medium text-[#F1E8EF]">
                        {cm.author?.display_name ?? 'Độc giả'}
                      </span>{' '}
                      · {formatRelativeTime(cm.created_at)}
                      {cm.book && (
                        <>
                          {' '}
                          · Truyện:{' '}
                          <Link
                            to={`/book/${cm.book.slug}`}
                            className="text-[#C58BA8] hover:underline"
                          >
                            {cm.book.title}
                          </Link>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {cm.is_reported && (
                        <span className="text-[#E07A8E]">
                          Bị báo cáo ({cm.report_count}): {cm.report_reason || 'Không rõ'}
                        </span>
                      )}
                      {cm.is_hidden && <span className="text-[#C58BA8]">· Đang ẩn</span>}
                      {cm.is_deleted && <span className="text-[#E07A8E]">· Đã xóa</span>}
                    </div>
                  </div>

                  <p className="mt-2 whitespace-pre-wrap text-sm text-[#F1E8EF]/90">{cm.content}</p>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                    {!cm.is_hidden && !cm.is_deleted && (
                      <button
                        type="button"
                        onClick={() => void handleModerate(cm.id, 'hide')}
                        className="inline-flex items-center gap-1 text-[#A99AAE] hover:text-[#F1E8EF]"
                      >
                        <EyeOff className="h-3.5 w-3.5" /> Ẩn
                      </button>
                    )}
                    {(cm.is_hidden || cm.is_deleted) && (
                      <button
                        type="button"
                        onClick={() => void handleModerate(cm.id, 'restore')}
                        className="inline-flex items-center gap-1 text-[#C58BA8] hover:underline"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Khôi phục
                      </button>
                    )}
                    {cm.is_reported && (
                      <button
                        type="button"
                        onClick={() => void handleModerate(cm.id, 'clear_report')}
                        className="inline-flex items-center gap-1 text-[#C58BA8] hover:underline"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Bỏ báo cáo
                      </button>
                    )}
                    {!cm.is_deleted && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            title: 'Xóa bình luận này?',
                            description: 'Bình luận sẽ bị đánh dấu xóa và ẩn khỏi độc giả.',
                            action: async () => {
                              await moderateCommentAdmin(cm.id, 'delete');
                              showToast('success', 'Đã xóa bình luận');
                            },
                          })
                        }
                        className="inline-flex items-center gap-1 text-[#E07A8E] hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Xóa
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 6: WEBSITE PROFILE & SOCIAL LINKS */}
      {activeTab === 'profile' && (
        <div className="mt-8">
          <AdminProfileManager />
        </div>
      )}

      {/* TAB 7: MUSIC LIBRARY (MIDNIGHT RADIO) */}
      {activeTab === 'music' && (
        <div className="mt-8">
          <AdminMusicManager />
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title={confirmDelete?.title ?? ''}
        description={confirmDelete?.description ?? ''}
        confirmLabel="Xác nhận xóa"
        isLoading={deleting}
        onConfirm={() => void executeDelete()}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
