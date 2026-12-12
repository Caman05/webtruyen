import { isSupabaseConfigured, requireSupabase, supabase } from '../lib/supabase';
import {
  PREVIEW_BOOKS,
  PREVIEW_CATEGORIES,
  PREVIEW_CHAPTERS,
  PREVIEW_TAGS,
} from '../lib/previewCatalog';
import { convertImageToWebP, slugify } from '../lib/utils';
import type {
  AdminDashboardStats,
  AgeRating,
  Book,
  BookmarkItem,
  BookStatus,
  BookWithRelations,
  Category,
  Chapter,
  ChapterStatus,
  ChapterSummary,
  CommentItem,
  ExploreFilters,
  FavoriteItem,
  LibraryListType,
  NotificationItem,
  Profile,
  RatingItem,
  ReadingHistoryItem,
  Tag,
} from '../types/database';

type RawBookRow = Book & {
  book_categories?: Array<{ category: Category | null }>;
  book_tags?: Array<{ tag: Tag | null }>;
};

function mapBookWithRelations(row: RawBookRow): BookWithRelations {
  const categories = (row.book_categories ?? [])
    .map((bc) => bc.category)
    .filter((c): c is Category => Boolean(c));
  const tags = (row.book_tags ?? [])
    .map((bt) => bt.tag)
    .filter((t): t is Tag => Boolean(t));
  const { book_categories: _bc, book_tags: _bt, ...rest } = row;
  return {
    ...rest,
    rating_avg: Number(rest.rating_avg ?? 0),
    categories,
    tags,
  };
}

const BOOK_RELATIONS_SELECT = `
  *,
  book_categories(category:categories(*)),
  book_tags(tag:tags(*))
`;

// ============================================================================
// PUBLIC CATALOG QUERIES (Books, Categories, Tags, Chapters)
// ============================================================================

export async function fetchCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured || !supabase) return PREVIEW_CATEGORIES;
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Category[];
}

export async function fetchTags(): Promise<Tag[]> {
  if (!isSupabaseConfigured || !supabase) return PREVIEW_TAGS;
  const { data, error } = await supabase.from('tags').select('*').order('name', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Tag[];
}

export async function fetchHomepageCollections(): Promise<{
  featured: BookWithRelations[];
  recentlyUpdated: BookWithRelations[];
  trending: BookWithRelations[];
  editorsChoice: BookWithRelations[];
  completed: BookWithRelations[];
  darkRomance: BookWithRelations[];
  recentlyAdded: BookWithRelations[];
}> {
  if (!isSupabaseConfigured || !supabase) {
    const books = PREVIEW_BOOKS;
    return {
      featured: books.filter((b) => b.is_featured),
      recentlyUpdated: [...books].sort((a, b) => b.updated_at.localeCompare(a.updated_at)),
      trending: [...books].sort((a, b) => b.view_count - a.view_count),
      editorsChoice: books.filter((b) => b.is_editors_choice),
      completed: books.filter((b) => b.status === 'completed'),
      darkRomance: books.filter((b) => b.is_dark_romance_collection),
      recentlyAdded: [...books].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    };
  }

  const { data, error } = await supabase
    .from('books')
    .select(BOOK_RELATIONS_SELECT)
    .eq('is_published', true)
    .order('updated_at', { ascending: false })
    .limit(40);

  if (error) throw new Error(error.message);
  const all = ((data ?? []) as unknown as RawBookRow[]).map(mapBookWithRelations);

  return {
    featured: all.filter((b) => b.is_featured).slice(0, 6),
    recentlyUpdated: [...all].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 8),
    trending: [...all].sort((a, b) => b.view_count - a.view_count).slice(0, 8),
    editorsChoice: all.filter((b) => b.is_editors_choice).slice(0, 6),
    completed: all.filter((b) => b.status === 'completed').slice(0, 8),
    darkRomance: all.filter((b) => b.is_dark_romance_collection).slice(0, 8),
    recentlyAdded: [...all].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8),
  };
}

