export interface Product {
  id: string;
  slug: string;
  sku: string;
  title: string;
  /** Category slug for breadcrumb, e.g. dam-cong-so */
  categorySlug?: string;
  collection: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviews: number;
  sold: number;
  image: string;
  images: string[];
  colors: ProductColor[];
  sizes: ProductSize[];
  description: string;
  material: string;
  origin: string;
  lining?: string;
  fit?: string;
  modelHeight?: string;
  inStock: boolean;
  isSale: boolean;
  saleStartsAt?: string;
  saleEndsAt?: string;
  isNew: boolean;
  /** Pinned to the front of the home rail and the default order. */
  pinned?: boolean;
  sizeChartId?: string;
  /** Ảnh flat/ghost — virtual try-on (phase 3) */
  tryOnImage?: string;
}

export interface SizeChartRow {
  size: string;
  bust: number;
  waist: number;
  hip: number;
  heightMin: number;
  heightMax: number;
}

export interface SizeChart {
  id: string;
  slug: string;
  name: string;
  categorySlug?: string;
  description: string;
  rows: SizeChartRow[];
  isDefault?: boolean;
}

export interface FlashSaleMeta {
  active: boolean;
  endsAt: string | null;
  productCount: number;
}

export interface ProductColor {
  name: string;
  code: string;
}

export interface ProductSize {
  size: string;
  available: boolean;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description?: string;
  image?: string;
}

export interface CartItem {
  id: string;
  product: Product;
  quantity: number;
  color: string;
  size: string;
}

export interface WishlistItem {
  id: string;
  product: Product;
  addedAt: Date;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  memberSince: Date;
  tier: 'silver' | 'platinum' | 'diamond';
  points: number;
  addresses: Address[];
}

export interface Address {
  id: string;
  name: string;
  phone: string;
  street: string;
  ward: string;
  district: string;
  province: string;
  isDefault: boolean;
}

export interface Order {
  id: string;
  orderNumber: string;
  date: Date;
  items: CartItem[];
  total: number;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  shippingMethod: 'standard' | 'express' | 'overnight' | 'pickup';
  paymentMethod: string;
  shippingAddress: Address;
}

export interface Voucher {
  id: string;
  code: string;
  description: string;
  discount: number;
  discountType: 'percentage' | 'fixed';
  minPurchase?: number;
  /** Số sản phẩm tối thiểu trong đơn (tổng số lượng) để dùng được mã. */
  minItems?: number;
  maxUses?: number;
  usedCount: number;
  expiresAt: Date;
  isActive: boolean;
  oncePerUser?: boolean;
  /** Hiển thị trên web — mã private chỉ áp được khi khách nhập tay */
  isPublic?: boolean;
}

export interface Review {
  id: string;
  productId: string;
  author: string;
  rating: number;
  title: string;
  content: string;
  size: string;
  color: string;
  verified: boolean;
  helpful: number;
  date: Date;
}
