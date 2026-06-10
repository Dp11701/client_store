import HomePageClient from './HomePageClient';
import { fetchCategories, fetchFlashSaleMeta, fetchProducts, getApiBaseUrl } from '@/lib/api';

async function checkApiHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${getApiBaseUrl()}/health`, { cache: 'no-store' });
    return res.ok;
  } catch {
    return false;
  }
}

export default async function HomePage() {
  const [apiReachable, categories, newProducts, saleProducts, allProducts, flashSale] =
    await Promise.all([
      checkApiHealth(),
      fetchCategories(),
      fetchProducts({ isNew: true }),
      fetchProducts({ isSale: true }),
      fetchProducts(),
      fetchFlashSaleMeta(),
    ]);

  return (
    <HomePageClient
      categories={categories}
      newProducts={newProducts}
      saleProducts={saleProducts}
      allProducts={allProducts}
      flashSale={flashSale}
      apiReachable={apiReachable}
    />
  );
}
