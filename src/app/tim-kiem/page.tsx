'use client';

import React, { Suspense, useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ArrowRight, Search, X } from 'lucide-react';
import ProductCard from '@/components/common/ProductCard';
import Reveal from '@/components/common/Reveal';
import { fetchProducts } from '@/lib/api';
import type { Product } from '@/types';
import { cn } from '@/lib/utils';

// ── Sort / Filter config ───────────────────────────────────────────────────────
const SORT_OPTIONS = [
  { value: 'relevance',   label: 'Liên quan nhất' },
  { value: 'newest',      label: 'Mới nhất' },
  { value: 'price-asc',   label: 'Giá thấp đến cao' },
  { value: 'price-desc',  label: 'Giá cao đến thấp' },
  { value: 'rating',      label: 'Đánh giá cao nhất' },
  { value: 'popular',     label: 'Bán chạy nhất' },
] as const;

type SortValue = (typeof SORT_OPTIONS)[number]['value'];

const PRICE_RANGES = [
  { label: 'Tất cả',           min: 0,         max: Infinity },
  { label: 'Dưới 1.000.000đ',  min: 0,         max: 1_000_000 },
  { label: '1 - 2 triệu',      min: 1_000_000, max: 2_000_000 },
  { label: '2 - 3 triệu',      min: 2_000_000, max: 3_000_000 },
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

  const [titleLead, titleAccent] = query.trim()
    ? ['Kết quả', 'tìm kiếm']
    : activeTag !== 'Tất cả'
      ? ['Tìm trong', activeTag.toLowerCase()]
      : ['Khám phá', 'bộ sưu tập'];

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
    <div className="min-h-[100dvh] bg-[var(--tn-bg-page)] pb-20 md:pb-0">

      {/* ── Search header ─────────────────────────────────────────────────── */}
      <div className="max-w-[1400px] mx-auto px-5 md:px-10 pt-10 md:pt-14">
        <div className="max-w-[860px]">
          <h1 className="font-display font-medium text-[40px] md:text-[56px] leading-[1.1] text-[var(--tn-fg-1)] mb-8 md:mb-10">
            {titleLead} <em className="text-[var(--tn-fg-2)]">{titleAccent}</em>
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
              <div className="flex items-center gap-3 border-b border-[var(--tn-fg-1)] pb-3 focus-within:border-b-2 focus-within:pb-[11px]">
                <Search size={20} strokeWidth={1.5} className="shrink-0 text-[var(--tn-fg-3)]" aria-hidden />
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
                    'flex-1 min-w-0 h-11 md:h-12 bg-transparent',
                    'font-display text-[24px] md:text-[30px] text-[var(--tn-fg-1)]',
                    'placeholder:text-[var(--tn-fg-3)]',
                    'outline-none border-0 [&::-webkit-search-cancel-button]:hidden'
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
                    className="w-9 h-9 flex items-center justify-center rounded-circle text-[var(--tn-fg-3)] hover:text-[var(--tn-fg-1)] hover:bg-[var(--tn-bg-elevated)] transition-colors shrink-0"
                    aria-label="Xoá từ khoá"
                  >
                    <X size={16} strokeWidth={1.5} aria-hidden />
                  </button>
                ) : null}
                <button
                  type="submit"
                  aria-label="Tìm kiếm"
                  className={cn(
                    'h-10 md:h-11 shrink-0 inline-flex items-center gap-2 px-4 md:px-5 rounded-button',
                    'bg-[var(--tn-primary)] text-white font-body text-[13.5px] font-medium whitespace-nowrap',
                    'transition-colors duration-fast active:scale-[0.98]',
                    'hover:bg-[var(--tn-primary-hover)] active:bg-[var(--tn-primary-press)]'
                  )}
                >
                  <span className="hidden sm:inline">Tìm kiếm</span>
                  <ArrowRight size={16} strokeWidth={1.5} aria-hidden />
                </button>
              </div>
            </form>

            {showSuggest && suggestions.length > 0 ? (
              <div
                className="absolute top-full left-0 right-0 z-50 mt-2
                           bg-[var(--tn-bg-surface)] border border-[var(--tn-border-strong)] rounded-button
                           shadow-[0_18px_40px_-18px_rgba(19,19,19,0.28)] overflow-hidden"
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
                    <Search size={15} strokeWidth={1.5} className="text-[var(--tn-fg-3)] shrink-0" aria-hidden />
                    <span className="text-[14px] text-[var(--tn-fg-1)] font-body truncate">
                      {highlight(p.title, inputValue)}
                    </span>
                    <span className="ml-auto font-mono text-[10.5px] uppercase tracking-[0.1em] text-[var(--tn-fg-3)] shrink-0 hidden sm:inline">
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
                  'shrink-0 px-4 py-2 text-[12.5px] font-body',
                  'border rounded-pill transition-colors duration-fast',
                  activeTag === tag
                    ? 'bg-[var(--tn-fg-1)] text-[var(--tn-bg-surface)] border-[var(--tn-fg-1)]'
                    : 'border-[var(--tn-border-strong)] text-[var(--tn-fg-2)] hover:border-[var(--tn-fg-1)] hover:text-[var(--tn-fg-1)]'
                )}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Results area ─────────────────────────────────────────────────── */}
      <div className="max-w-[1400px] mx-auto px-5 md:px-10 pt-10 md:pt-12 pb-12 md:pb-20">

        {/* Toolbar: count + filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pt-5 border-t border-[var(--tn-border-strong)]">
          <div>
            {query ? (
              <p className="font-mono text-[11.5px] uppercase tracking-[0.12em] text-[var(--tn-fg-2)]">
                {results.length > 0
                  ? <>{String(results.length).padStart(2, '0')} kết quả cho &ldquo;{query}&rdquo;</>
                  : <>Không có kết quả cho &ldquo;{query}&rdquo;</>
                }
              </p>
            ) : activeTag !== 'Tất cả' ? (
              <p className="font-mono text-[11.5px] uppercase tracking-[0.12em] text-[var(--tn-fg-2)]">
                {String(results.length).padStart(2, '0')} sản phẩm / {activeTag}
              </p>
            ) : (
              <p className="font-mono text-[11.5px] uppercase tracking-[0.12em] text-[var(--tn-fg-2)]">
                {String(results.length).padStart(2, '0')} sản phẩm
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Price filter */}
            <select
              value={priceIdx}
              onChange={(e) => setPriceIdx(Number(e.target.value))}
              className="font-body text-[12.5px] text-[var(--tn-fg-1)] bg-[var(--tn-bg-surface)]
                         border border-[var(--tn-border-strong)] px-3 py-2.5 rounded-button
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
              className="font-body text-[12.5px] text-[var(--tn-fg-1)] bg-[var(--tn-bg-surface)]
                         border border-[var(--tn-border-strong)] px-3 py-2.5 rounded-button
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
          <div className="py-20 md:py-24 text-center">
            <Search size={36} strokeWidth={1} className="mx-auto text-[var(--tn-fg-3)] mb-5" aria-hidden />
            <h2 className="font-display font-medium text-[34px] md:text-[44px] leading-[1.12] text-[var(--tn-fg-1)] mb-3">
              Không tìm thấy <em className="text-[var(--tn-fg-2)]">sản phẩm</em>
            </h2>
            <p className="text-[14px] text-[var(--tn-fg-2)] mb-8 max-w-xs mx-auto">
              Hãy thử từ khoá khác hoặc điều chỉnh bộ lọc của bạn.
            </p>

            {/* Popular searches */}
            <div className="flex flex-wrap gap-2 justify-center">
              {['Đầm midi', 'Áo sơ mi lụa', 'Vest công sở', 'Áo blazer'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => { setInputValue(s); submitSearch(s); }}
                  className="px-4 py-2 border border-[var(--tn-border-strong)]
                             text-[12.5px] font-body text-[var(--tn-fg-2)]
                             hover:border-[var(--tn-fg-1)] hover:text-[var(--tn-fg-1)]
                             transition-colors rounded-pill"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Product grid ── */}
        {results.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-6">
            {results.map((product, i) => (
              <Reveal key={product.id} delay={(i % 4) * 70}>
                <ProductCard product={product} />
              </Reveal>
            ))}
          </div>
        )}

        {/* ── Popular when empty query ── */}
        {!query && !catalogLoading && results.length > 0 && results.length === catalog.length && (
          <div className="mt-16 pt-10 border-t border-[var(--tn-border)]">
            <h2 className="font-display font-medium text-[26px] leading-[1.15] text-[var(--tn-fg-1)] mb-5">
              Gợi ý phổ biến
            </h2>
            <div className="flex flex-wrap gap-2">
              {['Đầm công sở', 'Áo sơ mi lụa', 'Vest blazer', 'Phụ kiện', 'Sale', 'Mới về'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => { setInputValue(s); submitSearch(s); }}
                  className="px-4 py-2 border border-[var(--tn-border-strong)]
                             font-body text-[12.5px] text-[var(--tn-fg-2)]
                             hover:border-[var(--tn-fg-1)] hover:text-[var(--tn-fg-1)]
                             transition-colors duration-fast rounded-pill"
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
        <span className="text-[15px] text-[var(--tn-fg-3)]">Đang tải…</span>
      </div>
    }>
      <SearchContent />
    </Suspense>
  );
}
