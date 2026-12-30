'use client';

import { useState, useMemo, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Gift, RotateCcw, Scissors, Truck } from 'lucide-react';
import { buttonVariants } from '@/components/ui/Button';
import ProductCard from '@/components/common/ProductCard';
import CategoryCard from '@/components/common/CategoryCard';
import RailStage from '@/components/home/RailStage';
import Reveal from '@/components/common/Reveal';
import lookbook from '@/assets/home/lookbook.jpg';
import { Countdown } from '@/components/ui/Countdown';
import type { Category, Product } from '@/types';
import { cn } from '@/lib/utils';

/** How many pieces hang on the home rail. */
const RAIL_SIZE = 8;

/** Cards per product row on the home page. */
const ROW_SIZE = 4;

/** Tab id for "every category"; real tabs use the category slug. */
const ALL_TAB = '';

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

function newInViewAllHref(tab: string): string {
  return tab === ALL_TAB ? SEARCH_HREF.new : `/danh-muc/${tab}?new=1`;
}

function filterNewByTab(products: Product[], tab: string) {
  return tab === ALL_TAB ? products : products.filter((p) => p.categorySlug === tab);
}

/**
 * Fills a row with pieces the page has not shown yet, so the same four
 * products do not repeat section after section. Falls back to repeats only
 * when the catalogue is too small to avoid them.
 */
function pickFresh(pool: Product[], shown: ReadonlySet<string>, size = ROW_SIZE) {
  const fresh = pool.filter((p) => !shown.has(p.id));
  const repeats = pool.filter((p) => shown.has(p.id));
  return [...fresh, ...repeats].slice(0, size);
}

/** Column spans for the category row: three covers step down in size, more than that sit on an even grid. */
function categorySpan(index: number, total: number) {
  if (total === 3) return ['col-span-2 md:col-span-5', 'md:col-span-4', 'md:col-span-3'][index];
  if (total === 2) return 'md:col-span-6';
  if (total === 1) return 'col-span-2 md:col-span-6';
  return 'md:col-span-3';
}

function maxSaleDiscount(products: Product[]) {
  return products.reduce((max, p) => {
    if (!p.originalPrice || p.originalPrice <= p.price) return max;
    const pct = Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100);
    return Math.max(max, pct);
  }, 0);
}

/** Pinned pieces lead the rail, then new arrivals, the rest follow by how well they sell. */
function pickRail(products: Product[]) {
  return [...products]
    .filter((p) => p.image || p.tryOnImage)
    .sort(
      (a, b) =>
        Number(b.pinned ?? false) - Number(a.pinned ?? false) ||
        Number(b.isNew) - Number(a.isNew) ||
        b.sold - a.sold
    )
    .slice(0, RAIL_SIZE);
}

export interface HomePageClientProps {
  categories: Category[];
  /** The whole catalog, in the API's default order. The rows below are picked from it. */
  products: Product[];
}

