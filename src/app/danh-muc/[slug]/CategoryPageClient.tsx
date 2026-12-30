'use client';

import React, { useState, useMemo, useSyncExternalStore } from 'react';
import Button from '@/components/ui/Button';
import ProductCard from '@/components/common/ProductCard';
import FadeImage from '@/components/common/FadeImage';
import Reveal from '@/components/common/Reveal';
import StudioBackdrop from '@/components/common/StudioBackdrop';
import { getCategoryImageUrl } from '@/components/common/CategoryCard';
import { Hanger } from '@/components/home/RailStage';
import type { CategoryFacets } from '@/lib/api';
import {
  PRICE_RANGES,
  filterProductsLocally,
  productListQueryFromFilters,
  type ProductSort,
} from '@/lib/product-list';
import type { Category, Product } from '@/types';
import { cn } from '@/lib/utils';

export interface CategoryPageClientProps {
  slug: string;
  category: Category | null;
  products: Product[];
  facets: CategoryFacets;
}

type ViewMode = 'grid' | 'list';

const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: 'featured', label: 'Nổi bật' },
  { value: 'newest', label: 'Mới nhất' },
  { value: 'price-asc', label: 'Giá thấp đến cao' },
  { value: 'price-desc', label: 'Giá cao đến thấp' },
  { value: 'rating', label: 'Đánh giá cao nhất' },
  { value: 'popular', label: 'Bán chạy nhất' },
];

// ── Filter sidebar (shared between desktop + drawer) ──────────────────────────
interface FilterPanelProps {
  allColors: { name: string; code: string }[];
  allSizes: string[];
  selectedColors: string[];
  selectedSizes: string[];
  priceRangeIdx: number;
  filterSale: boolean;
  filterNew: boolean;
  filterInStock: boolean;
  onToggleColor: (name: string) => void;
  onToggleSize: (size: string) => void;
  onPriceRange: (idx: number) => void;
  onToggleSale: () => void;
  onToggleNew: () => void;
  onToggleInStock: () => void;
  onClear: () => void;
  hasFilters: boolean;
}

