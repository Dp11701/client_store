'use client';

import { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Gift, RotateCcw, Scissors, Truck } from 'lucide-react';
import { buttonVariants } from '@/components/ui/Button';
import ProductCard from '@/components/common/ProductCard';
import CategoryCard from '@/components/common/CategoryCard';
import RailStage from '@/components/home/RailStage';
import { Countdown } from '@/components/ui/Countdown';
import type { Category, FlashSaleMeta, Product } from '@/types';
import { cn } from '@/lib/utils';

/** How many pieces hang on the home rail. */
const RAIL_SIZE = 8;

const NEW_IN_TABS = ['Tất cả', 'Áo', 'Đầm', 'Vest', 'Phụ kiện'] as const;
type NewInTab = (typeof NEW_IN_TABS)[number];

const TAB_CATEGORY_SLUG: Record<Exclude<NewInTab, 'Tất cả'>, string> = {
  'Áo': 'ao-cong-so',
  'Đầm': 'dam-cong-so',
  Vest: 'vest',
  'Phụ kiện': 'phu-kien',
};

const SEARCH_HREF = {
  new: '/tim-kiem?tag=Mới+về',
  sale: '/tim-kiem?tag=Sale',
} as const;

const TRUST = [
  { icon: Truck, title: 'Giao hàng toàn quốc', desc: 'Miễn phí cho đơn từ 1.500.000đ' },
  { icon: RotateCcw, title: 'Đổi trả 14 ngày', desc: 'Không hài lòng? Hoàn toàn miễn phí' },
  { icon: Scissors, title: 'Chế tác thủ công', desc: 'Mỗi thiết kế may thủ công tại Hà Nội' },
  { icon: Gift, title: 'Gói quà sang trọng', desc: 'Hộp cứng, giấy lụa và thiệp tay' },
] as const;

function newInViewAllHref(tab: NewInTab): string {
  if (tab === 'Tất cả') return SEARCH_HREF.new;
  return `/danh-muc/${TAB_CATEGORY_SLUG[tab]}?new=1`;
}

function filterNewByTab(products: Product[], tab: NewInTab) {
  if (tab === 'Tất cả') return products;
  const kw: Record<string, string> = {
    'Áo': 'Áo',
    'Đầm': 'Đầm',
    Vest: 'Vest',
    'Phụ kiện': 'Phụ',
  };
  const keyword = kw[tab] ?? '';
  return products.filter((p) => p.title.includes(keyword) || p.collection.includes(keyword));
}

function maxSaleDiscount(products: Product[]) {
  return products.reduce((max, p) => {
    if (!p.originalPrice || p.originalPrice <= p.price) return max;
    const pct = Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100);
    return Math.max(max, pct);
  }, 0);
}

/** New arrivals lead the rail, the rest follow by how well they sell. */
function pickRail(products: Product[]) {
  return [...products]
    .filter((p) => p.image || p.tryOnImage)
    .sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.sold - a.sold)
    .slice(0, RAIL_SIZE);
}

export interface HomePageClientProps {
  categories: Category[];
  newProducts: Product[];
  saleProducts: Product[];
  allProducts: Product[];
  flashSale: FlashSaleMeta;
  apiReachable: boolean;
}

