import HomePageClient from './HomePageClient';
import { fetchCategories, fetchProducts } from '@/lib/api';

// Served from cache and rebuilt in the background at most once a minute; the API
// also asks for a rebuild whenever the catalog changes (see /internal/revalidate).
export const revalidate = 60;

export default async function HomePage() {
  // One catalog read: the sale and new rows are picked from it in the client component.
  const [categories, products] = await Promise.all([
    fetchCategories({ lenientAtBuild: true }),
    fetchProducts(undefined, { lenientAtBuild: true }),
  ]);

  return <HomePageClient categories={categories} products={products} />;
}
