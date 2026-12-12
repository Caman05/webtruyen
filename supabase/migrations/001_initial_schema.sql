-- ============================================================================
-- MIDNIGHT — PERSONAL FICTION LIBRARY
-- Migration 001: Core Schema, Constraints, Indexes, and Integrity Triggers
-- ============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Private schema NOT exposed via PostgREST API (stores single OWNER UID securely)
CREATE SCHEMA IF NOT EXISTS private;

REVOKE ALL ON SCHEMA private FROM PUBLIC;
REVOKE ALL ON SCHEMA private FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS private.owner_config (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  owner_uid UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  configured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Helper: Generic updated_at trigger function
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE,
  display_name TEXT NOT NULL DEFAULT 'Độc giả Midnight',
  avatar_url TEXT,
  bio TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'reader' CHECK (role IN ('owner', 'reader')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT username_format CHECK (
    username IS NULL OR username ~ '^[a-zA-Z0-9_.-]{3,32}$'
  ),
  CONSTRAINT bio_max_len CHECK (char_length(bio) <= 500),
  CONSTRAINT display_name_len CHECK (char_length(trim(display_name)) BETWEEN 1 AND 80)
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);

-- ============================================================================
-- 2. BOOKS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  author_name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  cover_url TEXT,
  status TEXT NOT NULL DEFAULT 'ongoing' CHECK (status IN ('ongoing', 'completed', 'hiatus')),
  age_rating TEXT NOT NULL DEFAULT 'general' CHECK (age_rating IN ('general', '16+', '18+')),
  content_warning TEXT DEFAULT '',
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_editors_choice BOOLEAN NOT NULL DEFAULT FALSE,
  is_dark_romance_collection BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  view_count BIGINT NOT NULL DEFAULT 0 CHECK (view_count >= 0),
  favorite_count INTEGER NOT NULL DEFAULT 0 CHECK (favorite_count >= 0),
  rating_avg NUMERIC(3,2) NOT NULL DEFAULT 0.00 CHECK (rating_avg >= 0 AND rating_avg <= 5),
  rating_count INTEGER NOT NULL DEFAULT 0 CHECK (rating_count >= 0),
  chapter_count INTEGER NOT NULL DEFAULT 0 CHECK (chapter_count >= 0),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT book_slug_format CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  CONSTRAINT book_title_len CHECK (char_length(trim(title)) BETWEEN 1 AND 180)
);

