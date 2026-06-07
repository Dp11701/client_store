import HomePageClient from './HomePageClient';
import { fetchCategories, fetchProducts, getApiBaseUrl } from '@/lib/api';

async function checkApiHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${getApiBaseUrl()}/health`, { cache: 'no-store' });
    return res.ok;
  } catch {
    return false;
  }
}

export default async function HomePage() {
  const [apiReachable, categories, newProducts, saleProducts, allProducts] = await Promise.all([
    checkApiHealth(),
    fetchCategories(),
    fetchProducts({ isNew: true }),
    fetchProducts({ isSale: true }),
    fetchProducts(),
  ]);

  return (
    <HomePageClient
      categories={categories}
      newProducts={newProducts}
      saleProducts={saleProducts}
      allProducts={allProducts}
      apiReachable={apiReachable}
    />
  );
}
