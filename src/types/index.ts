export type UserRole = 'customer' | 'seller' | 'admin';

export interface SellerProfile {
  id: number;
  user_id: number;
  store_name: string;
  slug: string;
  description: string;
  business_email: string;
  location: string;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason?: string | null;
  product_count: number;
  rating: number;
  created_at?: string;
  owner_name?: string;
  owner_email?: string;
  owner_active?: boolean;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  is_active: boolean;
  created_at?: string;
  seller?: SellerProfile;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  product_count: number;
}

export interface Review {
  id: number;
  product_id: number;
  product_title: string;
  user_id: number;
  author_name: string;
  rating: number;
  title: string;
  comment: string;
  is_approved: boolean;
  created_at: string;
}

export interface Product {
  id: number;
  seller_id: number;
  seller_name: string;
  seller_slug: string;
  seller_status: string;
  category_id: number;
  category_name: string;
  category_slug: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  compare_at_price: number | null;
  stock: number;
  sku: string;
  image_url: string;
  gallery_urls: string[];
  specs: Record<string, string>;
  is_active: boolean;
  featured: boolean;
  rating_avg: number;
  review_count: number;
  created_at: string;
  reviews?: Review[];
}

export interface CartItem {
  id: number;
  product_id: number;
  quantity: number;
  line_total: number;
  product: Product | null;
}

export interface SellerCartGroup {
  seller_id: number;
  seller_name: string;
  items: CartItem[];
  subtotal: number;
  shipping_fee: number;
}

export interface Cart {
  id: number;
  item_count: number;
  items: CartItem[];
  seller_groups: SellerCartGroup[];
  seller_count: number;
  subtotal: number;
  shipping_total: number;
  tax_total: number;
  grand_total: number;
}

export interface Address {
  id: number;
  label: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: boolean;
}

export interface OrderItem {
  id: number;
  product_id: number;
  product_title: string;
  product_image: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface Payment {
  id: number;
  checkout_group_id: string;
  order_id: number | null;
  amount: number;
  currency: string;
  method: string;
  card_last4: string;
  status: 'succeeded' | 'failed' | 'refunded';
  transaction_ref: string;
  failure_reason: string;
  created_at: string;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface Order {
  id: number;
  order_number: string;
  checkout_group_id: string;
  customer_id: number;
  customer_name: string;
  customer_email: string;
  seller_id: number;
  seller_name: string;
  seller_slug: string;
  shipping_address: Partial<Address>;
  status: OrderStatus;
  subtotal: number;
  shipping_fee: number;
  tax_amount: number;
  total_amount: number;
  tracking_number: string;
  notes: string;
  items: OrderItem[];
  payment: Payment | null;
  created_at: string;
  updated_at: string;
}

export type AppView =
  | {name: 'home'}
  | {name: 'product'; productId: number}
  | {name: 'sellerStorefront'; sellerId: number}
  | {name: 'checkout'}
  | {name: 'customerDashboard'; tab?: 'orders' | 'profile'}
  | {name: 'sellerDashboard'; tab?: 'overview' | 'products' | 'orders'}
  | {name: 'adminDashboard'; tab?: 'analytics' | 'sellers' | 'users' | 'catalog' | 'orders' | 'reviews'};