export default function HomePageClient({
  categories,
  products,
}: Readonly<HomePageClientProps>) {
  const router = useRouter();
  const [saleExpired, setSaleExpired] = useState(false);
  const [activeTab, setActiveTab] = useState<string>(ALL_TAB);

  const allProducts = products;
  const newProducts = useMemo(() => allProducts.filter((p) => p.isNew), [allProducts]);
  const saleProducts = useMemo(() => allProducts.filter((p) => p.isSale), [allProducts]);

  // The countdown runs to the first sale that ends.
  const flashEndsAt = useMemo(() => {
    const ends = saleProducts
      .map((p) => (p.saleEndsAt ? new Date(p.saleEndsAt).getTime() : NaN))
      .filter((t) => Number.isFinite(t));
    return ends.length > 0 ? new Date(Math.min(...ends)) : null;
  }, [saleProducts]);
  const showFlashCountdown = !saleExpired && flashEndsAt !== null;

  // The page is served from cache and prices come from the server only (never from
  // the visitor's clock). When the countdown ends, the countdown goes away and, a
  // moment later, the page is fetched again: by then the API has told the storefront
  // to rebuild with list prices.
  const handleSaleExpire = useCallback(() => {
    setSaleExpired(true);
    window.setTimeout(() => router.refresh(), 2500);
  }, [router]);

  const railProducts = useMemo(() => pickRail(allProducts), [allProducts]);

  const flashSalePreview = useMemo(() => saleProducts.slice(0, ROW_SIZE), [saleProducts]);

  // "Tất cả" avoids what the sale row already shows; a category tab shows that category as is.
  const newInAll = useMemo(
    () => pickFresh(newProducts, new Set(flashSalePreview.map((p) => p.id))),
    [newProducts, flashSalePreview]
  );
  const newInProducts = useMemo(
    () =>
      activeTab === ALL_TAB
        ? newInAll
        : filterNewByTab(newProducts, activeTab).slice(0, ROW_SIZE),
    [newProducts, newInAll, activeTab]
  );

  const bestsellers = useMemo(() => {
    const shown = new Set([...flashSalePreview, ...newInAll].map((p) => p.id));
    return pickFresh([...allProducts].sort((a, b) => b.sold - a.sold), shown);
  }, [allProducts, flashSalePreview, newInAll]);
  const hasSales = bestsellers.some((p) => p.sold > 0);

  // Only categories that actually have new pieces get a tab.
  const newInTabs = useMemo(
    () => [
      { id: ALL_TAB, label: 'Tất cả' },
      ...categories
        .filter((c) => newProducts.some((p) => p.categorySlug === c.slug))
        .map((c) => ({ id: c.slug, label: c.name })),
    ],
    [categories, newProducts]
  );

  // Per category: how many pieces it holds, and a product photo to stand in for a missing cover.
  const categoryMeta = useMemo(() => {
    const meta = new Map<string, { count: number; cover?: string }>();
    for (const p of allProducts) {
      if (!p.categorySlug) continue;
      const entry = meta.get(p.categorySlug) ?? { count: 0 };
      entry.count += 1;
      entry.cover ??= p.image || undefined;
      meta.set(p.categorySlug, entry);
    }
    return meta;
  }, [allProducts]);
  const saleDiscountPct = maxSaleDiscount(saleProducts);
  const newInViewAllLink = newInViewAllHref(activeTab);
  const catalogEmpty = categories.length === 0 && allProducts.length === 0;

  return (
    <div className="max-w-full">
      {/* A hint for developers only; visitors never see setup instructions. */}
      {catalogEmpty && process.env.NODE_ENV !== 'production' ? (
        <div className="mx-5 md:mx-10 mt-4 px-4 py-3 text-sm border border-(--tn-border-strong) bg-(--tn-bg-surface) text-(--tn-fg-1) rounded-button">
          Chưa có sản phẩm. Chạy `pnpm dev:api` (port 8888) rồi `pnpm seed:api`, hoặc seed từ CMS.
        </div>
      ) : null}

      {/* 1. The rail */}
      <h1 className="sr-only">Thiên Nga Store: thời trang công sở cao cấp</h1>
      <RailStage products={railProducts} />

      {/* 2. Flash sale */}
      {saleProducts.length > 0 ? (
        <section className="tn-paper border-t border-(--tn-border) bg-(--tn-bg-surface) px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1400px] mx-auto">
            <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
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
            </Reveal>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-6">
              {flashSalePreview.map((p, i) => (
                <Reveal key={p.id} delay={i * 70}>
                  <ProductCard product={p} sharedTransition={false} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* 3. Categories */}
      <section className="border-t border-(--tn-border) px-5 md:px-10 py-14 md:py-20">
        <div className="max-w-[1400px] mx-auto">
          <Reveal className="flex items-end justify-between gap-6 mb-10">
            <h2 className="font-display font-medium text-[34px] md:text-[44px] leading-[1.12] text-(--tn-fg-1)">
              Theo <em className="text-(--tn-fg-2)">danh mục</em>
            </h2>
            <Link
              href="/danh-muc"
              className="shrink-0 text-[13px] text-(--tn-fg-1) border-b border-(--tn-fg-1) pb-0.5 mb-2 transition-colors duration-fast hover:text-(--tn-fg-2) hover:border-(--tn-fg-2)"
            >
              Xem tất cả
            </Link>
          </Reveal>
          {categories.length === 0 ? (
            <p className="text-(--tn-fg-3) py-8">Chưa có danh mục.</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-12 md:items-end gap-x-4 gap-y-8 md:gap-x-6">
              {categories.map((cat, i) => (
                <Reveal
                  key={cat.id}
                  kind="wipe"
                  delay={i * 110}
                  className={categorySpan(i, categories.length)}
                >
                  <CategoryCard
                    category={cat}
                    size={i === 0 && categories.length <= 3 ? 'featured' : 'default'}
                    count={categoryMeta.get(cat.slug)?.count}
                    fallbackImage={categoryMeta.get(cat.slug)?.cover}
                  />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. New in */}
      <section className="border-t border-(--tn-border) px-5 md:px-10 py-14 md:py-20">
        <div className="max-w-[1400px] mx-auto">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <h2 className="font-display font-medium text-[34px] md:text-[44px] leading-[1.12] text-(--tn-fg-1)">
              Hàng <em className="text-(--tn-fg-2)">mới về</em>
            </h2>
            {newInTabs.length > 2 ? (
              <div className="flex gap-2 flex-wrap" role="tablist" aria-label="Lọc hàng mới">
                {newInTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'px-4 py-2 text-[12.5px] border rounded-pill transition-colors duration-fast active:scale-[0.97]',
                      activeTab === tab.id
                        ? 'bg-(--tn-fg-1) text-(--tn-bg-surface) border-(--tn-fg-1)'
                        : 'border-(--tn-border-strong) text-(--tn-fg-2) hover:border-(--tn-fg-1) hover:text-(--tn-fg-1)'
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            ) : null}
          </Reveal>
          {newInProducts.length > 0 ? (
            // Keyed by tab so a new filter fades its row in instead of swapping cards in place.
            <div
              key={activeTab}
              className="tn-fade-in grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-6"
            >
              {newInProducts.map((p, i) => (
                <Reveal key={p.id} delay={i * 70}>
                  <ProductCard product={p} sharedTransition={false} />
                </Reveal>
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
      <section className="tn-paper border-t border-(--tn-border) bg-(--tn-bg-surface) px-5 md:px-10 py-14 md:py-20">
        <div className="max-w-[1400px] mx-auto">
          <Reveal>
            <h2 className="font-display font-medium text-[34px] md:text-[44px] leading-[1.12] text-(--tn-fg-1) mb-10">
              {hasSales ? (
                <>
                  Được <em className="text-(--tn-fg-2)">yêu thích nhất</em>
                </>
              ) : (
                <>
                  Gợi ý <em className="text-(--tn-fg-2)">cho bạn</em>
                </>
              )}
            </h2>
          </Reveal>
          {bestsellers.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-6">
              {bestsellers.map((p, i) => (
                <Reveal key={p.id} delay={i * 70}>
                  <ProductCard product={p} sharedTransition={false} />
                </Reveal>
              ))}
            </div>
          ) : (
            <p className="text-[15px] text-(--tn-fg-3) py-12">Chưa có sản phẩm.</p>
          )}
        </div>
      </section>

      {/* 6. Lookbook */}
      <section className="border-t border-(--tn-border) px-5 md:px-10 py-16 md:py-24">
        <div className="max-w-[1400px] mx-auto grid grid-cols-1 md:grid-cols-12 gap-y-10 md:gap-x-6 md:items-center">
          <Reveal kind="wipe" className="md:col-span-5 md:col-start-2">
            <div className="relative aspect-[4/5] overflow-hidden bg-(--tn-accent-soft)">
              <Image
                src={lookbook}
                alt="Người mẫu mặc set áo khoác lửng và chân váy xếp ly màu kem"
                fill
                placeholder="blur"
                sizes="(max-width: 768px) 100vw, 40vw"
                className="tn-img object-cover object-[50%_35%]"
              />
            </div>
          </Reveal>
          <Reveal delay={140} className="md:col-span-4 md:col-start-8">
            <h2 className="font-display font-medium text-[32px] md:text-[44px] leading-[1.14] text-(--tn-fg-1) pb-1">
              Mặc đẹp mỗi ngày, <em className="text-(--tn-fg-2)">không cần cầu kỳ.</em>
            </h2>
            <p className="mt-5 text-[15px] leading-[1.7] text-(--tn-fg-2) max-w-[42ch]">
              Những bộ đồ dễ phối, dễ mặc, lên dáng gọn gàng cho ngày đi làm lẫn cuối tuần.
            </p>
            <Link
              href="/tim-kiem"
              className={cn(buttonVariants({ variant: 'outline', size: 'md' }), 'mt-8')}
            >
              Xem tất cả sản phẩm
            </Link>
          </Reveal>
        </div>
      </section>

      {/* 7. Trust */}
      <section className="tn-paper border-t border-(--tn-border) bg-(--tn-bg-surface) px-5 md:px-10 py-14 md:py-16">
        <div className="max-w-[1400px] mx-auto grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
          {TRUST.map(({ icon: Icon, title, desc }, i) => (
            <Reveal key={title} delay={i * 70}>
              <Icon className="w-5 h-5 text-(--tn-fg-1) mb-4" strokeWidth={1.25} aria-hidden />
              <h3 className="text-[14px] font-medium text-(--tn-fg-1) mb-1.5">{title}</h3>
              <p className="text-[13px] text-(--tn-fg-3) leading-relaxed max-w-[26ch]">{desc}</p>
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  );
}
