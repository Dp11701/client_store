import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProductDetailClient from './ProductDetailClient';
import {
  fetchCategories,
  fetchProductBySlug,
  fetchProducts,
  fetchSizeChartForProduct,
  fetchVouchers,
} from '@/lib/api';
import { FALLBACK_SIZE_CHART } from '@/lib/stylist/size-chart';
import { normalizeProduct } from '@/lib/product';

export const revalidate = 60;

// Nothing is built ahead: each product page is built on its first visit and then
// served from cache. (The empty list is what turns that on.) After a deploy,
// scripts/warm-cache.mjs makes that first visit so a customer does not have to.
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const raw = await fetchProductBySlug(slug);
  if (!raw) {
    return { title: 'Không tìm thấy sản phẩm | Thiên Nga' };
  }
  const product = normalizeProduct(raw);
  return {
    title: `${product.title} | Thiên Nga`,
    description: product.description?.slice(0, 160) || undefined,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // These two do not depend on the product: start them alongside it.
  const categoriesPromise = fetchCategories();
  const vouchersPromise = fetchVouchers();
  // If the product lookup fails, these must not be left as unhandled rejections.
  categoriesPromise.catch(() => {});
  vouchersPromise.catch(() => {});
  const raw = await fetchProductBySlug(slug);

  if (!raw) {
    notFound();
  }

  const product = normalizeProduct(raw);

  const [categories, relatedProducts, vouchers, sizeChartRaw] = await Promise.all([
    categoriesPromise,
    product.categorySlug
      ? fetchProducts({ category: product.categorySlug }).then((list) =>
          list.map(normalizeProduct).filter((p) => p.id !== product.id).slice(0, 4)
        )
      : Promise.resolve([]),
    vouchersPromise,
    fetchSizeChartForProduct(product),
  ]);

  const promoVoucher =
    vouchers.find((v) => v.isActive && v.isPublic !== false) ?? null;
  const sizeChart = sizeChartRaw ?? FALLBACK_SIZE_CHART;

  return (
    <ProductDetailClient
      key={product.id}
      product={product}
      categories={categories}
      relatedProducts={relatedProducts}
      promoVoucher={promoVoucher}
      sizeChart={sizeChart}
    />
  );
}