export async function fetchExploreBooks(filters: ExploreFilters): Promise<{
  books: BookWithRelations[];
  total: number;
}> {
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 12;

  if (!isSupabaseConfigured || !supabase) {
    let list = [...PREVIEW_BOOKS];
    if (filters.query?.trim()) {
      const q = filters.query.trim().toLowerCase();
      list = list.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author_name.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q) ||
          b.tags.some((t) => t.name.toLowerCase().includes(q))
      );
    }
    if (filters.categorySlug) {
      list = list.filter((b) => b.categories.some((c) => c.slug === filters.categorySlug));
    }
    if (filters.tagSlug) {
      list = list.filter((b) => b.tags.some((t) => t.slug === filters.tagSlug));
    }
    if (filters.status) {
      list = list.filter((b) => b.status === filters.status);
    }
    if (filters.ageRating) {
      list = list.filter((b) => b.age_rating === filters.ageRating);
    }
    const sortBy = filters.sortBy ?? 'updated_at';
    list.sort((a, b) => {
      if (sortBy === 'view_count') return b.view_count - a.view_count;
      if (sortBy === 'favorite_count') return b.favorite_count - a.favorite_count;
      if (sortBy === 'rating_avg') return b.rating_avg - a.rating_avg;
      if (sortBy === 'created_at') return b.created_at.localeCompare(a.created_at);
      return b.updated_at.localeCompare(a.updated_at);
    });
    const start = (page - 1) * pageSize;
    return { books: list.slice(start, start + pageSize), total: list.length };
  }

  // If filtering by category or tag slug, resolve matching book IDs cleanly
  let filteredBookIds: string[] | null = null;

  if (filters.categorySlug) {
    const { data: cat } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', filters.categorySlug)
      .maybeSingle();
    if (!cat) return { books: [], total: 0 };
    const { data: links } = await supabase
      .from('book_categories')
      .select('book_id')
      .eq('category_id', cat.id);
    filteredBookIds = (links ?? []).map((l) => l.book_id as string);
    if (filteredBookIds.length === 0) return { books: [], total: 0 };
  }

  if (filters.tagSlug) {
    const { data: tag } = await supabase
      .from('tags')
      .select('id')
      .eq('slug', filters.tagSlug)
      .maybeSingle();
    if (!tag) return { books: [], total: 0 };
    const { data: links } = await supabase
      .from('book_tags')
      .select('book_id')
      .eq('tag_id', tag.id);
    const tagIds = (links ?? []).map((l) => l.book_id as string);
    filteredBookIds = filteredBookIds
      ? filteredBookIds.filter((id) => tagIds.includes(id))
      : tagIds;
    if (filteredBookIds.length === 0) return { books: [], total: 0 };
  }

  let query = supabase
    .from('books')
    .select(BOOK_RELATIONS_SELECT, { count: 'exact' })
    .eq('is_published', true);

  if (filteredBookIds) {
    query = query.in('id', filteredBookIds);
  }
  if (filters.status) {
    query = query.eq('status', filters.status);
  }
  if (filters.ageRating) {
    query = query.eq('age_rating', filters.ageRating);
  }
  if (filters.query?.trim()) {
    const safeTerm = filters.query.trim().replace(/[,%()]/g, ' ');
    query = query.or(
      `title.ilike.%${safeTerm}%,author_name.ilike.%${safeTerm}%,description.ilike.%${safeTerm}%`
    );
  }

  const sortCol = filters.sortBy ?? 'updated_at';
  query = query.order(sortCol, { ascending: false });

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, count, error } = await query.range(from, to);
  if (error) throw new Error(error.message);

  return {
    books: ((data ?? []) as unknown as RawBookRow[]).map(mapBookWithRelations),
    total: count ?? 0,
  };
}

export async function fetchBookBySlug(slug: string): Promise<{
  book: BookWithRelations | null;
  chapters: ChapterSummary[];
  similarBooks: BookWithRelations[];
}> {
  if (!isSupabaseConfigured || !supabase) {
    const found = PREVIEW_BOOKS.find((b) => b.slug === slug) ?? null;
    if (!found) return { book: null, chapters: [], similarBooks: [] };
    const chapters = (PREVIEW_CHAPTERS[found.id] ?? []).map(({ content: _c, ...rest }) => rest);
    const similarBooks = PREVIEW_BOOKS.filter((b) => b.id !== found.id).slice(0, 4);
    return { book: found, chapters, similarBooks };
  }

  const { data, error } = await supabase
    .from('books')
    .select(BOOK_RELATIONS_SELECT)
    .eq('slug', slug)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return { book: null, chapters: [], similarBooks: [] };

  const book = mapBookWithRelations(data as unknown as RawBookRow);

  const [chaptersRes, similarRes] = await Promise.all([
    supabase
      .from('chapters')
      .select(
        'id, book_id, chapter_number, title, slug, word_count, status, author_note, view_count, sort_order, published_at, created_at, updated_at'
      )
      .eq('book_id', book.id)
      .eq('status', 'published')
      .order('sort_order', { ascending: true })
      .order('chapter_number', { ascending: true }),
    supabase
      .from('books')
      .select(BOOK_RELATIONS_SELECT)
      .eq('is_published', true)
      .neq('id', book.id)
      .order('view_count', { ascending: false })
      .limit(4),
  ]);

  if (chaptersRes.error) throw new Error(chaptersRes.error.message);

  return {
    book,
    chapters: (chaptersRes.data ?? []) as ChapterSummary[],
    similarBooks: ((similarRes.data ?? []) as unknown as RawBookRow[]).map(mapBookWithRelations),
  };
}

