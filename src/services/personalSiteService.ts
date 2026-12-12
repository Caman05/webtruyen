import { isSupabaseConfigured, requireSupabase, supabase } from '../lib/supabase';
import {
  convertImageToWebP,
  isValidExternalUrl,
  validateDirectAudioUrl,
} from '../lib/utils';
import type {
  Book,
  BookWithRelations,
  Category,
  CurrentlyIntoItem,
  MusicTrack,
  SiteProfile,
  SocialLink,
  Tag,
} from '../types/database';

type RawBookRow = Book & {
  book_categories?: Array<{ category: Category | null }>;
  book_tags?: Array<{ tag: Tag | null }>;
};

const BOOK_RELATIONS_SELECT = `
  *,
  book_categories(category:categories(*)),
  book_tags(tag:tags(*))
`;

function mapBook(row: RawBookRow): BookWithRelations {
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

// ============================================================================
// PUBLIC READS (Live Supabase data ONLY — zero fake personal info or stories)
// ============================================================================

export async function fetchSiteProfile(): Promise<SiteProfile | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('site_profile')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error) {
    // Gracefully return null if migration 004 hasn't been applied yet
    if (error.code === '42P01' || error.message.includes('site_profile')) return null;
    throw new Error(error.message);
  }
  if (!data) return null;

  return {
    ...(data as SiteProfile),
    badges: Array.isArray(data.badges) ? data.badges : [],
    interests: Array.isArray(data.interests) ? data.interests : [],
    favorite_genres: Array.isArray(data.favorite_genres) ? data.favorite_genres : [],
    currently_into: Array.isArray(data.currently_into)
      ? (data.currently_into as CurrentlyIntoItem[])
      : [],
  };
}

export async function fetchPublicSocialLinks(): Promise<SocialLink[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('social_links')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    if (error.code === '42P01' || error.message.includes('social_links')) return [];
    throw new Error(error.message);
  }
  return (data ?? []) as SocialLink[];
}

export async function fetchPublicMusicTracks(): Promise<MusicTrack[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('music_tracks')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    if (error.code === '42P01' || error.message.includes('music_tracks')) return [];
    throw new Error(error.message);
  }
  return (data ?? []) as MusicTrack[];
}

export async function fetchHomepageLiveStories(): Promise<{
  featured: BookWithRelations[];
  recentlyUpdated: BookWithRelations[];
  recentlyAdded: BookWithRelations[];
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { featured: [], recentlyUpdated: [], recentlyAdded: [] };
  }

  const { data, error } = await supabase
    .from('books')
    .select(BOOK_RELATIONS_SELECT)
    .eq('is_published', true)
    .order('updated_at', { ascending: false })
    .limit(24);

  if (error) throw new Error(error.message);
  const all = ((data ?? []) as unknown as RawBookRow[]).map(mapBook);

  return {
    featured: all.filter((b) => b.is_featured).slice(0, 4),
    recentlyUpdated: [...all]
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .slice(0, 4),
    recentlyAdded: [...all]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 4),
  };
}

// ============================================================================
// OWNER-ONLY ADMIN MUTATIONS (Site Profile, Social Links & Music Library)
// ============================================================================

export interface SiteProfileInput {
  display_name: string;
  nickname: string;
  avatar_url: string | null;
  avatar_storage_path: string | null;
  cover_url: string | null;
  cover_storage_path: string | null;
  tagline: string;
  hero_heading: string;
  short_bio: string;
  about_me: string;
  what_you_find: string;
  little_world_intro: string;
  current_status: string;
  favorite_quote: string;
  badges: string[];
  interests: string[];
  favorite_genres: string[];
  currently_into: CurrentlyIntoItem[];
}

