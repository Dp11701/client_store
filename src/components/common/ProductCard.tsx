'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import FadeImage from '@/components/common/FadeImage';
import { Product } from '@/types';
import Badge from '@/components/ui/Badge';
import { StarRating } from '@/components/ui/Badge';
import { formatVND } from '@/lib/utils';
import { useWishlistStore } from '@/store/wishlist';
import { useCartStore } from '@/store/cart';
import { prepareAddToCart } from '@/lib/cart-actions';
import { getDefaultSize, isSizeAvailable } from '@/lib/cart-variants';
import { cn } from '@/lib/utils';

interface ProductCardProps {
  product: Product;
  variant?: 'grid' | 'list' | 'wishlist';
  /** Timestamp label shown below card (e.g. "Lưu 3 ngày trước") */
  savedLabel?: string;
  /** Share the image with the PDP via a view transition. Turn off where the same product can appear twice on a page. */
  sharedTransition?: boolean;
}

// ── List variant ─────────────────────────────────────────────────────────────

function ProductCardList({ product }: Readonly<{ product: Product }>) {
  const discountPct = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  return (
    <div className="flex gap-4 py-4 border-b border-[var(--tn-border)] items-start">
      <Link
        href={`/san-pham/${product.slug}`}
        className="relative w-24 h-32 flex-shrink-0 bg-(--tn-accent-soft) overflow-hidden"
      >
        <Image
          src={product.image}
          alt={product.title}
          fill
          sizes="96px"
          className="object-cover hover:scale-[1.02] transition-transform duration-slow"
        />
        {product.isSale && (
          <Badge variant="sale" className="absolute top-2 left-2">
            -{discountPct}%
          </Badge>
        )}
      </Link>

      <div className="flex-1 min-w-0">
        <p className="text-eyebrow text-[var(--tn-fg-2)] mb-1">{product.collection}</p>
        <Link
          href={`/san-pham/${product.slug}`}
          className="font-display font-medium text-[20px] text-[var(--tn-fg-1)]
                     hover:text-[var(--tn-fg-2)] transition-colors leading-[1.2] block mb-2"
        >
          {product.title}
        </Link>
        <StarRating rating={product.rating} size="sm" />
        <div className="flex items-baseline gap-2 mt-2">
          <span className="text-[12.5px] text-[var(--tn-fg-1)] font-mono">
            {formatVND(product.price)}
          </span>
          {product.originalPrice && (
            <span className="text-[12px] text-[var(--tn-fg-3)] line-through font-mono">
              {formatVND(product.originalPrice)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Grid variant (default) ────────────────────────────────────────────────────

const ProductCard: React.FC<ProductCardProps> = ({
  product,
  variant = 'grid',
  savedLabel,
  sharedTransition = true,
}) => {
  const [isQuickOpen, setIsQuickOpen] = useState(false);
  const [addedMsg, setAddedMsg] = useState(false);
  const [selectedColor, setSelectedColor] = useState(product.colors?.[0]?.name ?? '');
  const [selectedSize, setSelectedSize] = useState(() => getDefaultSize(product));

  // Subscribe to just what this card shows. Reading the whole store would
  // re-render every card on the page whenever the cart, a toast or any other
  // card's heart changes.
  const isWishlisted = useWishlistStore((s) => s.items.some((item) => item.product.id === product.id));
  const addToWishlist = useWishlistStore((s) => s.addItem);
  const removeFromWishlist = useWishlistStore((s) => s.removeItem);
  const addToCart = useCartStore((s) => s.addItem);

  useEffect(() => {
    setSelectedColor(product.colors?.[0]?.name ?? '');
    setSelectedSize(getDefaultSize(product));
    setIsQuickOpen(false);
    setAddedMsg(false);
  }, [product.id]);

  const discountPct = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const hoverImage = product.images?.find((src) => src && src !== product.image);

  // ── Add to cart ──
  function handleAddToCart(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    const prepared = prepareAddToCart(product, selectedColor, selectedSize);
    if (!prepared.ok) {
      if (prepared.error === 'missing_size' || prepared.error === 'size_unavailable') {
        setIsQuickOpen(true);
      }
      return;
    }

    setSelectedColor(prepared.color);
    setSelectedSize(prepared.size);

    const result = addToCart(
      product,
      prepared.color,
      prepared.size,
      1
    );
    if (!result.ok) {
      if (result.error === 'missing_size') setIsQuickOpen(true);
      return;
    }
    setIsQuickOpen(false);
    setAddedMsg(true);
    setTimeout(() => setAddedMsg(false), 1_800);
  }

  const canAdd = prepareAddToCart(product, selectedColor, selectedSize).ok;

  // ── Wishlist toggle ──
  function handleWishlist(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (isWishlisted) removeFromWishlist(product.id);
    else addToWishlist(product);
  }

  if (variant === 'list') return <ProductCardList product={product} />;

  return (
    <article className="group flex flex-col gap-3">
      {/* ── Image wrapper ── */}
      <div
        className="relative aspect-3/4 bg-(--tn-accent-soft) overflow-hidden"
        style={sharedTransition ? { viewTransitionName: `product-img-${product.id}` } : undefined}
      >
        <Link href={`/san-pham/${product.slug}`} className="block absolute inset-0">
          <FadeImage
            src={product.image}
            alt={product.title}
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            className="object-cover group-hover:scale-[1.035]"
          />
          {/* Second shot crossfades in under the pointer. Never rendered on touch layouts, so it is never fetched there. */}
          {hoverImage ? (
            <Image
              src={hoverImage}
              alt=""
              fill
              sizes="25vw"
              className="hidden md:block object-cover opacity-0 transition-opacity duration-slow ease-smooth
                         group-hover:opacity-100"
            />
          ) : null}
        </Link>

        {/* Badges */}
        {(product.isSale || product.isNew) && (
          <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
            {product.isSale && discountPct > 0 && (
              <Badge variant="sale">-{discountPct}%</Badge>
            )}
            {product.isNew && (
              <Badge variant="new">Mới</Badge>
            )}
          </div>
        )}

        {/* Wishlist button */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isWishlisted ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}
          className="absolute top-3 right-3 w-9 h-9 rounded-circle
                     bg-[var(--tn-bg-surface)]/90 hover:bg-[var(--tn-bg-surface)]
                     flex items-center justify-center
                     transition-all duration-fast active:scale-[0.94]"
        >
          <svg
            className={cn('w-4 h-4 transition-colors', isWishlisted
              ? 'fill-[var(--tn-danger)] text-[var(--tn-danger)]'
              : 'stroke-[var(--tn-fg-1)] fill-none'
            )}
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            aria-hidden
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>

        {/* Quick-add bar — CSS slide-up on group-hover, no JS hover state */}
        {!isQuickOpen && !addedMsg && (
          <button
            type="button"
            onClick={handleAddToCart}
            className="absolute bottom-2.5 left-2.5 right-2.5 rounded-button
                       bg-[var(--tn-fg-1)] text-white
                       py-3 text-[12.5px] font-medium
                       translate-y-0 md:translate-y-[130%] md:group-hover:translate-y-0
                       focus-visible:translate-y-0
                       transition-transform duration-[250ms]
                       disabled:opacity-50"
            disabled={!canAdd && (product.sizes?.length ?? 0) > 0}
            aria-label={`Thêm ${product.title} vào giỏ`}
          >
            Thêm vào giỏ
          </button>
        )}

        {/* "Đã thêm" feedback */}
        {addedMsg && (
          <div className="absolute bottom-2.5 left-2.5 right-2.5 rounded-button
                          bg-[var(--tn-success)] text-white
                          py-3 text-[12.5px] font-medium
                          flex items-center justify-center gap-2">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
            Đã thêm vào giỏ
          </div>
        )}

        {/* Size / color quick picker (opens on click) */}
        {isQuickOpen && (
          <div className="absolute inset-0 flex flex-col justify-end bg-[var(--tn-fg-1)]/5 backdrop-blur-[2px]">
            <div className="bg-[var(--tn-bg-surface)] p-4 space-y-3">
              {/* Colors */}
              {product.colors.length > 1 && (
                <div>
                  <p className="text-[11px] font-medium text-[var(--tn-fg-2)] mb-2 uppercase tracking-[0.1em]">
                    Màu: {selectedColor}
                  </p>
                  <div className="flex gap-2 flex-wrap">
                    {product.colors.map((c) => (
                      <button
                        key={c.code}
                        onClick={() => setSelectedColor(c.name)}
                        title={c.name}
                        style={{ backgroundColor: c.code }}
                        className={cn(
                          'w-6 h-6 rounded-circle transition-all duration-fast',
                          selectedColor === c.name
                            ? 'ring-2 ring-offset-1 ring-[var(--tn-fg-1)]'
                            : 'ring-1 ring-[var(--tn-border)]'
                        )}
                        aria-label={c.name}
                        aria-pressed={selectedColor === c.name}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Sizes */}
              {(product.sizes?.length ?? 0) > 0 && (
                <div>
                  <p className="text-[11px] font-medium text-[var(--tn-fg-2)] mb-2 uppercase tracking-[0.1em]">Size</p>
                  <div className="grid grid-cols-5 gap-1">
                    {product.sizes.map((s) => (
                      <button
                        key={s.size}
                        type="button"
                        disabled={!isSizeAvailable(s)}
                        onClick={() => isSizeAvailable(s) && setSelectedSize(s.size)}
                        className={cn(
                          'py-1.5 text-[12px] border rounded-button transition-all duration-fast',
                          selectedSize === s.size
                            ? 'bg-[var(--tn-fg-1)] text-white border-[var(--tn-fg-1)]'
                            : 'border-[var(--tn-border-strong)] text-[var(--tn-fg-1)] hover:border-[var(--tn-fg-1)]',
                          !isSizeAvailable(s) && 'opacity-40 cursor-not-allowed line-through'
                        )}
                        aria-label={`Size ${s.size}${!isSizeAvailable(s) ? ' — hết hàng' : ''}`}
                        aria-pressed={selectedSize === s.size}
                      >
                        {s.size}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2">
                <button
                  onClick={handleAddToCart}
                  className="flex-1 bg-[var(--tn-fg-1)] text-white
                             py-2.5 text-[12.5px] font-medium
                             rounded-button transition-opacity hover:opacity-90"
                >
                  Thêm vào giỏ
                </button>
                <button
                  onClick={(e) => { e.preventDefault(); setIsQuickOpen(false); }}
                  className="px-3 border border-[var(--tn-border-strong)] rounded-button
                             text-[var(--tn-fg-3)] hover:text-[var(--tn-fg-1)]
                             transition-colors text-[18px] leading-none"
                  aria-label="Đóng"
                >
                  ×
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Product info ── */}
      <div className="flex flex-col gap-1">
        {/* Collection eyebrow */}
        <p className="text-eyebrow text-[var(--tn-fg-2)]">
          {product.collection}
        </p>

        {/* Title — Cormorant italic 18px weight 500 */}
        <Link
          href={`/san-pham/${product.slug}`}
          className="font-display font-medium text-[20px] md:text-[21px] text-[var(--tn-fg-1)]
                     hover:text-[var(--tn-fg-2)] transition-colors leading-[1.2]
                     line-clamp-2"
        >
          {product.title}
        </Link>

        {/* Price row */}
        <div className="flex items-baseline gap-2 mt-0.5">
          <span className="text-[12.5px] text-[var(--tn-fg-1)] font-mono">
            {formatVND(product.price)}
          </span>
          {product.originalPrice && (
            <span className="text-[12px] text-[var(--tn-fg-3)] line-through font-mono">
              {formatVND(product.originalPrice)}
            </span>
          )}
        </div>

        {/* Saved label (wishlist page) */}
        {savedLabel && (
          <p className="text-[11px] text-[var(--tn-fg-3)] mt-0.5">{savedLabel}</p>
        )}
      </div>
    </article>
  );
};

export default ProductCard;