export async function fetchChapterForReading(
  bookSlug: string,
  chapterNumber: number
): Promise<{
  book: BookWithRelations | null;
  chapter: Chapter | null;
  allChapters: ChapterSummary[];
}> {
  if (!isSupabaseConfigured || !supabase) {
    const book = PREVIEW_BOOKS.find((b) => b.slug === bookSlug) ?? null;
    if (!book) return { book: null, chapter: null, allChapters: [] };
    const list = PREVIEW_CHAPTERS[book.id] ?? [];
    const chapter = list.find((c) => c.chapter_number === chapterNumber) ?? list[0] ?? null;
    const allChapters = list.map(({ content: _c, ...rest }) => rest);
    return { book, chapter, allChapters };
  }

  const { data: bookRow, error: bookErr } = await supabase
    .from('books')
    .select(BOOK_RELATIONS_SELECT)
    .eq('slug', bookSlug)
    .maybeSingle();

  if (bookErr) throw new Error(bookErr.message);
  if (!bookRow) return { book: null, chapter: null, allChapters: [] };
  const book = mapBookWithRelations(bookRow as unknown as RawBookRow);

  const [chapterRes, listRes] = await Promise.all([
    supabase
      .from('chapters')
      .select('*')
      .eq('book_id', book.id)
      .eq('chapter_number', chapterNumber)
      .maybeSingle(),
    supabase
      .from('chapters')
      .select(
        'id, book_id, chapter_number, title, slug, word_count, status, author_note, view_count, sort_order, published_at, created_at, updated_at'
      )
      .eq('book_id', book.id)
      .eq('status', 'published')
      .order('sort_order', { ascending: true })
      .order('chapter_number', { ascending: true }),
  ]);

  if (chapterRes.error) throw new Error(chapterRes.error.message);
  return {
    book,
    chapter: (chapterRes.data as Chapter | null) ?? null,
    allChapters: (listRes.data ?? []) as ChapterSummary[],
  };
}

export async function recordBookView(bookId: string): Promise<void> {
  if (!supabase) return;
  await supabase.rpc('increment_book_view', { p_book_id: bookId });
}

export async function recordChapterView(chapterId: string): Promise<void> {
  if (!supabase) return;
  await supabase.rpc('increment_chapter_view', { p_chapter_id: chapterId });
}

// ============================================================================
// PERSONAL LIBRARY, FAVORITES, RATINGS & READING HISTORY
// ============================================================================

export async function fetchUserBookState(
  userId: string,
  bookId: string
): Promise<{
  isFavorite: boolean;
  bookmarks: BookmarkItem[];
  userRating: RatingItem | null;
  history: ReadingHistoryItem | null;
}> {
  const client = requireSupabase();
  const [favRes, bmRes, rateRes, histRes] = await Promise.all([
    client.from('favorites').select('id').eq('user_id', userId).eq('book_id', bookId).maybeSingle(),
    client.from('bookmarks').select('*').eq('user_id', userId).eq('book_id', bookId),
    client.from('ratings').select('*').eq('user_id', userId).eq('book_id', bookId).maybeSingle(),
    client
      .from('reading_history')
      .select('*')
      .eq('user_id', userId)
      .eq('book_id', bookId)
      .maybeSingle(),
  ]);

  return {
    isFavorite: Boolean(favRes.data),
    bookmarks: (bmRes.data ?? []) as BookmarkItem[],
    userRating: (rateRes.data as RatingItem | null) ?? null,
    history: (histRes.data as ReadingHistoryItem | null) ?? null,
  };
}