export default function HomePageClient({
  categories,
  newProducts,
  saleProducts,
  allProducts,
  flashSale,
  apiReachable,
}: Readonly<HomePageClientProps>) {
  const router = useRouter();
  const [saleExpired, setSaleExpired] = useState(false);
  const [activeTab, setActiveTab] = useState<NewInTab>('Tất cả');

  const flashEndsAt = flashSale.endsAt ? new Date(flashSale.endsAt) : null;
  const showFlashCountdown =
    !saleExpired && flashSale.active && flashEndsAt && flashEndsAt.getTime() > new Date().getTime();

  const handleSaleExpire = useCallback(() => {
    setSaleExpired(true);
    router.refresh();
  }, [router]);

  const railProducts = useMemo(() => pickRail(allProducts), [allProducts]);

  const newInProducts = useMemo(
    () => filterNewByTab(newProducts, activeTab).slice(0, 4),
    [newProducts, activeTab]
  );

  const bestsellers = useMemo(
    () => [...allProducts].sort((a, b) => b.sold - a.sold).slice(0, 4),
    [allProducts]
  );

  const flashSalePreview = useMemo(() => saleProducts.slice(0, 4), [saleProducts]);
  const saleDiscountPct = maxSaleDiscount(saleProducts);
  const newInViewAllLink = newInViewAllHref(activeTab);
  const catalogEmpty = categories.length === 0 && allProducts.length === 0;

  return (
    <div className="bg-(--tn-bg-page) max-w-full">
      {!apiReachable || catalogEmpty ? (
        <div className="mx-5 md:mx-10 mt-4 px-4 py-3 text-sm border border-(--tn-border-strong) bg-(--tn-bg-surface) text-(--tn-fg-1) rounded-button">
          {!apiReachable
            ? 'Không kết nối API. Chạy `pnpm dev:api` (port 8888) rồi `pnpm seed:api`.'
            : 'API đã kết nối nhưng chưa có sản phẩm. Chạy seed từ CMS hoặc `pnpm seed:api`.'}
        </div>
      ) : null}

      {/* 1. The rail */}
      <h1 className="sr-only">Thiên Nga Store: thời trang công sở cao cấp</h1>
      <RailStage products={railProducts} />

      {/* 2. Flash sale */}
      {saleProducts.length > 0 ? (
        <section className="border-t border-(--tn-border) px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1400px] mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <p className="text-eyebrow text-(--tn-fg-3) mb-3">Flash sale hôm nay</p>
                <h2 className="font-display font-medium text-[34px] md:text-[44px] leading-[1.12] text-(--tn-fg-1)">
                  {saleDiscountPct > 0 ? <>Giảm đến {saleDiscountPct}%</> : <>Ưu đãi có hạn</>}{' '}
                  <em className="text-(--tn-fg-2)">cho {saleProducts.length} thiết kế</em>
                </h2>
              </div>
              <div className="flex items-center gap-6 md:gap-8 flex-wrap text-(--tn-fg-1)">
                {showFlashCountdown && flashEndsAt ? (
                  <Countdown endDate={flashEndsAt} onExpire={handleSaleExpire} />
                ) : null}
                <Link
                  href={SEARCH_HREF.sale}
                  className={buttonVariants({ variant: 'primary', size: 'md' })}
                >
                  Mua sale
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-6">
              {flashSalePreview.map((p) => (
                <ProductCard key={p.id} product={p} sharedTransition={false} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* 3. Categories */}
      <section className="border-t border-(--tn-border) px-5 md:px-10 py-14 md:py-20">
        <div className="max-w-[1400px] mx-auto">
          <h2 className="font-display font-medium text-[34px] md:text-[44px] leading-[1.12] text-(--tn-fg-1) mb-10">
            Theo <em className="text-(--tn-fg-2)">danh mục</em>
          </h2>
          {categories.length === 0 ? (
            <p className="text-(--tn-fg-3) py-8">Chưa có danh mục từ API.</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-8 md:gap-x-6">
              {categories.map((cat, i) => (
                <CategoryCard key={cat.id} category={cat} priority={i < 2} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. New in */}
      <section className="border-t border-(--tn-border) px-5 md:px-10 py-14 md:py-20">
        <div className="max-w-[1400px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <h2 className="font-display font-medium text-[34px] md:text-[44px] leading-[1.12] text-(--tn-fg-1)">
              Hàng <em className="text-(--tn-fg-2)">mới về</em>
            </h2>
            <div className="flex gap-2 flex-wrap" role="tablist" aria-label="Lọc hàng mới">
              {NEW_IN_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab}
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    'px-4 py-2 text-[12.5px] border rounded-pill transition-colors duration-fast',
                    activeTab === tab
                      ? 'bg-(--tn-fg-1) text-(--tn-bg-surface) border-(--tn-fg-1)'
                      : 'border-(--tn-border-strong) text-(--tn-fg-2) hover:border-(--tn-fg-1) hover:text-(--tn-fg-1)'
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
          {newInProducts.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-6">
              {newInProducts.map((p) => (
                <ProductCard key={p.id} product={p} sharedTransition={false} />
              ))}
            </div>
          ) : (
            <p className="text-[15px] text-(--tn-fg-3) py-12">
              Chưa có sản phẩm mới trong danh mục này. Hãy thử tab khác hoặc xem toàn bộ danh mục.
            </p>
          )}
          <div className="mt-10">
            <Link href={newInViewAllLink} className={buttonVariants({ variant: 'outline', size: 'md' })}>
              Xem tất cả hàng mới
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Bestsellers */}
      <section className="border-t border-(--tn-border) px-5 md:px-10 py-14 md:py-20">
        <div className="max-w-[1400px] mx-auto">
          <h2 className="font-display font-medium text-[34px] md:text-[44px] leading-[1.12] text-(--tn-fg-1) mb-10">
            Được <em className="text-(--tn-fg-2)">yêu thích nhất</em>
          </h2>
          {bestsellers.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-6">
              {bestsellers.map((p) => (
                <ProductCard key={p.id} product={p} sharedTransition={false} />
              ))}
            </div>
          ) : (
            <p className="text-[15px] text-(--tn-fg-3) py-12">Chưa có sản phẩm.</p>
          )}
        </div>
      </section>

      {/* 6. Press */}
      <section className="border-t border-(--tn-border) px-5 md:px-10 py-20 md:py-28">
        <figure className="max-w-[1400px] mx-auto md:pl-[16%]">
          <blockquote className="font-display font-medium text-[28px] md:text-[42px] text-(--tn-fg-1) leading-[1.2] max-w-[24ch] md:max-w-[26ch]">
            “Thiên Nga đã định nghĩa lại trang phục công sở cho phụ nữ Việt Nam,{' '}
            <em className="text-(--tn-fg-2)">tinh tế như những buổi chiều thu Hà Nội.</em>”
          </blockquote>
          <figcaption className="text-eyebrow text-(--tn-fg-3) mt-8">ELLE Việt Nam</figcaption>
        </figure>
      </section>

      {/* 7. Trust */}
      <section className="border-t border-(--tn-border) px-5 md:px-10 py-14 md:py-16">
        <div className="max-w-[1400px] mx-auto grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
          {TRUST.map(({ icon: Icon, title, desc }) => (
            <div key={title}>
              <Icon className="w-5 h-5 text-(--tn-fg-1) mb-4" strokeWidth={1.25} aria-hidden />
              <h3 className="text-[14px] font-medium text-(--tn-fg-1) mb-1.5">{title}</h3>
              <p className="text-[13px] text-(--tn-fg-3) leading-relaxed max-w-[26ch]">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
