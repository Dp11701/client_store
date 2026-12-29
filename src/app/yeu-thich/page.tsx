'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import Button from '@/components/ui/Button';
import ProductCard from '@/components/common/ProductCard';
import { useWishlistStore } from '@/store/wishlist';
import { useCartStore } from '@/store/cart';
import { prepareAddToCart } from '@/lib/cart-actions';
import { cn } from '@/lib/utils';

// ── Helpers ────────────────────────────────────────────────────────────────────
function relativeTime(date: Date): string {
  const d = new Date(date);
  const diffMs   = Date.now() - d.getTime();
  const diffDays = Math.floor(diffMs / 86_400_000);
  if (diffDays === 0) return 'Hôm nay';
  if (diffDays === 1) return '1 ngày trước';
  if (diffDays < 7)   return `${diffDays} ngày trước`;
  if (diffDays < 30)  return `${Math.floor(diffDays / 7)} tuần trước`;
  return `${Math.floor(diffDays / 30)} tháng trước`;
}

// ── Filter config ─────────────────────────────────────────────────────────────
type Filter = 'Tất cả' | 'Có sẵn' | 'Đang sale' | 'Hết hàng';
const FILTERS: Filter[] = ['Tất cả', 'Có sẵn', 'Đang sale', 'Hết hàng'];

type SortValue = 'newest' | 'oldest' | 'price-asc' | 'price-desc' | 'name';
const SORT_OPTIONS: { value: SortValue; label: string }[] = [
  { value: 'newest',     label: 'Mới lưu nhất' },
  { value: 'oldest',     label: 'Cũ nhất' },
  { value: 'price-asc',  label: 'Giá thấp đến cao' },
  { value: 'price-desc', label: 'Giá cao đến thấp' },
  { value: 'name',       label: 'Tên A đến Z' },
];

