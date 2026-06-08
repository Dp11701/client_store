'use client';

import React, { Suspense, useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import ProductCard from '@/components/common/ProductCard';
import { fetchProducts } from '@/lib/api';
import type { Product } from '@/types';
import { cn } from '@/lib/utils';

// ── Sort / Filter config ───────────────────────────────────────────────────────
const SORT_OPTIONS = [
  { value: 'relevance',   label: 'Liên quan nhất' },
  { value: 'newest',      label: 'Mới nhất' },
  { value: 'price-asc',   label: 'Giá: Thấp → Cao' },
  { value: 'price-desc',  label: 'Giá: Cao → Thấp' },
  { value: 'rating',      label: 'Đánh giá cao nhất' },
  { value: 'popular',     label: 'Bán chạy nhất' },
] as const;

type SortValue = (typeof SORT_OPTIONS)[number]['value'];

const PRICE_RANGES = [
  { label: 'Tất cả',           min: 0,         max: Infinity },
  { label: 'Dưới 1.000.000đ',  min: 0,         max: 1_000_000 },
  { label: '1 – 2 triệu',      min: 1_000_000, max: 2_000_000 },
  { label: '2 – 3 triệu',      min: 2_000_000, max: 3_000_000 },
  { label: 'Trên 3 triệu',     min: 3_000_000, max: Infinity },
] as const;

const FILTER_TAGS = ['Tất cả', 'Sale', 'Mới về', 'Đầm', 'Áo', 'Vest', 'Phụ kiện'];

// ── Helpers ────────────────────────────────────────────────────────────────────
function normalise(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}

function highlight(text: string, query: string) {
  if (!query.trim()) return text;
  const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
  return parts.map((part, i) =>
    part.toLowerCase() === query.toLowerCase()
      ? <mark key={i} className="bg-[var(--tn-accent-soft)] text-[var(--tn-fg-1)] not-italic">{part}</mark>
      : part
  );
}

// ── Inner component (requires Suspense for useSearchParams) ──────────────────
function SearchContent() {
  const searchParams = useSearchParams();
  const router       = useRouter();
  const initialQ     = searchParams.get('q') ?? '';

  const [query,      setQuery]      = useState(initialQ);
  const [inputValue, setInputValue] = useState(initialQ);
  const [sort,       setSort]       = useState<SortValue>('relevance');
  const [priceIdx,   setPriceIdx]   = useState(0);
  const [activeTag,  setActiveTag]  = useState('Tất cả');
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    setCatalogLoading(true);
    const searchQ = query.trim();
    fetchProducts(searchQ ? { search: searchQ } : undefined)
      .then((list) => {
        if (!cancelled) setCatalog(list);
      })
      .finally(() => {
        if (!cancelled) setCatalogLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query]);

  // Sync URL → local query + tag filter
  useEffect(() => {
    const q = searchParams.get('q') ?? '';
    const tagRaw = searchParams.get('tag');
    setQuery(q);
    setInputValue(q);
    if (tagRaw) {
      const tag = decodeURIComponent(tagRaw);
      if ((FILTER_TAGS as readonly string[]).includes(tag)) {
        setActiveTag(tag);
      }
    } else {
      setActiveTag('Tất cả');
    }
  }, [searchParams]);

  // Focus input on mount
  useEffect(() => { inputRef.current?.focus(); }, []);

  // Push query to URL
  function submitSearch(value: string) {
    const q = value.trim();
    setQuery(q);
    const params = new URLSearchParams(searchParams.toString());
    if (q) params.set('q', q); else params.delete('q');
    router.replace(`/tim-kiem?${params.toString()}`, { scroll: false });
  }

  function selectTag(tag: string) {
    setActiveTag(tag);
    const params = new URLSearchParams(searchParams.toString());
    if (tag === 'Tất cả') params.delete('tag');
    else params.set('tag', tag);
    router.replace(`/tim-kiem?${params.toString()}`, { scroll: false });
  }

  const headerTitle =
    query.trim()
      ? 'Kết quả tìm kiếm'
      : activeTag !== 'Tất cả'
        ? activeTag
        : 'Khám phá bộ sưu tập';

  // ── Filtered + sorted results ──
  const results = useMemo(() => {
    const priceRange = PRICE_RANGES[priceIdx];
    const normQ      = normalise(query);

    let list = catalog.filter((p) => {
      // Text search
      if (normQ) {
        const haystack = normalise(`${p.title} ${p.collection} ${p.description}`);
        if (!haystack.includes(normQ)) return false;
      }

      // Price
      if (p.price < priceRange.min || p.price > priceRange.max) return false;

      // Tag filter
      if (activeTag === 'Sale' && !p.isSale) return false;
      if (activeTag === 'Mới về' && !p.isNew) return false;
      if (activeTag === 'Đầm'   && !p.title.toLowerCase().includes('đầm')) return false;
      if (activeTag === 'Áo'    && !p.title.toLowerCase().includes('áo')) return false;
      if (activeTag === 'Vest'  && !p.title.toLowerCase().includes('vest') && !p.collection.toLowerCase().includes('vest')) return false;
      if (activeTag === 'Phụ kiện' && !p.collection.toLowerCase().includes('phụ kiện')) return false;

      return true;
    });

    // Sort
    switch (sort) {
      case 'newest':     list = [...list].sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0)); break;
      case 'price-asc':  list = [...list].sort((a, b) => a.price - b.price); break;
      case 'price-desc': list = [...list].sort((a, b) => b.price - a.price); break;
      case 'rating':     list = [...list].sort((a, b) => b.rating - a.rating); break;
      case 'popular':    list = [...list].sort((a, b) => b.sold - a.sold); break;
    }

    return list;
  }, [catalog, query, sort, priceIdx, activeTag]);

  // ── Suggestions (quick results in header) ──
  const [showSuggest, setShowSuggest] = useState(false);
  const suggestions = useMemo(() => {
    if (!inputValue.trim()) return [];
    const normV = normalise(inputValue.trim());
    return catalog.filter((p) =>
      normalise(p.title).includes(normV)
    ).slice(0, 5);
  }, [inputValue, catalog]);

  return (
    <div className="min-h-screen bg-[var(--tn-bg-page)] pb-20 md:pb-0">

      {/* ── Search header ─────────────────────────────────────────────────── */}
      <div className="border-b border-[var(--tn-border)] px-6 md:px-12 pt-10 pb-8 md:pb-10">
        <div className="max-w-3xl mx-auto">
          <p className="text-eyebrow text-[var(--tn-fg-2)] mb-3">TÌM KIẾM</p>
          <h1 className="font-display italic text-[32px] md:text-[40px] text-[var(--tn-fg-1)] leading-tight mb-6 md:mb-8">
            {headerTitle}
          </h1>

          <div className="relative">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitSearch(inputValue);
                setShowSuggest(false);
              }}
              role="search"
            >
              <div
                className={cn(
                  'flex flex-col sm:flex-row sm:items-stretch gap-2 sm:gap-0',
                  'rounded-button border bg-white shadow-sm overflow-hidden',
                  'transition-colors duration-fast focus-within:border-[var(--tn-fg-1)]',
                  'border-[var(--tn-border-strong)]'
                )}
              >
                <div className="flex flex-1 items-center min-w-0">
                  <svg
                    className="w-[18px] h-[18px] ml-4 shrink-0 text-[var(--tn-fg-3)]"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                    />
                  </svg>
                  <input
                    ref={inputRef}
                    type="search"
                    value={inputValue}
                    onChange={(e) => {
                      setInputValue(e.target.value);
                      setShowSuggest(true);
                    }}
                    onBlur={() => setTimeout(() => setShowSuggest(false), 150)}
                    onFocus={() => setShowSuggest(true)}
                    placeholder="Tìm đầm, áo, vest, phụ kiện…"
                    aria-label="Tìm kiếm sản phẩm"
                    className={cn(
                      'flex-1 min-w-0 h-12 sm:h-[52px] px-3 sm:px-4',
                      'font-body text-[15px] text-[var(--tn-fg-1)] bg-transparent',
                      'placeholder:text-[var(--tn-fg-3)]',
                      'outline-none border-0'
                    )}
                  />
                  {inputValue ? (
                    <button
                      type="button"
                      onClick={() => {
                        setInputValue('');
                        submitSearch('');
                        inputRef.current?.focus();
                      }}
                      className="mr-2 p-2 text-[var(--tn-fg-3)] hover:text-[var(--tn-fg-1)] transition-colors shrink-0"
                      aria-label="Xoá"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  ) : null}
                </div>
                <button
                  type="submit"
                  className={cn(
                    'h-12 sm:h-[52px] shrink-0 whitespace-nowrap',
                    'px-6 sm:px-8',
                    'bg-[var(--tn-primary)] text-white',
                    'font-body text-[13px] font-medium tracking-[0.06em]',
                    'transition-colors duration-fast',
                    'hover:bg-[var(--tn-primary-hover)] active:bg-[var(--tn-primary-press)]',
                    'sm:border-l sm:border-[var(--tn-border-strong)]'
                  )}
                >
                  Tìm kiếm
                </button>
              </div>
            </form>

            {showSuggest && suggestions.length > 0 ? (
              <div
                className="absolute top-full left-0 right-0 z-50 mt-1
                           bg-white border border-[var(--tn-border-strong)] rounded-button
                           shadow-md overflow-hidden"
              >
                {suggestions.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onMouseDown={() => {
                      setInputValue(p.title);
                      submitSearch(p.title);
                      setShowSuggest(false);
                    }}
                    className="w-full text-left px-4 py-3 flex items-center gap-3
                               hover:bg-[var(--tn-accent-soft)] transition-colors"
                  >
                    <svg
                      className="w-4 h-4 text-[var(--tn-fg-3)] shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                      />
                    </svg>
                    <span className="text-[14px] text-[var(--tn-fg-1)] font-body truncate">
                      {highlight(p.title, inputValue)}
                    </span>
                    <span className="ml-auto text-[12px] text-[var(--tn-fg-3)] font-body shrink-0 hidden sm:inline">
                      {p.collection}
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div
            className="mt-6 flex gap-2 overflow-x-auto pb-1 -mx-1 px-1"
            role="tablist"
            aria-label="Lọc nhanh"
          >
            {FILTER_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                role="tab"
                aria-selected={activeTag === tag}
                onClick={() => selectTag(tag)}
                className={cn(
                  'shrink-0 px-4 py-2 text-[12px] font-medium font-body tracking-[0.04em]',
                  'border rounded-button transition-colors duration-fast',
                  activeTag === tag
                    ? 'bg-[var(--tn-fg-1)] text-white border-[var(--tn-fg-1)]'
                    : 'bg-white border-[var(--tn-border-strong)] text-[var(--tn-fg-2)] hover:border-[var(--tn-fg-1)] hover:text-[var(--tn-fg-1)]'
                )}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Results area ─────────────────────────────────────────────────── */}
      <div className="max-w-[1440px] mx-auto px-6 md:px-12 py-8 md:py-10">

        {/* Toolbar: count + filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            {query ? (
              <p className="font-display italic text-[22px] text-[var(--tn-fg-1)]">
                {results.length > 0
                  ? <>{results.length} kết quả cho &ldquo;<em>{query}</em>&rdquo;</>
                  : <>Không có kết quả cho &ldquo;<em>{query}</em>&rdquo;</>
                }
              </p>
            ) : activeTag !== 'Tất cả' ? (
              <p className="font-display italic text-[22px] text-[var(--tn-fg-1)]">
                {results.length} sản phẩm · {activeTag}
              </p>
            ) : (
              <p className="font-display italic text-[22px] text-[var(--tn-fg-1)]">
                {results.length} sản phẩm
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Price filter */}
            <select
              value={priceIdx}
              onChange={(e) => setPriceIdx(Number(e.target.value))}
              className="font-body text-[12px] text-[var(--tn-fg-1)] bg-[var(--tn-bg-surface)]
                         border border-[var(--tn-border-strong)] px-3 py-2 rounded-button
                         outline-none focus:border-[var(--tn-fg-1)] transition-colors cursor-pointer"
              aria-label="Lọc theo giá"
            >
              {PRICE_RANGES.map((r, i) => (
                <option key={r.label} value={i}>{r.label}</option>
              ))}
            </select>

            {/* Sort */}
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortValue)}
              className="font-body text-[12px] text-[var(--tn-fg-1)] bg-[var(--tn-bg-surface)]
                         border border-[var(--tn-border-strong)] px-3 py-2 rounded-button
                         outline-none focus:border-[var(--tn-fg-1)] transition-colors cursor-pointer"
              aria-label="Sắp xếp"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* ── Empty state ── */}
        {catalogLoading && (
          <p className="text-center text-[15px] text-[var(--tn-fg-3)] py-16">Đang tải…</p>
        )}

        {!catalogLoading && results.length === 0 && (
          <div className="py-24 text-center">
            <svg
              className="w-12 h-12 mx-auto text-[var(--tn-fg-3)] mb-4"
              fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
                d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <h2 className="font-display italic text-[28px] text-[var(--tn-fg-1)] mb-3">
              Không tìm thấy sản phẩm
            </h2>
            <p className="text-[14px] text-[var(--tn-fg-2)] mb-8 max-w-xs mx-auto">
              Hãy thử từ khoá khác hoặc điều chỉnh bộ lọc của bạn.
            </p>

            {/* Popular searches */}
            <div className="flex flex-wrap gap-2 justify-center">
              {['Đầm midi', 'Áo sơ mi lụa', 'Vest công sở', 'Áo blazer'].map((s) => (
                <button
                  key={s}
                  onClick={() => { setInputValue(s); submitSearch(s); }}
                  className="px-4 py-2 border border-[var(--tn-border-strong)]
                             text-[12px] font-body text-[var(--tn-fg-2)]
                             hover:border-[var(--tn-fg-1)] hover:text-[var(--tn-fg-1)]
                             transition-colors rounded-button"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Product grid ── */}
        {results.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-10">
            {results.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* ── Popular when empty query ── */}
        {!query && !catalogLoading && results.length > 0 && results.length === catalog.length && (
          <div className="mt-16 pt-16 border-t border-[var(--tn-border)]">
            <p className="text-eyebrow text-[var(--tn-fg-2)] mb-3">GỢI Ý PHỔ BIẾN</p>
            <div className="flex flex-wrap gap-3">
              {['Đầm công sở', 'Áo sơ mi lụa', 'Vest blazer', 'Phụ kiện', 'Sale', 'Mới về'].map((s) => (
                <button
                  key={s}
                  onClick={() => { setInputValue(s); submitSearch(s); }}
                  className="px-5 py-2.5 border border-[var(--tn-border-strong)]
                             font-body text-[13px] text-[var(--tn-fg-1)]
                             hover:bg-[var(--tn-fg-1)] hover:text-white hover:border-[var(--tn-fg-1)]
                             transition-all duration-fast rounded-button"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Page export — wraps SearchContent in Suspense (required by useSearchParams) ─
export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <span className="font-display italic text-[22px] text-[var(--tn-fg-3)]">Đang tải…</span>
      </div>
    }>
      <SearchContent />
    </Suspense>
  );
}