export async function toggleFavorite(
  userId: string,
  bookId: string,
  currentlyFavorite: boolean
): Promise<boolean> {
  const client = requireSupabase();
  if (currentlyFavorite) {
    const { error } = await client
      .from('favorites')
      .delete()
      .eq('user_id', userId)
      .eq('book_id', bookId);
    if (error) throw new Error(error.message);
    return false;
  }
  const { error } = await client.from('favorites').insert({ user_id: userId, book_id: bookId });
  if (error) throw new Error(error.message);
  return true;
}

export async function upsertBookmark(params: {
  userId: string;
  bookId: string;
  listType: LibraryListType;
  chapterId?: string | null;
  scrollPosition?: number;
  note?: string;
}): Promise<BookmarkItem> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('bookmarks')
    .upsert(
      {
        user_id: params.userId,
        book_id: params.bookId,
        list_type: params.listType,
        chapter_id: params.chapterId ?? null,
        scroll_position: params.scrollPosition ?? 0,
        note: params.note ?? '',
      },
      { onConflict: 'user_id,book_id,list_type' }
    )
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as BookmarkItem;
}

export async function removeBookmark(bookmarkId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('bookmarks').delete().eq('id', bookmarkId);
  if (error) throw new Error(error.message);
}

export async function upsertRating(
  userId: string,
  bookId: string,
  score: number,
  review = ''
): Promise<RatingItem> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('ratings')
    .upsert(
      {
        user_id: userId,
        book_id: bookId,
        score,
        review: review.trim().slice(0, 1000),
      },
      { onConflict: 'user_id,book_id' }
    )
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as RatingItem;
}

export async function upsertReadingHistory(params: {
  userId: string;
  bookId: string;
  chapterId: string;
  chapterNumber: number;
  scrollPosition: number;
  progressPercent: number;
}): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('reading_history').upsert(
    {
      user_id: params.userId,
      book_id: params.bookId,
      chapter_id: params.chapterId,
      chapter_number: params.chapterNumber,
      scroll_position: Math.max(0, Math.round(params.scrollPosition)),
      progress_percent: Math.min(100, Math.max(0, Number(params.progressPercent.toFixed(2)))),
      last_read_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,book_id' }
  );
  if (error) throw new Error(error.message);
}