CREATE INDEX IF NOT EXISTS idx_books_published_updated ON public.books(is_published, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_books_published_views ON public.books(is_published, view_count DESC);
CREATE INDEX IF NOT EXISTS idx_books_published_favorites ON public.books(is_published, favorite_count DESC);
CREATE INDEX IF NOT EXISTS idx_books_published_rating ON public.books(is_published, rating_avg DESC);
CREATE INDEX IF NOT EXISTS idx_books_status_age ON public.books(status, age_rating) WHERE is_published = TRUE;
CREATE INDEX IF NOT EXISTS idx_books_featured ON public.books(is_featured) WHERE is_published = TRUE AND is_featured = TRUE;
CREATE INDEX IF NOT EXISTS idx_books_title_trgm ON public.books USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_books_author_trgm ON public.books USING gin (author_name gin_trgm_ops);

-- ============================================================================
-- 3. CHAPTERS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.chapters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  chapter_number INTEGER NOT NULL CHECK (chapter_number > 0),
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  word_count INTEGER NOT NULL DEFAULT 0 CHECK (word_count >= 0),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  author_note TEXT DEFAULT '',
  view_count BIGINT NOT NULL DEFAULT 0 CHECK (view_count >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (book_id, chapter_number),
  UNIQUE (book_id, slug),
  CONSTRAINT chapter_title_len CHECK (char_length(trim(title)) BETWEEN 1 AND 200)
);

CREATE INDEX IF NOT EXISTS idx_chapters_book_order ON public.chapters(book_id, sort_order ASC, chapter_number ASC);
CREATE INDEX IF NOT EXISTS idx_chapters_book_status ON public.chapters(book_id, status, chapter_number ASC);

-- ============================================================================
-- 4. CATEGORIES & 5. BOOK_CATEGORIES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT category_slug_format CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

CREATE TABLE IF NOT EXISTS public.book_categories (
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  PRIMARY KEY (book_id, category_id)
);

CREATE INDEX IF NOT EXISTS idx_book_categories_category ON public.book_categories(category_id);

-- ============================================================================
-- 6. TAGS & 7. BOOK_TAGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT tag_slug_format CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

CREATE TABLE IF NOT EXISTS public.book_tags (
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  PRIMARY KEY (book_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_book_tags_tag ON public.book_tags(tag_id);

-- ============================================================================
-- 8. READING_HISTORY
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.reading_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  chapter_id UUID NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
  chapter_number INTEGER NOT NULL CHECK (chapter_number > 0),
  scroll_position DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK (scroll_position >= 0),
  progress_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (progress_percent >= 0 AND progress_percent <= 100),
  last_read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, book_id)
);

CREATE INDEX IF NOT EXISTS idx_reading_history_user_recent ON public.reading_history(user_id, last_read_at DESC);

-- ============================================================================
-- 9. BOOKMARKS (Personal Library Lists + In-Chapter Bookmarks)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  chapter_id UUID REFERENCES public.chapters(id) ON DELETE SET NULL,
  list_type TEXT NOT NULL DEFAULT 'saved' CHECK (list_type IN ('reading', 'want_to_read', 'completed', 'saved')),
  note TEXT DEFAULT '',
  scroll_position DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK (scroll_position >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, book_id, list_type)
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_user_list ON public.bookmarks(user_id, list_type, updated_at DESC);

-- ============================================================================
-- 10. FAVORITES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, book_id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_user ON public.favorites(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_favorites_book ON public.favorites(book_id);

-- ============================================================================
-- 11. COMMENTS & 12. COMMENT_LIKES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  chapter_id UUID REFERENCES public.chapters(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.comments(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  is_reported BOOLEAN NOT NULL DEFAULT FALSE,
  report_reason TEXT,
  report_count INTEGER NOT NULL DEFAULT 0 CHECK (report_count >= 0),
  like_count INTEGER NOT NULL DEFAULT 0 CHECK (like_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT comment_content_len CHECK (char_length(trim(content)) BETWEEN 1 AND 2000)
);

CREATE INDEX IF NOT EXISTS idx_comments_book_created ON public.comments(book_id, created_at DESC) WHERE chapter_id IS NULL;
CREATE INDEX IF NOT EXISTS idx_comments_chapter_created ON public.comments(chapter_id, created_at DESC) WHERE chapter_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_comments_parent ON public.comments(parent_id) WHERE parent_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_comments_reported ON public.comments(is_reported, created_at DESC) WHERE is_reported = TRUE;

CREATE TABLE IF NOT EXISTS public.comment_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  comment_id UUID NOT NULL REFERENCES public.comments(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, comment_id)
);

CREATE INDEX IF NOT EXISTS idx_comment_likes_comment ON public.comment_likes(comment_id);

-- ============================================================================
-- 13. RATINGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  score SMALLINT NOT NULL CHECK (score BETWEEN 1 AND 5),
  review TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, book_id),
  CONSTRAINT rating_review_len CHECK (char_length(review) <= 1000)
);

CREATE INDEX IF NOT EXISTS idx_ratings_book ON public.ratings(book_id);

-- ============================================================================
-- 14. NOTIFICATIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('new_chapter', 'comment_reply', 'system', 'moderation')),
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);

-- ============================================================================
-- UPDATED_AT TRIGGERS
-- ============================================================================
DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_books_updated_at ON public.books;
CREATE TRIGGER trg_books_updated_at BEFORE UPDATE ON public.books
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_chapters_updated_at ON public.chapters;
CREATE TRIGGER trg_chapters_updated_at BEFORE UPDATE ON public.chapters
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_bookmarks_updated_at ON public.bookmarks;
CREATE TRIGGER trg_bookmarks_updated_at BEFORE UPDATE ON public.bookmarks
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_comments_updated_at ON public.comments;
CREATE TRIGGER trg_comments_updated_at BEFORE UPDATE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_ratings_updated_at ON public.ratings;
CREATE TRIGGER trg_ratings_updated_at BEFORE UPDATE ON public.ratings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- INTEGRITY & AGGREGATE SYNC TRIGGERS
-- ============================================================================

-- Auto-create profile when a new auth user signs up (always 'reader' unless matching private.owner_config)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private
AS $$
DECLARE
  v_owner_uid UUID;
  v_role TEXT := 'reader';
  v_name TEXT;
BEGIN
  SELECT owner_uid INTO v_owner_uid FROM private.owner_config WHERE id = 1;
  IF v_owner_uid IS NOT NULL AND NEW.id = v_owner_uid THEN
    v_role := 'owner';
  END IF;

  v_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data->>'display_name'), ''),
    NULLIF(split_part(NEW.email, '@', 1), ''),
    'Độc giả Midnight'
  );

  INSERT INTO public.profiles (id, display_name, role)
  VALUES (NEW.id, left(v_name, 80), v_role)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Prevent any client-side role self-escalation on public.profiles
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private
AS $$
DECLARE
  v_owner_uid UUID;
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    -- Only allow role='owner' if this user matches private.owner_config
    SELECT owner_uid INTO v_owner_uid FROM private.owner_config WHERE id = 1;
    IF NOT (NEW.role = 'owner' AND NEW.id = v_owner_uid) THEN
      RAISE EXCEPTION 'Không được phép tự thay đổi quyền tài khoản.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

