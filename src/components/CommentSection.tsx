import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { EyeOff, Flag, Heart, MessageSquare, Reply, RotateCcw, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  createComment,
  deleteOwnComment,
  fetchComments,
  moderateCommentAdmin,
  reportComment,
  toggleCommentLike,
} from '../services/libraryService';
import type { CommentItem } from '../types/database';
import { formatRelativeTime } from '../lib/utils';
import { ConfirmModal } from './ConfirmModal';

interface CommentSectionProps {
  bookId: string;
  chapterId?: string | null;
  heading?: string;
}

const MAX_LEN = 2000;
const COOLDOWN_MS = 10_000;

export function CommentSection({
  bookId,
  chapterId = null,
  heading = 'Bình Luận Của Độc Giả',
}: CommentSectionProps) {
  const { user, isOwner, isConfigured } = useAuth();
  const { showToast } = useToast();

  const [comments, setComments] = useState<CommentItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [newContent, setNewContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastSubmitAt, setLastSubmitAt] = useState(0);

  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');

  const [reportTargetId, setReportTargetId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');

  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadComments = useCallback(
    async (nextPage: number, append = false) => {
      setLoading(true);
      try {
        const res = await fetchComments({
          bookId,
          chapterId,
          currentUserId: user?.id ?? null,
          page: nextPage,
          pageSize: 12,
        });
        setTotal(res.total);
        setComments((prev) => (append ? [...prev, ...res.comments] : res.comments));
      } catch (err) {
        showToast(
          'error',
          'Không thể tải bình luận',
          err instanceof Error ? err.message : undefined
        );
      } finally {
        setLoading(false);
      }
    },
    [bookId, chapterId, user?.id, showToast]
  );

  useEffect(() => {
    setPage(1);
    void loadComments(1, false);
  }, [loadComments]);

  const handleSubmit = async (e: FormEvent, parentId: string | null = null) => {
    e.preventDefault();
    if (!user) {
      showToast('info', 'Vui lòng đăng nhập để bình luận.');
      return;
    }
    const raw = parentId ? replyContent : newContent;
    const trimmed = raw.trim();
    if (!trimmed) {
      showToast('error', 'Vui lòng nhập nội dung bình luận.');
      return;
    }
    if (trimmed.length > MAX_LEN) {
      showToast('error', `Bình luận không được vượt quá ${MAX_LEN} ký tự.`);
      return;
    }
    if (!isOwner && Date.now() - lastSubmitAt < COOLDOWN_MS) {
      showToast('info', 'Bạn đang thao tác hơi nhanh', 'Vui lòng đợi vài giây trước khi gửi tiếp.');
      return;
    }

    setSubmitting(true);
    try {
      await createComment({
        userId: user.id,
        bookId,
        chapterId,
        parentId,
        content: trimmed,
      });
      setLastSubmitAt(Date.now());
      if (parentId) {
        setReplyContent('');
        setReplyTargetId(null);
      } else {
        setNewContent('');
      }
      showToast('success', 'Đã đăng bình luận');
      await loadComments(1, false);
      setPage(1);
    } catch (err) {
      showToast('error', 'Không thể gửi bình luận', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (item: CommentItem) => {
    if (!user) {
      showToast('info', 'Đăng nhập để thích bình luận.');
      return;
    }
    try {
      const nextLiked = await toggleCommentLike(user.id, item.id, Boolean(item.liked_by_me));
      const patch = (c: CommentItem): CommentItem =>
        c.id === item.id
          ? {
              ...c,
              liked_by_me: nextLiked,
              like_count: Math.max(0, c.like_count + (nextLiked ? 1 : -1)),
            }
          : { ...c, replies: c.replies?.map(patch) };
      setComments((prev) => prev.map(patch));
    } catch (err) {
      showToast('error', 'Thao tác thất bại', err instanceof Error ? err.message : undefined);
    }
  };

  const handleReportSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!reportTargetId || reportReason.trim().length < 3) {
      showToast('error', 'Vui lòng nhập lý do báo cáo (tối thiểu 3 ký tự).');
      return;
    }
    try {
      await reportComment(reportTargetId, reportReason);
      showToast('success', 'Đã gửi báo cáo tới chủ thư viện');
      setReportTargetId(null);
      setReportReason('');
    } catch (err) {
      showToast('error', 'Không thể báo cáo', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTargetId) return;
    setDeleting(true);
    try {
      if (isOwner) {
        await moderateCommentAdmin(deleteTargetId, 'delete');
      } else {
        await deleteOwnComment(deleteTargetId);
      }
      showToast('success', 'Đã xóa bình luận');
      setDeleteTargetId(null);
      await loadComments(1, false);
    } catch (err) {
      showToast('error', 'Không thể xóa bình luận', err instanceof Error ? err.message : undefined);
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleHide = async (item: CommentItem) => {
    try {
      await moderateCommentAdmin(item.id, item.is_hidden ? 'restore' : 'hide');
      showToast('success', item.is_hidden ? 'Đã khôi phục bình luận' : 'Đã ẩn bình luận');
      await loadComments(1, false);
    } catch (err) {
      showToast('error', 'Không thể cập nhật trạng thái', err instanceof Error ? err.message : undefined);
    }
  };

  const renderComment = (item: CommentItem, isReply = false) => {
    const canDelete = user && (user.id === item.user_id || isOwner);
    return (
      <div
        key={item.id}
        className={`${isReply ? 'ml-6 mt-4 border-t border-[#F1E8EF]/8 pt-4 sm:ml-10' : 'py-5'} ${
          item.is_hidden ? 'opacity-60' : ''
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#C58BA8]/25 bg-[#241B2B] font-serif text-sm text-[#F1E8EF]">
            {item.author?.avatar_url ? (
              <img
                src={item.author.avatar_url}
                alt={item.author.display_name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              (item.author?.display_name?.[0] ?? 'M').toUpperCase()
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
              <span className="font-medium text-[#F1E8EF]">
                {item.author?.display_name ?? 'Độc giả Midnight'}
              </span>
              {item.author?.role === 'owner' && (
                <span className="text-[#C58BA8]">· Chủ thư viện</span>
              )}
              <span className="text-[#A99AAE]">· {formatRelativeTime(item.created_at)}</span>
              {item.is_hidden && <span className="text-[#E07A8E]">· Đang bị ẩn</span>}
            </div>

            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#F1E8EF]/90">
              {item.content}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#A99AAE]">
              <button
                type="button"
                onClick={() => void handleLike(item)}
                className={`inline-flex items-center gap-1.5 transition-colors ${
                  item.liked_by_me ? 'text-[#C58BA8]' : 'hover:text-[#F1E8EF]'
                }`}
              >
                <Heart
                  className={`h-3.5 w-3.5 ${item.liked_by_me ? 'fill-[#C58BA8]' : ''}`}
                  aria-hidden="true"
                />
                <span className="tabular-nums">{item.like_count}</span>
              </button>

              {!isReply && user && (
                <button
                  type="button"
                  onClick={() => {
                    setReplyTargetId((prev) => (prev === item.id ? null : item.id));
                    setReplyContent('');
                  }}
                  className="inline-flex items-center gap-1 transition-colors hover:text-[#F1E8EF]"
                >
                  <Reply className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Trả lời</span>
                </button>
              )}

              {user && user.id !== item.user_id && (
                <button
                  type="button"
                  onClick={() => {
                    setReportTargetId(item.id);
                    setReportReason('');
                  }}
                  className="inline-flex items-center gap-1 transition-colors hover:text-[#E07A8E]"
                >
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Báo cáo</span>
                </button>
              )}

              {isOwner && (
                <button
                  type="button"
                  onClick={() => void handleToggleHide(item)}
                  className="inline-flex items-center gap-1 text-[#C58BA8] hover:underline"
                >
                  {item.is_hidden ? (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" /> Khôi phục
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" /> Ẩn
                    </>
                  )}
                </button>
              )}

              {canDelete && (
                <button
                  type="button"
                  onClick={() => setDeleteTargetId(item.id)}
                  className="inline-flex items-center gap-1 text-[#E07A8E]/90 hover:text-[#E07A8E]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Xóa</span>
                </button>
              )}
            </div>

            {/* Reply Form */}
            {replyTargetId === item.id && (
              <form
                onSubmit={(e) => void handleSubmit(e, item.id)}
                className="mt-3 space-y-2.5"
              >
                <textarea
                  rows={2}
                  maxLength={MAX_LEN}
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  placeholder={`Trả lời ${item.author?.display_name ?? 'độc giả'}...`}
                  className="w-full rounded-lg border border-[#F1E8EF]/15 bg-[#151019] p-3 text-sm text-[#F1E8EF] placeholder:text-[#A99AAE] focus:border-[#C58BA8] focus:outline-none"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReplyTargetId(null)}
                    className="rounded-lg px-3 py-1.5 text-xs text-[#A99AAE] hover:text-[#F1E8EF]"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !replyContent.trim()}
                    className="rounded-lg bg-[#C58BA8] px-3.5 py-1.5 text-xs font-medium text-[#100D13] disabled:opacity-50"
                  >
                    Gửi trả lời
                  </button>
                </div>
              </form>
            )}

            {/* Nested Replies */}
            {item.replies && item.replies.length > 0 && (
              <div>{item.replies.map((r) => renderComment(r, true))}</div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <section className="mt-14 border-t border-[#F1E8EF]/10 pt-10">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-3xl font-medium text-[#F1E8EF]">{heading}</h2>
        <span className="text-xs text-[#A99AAE] tabular-nums">{total} bình luận</span>
      </div>

      {/* Composer */}
      {!isConfigured ? (
        <div className="mt-6 rounded-xl border border-[#F1E8EF]/10 bg-[#151019] p-5 text-sm text-[#A99AAE]">
          Hệ thống bình luận kết nối trực tiếp với Supabase PostgreSQL (bảng{' '}
          <code className="font-mono text-[#C58BA8]">comments</code> và{' '}
          <code className="font-mono text-[#C58BA8]">comment_likes</code>). Điền credentials
          Supabase để đăng và quản lý bình luận thực tế.
        </div>
      ) : user ? (
        <form onSubmit={(e) => void handleSubmit(e, null)} className="mt-6">
          <textarea
            rows={3}
            maxLength={MAX_LEN}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="Chia sẻ cảm nhận của bạn về tác phẩm này..."
            className="w-full rounded-xl border border-[#F1E8EF]/12 bg-[#1C1621] p-4 text-sm text-[#F1E8EF] placeholder:text-[#A99AAE] focus:border-[#C58BA8] focus:outline-none"
          />
          <div className="mt-2.5 flex items-center justify-between">
            <span className="text-xs text-[#A99AAE] tabular-nums">
              {newContent.length} / {MAX_LEN} ký tự
            </span>
            <button
              type="submit"
              disabled={submitting || !newContent.trim()}
              className="rounded-lg bg-[#C58BA8] px-5 py-2 text-sm font-medium text-[#100D13] transition-colors hover:bg-[#D59EB9] disabled:opacity-50"
            >
              {submitting ? 'Đang gửi...' : 'Gửi bình luận'}
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-xl border border-[#F1E8EF]/10 bg-[#1C1621] p-5 sm:flex-row sm:items-center">
          <p className="text-sm text-[#A99AAE]">
            Đăng nhập tài khoản độc giả để tham gia thảo luận, thích và trả lời bình luận.
          </p>
          <Link
            to="/auth"
            className="whitespace-nowrap rounded-lg bg-[#C58BA8] px-4 py-2 text-sm font-medium text-[#100D13] hover:bg-[#D59EB9]"
          >
            Đăng nhập
          </Link>
        </div>
      )}

      {/* List */}
      <div className="mt-6 divide-y divide-[#F1E8EF]/8">
        {loading && comments.length === 0 ? (
          <div className="space-y-4 py-6">
            <div className="h-16 animate-pulse rounded-lg bg-[#1C1621]" />
            <div className="h-16 animate-pulse rounded-lg bg-[#1C1621]" />
          </div>
        ) : comments.length === 0 ? (
          <div className="py-12 text-center">
            <MessageSquare className="mx-auto h-7 w-7 text-[#684568]" aria-hidden="true" />
            <p className="mt-3 text-sm text-[#A99AAE]">
              Chưa có bình luận nào. Hãy là người đầu tiên để lại dấu ấn.
            </p>
          </div>
        ) : (
          comments.map((c) => renderComment(c, false))
        )}
      </div>

      {comments.length < total && (
        <div className="mt-6 text-center">
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              const next = page + 1;
              setPage(next);
              void loadComments(next, true);
            }}
            className="rounded-lg border border-[#F1E8EF]/15 px-5 py-2 text-sm text-[#F1E8EF] hover:bg-[#1C1621]"
          >
            {loading ? 'Đang tải...' : 'Tải thêm bình luận'}
          </button>
        </div>
      )}

      {/* Report Modal */}
      {reportTargetId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#09070B]/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setReportTargetId(null)}
        >
          <form
            onSubmit={(e) => void handleReportSubmit(e)}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#C58BA8]/25 bg-[#1C1621] p-6"
          >
            <h3 className="font-serif text-2xl text-[#F1E8EF]">Báo cáo bình luận</h3>
            <p className="mt-1.5 text-xs text-[#A99AAE]">
              Báo cáo của bạn sẽ được gửi tới mục kiểm duyệt của chủ thư viện.
            </p>
            <textarea
              rows={3}
              required
              maxLength={300}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Mô tả lý do báo cáo (spam, ngôn từ không phù hợp, tiết lộ nội dung...)"
              className="mt-4 w-full rounded-lg border border-[#F1E8EF]/15 bg-[#151019] p-3 text-sm text-[#F1E8EF] placeholder:text-[#A99AAE] focus:border-[#C58BA8] focus:outline-none"
            />
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReportTargetId(null)}
                className="rounded-lg border border-[#F1E8EF]/15 px-4 py-2 text-sm text-[#F1E8EF]"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#8F3D52] px-4 py-2 text-sm font-medium text-[#F1E8EF] hover:bg-[#A64860]"
              >
                Gửi báo cáo
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTargetId)}
        title="Xóa bình luận?"
        description="Bình luận này sẽ bị gỡ khỏi danh sách hiển thị công khai."
        confirmLabel="Xóa bình luận"
        isLoading={deleting}
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setDeleteTargetId(null)}
      />
    </section>
  );
}