export async function fetchReadingHistory(userId: string): Promise<ReadingHistoryItem[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('reading_history')
    .select(
      `
      *,
      book:books(*),
      chapter:chapters(id, book_id, chapter_number, title, slug, word_count, status, author_note, view_count, sort_order, published_at, created_at, updated_at)
    `
    )
    .eq('user_id', userId)
    .order('last_read_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as ReadingHistoryItem[];
}

export async function deleteReadingHistoryItem(id: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('reading_history').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function clearReadingHistory(userId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('reading_history').delete().eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export async function fetchPersonalLibrary(userId: string): Promise<{
  bookmarks: BookmarkItem[];
  favorites: FavoriteItem[];
  historyByBookId: Record<string, ReadingHistoryItem>;
}> {
  const client = requireSupabase();
  const [bmRes, favRes, histRes] = await Promise.all([
    client
      .from('bookmarks')
      .select(
        `
        *,
        book:books(*),
        chapter:chapters(id, book_id, chapter_number, title, slug, word_count, status, author_note, view_count, sort_order, published_at, created_at, updated_at)
      `
      )
      .eq('user_id', userId)
      .order('updated_at', { ascending: false }),
    client
      .from('favorites')
      .select('*, book:books(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    client.from('reading_history').select('*').eq('user_id', userId),
  ]);

  if (bmRes.error) throw new Error(bmRes.error.message);
  if (favRes.error) throw new Error(favRes.error.message);

  const historyByBookId: Record<string, ReadingHistoryItem> = {};
  for (const h of (histRes.data ?? []) as ReadingHistoryItem[]) {
    historyByBookId[h.book_id] = h;
  }

  return {
    bookmarks: (bmRes.data ?? []) as unknown as BookmarkItem[],
    favorites: (favRes.data ?? []) as unknown as FavoriteItem[],
    historyByBookId,
  };
}

// ============================================================================
// COMMENTS & MODERATION
// ============================================================================

export async function fetchComments(params: {
  bookId: string;
  chapterId?: string | null;
  currentUserId?: string | null;
  page?: number;
  pageSize?: number;
}): Promise<{ comments: CommentItem[]; total: number }> {
  if (!isSupabaseConfigured || !supabase) {
    return { comments: [], total: 0 };
  }

  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? 15;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('comments')
    .select(
      `
      *,
      author:profiles(id, display_name, avatar_url, role)
    `,
      { count: 'exact' }
    )
    .eq('book_id', params.bookId)
    .is('parent_id', null)
    .eq('is_deleted', false)
    .order('created_at', { ascending: false });

  if (params.chapterId) {
    query = query.eq('chapter_id', params.chapterId);
  } else {
    query = query.is('chapter_id', null);
  }

  const { data: parents, count, error } = await query.range(from, to);
  if (error) throw new Error(error.message);

  const parentList = (parents ?? []) as unknown as CommentItem[];
  const parentIds = parentList.map((c) => c.id);

  let replies: CommentItem[] = [];
  if (parentIds.length > 0) {
    const { data: replyRows, error: replyErr } = await supabase
      .from('comments')
      .select('*, author:profiles(id, display_name, avatar_url, role)')
      .in('parent_id', parentIds)
      .eq('is_deleted', false)
      .order('created_at', { ascending: true });
    if (replyErr) throw new Error(replyErr.message);
    replies = (replyRows ?? []) as unknown as CommentItem[];
  }

  const allIds = [...parentIds, ...replies.map((r) => r.id)];
  const likedSet = new Set<string>();
  if (params.currentUserId && allIds.length > 0) {
    const { data: likes } = await supabase
      .from('comment_likes')
      .select('comment_id')
      .eq('user_id', params.currentUserId)
      .in('comment_id', allIds);
    for (const row of likes ?? []) {
      likedSet.add(row.comment_id as string);
    }
  }

  const repliesByParent: Record<string, CommentItem[]> = {};
  for (const r of replies) {
    if (!r.parent_id) continue;
    const enriched = { ...r, liked_by_me: likedSet.has(r.id) };
    repliesByParent[r.parent_id] = [...(repliesByParent[r.parent_id] ?? []), enriched];
  }

  const comments = parentList.map((c) => ({
    ...c,
    liked_by_me: likedSet.has(c.id),
    replies: repliesByParent[c.id] ?? [],
  }));

  return { comments, total: count ?? 0 };
}

export async function createComment(params: {
  userId: string;
  bookId: string;
  chapterId?: string | null;
  parentId?: string | null;
  content: string;
}): Promise<CommentItem> {
  const trimmed = params.content.trim();
  if (!trimmed) throw new Error('Nội dung bình luận không được để trống.');
  if (trimmed.length > 2000) throw new Error('Bình luận không được vượt quá 2.000 ký tự.');

  const client = requireSupabase();
  const { data, error } = await client
    .from('comments')
    .insert({
      user_id: params.userId,
      book_id: params.bookId,
      chapter_id: params.chapterId ?? null,
      parent_id: params.parentId ?? null,
      content: trimmed,
    })
    .select('*, author:profiles(id, display_name, avatar_url, role)')
    .single();
  if (error) throw new Error(error.message);
  return { ...(data as unknown as CommentItem), liked_by_me: false, replies: [] };
}

export async function toggleCommentLike(
  userId: string,
  commentId: string,
  currentlyLiked: boolean
): Promise<boolean> {
  const client = requireSupabase();
  if (currentlyLiked) {
    const { error } = await client
      .from('comment_likes')
      .delete()
      .eq('user_id', userId)
      .eq('comment_id', commentId);
    if (error) throw new Error(error.message);
    return false;
  }
  const { error } = await client
    .from('comment_likes')
    .insert({ user_id: userId, comment_id: commentId });
  if (error) throw new Error(error.message);
  return true;
}

export async function reportComment(commentId: string, reason: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.rpc('report_comment', {
    p_comment_id: commentId,
    p_reason: reason.trim(),
  });
  if (error) throw new Error(error.message);
}

export async function deleteOwnComment(commentId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('comments')
    .update({ is_deleted: true })
    .eq('id', commentId);
  if (error) throw new Error(error.message);
}

// ============================================================================
// USER PROFILE, AVATAR & NOTIFICATIONS
// ============================================================================

export async function updateUserProfile(
  userId: string,
  updates: { display_name: string; username?: string | null; bio: string; avatar_url?: string | null }
): Promise<Profile> {
  const client = requireSupabase();
  const payload: Record<string, unknown> = {
    display_name: updates.display_name.trim(),
    bio: updates.bio.trim().slice(0, 500),
    username: updates.username?.trim() ? updates.username.trim() : null,
  };
  if (updates.avatar_url !== undefined) {
    payload.avatar_url = updates.avatar_url;
  }
  const { data, error } = await client
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as Profile;
}

export async function uploadUserAvatar(userId: string, file: File): Promise<string> {
  const client = requireSupabase();
  const { blob, ext, mime } = await convertImageToWebP(file, 400, 0.85);
  const path = `${userId}/avatar-${Date.now()}.${ext}`;
  const { error } = await client.storage.from('avatars').upload(path, blob, {
    contentType: mime,
    upsert: true,
  });
  if (error) throw new Error(error.message);
  const { data } = client.storage.from('avatars').getPublicUrl(path);
  return data.publicUrl;
}

export async function fetchUserNotifications(userId: string): Promise<NotificationItem[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) throw new Error(error.message);
  return (data ?? []) as NotificationItem[];
}

export async function markNotificationRead(id: string): Promise<void> {
  const client = requireSupabase();
  await client.from('notifications').update({ is_read: true }).eq('id', id);
}

// ============================================================================
// OWNER-ONLY ADMIN SERVICES (Protected by PostgreSQL RLS + is_owner())
// ============================================================================

export async function fetchAdminStats(): Promise<AdminDashboardStats> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('get_admin_dashboard_stats');
  if (error) throw new Error(error.message);
  return data as AdminDashboardStats;
}

export async function fetchAllBooksForAdmin(): Promise<BookWithRelations[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('books')
    .select(BOOK_RELATIONS_SELECT)
    .order('updated_at', { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as RawBookRow[]).map(mapBookWithRelations);
}

export async function uploadBookCover(file: File): Promise<string> {
  const client = requireSupabase();
  const { blob, ext, mime } = await convertImageToWebP(file, 900, 0.86);
  const fileName = `cover-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const { error } = await client.storage.from('covers').upload(fileName, blob, {
    contentType: mime,
    upsert: false,
  });
  if (error) throw new Error(error.message);
  const { data } = client.storage.from('covers').getPublicUrl(fileName);
  return data.publicUrl;
}

export interface BookInputPayload {
  title: string;
  slug?: string;
  author_name: string;
  description: string;
  cover_url: string | null;
  status: BookStatus;
  age_rating: AgeRating;
  content_warning: string;
  is_featured: boolean;
  is_editors_choice: boolean;
  is_dark_romance_collection: boolean;
  is_published: boolean;
  categoryIds: string[];
  tagIds: string[];
}

export async function saveBookAdmin(
  payload: BookInputPayload,
  existingBookId?: string
): Promise<Book> {
  const client = requireSupabase();
  const cleanSlug = slugify(payload.slug?.trim() || payload.title);
  if (!cleanSlug) throw new Error('Tiêu đề truyện không hợp lệ để tạo đường dẫn.');

  const dbPayload = {
    title: payload.title.trim(),
    slug: cleanSlug,
    author_name: payload.author_name.trim(),
    description: payload.description.trim(),
    cover_url: payload.cover_url,
    status: payload.status,
    age_rating: payload.age_rating,
    content_warning: payload.content_warning.trim(),
    is_featured: payload.is_featured,
    is_editors_choice: payload.is_editors_choice,
    is_dark_romance_collection: payload.is_dark_romance_collection,
    is_published: payload.is_published,
    published_at: payload.is_published ? new Date().toISOString() : null,
  };

  let book: Book;
  if (existingBookId) {
    const { data, error } = await client
      .from('books')
      .update(dbPayload)
      .eq('id', existingBookId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    book = data as Book;
  } else {
    const { data, error } = await client.from('books').insert(dbPayload).select('*').single();
    if (error) throw new Error(error.message);
    book = data as Book;
  }

  // Sync categories pivot
  await client.from('book_categories').delete().eq('book_id', book.id);
  if (payload.categoryIds.length > 0) {
    const { error } = await client.from('book_categories').insert(
      payload.categoryIds.map((category_id) => ({ book_id: book.id, category_id }))
    );
    if (error) throw new Error(error.message);
  }

  // Sync tags pivot
  await client.from('book_tags').delete().eq('book_id', book.id);
  if (payload.tagIds.length > 0) {
    const { error } = await client.from('book_tags').insert(
      payload.tagIds.map((tag_id) => ({ book_id: book.id, tag_id }))
    );
    if (error) throw new Error(error.message);
  }

  return book;
}

export async function deleteBookAdmin(bookId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('books').delete().eq('id', bookId);
  if (error) throw new Error(error.message);
}

export async function fetchChaptersForAdmin(bookId: string): Promise<Chapter[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('chapters')
    .select('*')
    .eq('book_id', bookId)
    .order('sort_order', { ascending: true })
    .order('chapter_number', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Chapter[];
}

export interface ChapterInputPayload {
  book_id: string;
  chapter_number: number;
  title: string;
  content: string;
  status: ChapterStatus;
  author_note: string;
  sort_order: number;
}

export async function saveChapterAdmin(
  payload: ChapterInputPayload,
  existingChapterId?: string
): Promise<Chapter> {
  const client = requireSupabase();
  const baseSlug = slugify(payload.title) || `chuong-${payload.chapter_number}`;
  const slug = `chuong-${payload.chapter_number}-${baseSlug}`.slice(0, 120);

  const dbPayload = {
    book_id: payload.book_id,
    chapter_number: payload.chapter_number,
    title: payload.title.trim(),
    slug,
    content: payload.content,
    status: payload.status,
    author_note: payload.author_note.trim(),
    sort_order: payload.sort_order,
  };

  if (existingChapterId) {
    const { data, error } = await client
      .from('chapters')
      .update(dbPayload)
      .eq('id', existingChapterId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as Chapter;
  }

  const { data, error } = await client.from('chapters').insert(dbPayload).select('*').single();
  if (error) throw new Error(error.message);
  return data as Chapter;
}

export async function deleteChapterAdmin(chapterId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('chapters').delete().eq('id', chapterId);
  if (error) throw new Error(error.message);
}

export async function reorderChaptersAdmin(
  chapters: Array<{ id: string; sort_order: number }>
): Promise<void> {
  const client = requireSupabase();
  await Promise.all(
    chapters.map((ch) =>
      client.from('chapters').update({ sort_order: ch.sort_order }).eq('id', ch.id)
    )
  );
}

export async function createCategoryAdmin(name: string, description: string): Promise<Category> {
  const client = requireSupabase();
  const slug = slugify(name);
  const { data, error } = await client
    .from('categories')
    .insert({ name: name.trim(), slug, description: description.trim() })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as Category;
}

export async function deleteCategoryAdmin(id: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('categories').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function createTagAdmin(name: string): Promise<Tag> {
  const client = requireSupabase();
  const slug = slugify(name);
  const { data, error } = await client
    .from('tags')
    .insert({ name: name.trim(), slug })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as Tag;
}

export async function deleteTagAdmin(id: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('tags').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function fetchCommentsForAdmin(onlyReported = false): Promise<CommentItem[]> {
  const client = requireSupabase();
  let query = client
    .from('comments')
    .select('*, author:profiles(id, display_name, avatar_url, role), book:books(id, title, slug)')
    .order('created_at', { ascending: false })
    .limit(100);
  if (onlyReported) {
    query = query.eq('is_reported', true);
  }
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as CommentItem[];
}

export async function moderateCommentAdmin(
  commentId: string,
  action: 'hide' | 'restore' | 'delete' | 'clear_report'
): Promise<void> {
  const client = requireSupabase();
  if (action === 'hide') {
    const { error } = await client
      .from('comments')
      .update({ is_hidden: true })
      .eq('id', commentId);
    if (error) throw new Error(error.message);
  } else if (action === 'restore') {
    const { error } = await client
      .from('comments')
      .update({ is_hidden: false, is_deleted: false, is_reported: false, report_reason: null })
      .eq('id', commentId);
    if (error) throw new Error(error.message);
  } else if (action === 'delete') {
    const { error } = await client
      .from('comments')
      .update({ is_deleted: true })
      .eq('id', commentId);
    if (error) throw new Error(error.message);
  } else if (action === 'clear_report') {
    const { error } = await client
      .from('comments')
      .update({ is_reported: false, report_reason: null })
      .eq('id', commentId);
    if (error) throw new Error(error.message);
  }
}