export async function upsertSiteProfileAdmin(payload: SiteProfileInput): Promise<SiteProfile> {
  const client = requireSupabase();
  if (payload.avatar_url && !isValidExternalUrl(payload.avatar_url)) {
    throw new Error('URL ảnh đại diện không hợp lệ.');
  }
  if (payload.cover_url && !isValidExternalUrl(payload.cover_url)) {
    throw new Error('URL ảnh bìa không hợp lệ.');
  }

  const { data, error } = await client
    .from('site_profile')
    .upsert(
      {
        id: 1,
        display_name: payload.display_name.trim(),
        nickname: payload.nickname.trim(),
        avatar_url: payload.avatar_url,
        avatar_storage_path: payload.avatar_storage_path,
        cover_url: payload.cover_url,
        cover_storage_path: payload.cover_storage_path,
        tagline: payload.tagline.trim(),
        hero_heading: payload.hero_heading.trim(),
        short_bio: payload.short_bio.trim(),
        about_me: payload.about_me.trim(),
        what_you_find: payload.what_you_find.trim(),
        little_world_intro: payload.little_world_intro.trim(),
        current_status: payload.current_status.trim(),
        favorite_quote: payload.favorite_quote.trim(),
        badges: payload.badges.map((s) => s.trim()).filter(Boolean),
        interests: payload.interests.map((s) => s.trim()).filter(Boolean),
        favorite_genres: payload.favorite_genres.map((s) => s.trim()).filter(Boolean),
        currently_into: payload.currently_into.filter((item) => item.title.trim()),
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as SiteProfile;
}

export async function uploadSiteAssetAdmin(
  file: File,
  folder: 'owner-avatar' | 'owner-cover' | 'track-covers',
  previousStoragePath?: string | null
): Promise<{ publicUrl: string; storagePath: string }> {
  const client = requireSupabase();
  const maxWidth = folder === 'owner-cover' ? 1600 : 800;
  const { blob, ext, mime } = await convertImageToWebP(file, maxWidth, 0.86);
  const storagePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;

  const { error } = await client.storage.from('site_assets').upload(storagePath, blob, {
    contentType: mime,
    upsert: false,
  });
  if (error) throw new Error(error.message);

  // Clean up previous file to conserve free-tier storage quota
  if (previousStoragePath) {
    await client.storage.from('site_assets').remove([previousStoragePath]).catch(() => {});
  }

  const { data } = client.storage.from('site_assets').getPublicUrl(storagePath);
  return { publicUrl: data.publicUrl, storagePath };
}

export async function deleteSiteAssetAdmin(storagePath: string): Promise<void> {
  const client = requireSupabase();
  await client.storage.from('site_assets').remove([storagePath]);
}

// --- Social Links ---

export async function fetchAllSocialLinksAdmin(): Promise<SocialLink[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('social_links')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as SocialLink[];
}

export interface SocialLinkInput {
  platform: string;
  label: string;
  description: string;
  url: string;
  sort_order: number;
  is_active: boolean;
}

export async function saveSocialLinkAdmin(
  payload: SocialLinkInput,
  existingId?: string
): Promise<SocialLink> {
  const client = requireSupabase();
  if (!payload.label.trim()) throw new Error('Vui lòng nhập tên hiển thị của nền tảng.');
  if (!isValidExternalUrl(payload.url)) {
    throw new Error('Liên kết mạng xã hội phải là URL hợp lệ bắt đầu bằng https:// hoặc http://.');
  }

  const dbPayload = {
    platform: payload.platform.trim() || 'website',
    label: payload.label.trim(),
    description: payload.description.trim(),
    url: payload.url.trim(),
    sort_order: payload.sort_order,
    is_active: payload.is_active,
  };

  if (existingId) {
    const { data, error } = await client
      .from('social_links')
      .update(dbPayload)
      .eq('id', existingId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as SocialLink;
  }

  const { data, error } = await client
    .from('social_links')
    .insert(dbPayload)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as SocialLink;
}

export async function deleteSocialLinkAdmin(id: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('social_links').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function reorderSocialLinksAdmin(
  items: Array<{ id: string; sort_order: number }>
): Promise<void> {
  const client = requireSupabase();
  await Promise.all(
    items.map((item) =>
      client.from('social_links').update({ sort_order: item.sort_order }).eq('id', item.id)
    )
  );
}

// --- Music Library ---

const MAX_AUDIO_BYTES = 15 * 1024 * 1024; // 15MB cap for Supabase Free Tier
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/ogg',
  'audio/wav',
  'audio/aac',
  'audio/mp4',
  'audio/x-m4a',
  'audio/webm',
]);

export async function fetchAllMusicTracksAdmin(): Promise<MusicTrack[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('music_tracks')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as MusicTrack[];
}

export async function uploadAudioFileAdmin(
  file: File,
  previousStoragePath?: string | null
): Promise<{ publicUrl: string; storagePath: string }> {
  const client = requireSupabase();
  if (file.size > MAX_AUDIO_BYTES) {
    throw new Error('File audio vượt quá giới hạn 15MB. Hãy nén MP3 (128–192kbps) để tối ưu dung lượng.');
  }

  const extMatch = file.name.toLowerCase().match(/\.(mp3|m4a|ogg|wav|aac|webm)$/);
  if (!ALLOWED_AUDIO_MIMES.has(file.type) && !extMatch) {
    throw new Error('Định dạng không hỗ trợ. Chỉ chấp nhận MP3, M4A, OGG, WAV, AAC hoặc WebM audio.');
  }

  const ext = extMatch?.[1] ?? 'mp3';
  const storagePath = `tracks/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;

  const { error } = await client.storage.from('audio').upload(storagePath, file, {
    contentType: file.type || 'audio/mpeg',
    upsert: false,
  });
  if (error) throw new Error(error.message);

  if (previousStoragePath) {
    await client.storage.from('audio').remove([previousStoragePath]).catch(() => {});
  }

  const { data } = client.storage.from('audio').getPublicUrl(storagePath);
  return { publicUrl: data.publicUrl, storagePath };
}

export interface MusicTrackInput {
  title: string;
  artist: string;
  audio_url: string;
  storage_path: string | null;
  cover_url: string | null;
  cover_storage_path: string | null;
  duration_seconds?: number | null;
  sort_order: number;
  is_active: boolean;
}

export async function saveMusicTrackAdmin(
  payload: MusicTrackInput,
  existingId?: string
): Promise<MusicTrack> {
  const client = requireSupabase();
  if (!payload.title.trim()) throw new Error('Vui lòng nhập tên bài hát.');

  const urlCheck = validateDirectAudioUrl(payload.audio_url);
  if (!urlCheck.valid) {
    throw new Error(urlCheck.reason ?? 'URL audio không hợp lệ.');
  }
  if (payload.cover_url && !isValidExternalUrl(payload.cover_url)) {
    throw new Error('URL ảnh bìa bài hát không hợp lệ.');
  }

  const dbPayload = {
    title: payload.title.trim(),
    artist: payload.artist.trim(),
    audio_url: payload.audio_url.trim(),
    storage_path: payload.storage_path,
    cover_url: payload.cover_url,
    cover_storage_path: payload.cover_storage_path,
    duration_seconds: payload.duration_seconds ?? null,
    sort_order: payload.sort_order,
    is_active: payload.is_active,
  };

  if (existingId) {
    const { data, error } = await client
      .from('music_tracks')
      .update(dbPayload)
      .eq('id', existingId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as MusicTrack;
  }

  const { data, error } = await client
    .from('music_tracks')
    .insert(dbPayload)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as MusicTrack;
}

export async function deleteMusicTrackAdmin(track: MusicTrack): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('music_tracks').delete().eq('id', track.id);
  if (error) throw new Error(error.message);

  if (track.storage_path) {
    await client.storage.from('audio').remove([track.storage_path]).catch(() => {});
  }
  if (track.cover_storage_path) {
    await client.storage.from('site_assets').remove([track.cover_storage_path]).catch(() => {});
  }
}

export async function reorderMusicTracksAdmin(
  items: Array<{ id: string; sort_order: number }>
): Promise<void> {
  const client = requireSupabase();
  await Promise.all(
    items.map((item) =>
      client.from('music_tracks').update({ sort_order: item.sort_order }).eq('id', item.id)
    )
  );
}
