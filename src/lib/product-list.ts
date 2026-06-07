import { isSizeAvailable } from '@/lib/cart-variants';
import type { Product, ProductColor } from '@/types';

export type ProductSort =
  | 'featured'
  | 'newest'
  | 'price-asc'
  | 'price-desc'
  | 'rating'
  | 'popular';

export interface ProductListQuery {
  category?: string;
  search?: string;
  isNew?: boolean;
  isSale?: boolean;
  inStock?: boolean;
  minPrice?: number;
  maxPrice?: number;
  colors?: string[];
  sizes?: string[];
  sort?: ProductSort;
}

export interface CategoryFacets {
  category: string;
  total: number;
  priceMin: number;
  priceMax: number;
  colors: ProductColor[];
  sizes: string[];
  saleCount: number;
  newCount: number;
  inStockCount: number;
}

export const PRICE_RANGES = [
  { label: 'Tất cả mức giá', min: 0, max: Infinity },
  { label: 'Dưới 1.000.000đ', min: 0, max: 1_000_000 },
  { label: '1 – 2 triệu', min: 1_000_000, max: 2_000_000 },
  { label: '2 – 3 triệu', min: 2_000_000, max: 3_000_000 },
  { label: 'Trên 3 triệu', min: 3_000_000, max: Infinity },
] as const;

export function buildProductListSearchParams(query: ProductListQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.category) params.set('category', query.category);
  if (query.search) params.set('search', query.search);
  if (query.isNew) params.set('isNew', 'true');
  if (query.isSale) params.set('isSale', 'true');
  if (query.inStock) params.set('inStock', 'true');
  if (query.minPrice != null && query.minPrice > 0) params.set('minPrice', String(query.minPrice));
  if (query.maxPrice != null && Number.isFinite(query.maxPrice)) {
    params.set('maxPrice', String(query.maxPrice));
  }
  if (query.colors?.length) params.set('colors', query.colors.join(','));
  if (query.sizes?.length) params.set('sizes', query.sizes.join(','));
  if (query.sort) params.set('sort', query.sort);
  return params;
}

export function productListQueryFromFilters(input: {
  category: string;
  priceRangeIdx: number;
  selectedColors: string[];
  selectedSizes: string[];
  filterSale: boolean;
  filterNew: boolean;
  filterInStock: boolean;
  sortBy: ProductSort;
}): ProductListQuery {
  const range = PRICE_RANGES[input.priceRangeIdx];
  return {
    category: input.category,
    minPrice: range.min > 0 ? range.min : undefined,
    maxPrice: Number.isFinite(range.max) ? range.max : undefined,
    colors: input.selectedColors.length ? input.selectedColors : undefined,
    sizes: input.selectedSizes.length ? input.selectedSizes : undefined,
    isSale: input.filterSale || undefined,
    isNew: input.filterNew || undefined,
    inStock: input.filterInStock || undefined,
    sort: input.sortBy,
  };
}

/** Lọc + sắp xếp trên catalog đã tải (đồng bộ logic với API). */
export function filterProductsLocally(
  products: Product[],
  query: ProductListQuery
): Product[] {
  let list = products.filter((p) => {
    if (query.minPrice != null && p.price < query.minPrice) return false;
    if (query.maxPrice != null && p.price > query.maxPrice) return false;
    if (
      query.colors?.length &&
      !p.colors?.some((c) => query.colors!.includes(c.name))
    ) {
      return false;
    }
    if (
      query.sizes?.length &&
      !p.sizes?.some(
        (s) => query.sizes!.includes(s.size) && isSizeAvailable(s)
      )
    ) {
      return false;
    }
    if (query.isSale && !p.isSale) return false;
    if (query.isNew && !p.isNew) return false;
    if (query.inStock && p.inStock === false) return false;
    return true;
  });

  switch (query.sort) {
    case 'newest':
      list = [...list].sort((a, b) => Number(b.isNew) - Number(a.isNew));
      break;
    case 'price-asc':
      list = [...list].sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      list = [...list].sort((a, b) => b.price - a.price);
      break;
    case 'rating':
      list = [...list].sort((a, b) => b.rating - a.rating);
      break;
    case 'popular':
      list = [...list].sort((a, b) => b.sold - a.sold);
      break;
    case 'featured':
    default:
      list = [...list].sort(
        (a, b) => b.sold - a.sold || b.rating - a.rating
      );
      break;
  }

  return list;
}
