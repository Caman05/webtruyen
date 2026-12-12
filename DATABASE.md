# Kiến Trúc Cơ Sở Dữ Liệu — MIDNIGHT Personal Fiction Library

Cơ sở dữ liệu sử dụng **Supabase PostgreSQL** với **17 bảng công khai** (`public.*`), **1 bảng cấu hình chủ sở hữu nội bộ** (`private.owner_config`), hệ thống **Row Level Security (RLS)** bắt buộc trên toàn bộ bảng, cùng các trigger và hàm RPC đảm bảo toàn vẹn dữ liệu.

---

## 1. Bảng Bảo Mật Chủ Sở Hữu (`private.owner_config`)

- Nằm trong schema `private` (đã thu hồi toàn bộ quyền truy cập của `PUBLIC`, `anon`, `authenticated` — **không bị lộ qua PostgREST API**).
- Chỉ cho phép đúng 1 bản ghi (`id = 1 CHECK (id = 1)`) lưu `owner_uid` tham chiếu `auth.users(id)`.
- Được kiểm tra thông qua hàm `public.is_owner()` (`SECURITY DEFINER`) trong tất cả các chính sách RLS và hàm quản trị.
- Chỉ có thể cập nhật từ Supabase SQL Editor (quyền `postgres` / `service_role`) qua hàm `public.bootstrap_owner(uuid)`.

---

## 2. Chi Tiết 17 Bảng Dữ Liệu (`public.*`)

### 1. `profiles`
Lưu hồ sơ công khai và vai trò của người dùng (tự động tạo bởi trigger `on_auth_user_created`).
- **PK/FK**: `id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE`
- **Cột chính**: `username` (UNIQUE), `display_name`, `avatar_url`, `bio`, `role` (`'owner' | 'reader'`), `created_at`, `updated_at`.
- **Bảo vệ**: Trigger `trg_prevent_role_escalation` cấm tuyệt đối việc người dùng tự nâng cấp `role` lên `'owner'`.

### 2. `books`
Lưu thông tin tiểu thuyết và chỉ số tổng hợp.
- **PK**: `id UUID`
- **Unique**: `slug`
- **Cột chính**: `title`, `author_name`, `description`, `cover_url`, `status` (`ongoing | completed | hiatus`), `age_rating` (`general | 16+ | 18+`), `content_warning`, `is_featured`, `is_editors_choice`, `is_dark_romance_collection`, `is_published`, `view_count`, `favorite_count`, `rating_avg`, `rating_count`, `chapter_count`, `published_at`, `created_at`, `updated_at`.
- **Indexes**: GIN trigram trên `title` và `author_name` hỗ trợ tìm kiếm nhanh; B-tree tổng hợp trên `(is_published, updated_at/view_count/favorite_count/rating_avg)`.

### 3. `chapters`
Lưu toàn bộ nội dung văn bản dài của từng chương trực tiếp trong PostgreSQL (`TEXT`).
- **PK**: `id UUID`
- **FK**: `book_id → books(id) ON DELETE CASCADE`
- **Unique**: `(book_id, chapter_number)`, `(book_id, slug)`
- **Cột chính**: `chapter_number`, `title`, `slug`, `content`, `word_count` (tự động tính bởi trigger), `status` (`draft | published`), `author_note`, `view_count`, `sort_order`, `published_at`, `created_at`, `updated_at`.

### 4. `categories` & 5. `book_categories`
- `categories`: `id`, `name` (UNIQUE), `slug` (UNIQUE), `description`, `sort_order`, `created_at`.
- `book_categories`: Bảng nối N-N với `PRIMARY KEY (book_id, category_id)`.

### 6. `tags` & 7. `book_tags`
- `tags`: `id`, `name` (UNIQUE), `slug` (UNIQUE), `created_at`.
- `book_tags`: Bảng nối N-N với `PRIMARY KEY (book_id, tag_id)`.

### 8. `reading_history`
Tự động đồng bộ chương đọc gần nhất, vị trí cuộn (`scroll_position`) và phần trăm tiến độ (`progress_percent`).
- **PK**: `id UUID`
- **FK**: `user_id → profiles(id)`, `book_id → books(id)`, `chapter_id → chapters(id)`.
- **Unique**: `(user_id, book_id)`.

### 9. `bookmarks`
Quản lý tủ sách cá nhân (`reading`, `want_to_read`, `completed`, `saved`) và ghi chú đánh dấu trang.
- **PK**: `id UUID`
- **FK**: `user_id → profiles(id)`, `book_id → books(id)`, `chapter_id → chapters(id)` (nullable).
- **Unique**: `(user_id, book_id, list_type)`.

### 10. `favorites`
Danh sách truyện yêu thích của độc giả; tự động đồng bộ `books.favorite_count` qua trigger.
- **Unique**: `(user_id, book_id)`.