-- Sync book.chapter_count & word_count on chapter changes
CREATE OR REPLACE FUNCTION public.sync_book_chapter_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_book_id UUID;
BEGIN
  v_book_id := COALESCE(NEW.book_id, OLD.book_id);
  UPDATE public.books
  SET
    chapter_count = (
      SELECT COUNT(*) FROM public.chapters
      WHERE book_id = v_book_id AND status = 'published'
    ),
    updated_at = NOW()
  WHERE id = v_book_id;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_book_chapter_count ON public.chapters;
CREATE TRIGGER trg_sync_book_chapter_count
  AFTER INSERT OR UPDATE OF status, book_id OR DELETE ON public.chapters
  FOR EACH ROW EXECUTE FUNCTION public.sync_book_chapter_count();

-- Auto-compute chapter word_count before insert/update
CREATE OR REPLACE FUNCTION public.compute_chapter_word_count()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.word_count := CASE
    WHEN trim(COALESCE(NEW.content, '')) = '' THEN 0
    ELSE array_length(regexp_split_to_array(trim(NEW.content), '\s+'), 1)
  END;
  IF NEW.status = 'published' AND NEW.published_at IS NULL THEN
    NEW.published_at := NOW();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_compute_chapter_word_count ON public.chapters;
CREATE TRIGGER trg_compute_chapter_word_count
  BEFORE INSERT OR UPDATE OF content, status ON public.chapters
  FOR EACH ROW EXECUTE FUNCTION public.compute_chapter_word_count();

-- Sync book.favorite_count
CREATE OR REPLACE FUNCTION public.sync_book_favorite_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_book_id UUID;
BEGIN
  v_book_id := COALESCE(NEW.book_id, OLD.book_id);
  UPDATE public.books
  SET favorite_count = (SELECT COUNT(*) FROM public.favorites WHERE book_id = v_book_id)
  WHERE id = v_book_id;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_book_favorite_count ON public.favorites;
CREATE TRIGGER trg_sync_book_favorite_count
  AFTER INSERT OR DELETE ON public.favorites
  FOR EACH ROW EXECUTE FUNCTION public.sync_book_favorite_count();

-- Sync book.rating_avg & rating_count
CREATE OR REPLACE FUNCTION public.sync_book_rating_stats()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_book_id UUID;
BEGIN
  v_book_id := COALESCE(NEW.book_id, OLD.book_id);
  UPDATE public.books
  SET
    rating_count = (SELECT COUNT(*) FROM public.ratings WHERE book_id = v_book_id),
    rating_avg = COALESCE((SELECT ROUND(AVG(score)::numeric, 2) FROM public.ratings WHERE book_id = v_book_id), 0.00)
  WHERE id = v_book_id;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_book_rating_stats ON public.ratings;
CREATE TRIGGER trg_sync_book_rating_stats
  AFTER INSERT OR UPDATE OF score OR DELETE ON public.ratings
  FOR EACH ROW EXECUTE FUNCTION public.sync_book_rating_stats();

-- Sync comment.like_count
CREATE OR REPLACE FUNCTION public.sync_comment_like_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_comment_id UUID;
BEGIN
  v_comment_id := COALESCE(NEW.comment_id, OLD.comment_id);
  UPDATE public.comments
  SET like_count = (SELECT COUNT(*) FROM public.comment_likes WHERE comment_id = v_comment_id)
  WHERE id = v_comment_id;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_comment_like_count ON public.comment_likes;
CREATE TRIGGER trg_sync_comment_like_count
  AFTER INSERT OR DELETE ON public.comment_likes
  FOR EACH ROW EXECUTE FUNCTION public.sync_comment_like_count();

-- Anti-spam rate limit for comments (max 1 comment every 10 seconds per reader)
CREATE OR REPLACE FUNCTION public.enforce_comment_rate_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private
AS $$
DECLARE
  v_recent_count INTEGER;
  v_owner_uid UUID;
BEGIN
  SELECT owner_uid INTO v_owner_uid FROM private.owner_config WHERE id = 1;
  IF NEW.user_id = v_owner_uid THEN
    RETURN NEW;
  END IF;

  SELECT COUNT(*) INTO v_recent_count
  FROM public.comments
  WHERE user_id = NEW.user_id
    AND created_at > NOW() - INTERVAL '10 seconds';

  IF v_recent_count > 0 THEN
    RAISE EXCEPTION 'Bạn đang gửi bình luận quá nhanh. Vui lòng đợi 10 giây trước khi thử lại.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_comment_rate_limit ON public.comments;
CREATE TRIGGER trg_comment_rate_limit
  BEFORE INSERT ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.enforce_comment_rate_limit();
