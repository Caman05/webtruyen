# Hướng Dẫn Cài Đặt & Triển Khai — MIDNIGHT Personal Fiction Library

Tài liệu này hướng dẫn từng bước triển khai **MIDNIGHT** hoàn toàn **miễn phí** với **Supabase** (PostgreSQL + Auth + Storage) và **Cloudflare Pages** (Static Hosting), không cần tự vận hành server riêng.

---

## 1. Cấu trúc thư mục chính

```text
├── public/
│   └── _redirects                      # Hỗ trợ SPA routing trên Cloudflare Pages
├── supabase/
│   └── migrations/
│       ├── 001_initial_schema.sql      # 14 bảng dữ liệu, khóa ngoại, index, trigger
│       ├── 002_rls_and_functions.sql   # Row Level Security (RLS), is_owner(), RPC
│       ├── 003_storage_and_seed.sql    # Storage buckets (covers, avatars) & dữ liệu thể loại mẫu
│       └── 004_site_profile_and_music.sql # Hồ sơ Website, Social Links, Midnight Radio & buckets site_assets/audio
├── src/
│   ├── components/                     # Giao diện dùng chung, MidnightRadioPlayer, Admin managers
│   ├── contexts/                       # AuthContext, ToastContext, MusicPlayerContext
│   ├── lib/                            # supabase.ts, utils.ts (WebP converter, slugify, audio URL validator)
│   ├── pages/                          # Home, Explore, Rankings, BookDetail, Reading, Library, History, Auth, Account, Admin
│   ├── services/                       # libraryService.ts, personalSiteService.ts
│   └── types/                          # database.ts
├── .env.example                        # Mẫu biến môi trường frontend
├── DATABASE.md                         # Mô tả chi tiết kiến trúc cơ sở dữ liệu & RLS
└── SETUP.md                            # Tài liệu hướng dẫn này
```

---

## 2. Tạo Supabase Project (Gói Free)

