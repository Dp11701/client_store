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
  const raw = await fetchProductBySlug(slug);

  if (!raw) {
    notFound();
  }

  const product = normalizeProduct(raw);

  const [categories, relatedProducts, vouchers, sizeChartRaw] = await Promise.all([
    fetchCategories(),
    product.categorySlug
      ? fetchProducts({ category: product.categorySlug }).then((list) =>
          list.map(normalizeProduct).filter((p) => p.id !== product.id).slice(0, 4)
        )
      : Promise.resolve([]),
    fetchVouchers(),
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
