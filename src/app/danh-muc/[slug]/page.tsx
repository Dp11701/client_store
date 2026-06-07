import { notFound } from 'next/navigation';
import CategoryPageClient from './CategoryPageClient';
import { fetchCategoryBySlug, fetchCategoryFacets, fetchProducts } from '@/lib/api';
import { normalizeProduct } from '@/lib/product';

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [category, facets, productsRaw] = await Promise.all([
    fetchCategoryBySlug(slug),
    fetchCategoryFacets(slug),
    fetchProducts({ category: slug, sort: 'featured' }),
  ]);

  const products = productsRaw.map(normalizeProduct);
  const totalInCategory = facets?.total ?? products.length;

  if (totalInCategory === 0 && !category) {
    notFound();
  }

  return (
    <CategoryPageClient
      key={slug}
      slug={slug}
      category={category}
      products={products}
      facets={
        facets ?? {
          category: slug,
          total: products.length,
          priceMin: 0,
          priceMax: 0,
          colors: [],
          sizes: [],
          saleCount: 0,
          newCount: 0,
          inStockCount: 0,
        }
      }
    />
  );
}
