-- ============================================================================
-- MIDNIGHT — PERSONAL FICTION LIBRARY
-- Migration 002: Row Level Security (RLS), Single-Owner Enforcement & RPCs
-- ============================================================================

-- Backend-verified OWNER check using private.owner_config (not exposed via API)
CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, private
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM private.owner_config
    WHERE id = 1 AND owner_uid = auth.uid()
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_owner() TO anon, authenticated;

-- Admin-only SQL helper to designate the single OWNER (run in Supabase SQL Editor)
CREATE OR REPLACE FUNCTION public.bootstrap_owner(p_owner_uid UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private
AS $$
BEGIN
  INSERT INTO private.owner_config (id, owner_uid, configured_at)
  VALUES (1, p_owner_uid, NOW())
  ON CONFLICT (id) DO UPDATE
    SET owner_uid = EXCLUDED.owner_uid,
        configured_at = NOW();

  -- Demote any previous owner profile and promote the configured single owner
  UPDATE public.profiles SET role = 'reader' WHERE role = 'owner' AND id <> p_owner_uid;
  UPDATE public.profiles SET role = 'owner' WHERE id = p_owner_uid;
END;
$$;

-- Restrict bootstrap_owner strictly to database owner / service_role (never callable from browser!)
REVOKE ALL ON FUNCTION public.bootstrap_owner(UUID) FROM PUBLIC, anon, authenticated;

-- ============================================================================
-- SAFE SECURITY DEFINER RPCs
-- ============================================================================

CREATE OR REPLACE FUNCTION public.increment_book_view(p_book_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.books
  SET view_count = view_count + 1
  WHERE id = p_book_id AND is_published = TRUE;
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_book_view(UUID) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.increment_chapter_view(p_chapter_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.chapters c
  SET view_count = c.view_count + 1
  FROM public.books b
  WHERE c.id = p_chapter_id
    AND c.status = 'published'
    AND b.id = c.book_id
    AND b.is_published = TRUE;
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_chapter_view(UUID) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.report_comment(p_comment_id UUID, p_reason TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Vui lòng đăng nhập để báo cáo bình luận.';
  END IF;

  IF char_length(trim(COALESCE(p_reason, ''))) < 3 THEN
    RAISE EXCEPTION 'Vui lòng nhập lý do báo cáo hợp lệ.';
  END IF;

  UPDATE public.comments
  SET
    is_reported = TRUE,
    report_count = report_count + 1,
    report_reason = left(trim(p_reason), 300)
  WHERE id = p_comment_id AND is_deleted = FALSE;
END;
$$;

GRANT EXECUTE ON FUNCTION public.report_comment(UUID, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_admin_dashboard_stats()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
BEGIN
  IF NOT public.is_owner() THEN
    RAISE EXCEPTION 'Không có quyền truy cập thống kê quản trị.';
  END IF;

  SELECT jsonb_build_object(
    'total_books', (SELECT COUNT(*) FROM public.books),
    'published_books', (SELECT COUNT(*) FROM public.books WHERE is_published = TRUE),
    'total_chapters', (SELECT COUNT(*) FROM public.chapters),
    'draft_chapters', (SELECT COUNT(*) FROM public.chapters WHERE status = 'draft'),
    'total_views', (SELECT COALESCE(SUM(view_count), 0) FROM public.books),
    'total_readers', (SELECT COUNT(*) FROM public.profiles WHERE role = 'reader'),
    'total_comments', (SELECT COUNT(*) FROM public.comments WHERE is_deleted = FALSE),
    'reported_comments', (SELECT COUNT(*) FROM public.comments WHERE is_reported = TRUE AND is_deleted = FALSE),
    'total_favorites', (SELECT COUNT(*) FROM public.favorites)
  ) INTO v_result;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_stats() TO authenticated;

-- ============================================================================
-- ENABLE RLS ON ALL 14 TABLES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comment_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 1. PROFILES POLICIES
-- ============================================================================
DROP POLICY IF EXISTS "Profiles are publicly readable" ON public.profiles;
CREATE POLICY "Profiles are publicly readable"
  ON public.profiles FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Users can update own profile without escalating role" ON public.profiles;
CREATE POLICY "Users can update own profile without escalating role"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND (role = 'reader' OR public.is_owner())
  );

-- ============================================================================
-- 2. BOOKS POLICIES (Read public published; ONLY OWNER writes)
-- ============================================================================
DROP POLICY IF EXISTS "Published books are readable by everyone" ON public.books;
CREATE POLICY "Published books are readable by everyone"
  ON public.books FOR SELECT
  USING (is_published = TRUE OR public.is_owner());

DROP POLICY IF EXISTS "Only owner can insert books" ON public.books;
CREATE POLICY "Only owner can insert books"
  ON public.books FOR INSERT
  TO authenticated
  WITH CHECK (public.is_owner());

DROP POLICY IF EXISTS "Only owner can update books" ON public.books;
CREATE POLICY "Only owner can update books"
  ON public.books FOR UPDATE
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

DROP POLICY IF EXISTS "Only owner can delete books" ON public.books;
CREATE POLICY "Only owner can delete books"
  ON public.books FOR DELETE
  TO authenticated
  USING (public.is_owner());

-- ============================================================================
-- 3. CHAPTERS POLICIES (Read published chapters of published books; ONLY OWNER writes)
-- ============================================================================
DROP POLICY IF EXISTS "Published chapters are readable by everyone" ON public.chapters;
CREATE POLICY "Published chapters are readable by everyone"
  ON public.chapters FOR SELECT
  USING (
    public.is_owner()
    OR (
      status = 'published'
      AND EXISTS (
        SELECT 1 FROM public.books b
        WHERE b.id = chapters.book_id AND b.is_published = TRUE
      )
    )
  );

DROP POLICY IF EXISTS "Only owner can insert chapters" ON public.chapters;
CREATE POLICY "Only owner can insert chapters"
  ON public.chapters FOR INSERT
  TO authenticated
  WITH CHECK (public.is_owner());

DROP POLICY IF EXISTS "Only owner can update chapters" ON public.chapters;
CREATE POLICY "Only owner can update chapters"
  ON public.chapters FOR UPDATE
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

DROP POLICY IF EXISTS "Only owner can delete chapters" ON public.chapters;
CREATE POLICY "Only owner can delete chapters"
  ON public.chapters FOR DELETE
  TO authenticated
  USING (public.is_owner());

-- ============================================================================
-- 4–7. CATEGORIES, BOOK_CATEGORIES, TAGS, BOOK_TAGS (Public read; ONLY OWNER writes)
-- ============================================================================
DROP POLICY IF EXISTS "Categories readable by everyone" ON public.categories;
CREATE POLICY "Categories readable by everyone" ON public.categories FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "Only owner manages categories" ON public.categories;
CREATE POLICY "Only owner manages categories" ON public.categories FOR ALL TO authenticated
  USING (public.is_owner()) WITH CHECK (public.is_owner());

DROP POLICY IF EXISTS "Book categories readable by everyone" ON public.book_categories;
CREATE POLICY "Book categories readable by everyone" ON public.book_categories FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "Only owner manages book categories" ON public.book_categories;
CREATE POLICY "Only owner manages book categories" ON public.book_categories FOR ALL TO authenticated
  USING (public.is_owner()) WITH CHECK (public.is_owner());

DROP POLICY IF EXISTS "Tags readable by everyone" ON public.tags;
CREATE POLICY "Tags readable by everyone" ON public.tags FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "Only owner manages tags" ON public.tags;
CREATE POLICY "Only owner manages tags" ON public.tags FOR ALL TO authenticated
  USING (public.is_owner()) WITH CHECK (public.is_owner());

DROP POLICY IF EXISTS "Book tags readable by everyone" ON public.book_tags;
CREATE POLICY "Book tags readable by everyone" ON public.book_tags FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "Only owner manages book tags" ON public.book_tags;
CREATE POLICY "Only owner manages book tags" ON public.book_tags FOR ALL TO authenticated
  USING (public.is_owner()) WITH CHECK (public.is_owner());

-- ============================================================================
-- 8. READING_HISTORY (Strictly private to each user)
-- ============================================================================
DROP POLICY IF EXISTS "Users manage own reading history" ON public.reading_history;
CREATE POLICY "Users manage own reading history"
  ON public.reading_history FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 9. BOOKMARKS (Strictly private to each user)
-- ============================================================================
DROP POLICY IF EXISTS "Users manage own bookmarks" ON public.bookmarks;
CREATE POLICY "Users manage own bookmarks"
  ON public.bookmarks FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 10. FAVORITES (Users manage own favorites)
-- ============================================================================
DROP POLICY IF EXISTS "Users view own favorites" ON public.favorites;
CREATE POLICY "Users view own favorites"
  ON public.favorites FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_owner());

DROP POLICY IF EXISTS "Users insert own favorites" ON public.favorites;
CREATE POLICY "Users insert own favorites"
  ON public.favorites FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own favorites" ON public.favorites;
CREATE POLICY "Users delete own favorites"
  ON public.favorites FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================================
-- 11. COMMENTS & 12. COMMENT_LIKES
-- ============================================================================
DROP POLICY IF EXISTS "Public sees active comments; owner sees all" ON public.comments;
CREATE POLICY "Public sees active comments; owner sees all"
  ON public.comments FOR SELECT
  USING (
    public.is_owner()
    OR (is_hidden = FALSE AND is_deleted = FALSE)
  );

DROP POLICY IF EXISTS "Authenticated users can create comments" ON public.comments;
CREATE POLICY "Authenticated users can create comments"
  ON public.comments FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND is_hidden = FALSE
    AND is_deleted = FALSE
    AND is_reported = FALSE
  );

DROP POLICY IF EXISTS "Users update own comments or owner moderates" ON public.comments;
CREATE POLICY "Users update own comments or owner moderates"
  ON public.comments FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id OR public.is_owner())
  WITH CHECK (
    public.is_owner()
    OR (
      auth.uid() = user_id
      AND is_hidden = FALSE
    )
  );

DROP POLICY IF EXISTS "Users delete own comments or owner deletes" ON public.comments;
CREATE POLICY "Users delete own comments or owner deletes"
  ON public.comments FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id OR public.is_owner());

