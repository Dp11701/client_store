'use client';

import React, { useState, useMemo, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import Badge, { StarRating } from '@/components/ui/Badge';
import ProductCard from '@/components/common/ProductCard';
import Reveal from '@/components/common/Reveal';
import { Countdown } from '@/components/ui/Countdown';
import type { Category, Product, SizeChart, Voucher } from '@/types';
import { synthesizeRatingDistribution } from '@/lib/rating-distribution';
import { sizeChartTableHeaders, sizeChartToTableRows } from '@/lib/stylist/size-chart';
import { SizeAdvisorPanel, type StylistIntent } from '@/components/stylist/SizeAdvisorPanel';
import { StylistFab } from '@/components/stylist/StylistFab';
import { StylistPromoCard } from '@/components/stylist/StylistPromoCard';
import { GALLERY_SIZES, ProductGallery } from './ProductGallery';
import { formatVND } from '@/lib/utils';
import { useCartStore } from '@/store/cart';
import { useWishlistStore } from '@/store/wishlist';
import { prepareAddToCart } from '@/lib/cart-actions';
import {
  getDefaultSize,
  isProductInStock,
  isSizeAvailable,
} from '@/lib/cart-variants';
import { getProductImages } from '@/lib/product';
import { cn } from '@/lib/utils';

const TABS = [
  'Chi tiết sản phẩm',
  'Chất liệu & Bảo quản',
  'Hướng dẫn size',
] as const;
type Tab = (typeof TABS)[number];

const CARE_TIPS = [
  'Giặt tay hoặc máy giặt chế độ nhẹ, nước lạnh',
  'Không dùng chất tẩy mạnh',
  'Phơi trong bóng râm, tránh ánh nắng trực tiếp',
  'Là ủi mặt trái ở nhiệt độ thấp',
  'Bảo quản trên mắc áo, tránh gấp lâu ngày',
];

function AttrCell({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <div className="py-4 border-b border-[var(--tn-border)]">
      <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--tn-fg-3)] mb-1">
        {label}
      </dt>
      <dd className="text-[14px] text-[var(--tn-fg-1)] leading-snug">{value}</dd>
    </div>
  );
}

function RatingBar({ star, count, total }: Readonly<{ star: number; count: number; total: number }>) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-[12px] text-[var(--tn-fg-2)] w-4 text-right">{star}</span>
      <div className="flex-1 h-[3px] bg-[var(--tn-border)] rounded-pill overflow-hidden">
        <div
          className="h-full bg-[var(--tn-accent)] rounded-pill transition-all duration-slow"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-[11px] text-[var(--tn-fg-3)] w-6 text-right">{count}</span>
    </div>
  );
}

export interface ProductDetailClientProps {
  product: Product;
  categories: Category[];
  relatedProducts: Product[];
  promoVoucher?: Voucher | null;
  sizeChart: SizeChart;
}

