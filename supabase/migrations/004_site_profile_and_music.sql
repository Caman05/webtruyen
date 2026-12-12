-- ============================================================================
-- MIDNIGHT — PERSONAL FICTION LIBRARY
-- Migration 004: Owner Public Site Profile, Social Links & Midnight Radio Music
-- Additive migration — does NOT alter or reset existing tables (001–003).
-- ============================================================================

-- ============================================================================
-- 15. SITE_PROFILE (Singleton public owner introduction for Homepage)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.site_profile (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  display_name TEXT NOT NULL DEFAULT '',
  nickname TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  avatar_storage_path TEXT,
  cover_url TEXT,
  cover_storage_path TEXT,
  tagline TEXT NOT NULL DEFAULT '',
  hero_heading TEXT NOT NULL DEFAULT '',
  short_bio TEXT NOT NULL DEFAULT '',
  about_me TEXT NOT NULL DEFAULT '',
  what_you_find TEXT NOT NULL DEFAULT '',
  little_world_intro TEXT NOT NULL DEFAULT '',
  current_status TEXT NOT NULL DEFAULT '',
  favorite_quote TEXT NOT NULL DEFAULT '',
  badges TEXT[] NOT NULL DEFAULT '{}',
  interests TEXT[] NOT NULL DEFAULT '{}',
  favorite_genres TEXT[] NOT NULL DEFAULT '{}',
  currently_into JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT site_profile_tagline_len CHECK (char_length(tagline) <= 240),
  CONSTRAINT site_profile_quote_len CHECK (char_length(favorite_quote) <= 400),
  CONSTRAINT site_profile_status_len CHECK (char_length(current_status) <= 160),
  CONSTRAINT site_profile_avatar_url_safe CHECK (
    avatar_url IS NULL OR avatar_url ~ '^https?://'
  ),
  CONSTRAINT site_profile_cover_url_safe CHECK (
    cover_url IS NULL OR cover_url ~ '^https?://'
  )
);

DROP TRIGGER IF EXISTS trg_site_profile_updated_at ON public.site_profile;
CREATE TRIGGER trg_site_profile_updated_at
  BEFORE UPDATE ON public.site_profile
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 16. SOCIAL_LINKS (Owner's public social cards on Homepage)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.social_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform TEXT NOT NULL DEFAULT 'website',
  label TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT social_label_len CHECK (char_length(trim(label)) BETWEEN 1 AND 80),
  CONSTRAINT social_desc_len CHECK (char_length(description) <= 160),
  CONSTRAINT social_url_http CHECK (url ~ '^https?://')
);

CREATE INDEX IF NOT EXISTS idx_social_links_order ON public.social_links(sort_order ASC, created_at ASC);

DROP TRIGGER IF EXISTS trg_social_links_updated_at ON public.social_links;
CREATE TRIGGER trg_social_links_updated_at
  BEFORE UPDATE ON public.social_links
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 17. MUSIC_TRACKS (Midnight Radio playlist metadata)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.music_tracks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  artist TEXT NOT NULL DEFAULT '',
  audio_url TEXT NOT NULL,
  storage_path TEXT,
  cover_url TEXT,
  cover_storage_path TEXT,
  duration_seconds INTEGER CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT music_title_len CHECK (char_length(trim(title)) BETWEEN 1 AND 160),
  CONSTRAINT music_artist_len CHECK (char_length(artist) <= 120),
  CONSTRAINT music_audio_url_http CHECK (audio_url ~ '^https?://'),
  CONSTRAINT music_cover_url_http CHECK (cover_url IS NULL OR cover_url ~ '^https?://')
);

CREATE INDEX IF NOT EXISTS idx_music_tracks_order ON public.music_tracks(sort_order ASC, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_music_tracks_active ON public.music_tracks(is_active, sort_order ASC);

DROP TRIGGER IF EXISTS trg_music_tracks_updated_at ON public.music_tracks;
CREATE TRIGGER trg_music_tracks_updated_at
  BEFORE UPDATE ON public.music_tracks
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.site_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.music_tracks ENABLE ROW LEVEL SECURITY;

-- SITE_PROFILE: Everyone can read public profile; ONLY OWNER can insert/update/delete
DROP POLICY IF EXISTS "Public can view site profile" ON public.site_profile;
CREATE POLICY "Public can view site profile"
  ON public.site_profile FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Only owner manages site profile" ON public.site_profile;
CREATE POLICY "Only owner manages site profile"
  ON public.site_profile FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- SOCIAL_LINKS: Public reads active links; owner reads & manages all
DROP POLICY IF EXISTS "Public can view active social links" ON public.social_links;
CREATE POLICY "Public can view active social links"
  ON public.social_links FOR SELECT
  USING (is_active = TRUE OR public.is_owner());

DROP POLICY IF EXISTS "Only owner manages social links" ON public.social_links;
CREATE POLICY "Only owner manages social links"
  ON public.social_links FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- MUSIC_TRACKS: Public reads active tracks; owner reads & manages all
DROP POLICY IF EXISTS "Public can view active music tracks" ON public.music_tracks;
CREATE POLICY "Public can view active music tracks"
  ON public.music_tracks FOR SELECT
  USING (is_active = TRUE OR public.is_owner());

DROP POLICY IF EXISTS "Only owner manages music tracks" ON public.music_tracks;
CREATE POLICY "Only owner manages music tracks"
  ON public.music_tracks FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- ============================================================================
-- SUPABASE STORAGE BUCKETS FOR OWNER SITE ASSETS & AUDIO FILES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'site_assets',
    'site_assets',
    TRUE,
    5242880,
    ARRAY['image/webp', 'image/jpeg', 'image/png']
  ),
  (
    'audio',
    'audio',
    TRUE,
    15728640,
    ARRAY['audio/mpeg', 'audio/mp3', 'audio/ogg', 'audio/wav', 'audio/aac', 'audio/mp4', 'audio/x-m4a', 'audio/webm']
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage RLS: site_assets (Public read; ONLY OWNER writes)
DROP POLICY IF EXISTS "Site assets are publicly readable" ON storage.objects;
CREATE POLICY "Site assets are publicly readable"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'site_assets');

DROP POLICY IF EXISTS "Only owner uploads site assets" ON storage.objects;
CREATE POLICY "Only owner uploads site assets"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'site_assets' AND public.is_owner());

DROP POLICY IF EXISTS "Only owner updates site assets" ON storage.objects;
CREATE POLICY "Only owner updates site assets"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'site_assets' AND public.is_owner());

DROP POLICY IF EXISTS "Only owner deletes site assets" ON storage.objects;
CREATE POLICY "Only owner deletes site assets"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'site_assets' AND public.is_owner());

-- Storage RLS: audio (Public read for playback; ONLY OWNER uploads/updates/deletes)
DROP POLICY IF EXISTS "Audio files are publicly readable" ON storage.objects;
CREATE POLICY "Audio files are publicly readable"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'audio');

DROP POLICY IF EXISTS "Only owner uploads audio" ON storage.objects;
CREATE POLICY "Only owner uploads audio"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'audio' AND public.is_owner());

DROP POLICY IF EXISTS "Only owner updates audio" ON storage.objects;
CREATE POLICY "Only owner updates audio"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'audio' AND public.is_owner());

DROP POLICY IF EXISTS "Only owner deletes audio" ON storage.objects;
CREATE POLICY "Only owner deletes audio"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'audio' AND public.is_owner());
