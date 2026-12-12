export type UserRole = 'owner' | 'reader';
export type BookStatus = 'ongoing' | 'completed' | 'hiatus';
export type AgeRating = 'general' | '16+' | '18+';
export type ChapterStatus = 'draft' | 'published';
export type LibraryListType = 'reading' | 'want_to_read' | 'completed' | 'saved';
export type ReadingTheme = 'dark' | 'midnight' | 'sepia' | 'light';
export type ReadingFont = 'vietnam' | 'cormorant' | 'serif';
export type ReadingMode = 'scroll' | 'paginated';

export interface Profile {
  id: string;
  username: string | null;
  display_name: string;
  avatar_url: string | null;
  bio: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  created_at: string;
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
  created_at: string;
}

export interface Book {
  id: string;
  slug: string;
  title: string;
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
  view_count: number;
  favorite_count: number;
  rating_avg: number;
  rating_count: number;
  chapter_count: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookWithRelations extends Book {
  categories: Category[];
  tags: Tag[];
}

export interface Chapter {
  id: string;
  book_id: string;
  chapter_number: number;
  title: string;
  slug: string;
  content: string;
  word_count: number;
  status: ChapterStatus;
  author_note: string;
  view_count: number;
  sort_order: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export type ChapterSummary = Omit<Chapter, 'content'>;

export interface ReadingHistoryItem {
  id: string;
  user_id: string;
  book_id: string;
  chapter_id: string;
  chapter_number: number;
  scroll_position: number;
  progress_percent: number;
  last_read_at: string;
  book?: Book;
  chapter?: ChapterSummary;
}

export interface BookmarkItem {
  id: string;
  user_id: string;
  book_id: string;
  chapter_id: string | null;
  list_type: LibraryListType;
  note: string;
  scroll_position: number;
  created_at: string;
  updated_at: string;
  book?: Book;
  chapter?: ChapterSummary | null;
}

export interface FavoriteItem {
  id: string;
  user_id: string;
  book_id: string;
  created_at: string;
  book?: Book;
}

export interface CommentItem {
  id: string;
  user_id: string;
  book_id: string;
  chapter_id: string | null;
  parent_id: string | null;
  content: string;
  is_hidden: boolean;
  is_deleted: boolean;
  is_reported: boolean;
  report_reason: string | null;
  report_count: number;
  like_count: number;
  created_at: string;
  updated_at: string;
  author?: Pick<Profile, 'id' | 'display_name' | 'avatar_url' | 'role'>;
  book?: Pick<Book, 'id' | 'title' | 'slug'>;
  liked_by_me?: boolean;
  replies?: CommentItem[];
}

export interface RatingItem {
  id: string;
  user_id: string;
  book_id: string;
  score: number;
  review: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  type: 'new_chapter' | 'comment_reply' | 'system' | 'moderation';
  title: string;
  body: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface ReaderSettings {
  fontSize: number;
  lineHeight: number;
  fontFamily: ReadingFont;
  theme: ReadingTheme;
  readingMode: ReadingMode;
}

export interface ExploreFilters {
  query?: string;
  categorySlug?: string;
  tagSlug?: string;
  status?: BookStatus | '';
  ageRating?: AgeRating | '';
  sortBy?: 'updated_at' | 'view_count' | 'favorite_count' | 'rating_avg' | 'created_at';
  page?: number;
  pageSize?: number;
}

export interface AdminDashboardStats {
  total_books: number;
  published_books: number;
  total_chapters: number;
  draft_chapters: number;
  total_views: number;
  total_readers: number;
  total_comments: number;
  reported_comments: number;
  total_favorites: number;
}