DROP POLICY IF EXISTS "Comment likes readable by everyone" ON public.comment_likes;
CREATE POLICY "Comment likes readable by everyone"
  ON public.comment_likes FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Users manage own comment likes" ON public.comment_likes;
CREATE POLICY "Users manage own comment likes"
  ON public.comment_likes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users remove own comment likes" ON public.comment_likes;
CREATE POLICY "Users remove own comment likes"
  ON public.comment_likes FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================================
-- 13. RATINGS
-- ============================================================================
DROP POLICY IF EXISTS "Ratings readable by everyone" ON public.ratings;
CREATE POLICY "Ratings readable by everyone"
  ON public.ratings FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Users manage own ratings" ON public.ratings;
CREATE POLICY "Users manage own ratings"
  ON public.ratings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own ratings" ON public.ratings;
CREATE POLICY "Users update own ratings"
  ON public.ratings FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own ratings" ON public.ratings;
CREATE POLICY "Users delete own ratings"
  ON public.ratings FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id OR public.is_owner());

-- ============================================================================
-- 14. NOTIFICATIONS
-- ============================================================================
DROP POLICY IF EXISTS "Users view and mark own notifications" ON public.notifications;
CREATE POLICY "Users view and mark own notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_owner());

DROP POLICY IF EXISTS "Users mark own notifications read" ON public.notifications;
CREATE POLICY "Users mark own notifications read"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own notifications" ON public.notifications;
CREATE POLICY "Users delete own notifications"
  ON public.notifications FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Only owner can send system notifications" ON public.notifications;
CREATE POLICY "Only owner can send system notifications"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (public.is_owner());
