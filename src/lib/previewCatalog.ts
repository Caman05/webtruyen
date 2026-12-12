import type { BookWithRelations, Category, Chapter, Tag } from '../types/database';

/**
 * STATIC UI SHOWCASE CATALOG
 * Used ONLY when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not yet configured,
 * allowing inspection of the Dark Coquette design system, book detail view, and
 * full reading room typography/settings before connecting a real Supabase project.
 * When Supabase credentials are present, 100% of data is fetched from PostgreSQL.
 */

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_midnight_library_1797059153211.jpg';

export const PREVIEW_CATEGORIES: Category[] = [
  {
    id: 'cat-dark-romance',
    name: 'Dark Romance',
    slug: 'dark-romance',
    description: 'Tình yêu mãnh liệt, giằng xé và đầy bí ẩn giữa bóng tối.',
    sort_order: 1,
    created_at: '2026-10-01T12:00:00Z',
  },
  {
    id: 'cat-gothic',
    name: 'Gothic Literature',
    slug: 'gothic-literature',
    description: 'Lâu đài cổ, sương mù, những lời nguyền và vẻ đẹp u hoài.',
    sort_order: 2,
    created_at: '2026-10-01T12:00:00Z',
  },
  {
    id: 'cat-fantasy',
    name: 'Midnight Fantasy',
    slug: 'midnight-fantasy',
    description: 'Huyền ảo đêm khuya, phép thuật cổ xưa và giao ước định mệnh.',
    sort_order: 3,
    created_at: '2026-10-01T12:00:00Z',
  },
  {
    id: 'cat-psych',
    name: 'Trinh Thám Tâm Lý',
    slug: 'trinh-tham-tam-ly',
    description: 'Những bí mật bị chôn vùi và mê cung nội tâm sâu thẳm.',
    sort_order: 4,
    created_at: '2026-10-01T12:00:00Z',
  },
  {
    id: 'cat-aristocrat',
    name: 'Cổ Điển & Quý Tộc',
    slug: 'co-dien-quy-toc',
    description: 'Vũ hội nến, thư niêm phong sáp và những mối tình cấm kỵ.',
    sort_order: 5,
    created_at: '2026-10-01T12:00:00Z',
  },
];

export const PREVIEW_TAGS: Tag[] = [
  { id: 'tag-1', name: 'Slow Burn', slug: 'slow-burn', created_at: '2026-10-01T12:00:00Z' },
  { id: 'tag-2', name: 'Gothic Manor', slug: 'gothic-manor', created_at: '2026-10-01T12:00:00Z' },
  { id: 'tag-3', name: 'Forbidden Love', slug: 'forbidden-love', created_at: '2026-10-01T12:00:00Z' },
  { id: 'tag-4', name: 'Candlelit Letters', slug: 'candlelit-letters', created_at: '2026-10-01T12:00:00Z' },
  { id: 'tag-5', name: 'Tragic Beauty', slug: 'tragic-beauty', created_at: '2026-10-01T12:00:00Z' },
  { id: 'tag-6', name: 'Obsession', slug: 'obsession', created_at: '2026-10-01T12:00:00Z' },
];