function FilterPanel({
  allColors, allSizes,
  selectedColors, selectedSizes,
  priceRangeIdx, filterSale, filterNew, filterInStock,
  onToggleColor, onToggleSize, onPriceRange,
  onToggleSale, onToggleNew, onToggleInStock,
  onClear, hasFilters,
}: Readonly<FilterPanelProps>) {
  return (
    <div className="space-y-8">
      {/* Price */}
      <div>
        <h3 className="font-body text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--tn-fg-2)] mb-4">
          Khoảng giá
        </h3>
        <div className="space-y-2">
          {PRICE_RANGES.map((r, i) => (
            <label key={r.label} className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="radio"
                name="price"
                checked={priceRangeIdx === i}
                onChange={() => onPriceRange(i)}
                className="accent-[var(--tn-fg-1)]"
              />
              <span className={cn(
                'text-[13px] font-body transition-colors',
                priceRangeIdx === i
                  ? 'text-[var(--tn-fg-1)] font-medium'
                  : 'text-[var(--tn-fg-2)] group-hover:text-[var(--tn-fg-1)]'
              )}>
                {r.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Colors */}
      {allColors.length > 0 && (
        <div>
          <h3 className="font-body text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--tn-fg-2)] mb-4">
            Màu sắc
          </h3>
          <div className="flex gap-2 flex-wrap">
            {allColors.map(({ name, code }) => (
              <button
                type="button"
                key={name}
                onClick={() => onToggleColor(name)}
                title={name}
                style={{ backgroundColor: code }}
                className={cn(
                  'w-7 h-7 rounded-circle transition-all duration-fast',
                  selectedColors.includes(name)
                    ? 'ring-2 ring-offset-1 ring-[var(--tn-fg-1)]'
                    : 'ring-1 ring-[var(--tn-border-strong)] hover:ring-[var(--tn-fg-2)]'
                )}
                aria-label={name}
                aria-pressed={selectedColors.includes(name)}
              />
            ))}
          </div>
          {selectedColors.length > 0 && (
            <p className="text-[11px] text-[var(--tn-fg-3)] mt-2">
              Đã chọn: {selectedColors.join(', ')}
            </p>
          )}
        </div>
      )}

      {/* Sizes */}
      {allSizes.length > 0 && (
        <div>
          <h3 className="font-body text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--tn-fg-2)] mb-4">
            Kích thước
          </h3>
          <div className="grid grid-cols-5 gap-1.5">
            {allSizes.map((size) => (
              <button
                type="button"
                key={size}
                onClick={() => onToggleSize(size)}
                className={cn(
                  'py-1.5 text-[12px] font-body border rounded-button transition-all duration-fast',
                  selectedSizes.includes(size)
                    ? 'bg-[var(--tn-fg-1)] text-white border-[var(--tn-fg-1)]'
                    : 'border-[var(--tn-border-strong)] text-[var(--tn-fg-1)] hover:border-[var(--tn-fg-1)]'
                )}
                aria-pressed={selectedSizes.includes(size)}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Status */}
      <div>
        <h3 className="font-body text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--tn-fg-2)] mb-4">
          Tình trạng
        </h3>
        <div className="space-y-2.5">
          {[
            { label: 'Đang sale', checked: filterSale, toggle: onToggleSale },
            { label: 'Hàng mới', checked: filterNew, toggle: onToggleNew },
            { label: 'Còn hàng', checked: filterInStock, toggle: onToggleInStock },
          ].map(({ label, checked, toggle }) => (
            <label key={label} className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="checkbox"
                checked={checked}
                onChange={toggle}
                className="accent-[var(--tn-fg-1)] w-3.5 h-3.5"
              />
              <span className={cn(
                'text-[13px] font-body transition-colors',
                checked
                  ? 'text-[var(--tn-fg-1)] font-medium'
                  : 'text-[var(--tn-fg-2)] group-hover:text-[var(--tn-fg-1)]'
              )}>
                {label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Clear */}
      {hasFilters && (
        <button
          type="button"
          onClick={onClear}
          className="w-full py-2.5 border border-[var(--tn-border-strong)]
                     text-[11px] font-medium font-body uppercase tracking-[0.14em]
                     text-[var(--tn-fg-2)] hover:text-[var(--tn-fg-1)] hover:border-[var(--tn-fg-1)]
                     transition-colors rounded-button"
        >
          Xoá bộ lọc
        </button>
      )}
    </div>
  );
}

const subscribeToNothing = () => () => {};
const readLocationSearch = () => window.location.search;

export default function CategoryPageClient({
  slug,
  category,
  products: catalog,
  facets,
}: Readonly<CategoryPageClientProps>) {
  const categoryTitle = category?.name ?? slug.replace(/-/g, ' ');
  const categoryCount = facets.total;
  // The category's own cover, else one of its products.
  const coverUrl = getCategoryImageUrl(category ?? {}, catalog[0]?.image);

  // Filter state
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [priceRangeIdx, setPriceRangeIdx] = useState(0);
  // The home page links here with ?new=1 (and ?sale=1 is accepted too). The page
  // itself is static, so the shortcut is read from the address bar in the browser.
  // It is the starting value only: once the visitor touches a filter, their choice wins.
  const urlQuery = useSyncExternalStore(subscribeToNothing, readLocationSearch, () => '');
  const urlFlags = useMemo(() => {
    const params = new URLSearchParams(urlQuery);
    return { sale: params.get('sale') === '1', isNew: params.get('new') === '1' };
  }, [urlQuery]);
  const [saleChoice, setFilterSale] = useState<boolean | null>(null);
  const [newChoice, setFilterNew] = useState<boolean | null>(null);
  const filterSale = saleChoice ?? urlFlags.sale;
  const filterNew = newChoice ?? urlFlags.isNew;
  const [filterInStock, setFilterInStock] = useState(false);

  // UI state
  const [sortBy, setSortBy] = useState<ProductSort>('featured');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const allColors = facets.colors;
  const allSizes = facets.sizes;

  const products = useMemo(() => {
    const query = productListQueryFromFilters({
      category: slug,
      priceRangeIdx,
      selectedColors,
      selectedSizes,
      filterSale,
      filterNew,
      filterInStock,
      sortBy,
    });
    return filterProductsLocally(catalog, query);
  }, [
    catalog,
    slug,
    priceRangeIdx,
    selectedColors,
    selectedSizes,
    filterSale,
    filterNew,
    filterInStock,
    sortBy,
  ]);

  const hasFilters =
    selectedColors.length > 0 || selectedSizes.length > 0 ||
    priceRangeIdx > 0 || filterSale || filterNew || filterInStock;

  // Toggle helpers
  function toggleArr<T>(arr: T[], item: T): T[] {
    return arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];
  }

  function clearFilters() {
    setSelectedColors([]);
    setSelectedSizes([]);
    setPriceRangeIdx(0);
    setFilterSale(false);
    setFilterNew(false);
    setFilterInStock(false);
  }

  // Active filter chips for display
  const activeChips: { label: string; onRemove: () => void }[] = [
    ...selectedColors.map((c) => ({ label: c, onRemove: () => setSelectedColors((prev) => prev.filter((x) => x !== c)) })),
    ...selectedSizes.map((s) => ({ label: `Size ${s}`, onRemove: () => setSelectedSizes((prev) => prev.filter((x) => x !== s)) })),
    ...(priceRangeIdx > 0 ? [{ label: PRICE_RANGES[priceRangeIdx].label, onRemove: () => setPriceRangeIdx(0) }] : []),
    ...(filterSale ? [{ label: 'Đang sale', onRemove: () => setFilterSale(false) }] : []),
    ...(filterNew ? [{ label: 'Hàng mới', onRemove: () => setFilterNew(false) }] : []),
    ...(filterInStock ? [{ label: 'Còn hàng', onRemove: () => setFilterInStock(false) }] : []),
  ];

  const filterPanelProps: FilterPanelProps = {
    allColors, allSizes,
    selectedColors, selectedSizes,
    priceRangeIdx,
    filterSale, filterNew, filterInStock,
    onToggleColor: (n) => setSelectedColors((p) => toggleArr(p, n)),
    onToggleSize: (s) => setSelectedSizes((p) => toggleArr(p, s)),
    onPriceRange: setPriceRangeIdx,
    onToggleSale: () => setFilterSale(!filterSale),
    onToggleNew: () => setFilterNew(!filterNew),
    onToggleInStock: () => setFilterInStock((v) => !v),
    onClear: clearFilters,
    hasFilters,
  };

  return (
    <div className="tn-paper bg-[var(--tn-bg-page)] min-h-[100dvh] pb-20 md:pb-0">

      {/* ── Category hero: the cover hangs from a rail in front of the studio wall ── */}
      <div className="cat-hero">
        <StudioBackdrop preload />
        <div className="cat-hero-rail max-md:hidden" aria-hidden />
        <div className="relative max-w-[1400px] mx-auto px-5 md:px-10 flex items-end justify-between gap-10 pt-10 pb-8 md:pt-(--hang-top) md:pb-12 md:min-h-[372px]">
          <div className="tn-fade-in min-w-0 md:pb-2">
            <p className="font-mono text-[11.5px] uppercase tracking-[0.12em] text-[var(--tn-fg-3)] mb-3">
              {String(categoryCount).padStart(2, '0')} thiết kế
            </p>
            <h1 className="font-display font-medium text-[40px] md:text-[64px] leading-[1.06] text-[var(--tn-fg-1)] pb-1">
              {categoryTitle}
            </h1>
            {category?.description && (
              <p className="text-[15px] text-[var(--tn-fg-2)] mt-3 max-w-xl leading-relaxed">
                {category.description}
              </p>
            )}
          </div>
          {coverUrl ? (
            <div className="hang-piece max-md:hidden" data-swing="true" aria-hidden>
              <Hanger />
              <div className="rail-photo">
                {/* Lazy on purpose: the piece is hidden on phones, and a hidden lazy image is never fetched. */}
                <FadeImage
                  src={coverUrl}
                  alt=""
                  fill
                  sizes="196px"
                  className="object-cover"
                />
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-5 md:px-10 py-8">
        <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-10">

          {/* ── Desktop sidebar ── */}
          <aside className="hidden md:block">
            <div className="sticky top-24">
              <h2 className="font-body text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--tn-fg-2)] mb-6">
                Bộ lọc
              </h2>
              <FilterPanel {...filterPanelProps} />
            </div>
          </aside>

          {/* ── Products area ── */}
          <div>

            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">

              {/* Left: mobile filter button + active chips */}
              <div className="flex items-center gap-2 flex-wrap">
                {/* Mobile filter button */}
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="md:hidden flex items-center gap-2 px-4 py-2
                             border border-[var(--tn-border-strong)] rounded-button
                             text-[12px] font-body font-medium text-[var(--tn-fg-1)]
                             hover:border-[var(--tn-fg-1)] transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                      d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
                  </svg>
                  Bộ lọc
                  {hasFilters && (
                    <span className="w-4 h-4 rounded-full bg-[var(--tn-fg-1)] text-white text-[9px] flex items-center justify-center">
                      {activeChips.length}
                    </span>
                  )}
                </button>

                {/* Active chips */}
                {activeChips.map(({ label, onRemove }) => (
                  <button
                    type="button"
                    key={label}
                    onClick={onRemove}
                    className="flex items-center gap-1 px-3 py-1.5
                               bg-[var(--tn-fg-1)] text-white
                               text-[11px] font-body font-medium rounded-button
                               hover:opacity-80 transition-opacity"
                  >
                    {label}
                    <span aria-hidden>×</span>
                  </button>
                ))}

                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-[12px] font-body text-[var(--tn-fg-3)] hover:text-[var(--tn-fg-1)] underline transition-colors"
                  >
                    Xoá tất cả
                  </button>
                )}
              </div>

              {/* Right: count + sort + view toggle */}
              <div className="flex items-center gap-3 sm:flex-shrink-0">
                <span
                  className="text-[12px] font-body text-[var(--tn-fg-3)] hidden sm:block"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {products.length} sản phẩm
                  {hasFilters ? ` (đã lọc / ${categoryCount})` : ''}
                </span>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as ProductSort)}
                  className="font-body text-[12px] text-[var(--tn-fg-1)] bg-[var(--tn-bg-surface)]
                             border border-[var(--tn-border-strong)] px-3 py-2 rounded-button
                             outline-none focus:border-[var(--tn-fg-1)] transition-colors cursor-pointer"
                  aria-label="Sắp xếp"
                >
                  {SORT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>

                {/* View mode toggle */}
                <div className="flex border border-[var(--tn-border-strong)] rounded-button overflow-hidden">
                  {(['grid', 'list'] as const).map((mode) => (
                    <button
                      type="button"
                      key={mode}
                      onClick={() => setViewMode(mode)}
                      aria-label={mode === 'grid' ? 'Dạng lưới' : 'Dạng danh sách'}
                      aria-pressed={viewMode === mode}
                      className={cn(
                        'px-2.5 py-2 transition-colors',
                        viewMode === mode
                          ? 'bg-[var(--tn-fg-1)] text-white'
                          : 'text-[var(--tn-fg-3)] hover:text-[var(--tn-fg-1)]'
                      )}
                    >
                      {mode === 'grid' ? (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                            d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                            d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Product grid / list */}
            {categoryCount === 0 ? (
              <div className="py-24 text-center">
                <p className="font-display font-medium text-[28px] text-[var(--tn-fg-1)] mb-3">
                  Chưa có sản phẩm trong danh mục
                </p>
                <p className="text-[14px] text-[var(--tn-fg-2)]">
                  Kiểm tra API đang chạy hoặc seed dữ liệu từ CMS.
                </p>
              </div>
            ) : products.length === 0 ? (
              <div className="py-24 text-center">
                <p className="font-display font-medium text-[28px] text-[var(--tn-fg-1)] mb-3">
                  Không có sản phẩm phù hợp bộ lọc
                </p>
                <p className="text-[14px] text-[var(--tn-fg-2)] mb-8">
                  Hãy thử điều chỉnh bộ lọc của bạn.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-6 py-3 border border-[var(--tn-fg-1)] text-[var(--tn-fg-1)]
                             text-[13px] font-body font-medium uppercase tracking-[0.1em]
                             hover:bg-[var(--tn-fg-1)] hover:text-white transition-all duration-fast"
                >
                  Xoá bộ lọc
                </button>
              </div>
            ) : viewMode === 'list' ? (
              <div className="divide-y divide-[var(--tn-border)]">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} variant="list" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-x-5 gap-y-10">
                {products.map((product, i) => (
                  <Reveal key={product.id} delay={(i % 3) * 70}>
                    <ProductCard product={product} />
                  </Reveal>
                ))}
              </div>
            )}

          </div>
        </div>
      </div>

      {/* ── Mobile filter drawer ─────────────────────────────────────────── */}
      <div
        className={cn(
          'fixed inset-0 z-50 md:hidden transition-all',
          drawerOpen ? 'pointer-events-auto' : 'pointer-events-none'
        )}
        aria-hidden={!drawerOpen}
      >
        {/* Backdrop */}
        <div
          className={cn(
            'absolute inset-0 bg-black/50 transition-opacity duration-300',
            drawerOpen ? 'opacity-100' : 'opacity-0'
          )}
          onClick={() => setDrawerOpen(false)}
        />

        {/* Drawer panel — slides up from bottom */}
        <div
          className={cn(
            'absolute bottom-0 left-0 right-0 bg-[var(--tn-bg-surface)]',
            'max-h-[88vh] rounded-t-none overflow-hidden flex flex-col',
            'transition-transform duration-300 ease-out',
            drawerOpen ? 'translate-y-0' : 'translate-y-full'
          )}
        >
          {/* Drawer header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--tn-border)]">
            <h2 className="font-body text-[13px] font-semibold uppercase tracking-[0.16em] text-[var(--tn-fg-1)]">
              Bộ lọc {hasFilters && `(${activeChips.length})`}
            </h2>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="w-8 h-8 flex items-center justify-center text-[var(--tn-fg-2)]
                         hover:text-[var(--tn-fg-1)] transition-colors"
              aria-label="Đóng bộ lọc"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Scrollable content */}
          <div className="overflow-y-auto flex-1 px-5 py-6">
            <FilterPanel {...filterPanelProps} />
          </div>

          {/* Footer CTAs */}
          <div className="px-5 py-4 border-t border-[var(--tn-border)] flex gap-3">
            {hasFilters && (
              <Button
                variant="outline"
                size="md"
                onClick={clearFilters}
              >
                Xoá lọc
              </Button>
            )}
            <Button
              variant="primary"
              size="md"
              fullWidth
              onClick={() => setDrawerOpen(false)}
            >
              Xem {products.length} sản phẩm
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
