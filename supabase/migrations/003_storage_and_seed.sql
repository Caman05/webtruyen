-- ============================================================================
-- MIDNIGHT — PERSONAL FICTION LIBRARY
-- Migration 003: Supabase Storage Buckets, Storage RLS & Initial Taxonomy Seed
-- ============================================================================

-- Create public Storage buckets for book covers (WebP preferred) & user avatars
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('covers', 'covers', TRUE, 5242880, ARRAY['image/webp', 'image/jpeg', 'image/png']),
  ('avatars', 'avatars', TRUE, 2097152, ARRAY['image/webp', 'image/jpeg', 'image/png'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage RLS: Book Covers (Public read; ONLY OWNER can upload/update/delete)
DROP POLICY IF EXISTS "Covers are publicly accessible" ON storage.objects;
CREATE POLICY "Covers are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'covers');

DROP POLICY IF EXISTS "Only owner uploads covers" ON storage.objects;
CREATE POLICY "Only owner uploads covers"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'covers' AND public.is_owner());

DROP POLICY IF EXISTS "Only owner updates covers" ON storage.objects;
CREATE POLICY "Only owner updates covers"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'covers' AND public.is_owner());

DROP POLICY IF EXISTS "Only owner deletes covers" ON storage.objects;
CREATE POLICY "Only owner deletes covers"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'covers' AND public.is_owner());

-- Storage RLS: User Avatars (Public read; each user writes only in /{auth.uid()}/)
DROP POLICY IF EXISTS "Avatars are publicly accessible" ON storage.objects;
CREATE POLICY "Avatars are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Users upload own avatar" ON storage.objects;
CREATE POLICY "Users upload own avatar"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users update own avatar" ON storage.objects;
CREATE POLICY "Users update own avatar"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users delete own avatar" ON storage.objects;
CREATE POLICY "Users delete own avatar"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Seed starter Gothic & Romance categories (Owner can edit/delete in /admin)
INSERT INTO public.categories (name, slug, description, sort_order)
VALUES
  ('Dark Romance', 'dark-romance', 'Tình yêu mãnh liệt, giằng xé và đầy bí ẩn giữa bóng tối.', 1),
  ('Gothic Literature', 'gothic-literature', 'Lâu đài cổ, sương mù, những lời nguyền và vẻ đẹp u hoài.', 2),
  ('Midnight Fantasy', 'midnight-fantasy', 'Huyền ảo đêm khuya, phép thuật cổ xưa và giao ước định mệnh.', 3),
  ('Trinh Thám Tâm Lý', 'trinh-tham-tam-ly', 'Những bí mật bị chôn vùi và mê cung nội tâm sâu thẳm.', 4),
  ('Cổ Điển & Quý Tộc', 'co-dien-quy-toc', 'Vũ hội nến, thư niêm phong sáp và những mối tình cấm kỵ.', 5),
  ('Truyện Ngắn', 'truyen-ngan', 'Những lát cắt tinh tế dành cho một đêm mưa tĩnh lặng.', 6)
ON CONFLICT (slug) DO NOTHING;

-- Seed starter tags
INSERT INTO public.tags (name, slug)
VALUES
  ('Slow Burn', 'slow-burn'),
  ('Enemies to Lovers', 'enemies-to-lovers'),
  ('Gothic Manor', 'gothic-manor'),
  ('Forbidden Love', 'forbidden-love'),
  ('Vampire Lore', 'vampire-lore'),
  ('Unreliable Narrator', 'unreliable-narrator'),
  ('Tragic Beauty', 'tragic-beauty'),
  ('Candlelit Letters', 'candlelit-letters'),
  ('Obsession', 'obsession'),
  ('Moonlight Curse', 'moonlight-curse')
ON CONFLICT (slug) DO NOTHING;