export const PREVIEW_BOOKS: BookWithRelations[] = [
  {
    id: 'preview-book-1',
    slug: 'khuc-da-khuc-ben-them-nhung',
    title: 'Khúc Dạ Khúc Bên Thềm Nhung',
    author_name: 'Sérénade Nocturne',
    description:
      'Trong căn biệt phủ đá xám bị lãng quên bên rìa thung lũng sương, một nữ họa sĩ phục chế tranh cổ phát hiện ra bức chân dung không bao giờ khô mực và giao ước nửa đêm với người thừa kế cuối cùng của dòng họ Valmont.',
    cover_url: '/src/assets/images/cover_velvet_nocturne_1797059152439.jpg',
    status: 'ongoing',
    age_rating: '18+',
    content_warning: 'Tâm lý u tối, yếu tố Gothic siêu nhiên, ám ảnh tình cảm và cảnh bạo lực nhẹ.',
    is_featured: true,
    is_editors_choice: true,
    is_dark_romance_collection: true,
    is_published: true,
    view_count: 14820,
    favorite_count: 1294,
    rating_avg: 4.92,
    rating_count: 186,
    chapter_count: 3,
    published_at: '2026-11-01T20:00:00Z',
    created_at: '2026-11-01T20:00:00Z',
    updated_at: '2026-12-10T21:15:00Z',
    categories: [PREVIEW_CATEGORIES[0], PREVIEW_CATEGORIES[1]],
    tags: [PREVIEW_TAGS[0], PREVIEW_TAGS[1], PREVIEW_TAGS[5]],
  },
  {
    id: 'preview-book-2',
    slug: 'giao-duong-duoi-trang-khuyet',
    title: 'Giáo Đường Dưới Trăng Khuyết',
    author_name: 'Sérénade Nocturne',
    description:
      'Mỗi khi chuông đồng hồ điểm mười hai tiếng, ô cửa hoa hồng của tu viện đổ nát lại phản chiếu một thành phố khác. Nàng bước qua vòm đá để tìm người anh trai thất lạc, nhưng thứ chờ nàng bên kia sương bạc lại là kẻ canh giữ ký ức.',
    cover_url: '/src/assets/images/cover_lunar_cathedral_1797059149728.jpg',
    status: 'ongoing',
    age_rating: '16+',
    content_warning: 'Bầu không khí u ám, chủ đề mất mát và ký ức bị xóa nhòa.',
    is_featured: true,
    is_editors_choice: false,
    is_dark_romance_collection: false,
    is_published: true,
    view_count: 11240,
    favorite_count: 942,
    rating_avg: 4.84,
    rating_count: 124,
    chapter_count: 2,
    published_at: '2026-10-18T18:30:00Z',
    created_at: '2026-10-18T18:30:00Z',
    updated_at: '2026-12-09T19:00:00Z',
    categories: [PREVIEW_CATEGORIES[1], PREVIEW_CATEGORIES[2]],
    tags: [PREVIEW_TAGS[0], PREVIEW_TAGS[4]],
  },
  {
    id: 'preview-book-3',
    slug: 'nhung-buc-thu-niem-phong-sap-tim',
    title: 'Những Bức Thư Niêm Phong Sáp Tím',
    author_name: 'Sérénade Nocturne',
    description:
      'Bảy phong thư giấy da buộc ruy-băng hồng tro được gửi tới phòng đọc riêng mỗi đêm trăng non. Không chữ ký, chỉ có mùi hồng đen khô và những bí mật mà ngay cả nàng cũng chưa từng thừa nhận với chính mình.',
    cover_url: '/src/assets/images/cover_crimson_sonnet_1797059151468.jpg',
    status: 'completed',
    age_rating: '16+',
    content_warning: 'Trò chơi tâm lý, bí mật gia tộc.',
    is_featured: false,
    is_editors_choice: true,
    is_dark_romance_collection: true,
    is_published: true,
    view_count: 18450,
    favorite_count: 1620,
    rating_avg: 4.95,
    rating_count: 241,
    chapter_count: 2,
    published_at: '2026-09-12T15:00:00Z',
    created_at: '2026-09-12T15:00:00Z',
    updated_at: '2026-12-02T14:00:00Z',
    categories: [PREVIEW_CATEGORIES[0], PREVIEW_CATEGORIES[3], PREVIEW_CATEGORIES[4]],
    tags: [PREVIEW_TAGS[2], PREVIEW_TAGS[3], PREVIEW_TAGS[5]],
  },
  {
    id: 'preview-book-4',
    slug: 'trang-vien-hoa-hong-gai',
    title: 'Trang Viên Hoa Hồng Gai',
    author_name: 'Sérénade Nocturne',
    description:
      'Cánh cổng sắt uốn phủ đầy tầm xuân đen chỉ mở một lần mỗi mùa đông. Người quản thư mới đến mang theo chiếc chìa khóa đồng cổ và lời thề không bao giờ đọc cuốn sổ bìa da nằm ở ngăn cao nhất.',
    cover_url: '/src/assets/images/cover_thorn_manor_1797059152939.jpg',
    status: 'completed',
    age_rating: 'general',
    content_warning: '',
    is_featured: false,
    is_editors_choice: false,
    is_dark_romance_collection: false,
    is_published: true,
    view_count: 9380,
    favorite_count: 780,
    rating_avg: 4.78,
    rating_count: 95,
    chapter_count: 1,
    published_at: '2026-08-25T10:00:00Z',
    created_at: '2026-08-25T10:00:00Z',
    updated_at: '2026-11-28T17:45:00Z',
    categories: [PREVIEW_CATEGORIES[1], PREVIEW_CATEGORIES[4]],
    tags: [PREVIEW_TAGS[1], PREVIEW_TAGS[4]],
  },
  {
    id: 'preview-book-5',
    slug: 'vu-dieu-thuy-tinh-nua-dem',
    title: 'Vũ Điệu Thủy Tinh Nửa Đêm',
    author_name: 'Sérénade Nocturne',
    description:
      'Dưới chùm đèn pha lê phủ bụi của đại sảnh bỏ hoang, hai kẻ thù từ hai gia tộc đối địch buộc phải khiêu vũ cùng nhau cho đến khi ngọn nến cuối cùng tắt lịm—bởi ai rời tay trước sẽ đánh mất ký ức về người kia mãi mãi.',
    cover_url: '/src/assets/images/cover_glass_waltz_1797059153115.jpg',
    status: 'ongoing',
    age_rating: '18+',
    content_warning: 'Mối quan hệ phức tạp, yếu tố Dark Romance trưởng thành.',
    is_featured: false,
    is_editors_choice: true,
    is_dark_romance_collection: true,
    is_published: true,
    view_count: 13190,
    favorite_count: 1188,
    rating_avg: 4.89,
    rating_count: 152,
    chapter_count: 1,
    published_at: '2026-11-22T22:00:00Z',
    created_at: '2026-11-22T22:00:00Z',
    updated_at: '2026-12-11T08:00:00Z',
    categories: [PREVIEW_CATEGORIES[0], PREVIEW_CATEGORIES[4]],
    tags: [PREVIEW_TAGS[0], PREVIEW_TAGS[2], PREVIEW_TAGS[5]],
  },
];