### 11. `comments`
Bình luận dưới truyện (`chapter_id IS NULL`) hoặc dưới từng chương (`chapter_id IS NOT NULL`), hỗ trợ trả lời (`parent_id`), báo cáo vi phạm (`is_reported`, `report_reason`, `report_count`), ẩn/xóa mềm (`is_hidden`, `is_deleted`).
- **Ràng buộc**: Độ dài nội dung từ 1 đến 2.000 ký tự (cấm bình luận rỗng).
- **Chống spam**: Trigger `trg_comment_rate_limit` giới hạn độc giả tối đa 1 bình luận mỗi 10 giây.

### 12. `comment_likes`
Lưu lượt thích bình luận (`UNIQUE (user_id, comment_id)`); tự động đồng bộ `comments.like_count`.

### 13. `ratings`
Đánh giá sao (`score` từ 1 đến 5) và nhận xét ngắn (`UNIQUE (user_id, book_id)`); tự động tính lại `books.rating_avg` và `books.rating_count`.

### 14. `notifications`
Thông báo cho độc giả (`new_chapter`, `comment_reply`, `system`, `moderation`) kèm trạng thái `is_read`.

### 15. `site_profile` *(Migration 004)*
Hồ sơ trang chủ cá nhân duy nhất (`id = 1 CHECK (id = 1)`): `display_name`, `tagline`, `bio`, `avatar_url`, `cover_url`, `status_text`, `quote`, `badges` (`text[]`), `interests` (`text[]`), `favorite_genres` (`text[]`), `little_world_intro`, `currently_into` (`jsonb`), `updated_at`.

### 16. `social_links` *(Migration 004)*
Liên kết mạng xã hội do chủ sở hữu quản lý (Facebook, Discord, Instagram, Threads, X, TikTok, YouTube, Spotify, Website): `id`, `platform`, `label`, `url`, `icon`, `sort_order`, `is_active`, `created_at`, `updated_at`.

### 17. `music_tracks` *(Migration 004)*
Danh sách nhạc của trình phát **Midnight Radio**: `id`, `title`, `artist`, `audio_url`, `cover_url`, `duration_seconds`, `sort_order`, `is_active`, `created_at`, `updated_at`.

---

## 3. Ma Trận Phân Quyền Row Level Security (RLS)

| Bảng / Tài nguyên | GUEST (Chưa đăng nhập) | READER (Độc giả) | OWNER (Chủ sở hữu duy nhất) |
| :--- | :--- | :--- | :--- |
| `books` | Đọc truyện `is_published = true` | Đọc truyện `is_published = true` | Toàn quyền (kể cả bản nháp) |
| `chapters` | Đọc chương `published` của truyện công khai | Đọc chương `published` của truyện công khai | Toàn quyền (lưu nháp, xuất bản, sắp xếp, xóa) |
| `categories`, `tags` | Chỉ đọc | Chỉ đọc | Toàn quyền |
| `profiles` | Chỉ đọc | Sửa hồ sơ bản thân (không được đổi `role`) | Sửa hồ sơ bản thân |
| `reading_history` | Không truy cập | Toàn quyền dữ liệu của chính mình | Toàn quyền dữ liệu của chính mình |
| `bookmarks`, `favorites`, `ratings` | Đọc `ratings` công khai | Toàn quyền dữ liệu của chính mình | Quản lý cá nhân + xóa `ratings` vi phạm |
| `comments` | Đọc bình luận công khai | Tạo, sửa/xóa bình luận của mình, báo cáo qua RPC | Xem tất cả, ẩn, xóa, khôi phục, kiểm duyệt |
| `comment_likes` | Chỉ đọc | Thích / bỏ thích bằng tài khoản của mình | Thích / bỏ thích |
| `notifications` | Không truy cập | Xem & đánh dấu đã đọc của chính mình | Xem & gửi thông báo hệ thống |
| Storage `covers` | Xem công khai | Xem công khai | Chỉ OWNER được upload / sửa / xóa |
| Storage `avatars` | Xem công khai | Chỉ ghi trong thư mục `{auth.uid()}/` | Ghi trong thư mục `{auth.uid()}/` |
| `site_profile`, `social_links`, `music_tracks` | Đọc dữ liệu công khai (`is_active = true`) | Đọc dữ liệu công khai (`is_active = true`) | Toàn quyền tạo, sửa, sắp xếp, xóa |
| Storage `site_assets`, `audio` | Xem / phát công khai | Xem / phát công khai | Chỉ OWNER được upload / sửa / xóa |

---

## 4. Các Hàm RPC Bảo Mật (`SECURITY DEFINER`)

- `public.is_owner()`: Xác thực phía backend xem `auth.uid()` có khớp `private.owner_config.owner_uid` hay không.
- `public.increment_book_view(p_book_id)`: Tăng lượt đọc truyện công khai mà không cấp quyền `UPDATE` bảng `books` cho độc giả.
- `public.increment_chapter_view(p_chapter_id)`: Tăng lượt đọc chương đã xuất bản.
- `public.report_comment(p_comment_id, p_reason)`: Cho phép độc giả đã đăng nhập báo cáo bình luận mà không cấp quyền sửa trực tiếp bình luận của người khác.
- `public.get_admin_dashboard_stats()`: Trả về thống kê tổng quan cho `/admin`, tự động từ chối nếu không phải `OWNER`.
