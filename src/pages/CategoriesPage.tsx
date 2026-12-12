import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { fetchCategories, fetchTags } from '../services/libraryService';
import type { Category, Tag } from '../types/database';
import { LaceDivider } from '../components/GothicOrnaments';

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchCategories(), fetchTags()])
      .then(([cats, tgs]) => {
        setCategories(cats);
        setTags(tgs);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs tracking-[0.2em] text-[#C58BA8]">Mục lục phân loại</p>
        <h1 className="mt-3 font-serif text-4xl font-medium text-[#F1E8EF] sm:text-5xl">
          Thể Loại &amp; Chủ Đề
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#A99AAE]">
          Mỗi ngăn kệ trong thư viện Midnight được sắp xếp theo sắc thái văn chương và mạch cảm xúc
          riêng biệt.
        </p>
      </div>

      {loading ? (
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-xl bg-[#1C1621]" />
          ))}
        </div>
      ) : (
        <>
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat, idx) => (
              <Link
                key={cat.id}
                to={`/explore?category=${encodeURIComponent(cat.slug)}`}
                className="group flex flex-col justify-between rounded-xl border border-[#F1E8EF]/10 bg-[#1C1621] p-6 transition-colors hover:border-[#C58BA8]/40 hover:bg-[#241B2B]"
              >
                <div>
                  <span className="font-mono text-xs text-[#A99AAE] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h2 className="mt-2 font-serif text-2xl font-medium text-[#F1E8EF] transition-colors group-hover:text-[#C58BA8]">
                    {cat.name}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#A99AAE]">
                    {cat.description || 'Khám phá các tác phẩm thuộc thể loại này.'}
                  </p>
                </div>
                <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#C58BA8]">
                  <span>Xem truyện</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>

          <LaceDivider label="Thẻ chủ đề" />

          <section>
            <h2 className="font-serif text-3xl font-medium text-[#F1E8EF]">Thẻ Phổ Biến</h2>
            <p className="mt-1.5 text-sm text-[#A99AAE]">
              Chọn một thẻ để lọc nhanh những câu chuyện cùng phong vị.
            </p>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
              {tags.map((tag) => (
                <Link
                  key={tag.id}
                  to={`/explore?tag=${encodeURIComponent(tag.slug)}`}
                  className="font-serif text-xl text-[#F1E8EF]/85 transition-colors hover:text-[#C58BA8]"
                >
                  #{tag.name}
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