export const PREVIEW_CHAPTERS: Record<string, Chapter[]> = {
  'preview-book-1': [
    {
      id: 'preview-ch-1-1',
      book_id: 'preview-book-1',
      chapter_number: 1,
      title: 'Chương 1: Chiếc Trâm Bạc Và Mùi Sáp Ong',
      slug: 'chuong-1-chiec-tram-bac-va-mui-sap-ong',
      content: `Mưa tháng Mười Một không rơi thành hạt; nó tan thành làn bụi lạnh bám chặt lên những khung cửa vòm nhọn của biệt phủ Valmont.

Éléonore đặt chiếc hộp gỗ mun xuống mặt bàn đá cẩm thạch đen. Bên trong lớp nhung màu mận chín là ba cây cọ lông chồn, một lọ dầu thông tinh chế và lá thư mời được niêm phong bằng sáp tím thẫm mà nàng đã đọc đi đọc lại suốt chặng tàu đêm.

"Người phục chế không được phép chạm vào bức chân dung sau khi đồng hồ điểm mười một giờ."

Dòng chữ viết bằng mực sắt nghiêng mềm mại nhưng dứt khoát như lưỡi dao mỏng. Ánh nến từ chiếc chân đèn đồng ba nhánh chao nhẹ khi cánh cửa thư viện mở ra không một tiếng cót két.

Gió lùa vào mang theo mùi hoa hồng đen ẩm sương và chút hương gỗ tuyết tùng lạnh lẽo. Đứng tựa bên kệ sách cao chạm trần là một người đàn ông mặc áo choàng tối màu; viền cổ áo lấp ló ánh bạc mờ từ một chiếc khuy cài hình trăng khuyết.

"Cô đến muộn hơn dự kiến mười bảy phút, tiểu thư Moreau," giọng anh trầm, vang nhẹ như tiếng dây đàn cello chạm qua khoảng không tĩnh lặng. "Nhưng bức tranh thì vẫn đủ kiên nhẫn."

Éléonore khẽ nâng cằm, đôi mắt phản chiếu ánh lửa vàng dịu. "Nghệ thuật không đo thời gian bằng kim đồng hồ, thưa ngài Valmont. Nếu ngài vội, có lẽ ngài nên thuê thợ sơn thay vì người phục chế."

Khóe môi anh nhếch lên một đường mảnh đến mức tưởng chừng chỉ là bóng nến lay động. Anh bước lại gần, dừng ở khoảng cách vừa đủ để nàng nhận ra chiếc mề đay bạc chạm khắc tinh xảo nằm yên trên lớp ren đen vắt qua góc bàn.

"Ở đây, mọi thứ đều thuộc về bóng đêm," anh nói khẽ. "Kể cả những màu sắc mà cô sắp đánh thức."`,
      word_count: 356,
      status: 'published',
      author_note: 'Cảm ơn bạn đã mở trang đầu tiên của thư viện Midnight. Hãy điều chỉnh cỡ chữ và nền đọc phù hợp nhất với mắt bạn.',
      view_count: 5410,
      sort_order: 1,
      published_at: '2026-11-01T20:00:00Z',
      created_at: '2026-11-01T20:00:00Z',
      updated_at: '2026-11-01T20:00:00Z',
    },
    {
      id: 'preview-ch-1-2',
      book_id: 'preview-book-1',
      chapter_number: 2,
      title: 'Chương 2: Lớp Sơn Không Bao Giờ Khô',
      slug: 'chuong-2-lop-son-khong-bao-gio-kho',
      content: `Khi tấm vải phủ màu tro được kéo xuống, căn phòng dường như chìm sâu thêm một nhịp thở.

Bức chân dung cao gần hai mét, đặt trong khung gỗ chạm hoa văn gai hồng. Dưới lớp véc-ni ngả vàng theo năm tháng là hình bóng một người phụ nữ quay lưng về phía ô cửa Gothic, trên tay nâng một đóa hồng gần như đen tuyền. Điều khiến đầu ngón tay Éléonore khẽ run không phải kỹ thuật sáng tối bậc thầy, mà là sắc đỏ thẫm nơi cánh hoa—nó vẫn giữ độ ẩm mờ ảo như thể họa sĩ vừa đặt nét cọ cuối cùng cách đây chưa đầy một giờ.

Nàng nghiêng cây đèn lại gần. Dưới lớp sơn nền, mờ nhạt như tiếng thì thầm qua lớp kính mờ, hiện lên nét phác thảo của một đôi mắt đang nhìn thẳng ra ngoài khung tranh.

"Cô thấy gì?" Giọng Valmont vang lên ngay phía sau vai nàng.

"Người họa sĩ đã vẽ đè lên một khuôn mặt khác," Éléonore đáp, không quay lại. "Không phải để sửa lỗi. Mà để giấu đi."

Căn phòng im phăng phắc chỉ còn tiếng sáp nến chảy nhẹ. Một lúc lâu sau, anh mới khẽ cất lời:

"Có những ký ức nếu bị gọi tên quá rõ ràng, chúng sẽ đòi lại chủ nhân của mình. Cô có chắc mình vẫn muốn bóc lớp sơn đó xuống không?"

Éléonore chạm nhẹ đầu cọ sạch lên rìa khung tranh. "Tôi được trả công để trả lại sự thật cho bức họa. Dù sự thật ấy có đẹp hay không."`,
      word_count: 279,
      status: 'published',
      author_note: '',
      view_count: 4890,
      sort_order: 2,
      published_at: '2026-11-18T21:00:00Z',
      created_at: '2026-11-18T21:00:00Z',
      updated_at: '2026-11-18T21:00:00Z',
    },
    {
      id: 'preview-ch-1-3',
      book_id: 'preview-book-1',
      chapter_number: 3,
      title: 'Chương 3: Dạ Khúc Giữa Hành Lang Đá',
      slug: 'chuong-3-da-khuc-giua-hanh-lang-da',
      content: `Nửa đêm, tiếng dương cầm vang lên từ cánh tây—nơi người quản gia đã khẳng định không còn một phím đàn nào nguyên vẹn suốt ba thập kỷ qua.

Éléonore khoác chiếc khăn choàng len màu khói, cầm ngọn nến nhỏ bước dọc theo hành lang lát đá cẩm thạch. Những tấm rèm nhung tím sẫm khẽ phập phồng theo từng nhịp gió len qua khe cửa cao. Trăng khuyết treo lơ lửng ngoài ô kính vòm, rải một dải ánh sáng bạc lạnh lên những bậc cầu thang xoắn ốc.

Âm thanh càng lúc càng rõ: một khúc nocturne chậm rãi, đầy tiếc nuối nhưng lại mang sức hút kỳ lạ khiến nhịp tim nàng lạc đi nửa phách. Khi nàng khẽ đẩy cánh cửa phòng nhạc, không có bóng ma nào ở đó—chỉ có Valmont ngồi trước chiếc đàn grand piano đen bóng, những ngón tay thon dài lướt qua phím ngà dưới ánh trăng xanh nhạt.

Anh dừng lại ở nốt trầm cuối cùng mà không cần ngoảnh đầu.

"Tôi đã dặn cô đừng đi lại sau mười một giờ."

"Và tôi cũng không nghĩ chủ nhân của biệt phủ lại là người phá vỡ sự tĩnh lặng trước tiên," Éléonore bước vào, đặt ngọn nến lên mặt đàn. Ánh lửa ấm áp lập tức nhuộm mềm những đường nét sắc lạnh trên gương mặt anh.

Anh ngước lên nhìn nàng. Lần đầu tiên kể từ khi nàng đặt chân tới Valmont, trong đôi mắt màu tro sẫm kia không còn vẻ phòng bị—chỉ còn một ngọn lửa trầm lặng và nguy hiểm đến khó cưỡng.`,
      word_count: 281,
      status: 'published',
      author_note: 'Chương 4 đang được hoàn thiện bản thảo.',
      view_count: 4520,
      sort_order: 3,
      published_at: '2026-12-10T21:15:00Z',
      created_at: '2026-12-10T21:15:00Z',
      updated_at: '2026-12-10T21:15:00Z',
    },
  ],
  'preview-book-2': [
    {
      id: 'preview-ch-2-1',
      book_id: 'preview-book-2',
      chapter_number: 1,
      title: 'Chương 1: Ô Cửa Hoa Hồng',
      slug: 'chuong-1-o-cua-hoa-hong',
      content: `Khi sương mù từ triền thông tràn xuống thung lũng, tu viện Saint-Aurelia hiện ra như một bản khắc đá bị bỏ quên giữa lưng chừng trời đêm.

Céleste siết chặt chiếc đèn bão trong tay. Dưới chân nàng, những cánh hồng khô bay dọc lối mòn lát sỏi như đang dẫn đường vào bên trong vòm cổng lớn. Nàng biết lời đồn của dân làng: ai bước qua bóng ô cửa hoa hồng lúc trăng khuyết sẽ nghe thấy giọng nói của người mình từng đánh mất.

Nàng không tin vào lời đồn. Nàng chỉ tin vào chiếc đồng hồ quả quýt nứt mặt kính mà anh trai đã để lại trên bệ đá năm ngoái—và ngay lúc này, kim giây đã chết suốt mười hai tháng bỗng khẽ nhích một nhịp.`,
      word_count: 147,
      status: 'published',
      author_note: '',
      view_count: 6100,
      sort_order: 1,
      published_at: '2026-10-18T18:30:00Z',
      created_at: '2026-10-18T18:30:00Z',
      updated_at: '2026-10-18T18:30:00Z',
    },
    {
      id: 'preview-ch-2-2',
      book_id: 'preview-book-2',
      chapter_number: 2,
      title: 'Chương 2: Người Canh Giữ Tiếng Chuông',
      slug: 'chuong-2-nguoi-canh-giu-tieng-chuong',
      content: `Ánh trăng xuyên qua hoa văn đá tạo nên một mạng lưới ren bạc dưới nền giáo đường. Từ phía sau hàng cột cổ, tiếng bước chân chậm rãi vang vọng giữa mái vòm cao vút.

"Cô mang theo thứ không thuộc về thời gian này," một giọng nói điềm tĩnh cất lên giữa màn sương.`,
      word_count: 58,
      status: 'published',
      author_note: '',
      view_count: 5140,
      sort_order: 2,
      published_at: '2026-12-09T19:00:00Z',
      created_at: '2026-12-09T19:00:00Z',
      updated_at: '2026-12-09T19:00:00Z',
    },
  ],
  'preview-book-3': [
    {
      id: 'preview-ch-3-1',
      book_id: 'preview-book-3',
      chapter_number: 1,
      title: 'Thư Thứ Nhất: Dải Ruy-Băng Màu Hồng Tro',
      slug: 'thu-thu-nhat-dai-ruy-bang-mau-hong-tro',
      content: `Phong thư đầu tiên nằm lặng lẽ cạnh lọ nước hoa pha lê khi nàng trở về từ buổi hòa nhạc mùa thu. Dấu sáp màu tím sẫm in hình chữ M uốn lượn tinh tế, buộc gọn bằng dải ruy-băng lụa hồng tro đã sờn nhẹ ở viền.

"Gửi người luôn quay mặt đi mỗi khi ánh đèn sân khấu tắt—đêm nay, bản sonata ấy không dành cho khán phòng."`,
      word_count: 74,
      status: 'published',
      author_note: '',
      view_count: 9400,
      sort_order: 1,
      published_at: '2026-09-12T15:00:00Z',
      created_at: '2026-09-12T15:00:00Z',
      updated_at: '2026-09-12T15:00:00Z',
    },
    {
      id: 'preview-ch-3-2',
      book_id: 'preview-book-3',
      chapter_number: 2,
      title: 'Thư Cuối: Chiếc Chìa Khóa Đồng',
      slug: 'thu-cuoi-chiec-chia-khoa-dong',
      content: `Bảy tuần trôi qua, bảy dấu sáp đã vỡ. Đến phong thư cuối cùng, bên trong không còn những câu hỏi ẩn dụ nữa—chỉ có một chiếc chìa khóa đồng cổ và một địa chỉ nằm bên kia cây cầu đá cũ trong màn mưa đêm.`,
      word_count: 48,
      status: 'published',
      author_note: 'Cảm ơn độc giả đã đồng hành đến chương kết của truyện ngắn này.',
      view_count: 9050,
      sort_order: 2,
      published_at: '2026-12-02T14:00:00Z',
      created_at: '2026-12-02T14:00:00Z',
      updated_at: '2026-12-02T14:00:00Z',
    },
  ],
  'preview-book-4': [
    {
      id: 'preview-ch-4-1',
      book_id: 'preview-book-4',
      chapter_number: 1,
      title: 'Chương 1: Cánh Cổng Phủ Tầm Xuân',
      slug: 'chuong-1-canh-cong-phu-tam-xuan',
      content: `Sương mùa đông giăng kín con đường dẫn lên trang viên Rosethorn. Những nhánh hồng leo đen thẫm quấn chặt lấy song sắt cổ như bàn tay cố giữ lại một thế kỷ đã qua.`,
      word_count: 37,
      status: 'published',
      author_note: '',
      view_count: 9380,
      sort_order: 1,
      published_at: '2026-08-25T10:00:00Z',
      created_at: '2026-08-25T10:00:00Z',
      updated_at: '2026-08-25T10:00:00Z',
    },
  ],
  'preview-book-5': [
    {
      id: 'preview-ch-5-1',
      book_id: 'preview-book-5',
      chapter_number: 1,
      title: 'Chương 1: Ba Nhịp Đàn Trước Nửa Đêm',
      slug: 'chuong-1-ba-nhip-dan-truoc-nua-dem',
      content: `Chùm đèn pha lê khẽ rung lên khi tiếng chuông đầu tiên vang vọng khắp đại sảnh bỏ hoang. Nàng đặt bàn tay đeo găng ren đen lên vai anh, ánh mắt sắc lạnh mà bình thản.

"Nếu ngài bước sai một nhịp, giao ước kết thúc."

"Vậy thì tiểu thư hãy cầu mong đôi giày của mình đủ vững," anh khẽ đáp, vòng tay giữ lấy eo nàng giữa cơn mưa cánh hoa rơi chậm dưới ánh trăng.`,
      word_count: 85,
      status: 'published',
      author_note: '',
      view_count: 13190,
      sort_order: 1,
      published_at: '2026-11-22T22:00:00Z',
      created_at: '2026-11-22T22:00:00Z',
      updated_at: '2026-11-22T22:00:00Z',
    },
  ],
};