// ── Component ─────────────────────────────────────────────────────────────────
export default function WishlistPage() {
  const wishlist = useWishlistStore();
  const cart     = useCartStore();

  const [activeFilter, setActiveFilter] = useState<Filter>('Tất cả');
  const [sortBy, setSortBy]             = useState<SortValue>('newest');
  const [addedAll, setAddedAll]         = useState(false);

  // Filtered + sorted items
  const displayItems = useMemo(() => {
    let list = wishlist.items.filter((item) => {
      const p = item.product;
      if (activeFilter === 'Có sẵn')   return p.inStock;
      if (activeFilter === 'Đang sale') return p.isSale;
      if (activeFilter === 'Hết hàng') return !p.inStock;
      return true;
    });

    switch (sortBy) {
      case 'newest':
        list = [...list].sort((a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime());
        break;
      case 'oldest':
        list = [...list].sort((a, b) => new Date(a.addedAt).getTime() - new Date(b.addedAt).getTime());
        break;
      case 'price-asc':
        list = [...list].sort((a, b) => a.product.price - b.product.price);
        break;
      case 'price-desc':
        list = [...list].sort((a, b) => b.product.price - a.product.price);
        break;
      case 'name':
        list = [...list].sort((a, b) => a.product.title.localeCompare(b.product.title, 'vi'));
        break;
    }

    return list;
  }, [wishlist.items, activeFilter, sortBy]);

  // Add all available items to cart
  function handleAddAll() {
    displayItems.forEach((item) => {
      if (!item.product.inStock) return;
      const prepared = prepareAddToCart(
        item.product,
        item.product.colors?.[0]?.name ?? '',
        ''
      );
      if (!prepared.ok) return;
      cart.addItem(item.product, prepared.color, prepared.size, 1);
    });
    setAddedAll(true);
    setTimeout(() => setAddedAll(false), 2_500);
  }

  // ── Empty state ──
  if (wishlist.items.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-24 text-center">
        <svg
          className="w-12 h-12 text-[var(--tn-fg-3)] mb-5"
          fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
            d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
        </svg>
        <h1 className="font-display font-medium text-[38px] md:text-[52px] leading-[1.12] text-[var(--tn-fg-1)] mb-3">
          Chưa có <em className="text-[var(--tn-fg-2)]">món yêu thích</em>
        </h1>
        <p className="text-[14px] text-[var(--tn-fg-2)] mb-8 max-w-xs leading-relaxed">
          Bấm vào biểu tượng trái tim trên sản phẩm để lưu vào danh sách yêu thích.
        </p>
        <Link href="/">
          <Button variant="primary" size="md">Khám phá sản phẩm</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[var(--tn-bg-page)] min-h-[100dvh] pb-20 md:pb-0">

      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="max-w-[1400px] mx-auto px-5 md:px-10 pt-10 md:pt-14">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <h1 className="font-display font-medium text-[40px] md:text-[56px] leading-[1.1] text-[var(--tn-fg-1)]">
            Danh sách <em className="text-[var(--tn-fg-2)]">yêu thích</em>
          </h1>
          <p className="font-mono text-[11.5px] uppercase tracking-[0.12em] text-[var(--tn-fg-3)] pb-2 md:pb-3">
            {String(wishlist.items.length).padStart(2, '0')} sản phẩm
          </p>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-5 md:px-10 py-8">

        {/* ── Toolbar ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">

          {/* Filter tabs */}
          <div className="flex gap-1 flex-wrap">
            {FILTERS.map((f) => {
              const count = wishlist.items.filter((item) => {
                const p = item.product;
                if (f === 'Tất cả')   return true;
                if (f === 'Có sẵn')   return p.inStock;
                if (f === 'Đang sale') return p.isSale;
                if (f === 'Hết hàng') return !p.inStock;
                return true;
              }).length;
              return (
                <button
                  key={f}
                  onClick={() => setActiveFilter(f)}
                  className={cn(
                    'px-4 py-2 text-[12.5px] font-body transition-colors duration-fast rounded-pill',
                    activeFilter === f
                      ? 'bg-[var(--tn-fg-1)] text-[var(--tn-bg-surface)] border border-[var(--tn-fg-1)]'
                      : 'border border-[var(--tn-border-strong)] text-[var(--tn-fg-2)] hover:border-[var(--tn-fg-1)] hover:text-[var(--tn-fg-1)]'
                  )}
                >
                  {f}
                  {count !== wishlist.items.length && (
                    <span className="ml-1.5 opacity-70">({count})</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right: sort + actions */}
          <div className="flex items-center gap-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortValue)}
              className="font-body text-[12px] text-[var(--tn-fg-1)] bg-[var(--tn-bg-surface)]
                         border border-[var(--tn-border-strong)] px-3 py-2 rounded-button
                         outline-none focus:border-[var(--tn-fg-1)] transition-colors cursor-pointer"
              aria-label="Sắp xếp"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>

            <Button
              variant="primary"
              size="sm"
              onClick={handleAddAll}
              disabled={addedAll || displayItems.every((i) => !i.product.inStock)}
            >
              {addedAll ? (
                <span className="flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                  Đã thêm
                </span>
              ) : 'Thêm tất cả vào giỏ'}
            </Button>
          </div>
        </div>

        {/* ── Empty filter state ── */}
        {displayItems.length === 0 && (
          <div className="py-16 text-center">
            <p className="font-display font-medium text-[24px] text-[var(--tn-fg-1)] mb-3">
              Không có sản phẩm phù hợp
            </p>
            <button
              onClick={() => setActiveFilter('Tất cả')}
              className="text-[13px] font-body text-[var(--tn-fg-3)] underline hover:text-[var(--tn-fg-1)] transition-colors"
            >
              Xem tất cả ({wishlist.items.length})
            </button>
          </div>
        )}

        {/* ── Grid ── */}
        {displayItems.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-10">
            {displayItems.map((item) => (
              <ProductCard
                key={item.id}
                product={item.product}
                savedLabel={`Lưu ${relativeTime(item.addedAt)}`}
              />
            ))}
          </div>
        )}

        {/* ── Tips ── */}
        {wishlist.items.length > 0 && (
          <div className="mt-16 pt-8 border-t border-[var(--tn-border)] flex flex-col sm:flex-row items-start justify-between gap-4">
            <p className="text-[12px] text-[var(--tn-fg-3)] font-body leading-relaxed max-w-xs">
              Các sản phẩm yêu thích được lưu trên thiết bị này. Đăng nhập để đồng bộ trên nhiều thiết bị.
            </p>
            <button
              onClick={() => {
                if (confirm('Xoá toàn bộ danh sách yêu thích?')) {
                  wishlist.items.forEach((item) => wishlist.removeItem(item.product.id));
                }
              }}
              className="text-[12px] font-body text-[var(--tn-fg-3)] hover:text-[var(--tn-danger)] underline transition-colors flex-shrink-0"
            >
              Xoá tất cả
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