function scrollToTabs() {
  document.getElementById('pdp-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function ProductDetailClient({
  product: activeProduct,
  categories,
  relatedProducts,
  promoVoucher = null,
  sizeChart,
}: Readonly<ProductDetailClientProps>) {
  const router = useRouter();

  // Only what this page shows: reading the whole store would re-render the
  // page on every toast and every unrelated cart change.
  const addToCart = useCartStore((s) => s.addItem);
  const isWishlisted = useWishlistStore((s) =>
    s.items.some((item) => item.product.id === activeProduct.id)
  );
  const addToWishlist = useWishlistStore((s) => s.addItem);
  const removeFromWishlist = useWishlistStore((s) => s.removeItem);

  const [selectedColor, setSelectedColor] = useState(
    () => activeProduct.colors[0]?.name ?? ''
  );
  const [selectedSize, setSelectedSize] = useState(() => getDefaultSize(activeProduct));
  const [qty, setQty] = useState(1);
  const [savedVoucher, setSavedVoucher] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('Chi tiết sản phẩm');
  const [addedMsg, setAddedMsg] = useState(false);
  const [saleExpired, setSaleExpired] = useState(false);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [advisorIntent, setAdvisorIntent] = useState<StylistIntent>('size');

  const openAdvisor = useCallback((intent: StylistIntent = 'size') => {
    setAdvisorIntent(intent);
    setAdvisorOpen(true);
  }, []);

  const sizeTableRows = useMemo(() => sizeChartToTableRows(sizeChart), [sizeChart]);

  // The page is served from cache and prices come from the server only (never from
  // the visitor's clock). When the countdown ends, the countdown goes away and, a
  // moment later, the page is fetched again: by then the API has told the storefront
  // to rebuild with list prices.
  const handleSaleExpire = useCallback(() => {
    setSaleExpired(true);
    window.setTimeout(() => router.refresh(), 2500);
  }, [router]);

  const saleEndDate = activeProduct.saleEndsAt ? new Date(activeProduct.saleEndsAt) : null;
  const showSaleCountdown = !saleExpired && activeProduct.isSale && saleEndDate;

  const category = activeProduct.categorySlug
    ? categories.find((c) => c.slug === activeProduct.categorySlug)
    : undefined;
  const avgRating = activeProduct.rating;
  const reviewCount = activeProduct.reviews;
  const inStock = isProductInStock(activeProduct);
  const canAdd =
    inStock && prepareAddToCart(activeProduct, selectedColor, selectedSize).ok;

  const discountPct = activeProduct.originalPrice
    ? Math.round(
      ((activeProduct.originalPrice - activeProduct.price) / activeProduct.originalPrice) * 100
    )
    : 0;

  const allImages = getProductImages(activeProduct);

  const ratingCounts = useMemo(
    () => synthesizeRatingDistribution(avgRating, reviewCount),
    [avgRating, reviewCount],
  );

  function handleAddToCart(): boolean {
    if (!inStock) return false;

    const prepared = prepareAddToCart(
      activeProduct,
      selectedColor,
      selectedSize
    );
    if (!prepared.ok) return false;

    setSelectedColor(prepared.color);
    setSelectedSize(prepared.size);

    const result = addToCart(
      activeProduct,
      prepared.color,
      prepared.size,
      qty
    );
    if (!result.ok) return false;

    setAddedMsg(true);
    setTimeout(() => setAddedMsg(false), 2_000);
    return true;
  }

  function handleBuyNow() {
    if (!inStock) return;

    const prepared = prepareAddToCart(activeProduct, selectedColor, selectedSize);
    if (!prepared.ok) return;

    setSelectedColor(prepared.color);
    setSelectedSize(prepared.size);

    const result = addToCart(
      activeProduct,
      prepared.color,
      prepared.size,
      qty,
      { mode: 'set' }
    );
    if (result.ok) router.push('/thanh-toan');
  }

  function handleWishlist() {
    if (isWishlisted) removeFromWishlist(activeProduct.id);
    else addToWishlist(activeProduct);
  }

  const attrs = [
    { label: 'Chất liệu', value: activeProduct.material },
    { label: 'Xuất xứ', value: activeProduct.origin },
    activeProduct.lining ? { label: 'Lót trong', value: activeProduct.lining } : null,
    activeProduct.fit ? { label: 'Phù hợp', value: activeProduct.fit } : null,
    activeProduct.modelHeight ? { label: 'Cao của mẫu', value: activeProduct.modelHeight } : null,
    { label: 'Mã SKU', value: activeProduct.sku },
    activeProduct.collection ? { label: 'Bộ sưu tập', value: activeProduct.collection } : null,
  ].filter((a): a is { label: string; value: string } => Boolean(a?.value?.trim()));

  const sizeGridClass =
    activeProduct.sizes.length <= 4
      ? 'grid-cols-4'
      : activeProduct.sizes.length <= 6
        ? 'grid-cols-3 sm:grid-cols-6'
        : 'grid-cols-4 sm:grid-cols-5';

  return (
    <div className="tn-paper bg-[var(--tn-bg-page)] pb-28 md:pb-0">
      <div className="max-w-[1400px] mx-auto px-5 md:px-10 py-6 md:py-8">

        {/* Breadcrumb */}
        <nav
          className="text-eyebrow flex flex-wrap gap-x-2 gap-y-1 mb-4 md:mb-6 text-[var(--tn-fg-3)]"
          aria-label="Breadcrumb"
        >
          <Link href="/" className="hover:text-[var(--tn-fg-1)] transition-colors">
            Trang chủ
          </Link>
          <span aria-hidden>/</span>
          {category ? (
            <Link
              href={`/danh-muc/${category.slug}`}
              className="hover:text-[var(--tn-fg-1)] transition-colors"
            >
              {category.name}
            </Link>
          ) : activeProduct.categorySlug ? (
            <Link
              href={`/danh-muc/${activeProduct.categorySlug}`}
              className="hover:text-[var(--tn-fg-1)] transition-colors"
            >
              {activeProduct.categorySlug}
            </Link>
          ) : null}
          <span aria-hidden>/</span>
          <span className="text-[var(--tn-fg-1)]">{activeProduct.title}</span>
        </nav>

        {/* The piece on its hanger | detail */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] gap-10 lg:gap-16 xl:gap-24 mb-16 md:mb-24">
          <ProductGallery
            productId={activeProduct.id}
            title={activeProduct.title}
            images={allImages}
          />

          <div className="order-3 flex flex-col gap-5 w-full lg:pt-12">
            <div className="flex flex-wrap items-center gap-2">
              {activeProduct.collection ? (
                <p className="text-eyebrow text-[var(--tn-primary)]">{activeProduct.collection}</p>
              ) : null}
              {activeProduct.isNew && (
                <Badge variant="new" className="!text-[10px]">
                  Mới
                </Badge>
              )}
              {!inStock && (
                <Badge variant="dark" className="!text-[10px]">
                  Hết hàng
                </Badge>
              )}
            </div>

            <div className="flex items-start justify-between gap-3 -mt-1">
              <h1 className="font-display font-medium text-[38px] md:text-[50px] text-[var(--tn-fg-1)] leading-[1.08] tracking-[-0.01em] pb-1">
                <span className="block">{activeProduct.title}</span>
                {selectedColor ? (
                  <em className="block text-[var(--tn-fg-2)]">màu {selectedColor.toLowerCase()}</em>
                ) : null}
              </h1>
              <button
                type="button"
                onClick={handleWishlist}
                aria-label={isWishlisted ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}
                className="flex-shrink-0 w-11 h-11 rounded-circle border border-[var(--tn-border-strong)]
                           hover:border-[var(--tn-fg-1)] flex items-center justify-center transition-colors duration-300"
              >
                <svg
                  className={cn(
                    'w-5 h-5 transition-colors duration-300',
                    isWishlisted
                      ? 'fill-[var(--tn-danger)] text-[var(--tn-danger)]'
                      : 'fill-none stroke-[var(--tn-fg-1)]'
                  )}
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  aria-hidden
                >
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap text-[13px]">
              <StarRating rating={avgRating} size="sm" />
              <span className="font-medium text-[var(--tn-fg-1)]">{avgRating.toFixed(1)}/5</span>
              <span className="text-[var(--tn-fg-3)]">({reviewCount} đánh giá)</span>
              <span className="text-[var(--tn-fg-3)]">· {activeProduct.sold} đã bán</span>
            </div>

            <div>
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="font-mono text-[19px] text-[var(--tn-fg-1)] leading-none">
                  {formatVND(activeProduct.price)}
                </span>
                {activeProduct.originalPrice && (
                  <span className="font-mono text-[14px] text-[var(--tn-fg-3)] line-through">
                    {formatVND(activeProduct.originalPrice)}
                  </span>
                )}
              </div>
              {activeProduct.originalPrice && (
                <div className="mt-2">
                  <Badge variant="sale">
                    {discountPct > 0 ? `-${discountPct}% · ` : ''}Tiết kiệm{' '}
                    {formatVND(activeProduct.originalPrice - activeProduct.price)}
                  </Badge>
                </div>
              )}
            </div>

            {showSaleCountdown && saleEndDate && activeProduct.originalPrice && discountPct > 0 && (
              <div className="border border-[var(--tn-border-strong)] rounded-button text-[var(--tn-fg-1)] px-4 py-4 transition-opacity duration-300">
                <p className="text-eyebrow text-[var(--tn-fg-3)] mb-2.5">
                  Flash sale kết thúc trong
                </p>
                <Countdown
                  endDate={saleEndDate}
                  format="inline"
                  size="sm"
                  onExpire={handleSaleExpire}
                />
              </div>
            )}

            {activeProduct.colors.length > 0 && (
              <div>
                <p className="text-[13px] font-medium text-[var(--tn-fg-1)] mb-3">
                  Màu: <span className="font-normal text-[var(--tn-fg-2)]">{selectedColor}</span>
                </p>
                <div className="flex gap-2.5 flex-wrap">
                  {activeProduct.colors.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => setSelectedColor(c.name)}
                      title={c.name}
                      style={{ backgroundColor: c.code }}
                      aria-label={c.name}
                      aria-pressed={selectedColor === c.name}
                      className={cn(
                        'w-9 h-9 rounded-circle transition-all duration-fast',
                        selectedColor === c.name
                          ? 'ring-2 ring-[var(--tn-fg-1)] ring-offset-2'
                          : 'ring-1 ring-[var(--tn-border)] hover:ring-[var(--tn-border-strong)]'
                      )}
                    />
                  ))}
                </div>
              </div>
            )}

            {activeProduct.sizes.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
                  <p className="text-[13px] font-medium text-[var(--tn-fg-1)]">Size</p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('Hướng dẫn size');
                      scrollToTabs();
                    }}
                    className="text-[12px] text-[var(--tn-primary)] underline underline-offset-2"
                  >
                    Hướng dẫn chọn size
                  </button>
                </div>
                <div className={cn('grid gap-2', sizeGridClass)}>
                  {activeProduct.sizes.map((s) => (
                    <button
                      key={s.size}
                      type="button"
                      onClick={() => isSizeAvailable(s) && setSelectedSize(s.size)}
                      disabled={!isSizeAvailable(s)}
                      aria-pressed={selectedSize === s.size}
                      className={cn(
                        'py-[13px] text-[13.5px] border rounded-button transition-all duration-fast',
                        selectedSize === s.size
                          ? 'bg-[var(--tn-fg-1)] text-white border-[var(--tn-fg-1)]'
                          : 'border-[var(--tn-border-strong)] text-[var(--tn-fg-1)] hover:border-[var(--tn-fg-1)]',
                        !isSizeAvailable(s) &&
                        'line-through text-[var(--tn-fg-3)] bg-[var(--tn-bg-elevated)] cursor-not-allowed'
                      )}
                    >
                      {s.size}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => openAdvisor('size')}
                  className="mt-3 w-full text-left rounded-button border border-dashed border-[var(--tn-border-strong)] px-3 py-2.5 hover:border-[var(--tn-primary)]/50 hover:bg-[var(--tn-bg-elevated)] transition-colors"
                >
                  <p className="text-[13px] font-medium text-[var(--tn-fg-1)]">Phân vân chọn size?</p>
                  <p className="text-[12px] text-[var(--tn-fg-3)] mt-0.5">
                    Để Stylist AI tư vấn size & thử đồ ảo cho bạn
                  </p>
                </button>
              </div>
            )}

            <div>
              <p className="text-[13px] font-medium text-[var(--tn-fg-1)] mb-3">Số lượng</p>
              <div className="flex items-center border border-[var(--tn-border-strong)] rounded-button overflow-hidden w-fit h-10 mb-4">
                <button
                  type="button"
                  onClick={() => setQty(Math.max(1, qty - 1))}
                  className="w-9 h-full flex items-center justify-center text-[18px] hover:bg-[var(--tn-bg-elevated)] transition-colors"
                  aria-label="Giảm số lượng"
                >
                  −
                </button>
                <span className="w-10 text-center text-[14px] font-medium">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty(qty + 1)}
                  className="w-9 h-full flex items-center justify-center text-[18px] hover:bg-[var(--tn-bg-elevated)] transition-colors"
                  aria-label="Tăng số lượng"
                >
                  +
                </button>
              </div>

              <Button
                type="button"
                variant="primary"
                size="lg"
                fullWidth
                onClick={() => handleAddToCart()}
                disabled={!canAdd}
                className={cn('mb-2 transition-all', addedMsg && '!bg-[var(--tn-success)]')}
              >
                {addedMsg
                  ? 'Đã thêm vào giỏ hàng'
                  : !inStock
                    ? 'Hết hàng'
                    : !canAdd
                      ? 'Chọn size còn hàng'
                      : `Thêm vào giỏ · ${formatVND(activeProduct.price * qty)}`}
              </Button>
              {addedMsg && (
                <Link
                  href="/gio-hang"
                  className="block text-center text-[13px] text-[var(--tn-primary)] hover:underline mb-3"
                >
                  Xem giỏ hàng
                </Link>
              )}
              <Button
                type="button"
                variant="outline"
                size="lg"
                fullWidth
                onClick={handleBuyNow}
                disabled={!canAdd}
              >
                Mua ngay với 1 chạm
              </Button>
            </div>

            {promoVoucher && (
              <div className="flex items-center justify-between gap-4 p-4 rounded-button border border-dashed border-[var(--tn-border-strong)] bg-[var(--tn-bg-surface)]">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-[var(--tn-fg-1)]">
                    Mã <span className="text-[var(--tn-primary)]">{promoVoucher.code}</span>
                    <span className="font-normal text-[var(--tn-fg-2)]">
                      {' '}
                      ·{' '}
                      {promoVoucher.discountType === 'percentage'
                        ? `giảm ${promoVoucher.discount}%`
                        : `giảm ${formatVND(promoVoucher.discount)}`}
                    </span>
                  </p>
                  <p className="text-[12px] text-[var(--tn-fg-3)] mt-0.5">
                    {promoVoucher.description}
                    {promoVoucher.minPurchase
                      ? ` · Đơn từ ${formatVND(promoVoucher.minPurchase)}`
                      : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSavedVoucher((v) => !v)}
                  className={cn(
                    'flex-shrink-0 px-3.5 py-1.5 text-[12px] font-medium rounded-pill border transition-all duration-300',
                    savedVoucher
                      ? 'bg-[var(--tn-primary)] text-white border-[var(--tn-primary)]'
                      : 'border-[var(--tn-primary)] text-[var(--tn-primary)]'
                  )}
                >
                  {savedVoucher ? 'Đã lưu' : 'Lưu mã'}
                </button>
              </div>
            )}

            {/* Trust — 3 cột theo design */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[var(--tn-border)]">
              {[
                {
                  title: 'Giao trong',
                  highlight: '24–48h',
                  desc: 'tại HN/HCM · Miễn phí với đơn từ 1.500.000đ',
                },
                {
                  title: 'Đổi trả miễn phí',
                  highlight: '14 ngày',
                  desc: 'Không hài lòng? Hoàn toàn miễn phí',
                },
                {
                  title: 'Còn hàng tại',
                  highlight: '5 showroom',
                  desc: 'Kiểm tra cửa hàng',
                  link: true,
                },
              ].map(({ title, highlight, desc, link }) => (
                <div key={title} className="text-center sm:text-left py-2">
                  <p className="text-[12px] text-[var(--tn-fg-3)]">{title}</p>
                  <p className="text-[15px] font-semibold text-[var(--tn-fg-1)] my-0.5">{highlight}</p>
                  {link ? (
                    <button
                      type="button"
                      className="text-[12px] text-[var(--tn-primary)] underline underline-offset-2"
                    >
                      {desc}
                    </button>
                  ) : (
                    <p className="text-[12px] text-[var(--tn-fg-3)] leading-relaxed">{desc}</p>
                  )}
                </div>
              ))}
            </div>

            {activeProduct.sizes.length > 0 && (
              <StylistPromoCard
                onSizeAdvice={() => openAdvisor('size')}
                onTryOn={() => openAdvisor('tryon')}
              />
            )}

            {/* Mobile description teaser */}
            <p className="md:hidden text-[14px] text-[var(--tn-fg-2)] leading-relaxed line-clamp-3">
              {activeProduct.description}
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveTab('Chi tiết sản phẩm');
                scrollToTabs();
              }}
              className="md:hidden text-[12px] text-[var(--tn-primary)] underline underline-offset-2 w-fit"
            >
              Xem thêm
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div id="pdp-tabs" className="mb-12 md:mb-16 scroll-mt-24">
          <div className="flex border-b border-[var(--tn-border)] mb-8 md:mb-10 overflow-x-auto overscroll-x-contain" data-scroll-x>
            {TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={cn(
                  'px-5 md:px-6 py-4 text-[12px] md:text-[13px] font-medium flex-shrink-0 whitespace-nowrap',
                  'border-b-[2px] -mb-px transition-colors duration-300',
                  activeTab === tab
                    ? 'border-[var(--tn-fg-1)] text-[var(--tn-fg-1)]'
                    : 'border-transparent text-[var(--tn-fg-3)] hover:text-[var(--tn-fg-1)]'
                )}
              >
                {tab}
              </button>
            ))}
          </div>

          {activeTab === 'Chi tiết sản phẩm' && (
            <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-10 md:gap-16">
              <div>
                <h2 className="font-display font-medium text-[30px] leading-[1.15] text-[var(--tn-fg-1)] mb-4">
                  Câu chuyện thiết kế
                </h2>
                {activeProduct.description ? (
                  <p className="text-[16px] text-[var(--tn-fg-2)] leading-relaxed mb-8 whitespace-pre-line">
                    {activeProduct.description}
                  </p>
                ) : (
                  <p className="text-[14px] text-[var(--tn-fg-3)] mb-8">Chưa có mô tả chi tiết.</p>
                )}
                {attrs.length > 0 ? (
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
                    {attrs.map((a) => (
                      <AttrCell key={a.label} label={a.label} value={a.value} />
                    ))}
                  </dl>
                ) : null}
              </div>
              <div className="relative aspect-[3/4] bg-[var(--tn-accent-soft)] overflow-hidden">
                <Image
                  src={allImages[1] ?? allImages[0]}
                  alt={`${activeProduct.title}, chi tiết`}
                  fill
                  sizes={GALLERY_SIZES}
                  className="object-cover"
                />
              </div>
            </div>
          )}

          {activeTab === 'Chất liệu & Bảo quản' && (
            <div className="max-w-2xl">
              <h2 className="font-display font-medium text-[30px] leading-[1.15] text-[var(--tn-fg-1)] mb-6">
                Chất liệu & Bảo quản
              </h2>
              <p className="text-[16px] text-[var(--tn-fg-2)] leading-relaxed mb-6">
                {activeProduct.material || 'Đang cập nhật'}
                {activeProduct.origin ? ` · Xuất xứ: ${activeProduct.origin}` : ''}
              </p>
              <ul className="space-y-3">
                {CARE_TIPS.map((tip) => (
                  <li key={tip} className="flex gap-3 text-[14px] text-[var(--tn-fg-2)]">
                    <span className="text-[var(--tn-success)] flex-shrink-0">✓</span>
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {activeTab === 'Hướng dẫn size' && (
            <div className="max-w-3xl">
              <h2 className="font-display font-medium text-[30px] leading-[1.15] text-[var(--tn-fg-1)] mb-2">
                {sizeChart.name}
              </h2>
              <p className="text-[14px] text-[var(--tn-fg-3)] mb-6">
                {sizeChart.description || 'Đo cơ thể tại vị trí lớn nhất của ngực, eo, hông (đơn vị: cm).'}
              </p>
              <div className="overflow-x-auto overscroll-x-contain" data-scroll-x>
                <table className="w-full min-w-[480px] text-[13px] border-collapse">
                  <thead>
                    <tr className="bg-[var(--tn-bg-elevated)]">
                      {sizeChartTableHeaders().map((h) => (
                        <th
                          key={h}
                          className="py-3 px-4 text-left font-medium text-[var(--tn-fg-1)] border border-[var(--tn-border)]"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sizeTableRows.map(([size, ...vals]) => (
                      <tr key={size} className="hover:bg-[var(--tn-bg-elevated)]">
                        <td className="py-3 px-4 font-semibold border border-[var(--tn-border)]">
                          {size}
                        </td>
                        {vals.map((v) => (
                          <td
                            key={v}
                            className="py-3 px-4 text-[var(--tn-fg-2)] border border-[var(--tn-border)]"
                          >
                            {v}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[12px] text-[var(--tn-fg-3)] mt-4">
                * {activeProduct.modelHeight ?? 'Mẫu trong ảnh cao 167cm, mặc size M'}.
              </p>
            </div>
          )}
        </div>

        {/* Reviews — Khách hàng nói gì */}
        <section className="mb-16 md:mb-20 border-t border-[var(--tn-border)] pt-12 md:pt-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 md:mb-10">
            <div>
              <h2 className="font-display font-medium text-[34px] md:text-[44px] text-[var(--tn-fg-1)] leading-[1.12]">
                Khách hàng nói gì
              </h2>
              <p className="text-[14px] text-[var(--tn-fg-3)] mt-2">
                Dựa trên {reviewCount} đánh giá
              </p>
            </div>
            <Button variant="outline" size="md" className="w-fit">
              Viết đánh giá
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[300px_1fr] gap-10 md:gap-16">
            <div>
              <div className="text-center md:text-left mb-6 pb-6 border-b border-[var(--tn-border)]">
                <div className="font-display font-medium text-[56px] md:text-[64px] text-[var(--tn-fg-1)] leading-none mb-2">
                  {avgRating.toFixed(1)}
                </div>
                <StarRating rating={avgRating} size="md" />
                <p className="text-[13px] text-[var(--tn-fg-3)] mt-2">{reviewCount} đánh giá</p>
              </div>
              <div className="space-y-3">
                {ratingCounts.map(({ star, count }) => (
                  <RatingBar key={star} star={star} count={count} total={reviewCount || 1} />
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-center">
              {reviewCount > 0 ? (
                <div className="border-t border-[var(--tn-border)] pt-6 md:pt-8">
                  <p className="text-[15px] text-[var(--tn-fg-1)] leading-relaxed">
                    <span className="font-semibold">{reviewCount}</span> khách hàng đã đánh giá sản
                    phẩm này với điểm trung bình{' '}
                    <span className="font-semibold">{avgRating.toFixed(1)}/5</span>.
                  </p>
                  <p className="text-[14px] text-[var(--tn-fg-2)] mt-3 leading-relaxed">
                    Đã có <span className="font-medium">{activeProduct.sold}</span> đơn hàng thành
                    công. Nội dung chi tiết từng đánh giá sẽ hiển thị khi khách hàng gửi nhận xét.
                  </p>
                </div>
              ) : (
                <p className="text-[14px] text-[var(--tn-fg-3)]">Chưa có đánh giá nào.</p>
              )}
            </div>
          </div>
        </section>

        {/* Related */}
        <section>
          <Reveal>
            <h2 className="font-display font-medium text-[34px] md:text-[44px] leading-[1.12] text-[var(--tn-fg-1)] mb-8 md:mb-10">
              Có thể bạn <em className="text-[var(--tn-fg-2)]">cũng thích</em>
            </h2>
          </Reveal>
          {relatedProducts.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-6">
              {relatedProducts.map((p, i) => (
                <Reveal key={p.id} delay={i * 70}>
                  <ProductCard product={p} />
                </Reveal>
              ))}
            </div>
          ) : (
            <p className="text-[14px] text-[var(--tn-fg-3)]">Chưa có sản phẩm liên quan.</p>
          )}
        </section>
      </div>

      {/* Mobile sticky CTA — above bottom nav */}
      <div
        className="md:hidden fixed bottom-14 left-0 right-0 z-30
                      bg-[var(--tn-bg-surface)] border-t border-[var(--tn-border)]
                      px-3 py-3 flex items-center gap-2 shadow-[0_-4px_24px_rgba(19,19,19,0.08)]"
      >
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isWishlisted ? 'Bỏ yêu thích' : 'Yêu thích'}
          className="w-11 h-11 flex-shrink-0 flex items-center justify-center border border-[var(--tn-border-strong)] rounded-button"
        >
          <svg
            className={cn(
              'w-5 h-5',
              isWishlisted
                ? 'fill-[var(--tn-danger)] text-[var(--tn-danger)]'
                : 'fill-none stroke-[var(--tn-fg-1)]'
            )}
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            aria-hidden
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="flex-1 !py-3"
          onClick={() => handleAddToCart()}
          disabled={!canAdd}
        >
          Thêm vào giỏ
        </Button>
        <Button
          type="button"
          variant="primary"
          size="sm"
          className="flex-1 !py-3"
          onClick={handleBuyNow}
          disabled={!canAdd}
        >
          Mua ngay
        </Button>
      </div>

      {activeProduct.sizes.length > 0 && (
        <StylistFab onClick={() => openAdvisor('size')} hidden={advisorOpen} />
      )}

      <SizeAdvisorPanel
        product={activeProduct}
        open={advisorOpen}
        intent={advisorIntent}
        onClose={() => setAdvisorOpen(false)}
        onSelectSize={(size) => {
          setSelectedSize(size);
          setAdvisorOpen(false);
        }}
      />
    </div>
  );
}