1. Truy cập [https://supabase.com](https://supabase.com) và đăng nhập.
2. Nhấn **New Project**, chọn Organization, đặt tên (ví dụ: `midnight-library`), chọn Region gần Việt Nam nhất (`Singapore - ap-southeast-1`), và đặt Database Password mạnh.
3. Chờ khoảng 1–2 phút để dự án khởi tạo hoàn tất.
4. Vào **Project Settings → API** và sao chép 2 giá trị sau:
   - **Project URL** → dùng cho `VITE_SUPABASE_URL`
   - **anon public key** → dùng cho `VITE_SUPABASE_ANON_KEY`

> **Lưu ý bảo mật:** Tuyệt đối **KHÔNG** đưa `service_role` key vào biến môi trường `VITE_*` hoặc bất kỳ tệp frontend nào.

---

## 3. Chạy SQL Migrations & Tạo Storage Buckets

Mở **SQL Editor** trong Supabase Dashboard, tạo truy vấn mới và chạy **tuần tự** 4 tệp sau:

1. Sao chép toàn bộ nội dung tệp `supabase/migrations/001_initial_schema.sql` → nhấn **Run**.
2. Sao chép toàn bộ nội dung tệp `supabase/migrations/002_rls_and_functions.sql` → nhấn **Run**.
3. Sao chép toàn bộ nội dung tệp `supabase/migrations/003_storage_and_seed.sql` → nhấn **Run**.
4. Sao chép toàn bộ nội dung tệp `supabase/migrations/004_site_profile_and_music.sql` → nhấn **Run**.

Sau khi chạy xong các migrations, kiểm tra mục **Storage**:
- Bucket `covers` (Public, giới hạn 5MB, chỉ OWNER được phép upload/sửa/xóa).
- Bucket `avatars` (Public, giới hạn 2MB, mỗi người dùng chỉ được upload vào thư mục `{user_id}/`).
- Bucket `site_assets` (Public, giới hạn 5MB, chỉ OWNER được phép upload/sửa/xóa avatar & ảnh bìa trang chủ).
- Bucket `audio` (Public, giới hạn 15MB, chỉ OWNER được phép upload/sửa/xóa tệp nhạc Midnight Radio).

---

## 4. Cấu hình Supabase Authentication

Vào **Authentication → URL Configuration**:
- **Site URL**: Điền domain thật sau khi deploy (ví dụ `https://midnight-library.pages.dev`) hoặc `http://localhost:3000` khi chạy cục bộ.
- **Redirect URLs**: Thêm cả hai đường dẫn:
  - `http://localhost:3000/**`
  - `https://<ten-du-an>.pages.dev/**`

Vào **Authentication → Providers → Email**:
- Đảm bảo **Enable Email provider** đang bật.
- Khuyến nghị bật **Confirm email** khi chạy production để hạn chế tài khoản spam.

---

## 5. Thiết lập Tài Khoản Chủ Sở Hữu Duy Nhất (OWNER)

Hệ thống chỉ cho phép **một tài khoản OWNER duy nhất**, được lưu trong bảng nội bộ `private.owner_config` (không lộ qua API) và kiểm tra bởi hàm `public.is_owner()`. Không ai có thể tự nâng cấp quyền từ trình duyệt.

**Các bước thiết lập:**
1. Chạy website và vào trang `/auth` → **Đăng ký tài khoản** bằng email của riêng bạn (chủ sở hữu).
2. Xác nhận email nếu bật Confirm email.
3. Vào **Supabase Dashboard → Authentication → Users**, tìm tài khoản vừa tạo và sao chép cột **User UID** (dạng UUID, ví dụ `a1b2c3d4-...`).
4. Vào **Supabase Dashboard → SQL Editor** và chạy lệnh:

```sql
SELECT public.bootstrap_owner('DIEN-USER-UID-CUA-BAN-VAO-DAY');
```

5. Đăng xuất và đăng nhập lại trên website. Liên kết **Quản trị** và đường dẫn `/admin` sẽ tự động mở quyền cho duy nhất tài khoản của bạn.

---

## 6. Cấu hình Chạy Cục Bộ (Local Development)

1. Cài đặt dependencies:
   ```bash
   npm install
   ```
2. Tạo tệp `.env` từ `.env.example`:
   ```bash
   cp .env.example .env
   ```
3. Mở `.env` và điền thông tin Supabase thật của bạn:
   ```env
   VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
   ```
4. Khởi chạy môi trường phát triển:
   ```bash
   npm run dev
   ```
5. Kiểm tra build production:
   ```bash
   npm run build
   ```

---

## 7. Đưa Mã Nguồn Lên GitHub

Đảm bảo `.gitignore` đã loại trừ `.env` và `dist/`:

```bash
git init
git add .
git commit -m "Initial commit: MIDNIGHT Personal Fiction Library"
git branch -M main
git remote add origin https://github.com/<username>/<repo-name>.git
git push -u origin main
```

> Kiểm tra lại trên GitHub để chắc chắn **không có tệp `.env`** nào bị đẩy lên kho lưu trữ.

---

## 8. Triển Khai Miễn Phí Lên Cloudflare Pages

1. Truy cập [https://dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages → Create → Pages → Connect to Git**.
2. Chọn kho GitHub của dự án `MIDNIGHT`.
3. Cấu hình Build:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Trong mục **Environment variables (Production & Preview)**, thêm 2 biến:
   - `VITE_SUPABASE_URL` = Project URL của Supabase
   - `VITE_SUPABASE_ANON_KEY` = Public Anon Key của Supabase
5. Nhấn **Save and Deploy**.
6. Tệp `public/_redirects` (`/* /index.html 200`) đã được tạo sẵn để mọi đường dẫn như `/admin`, `/book/...`, `/read/...` hoạt động ổn định khi tải lại trang.
7. Quay lại **Supabase → Authentication → URL Configuration** và cập nhật **Site URL** bằng domain `.pages.dev` (hoặc tên miền riêng của bạn).

---

## 9. Kiểm tra bảo mật trước khi đưa vào sử dụng thực tế

- [ ] Đăng nhập bằng tài khoản **READER** (khác OWNER), thử truy cập `/admin` → bị từ chối truy cập.
- [ ] Thử gọi API `UPDATE profiles SET role = 'owner'` từ tài khoản READER → bị chặn bởi trigger `trg_prevent_role_escalation` và RLS.
- [ ] Thử `INSERT/UPDATE/DELETE` bảng `books` hoặc `chapters` từ tài khoản READER → bị chặn bởi PostgreSQL RLS.
- [ ] Tải ảnh bìa trong `/admin` → ảnh được tự động nén WebP và lưu trong bucket `covers`.
- [ ] Tải avatar trong `/account` → ảnh được lưu riêng tại `avatars/{uid}/`.
- [ ] Gửi 2 bình luận liên tiếp trong vòng 10 giây bằng tài khoản READER → bị chặn chống spam.
