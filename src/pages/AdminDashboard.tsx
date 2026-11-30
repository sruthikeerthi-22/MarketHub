import {useEffect, useState} from 'react';
import {
  BarChart3,
  Check,
  MessageSquare,
  Package,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {apiRequest} from '../lib/api';
import {useAuth} from '../context/AuthContext';
import type {Category, Order, Product, Review, SellerProfile, User} from '../types';

interface AdminDashboardProps {
  initialTab?: 'analytics' | 'sellers' | 'users' | 'catalog' | 'orders' | 'reviews';
}

interface AdminAnalytics {
  kpis: {
    total_gmv: number;
    platform_commission: number;
    total_orders: number;
    active_products: number;
    total_customers: number;
    approved_sellers: number;
    pending_sellers: number;
    total_reviews: number;
  };
  orders_by_status: Record<string, number>;
  category_breakdown: {category: string; revenue: number}[];
  top_sellers: {seller_id: number; store_name: string; orders: number; revenue: number}[];
  recent_orders: Order[];
}

export function AdminDashboard({initialTab = 'analytics'}: AdminDashboardProps) {
  const {user, showToast} = useAuth();
  const [tab, setTab] = useState(initialTab);
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [sellers, setSellers] = useState<SellerProfile[]>([]);
  const [sellerFilter, setSellerFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [users, setUsers] = useState<User[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [anRes, selRes, usrRes, catRes, prodRes, ordRes, revRes] = await Promise.all([
        apiRequest<AdminAnalytics>('/api/admin/analytics'),
        apiRequest<{sellers: SellerProfile[]}>('/api/admin/sellers'),
        apiRequest<{users: User[]}>('/api/admin/users'),
        apiRequest<{categories: Category[]}>('/api/admin/categories'),
        apiRequest<{products: Product[]}>('/api/admin/products'),
        apiRequest<{orders: Order[]}>('/api/admin/orders'),
        apiRequest<{reviews: Review[]}>('/api/admin/reviews'),
      ]);
      setAnalytics(anRes);
      setSellers(selRes.sellers);
      setUsers(usrRes.users);
      setCategories(catRes.categories);
      setProducts(prodRes.products);
      setOrders(ordRes.orders);
      setReviews(revRes.reviews);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load admin console', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleSellerDecision = async (sellerId: number, action: 'approve' | 'reject') => {
    try {
      const res = await apiRequest<{seller: SellerProfile}>(
        `/api/admin/sellers/${sellerId}/${action}`,
        {
          method: 'PATCH',
          body: JSON.stringify(
            action === 'reject'
              ? {reason: 'Storefront did not meet marketplace verification requirements.'}
              : {}
          ),
        }
      );
      setSellers((prev) => prev.map((s) => (s.id === sellerId ? res.seller : s)));
      showToast(
        `${res.seller.store_name} ${action === 'approve' ? 'approved' : 'rejected'}`
      );
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed', 'error');
    }
  };

  const handleToggleUser = async (userId: number) => {
    try {
      const res = await apiRequest<{user: User}>(`/api/admin/users/${userId}/toggle-active`, {
        method: 'PATCH',
      });
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.user : u)));
      showToast(`${res.user.name} ${res.user.is_active ? 'activated' : 'suspended'}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed', 'error');
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{category: Category}>('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({name: newCatName, description: newCatDesc}),
      });
      setCategories((prev) => [...prev, res.category]);
      setNewCatName('');
      setNewCatDesc('');
      showToast(`Category "${res.category.name}" created`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to create category', 'error');
    }
  };

  const handleDeleteCategory = async (catId: number) => {
    try {
      await apiRequest(`/api/admin/categories/${catId}`, {method: 'DELETE'});
      setCategories((prev) => prev.filter((c) => c.id !== catId));
      showToast('Category deleted');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete category', 'error');
    }
  };

  const handleToggleProduct = async (productId: number, kind: 'toggle' | 'featured') => {
    try {
      const res = await apiRequest<{product: Product}>(
        `/api/admin/products/${productId}/${kind}`,
        {method: 'PATCH'}
      );
      setProducts((prev) => prev.map((p) => (p.id === productId ? res.product : p)));
      showToast('Product updated');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update product', 'error');
    }
  };

  const handleUpdateOrderStatus = async (orderId: number, status: string) => {
    try {
      const res = await apiRequest<{order: Order}>(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({status}),
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      showToast(`Order ${res.order.order_number} set to ${status}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update order', 'error');
    }
  };

  const handleToggleReview = async (reviewId: number) => {
    try {
      const res = await apiRequest<{review: Review}>(`/api/admin/reviews/${reviewId}/toggle`, {
        method: 'PATCH',
      });
      setReviews((prev) => prev.map((r) => (r.id === reviewId ? res.review : r)));
      showToast(res.review.is_approved ? 'Review published' : 'Review hidden');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed', 'error');
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    try {
      await apiRequest(`/api/admin/reviews/${reviewId}`, {method: 'DELETE'});
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      showToast('Review deleted');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete review', 'error');
    }
  };

  if (!user || user.role !== 'admin') return null;

  const filteredSellers =
    sellerFilter === 'all' ? sellers : sellers.filter((s) => s.status === sellerFilter);
  const maxCatRev = Math.max(
    1,
    ...(analytics?.category_breakdown.map((c) => c.revenue) || [1])
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20">
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Sidebar */}
        <aside className="w-full lg:w-64 shrink-0 bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <div className="px-3 py-3 border-b border-slate-100 mb-2">
            <p className="font-display text-sm font-bold text-[#0B1D39]">Platform Admin</p>
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
          </div>

          {[
            {id: 'analytics', label: 'Platform Analytics', icon: BarChart3},
            {
              id: 'sellers',
              label: `Sellers (${analytics?.kpis.pending_sellers ?? 0} pending)`,
              icon: Store,
            },
            {id: 'users', label: 'Users & Accounts', icon: Users},
            {id: 'catalog', label: 'Products & Categories', icon: ShoppingBag},
            {id: 'orders', label: 'All Orders', icon: Package},
            {id: 'reviews', label: 'Reviews Moderation', icon: MessageSquare},
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                  tab === item.id
                    ? 'bg-[#0B1D39] text-white'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#0B1D39]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Content */}
        <main className="flex-1 w-full space-y-6">
          {loading ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              Loading marketplace console...
            </div>
          ) : tab === 'analytics' && analytics ? (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold text-[#0B1D39]">
                Marketplace Analytics Overview
              </h1>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Total Marketplace GMV</p>
                  <p className="font-mono text-2xl font-bold text-[#0B1D39] tabular-nums mt-1">
                    ${analytics.kpis.total_gmv.toFixed(2)}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Platform Commission (10%)</p>
                  <p className="font-mono text-2xl font-bold text-[#EA580C] tabular-nums mt-1">
                    ${analytics.kpis.platform_commission.toFixed(2)}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Total Orders</p>
                  <p className="font-mono text-2xl font-bold text-[#0B1D39] tabular-nums mt-1">
                    {analytics.kpis.total_orders}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Sellers (Approved / Pending)</p>
                  <p className="font-mono text-2xl font-bold text-[#0B1D39] tabular-nums mt-1">
                    {analytics.kpis.approved_sellers}
                    <span className="text-sm text-[#EA580C] font-normal ml-2">
                      / {analytics.kpis.pending_sellers} pending
                    </span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-base font-bold text-[#0B1D39]">
                    Sales by Category
                  </h2>
                  <div className="space-y-3">
                    {analytics.category_breakdown.map((c) => (
                      <div key={c.category} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-slate-700">{c.category}</span>
                          <span className="font-mono font-semibold text-[#0B1D39] tabular-nums">
                            ${c.revenue.toFixed(2)}
                          </span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#0B1D39] rounded-full"
                            style={{width: `${Math.max(5, (c.revenue / maxCatRev) * 100)}%`}}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-base font-bold text-[#0B1D39]">
                    Top Performing Sellers
                  </h2>
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 font-semibold">Storefront</th>
                        <th className="py-2 font-semibold text-right">Orders</th>
                        <th className="py-2 font-semibold text-right">GMV</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {analytics.top_sellers.map((ts) => (
                        <tr key={ts.seller_id}>
                          <td className="py-2.5 font-semibold text-[#0B1D39]">{ts.store_name}</td>
                          <td className="py-2.5 text-right font-mono tabular-nums">{ts.orders}</td>
                          <td className="py-2.5 text-right font-mono font-semibold text-[#0B1D39] tabular-nums">
                            ${ts.revenue.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : tab === 'sellers' ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-display text-2xl font-bold text-[#0B1D39]">
                  Seller Approvals & Storefronts
                </h1>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setSellerFilter(st)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize transition-colors ${
                        sellerFilter === st
                          ? 'bg-white text-[#0B1D39] shadow-sm'
                          : 'text-slate-600'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {filteredSellers.map((s) => (
                  <div
                    key={s.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <h3 className="font-display text-base font-bold text-[#0B1D39]">
                          {s.store_name}
                        </h3>
                        <span
                          className={`text-xs font-semibold capitalize ${
                            s.status === 'approved'
                              ? 'text-emerald-700'
                              : s.status === 'pending'
                              ? 'text-[#EA580C]'
                              : 'text-red-600'
                          }`}
                        >
                          {s.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        Owner: {s.owner_name} ({s.owner_email}) · {s.location} · {s.product_count}{' '}
                        active products
                      </p>
                      <p className="text-xs text-slate-500">{s.description}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {s.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => handleSellerDecision(s.id, 'approve')}
                          className="inline-flex items-center gap-1 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                      )}
                      {s.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => handleSellerDecision(s.id, 'reject')}
                          className="inline-flex items-center gap-1 px-3.5 py-2 border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold rounded-lg"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'users' ? (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold text-[#0B1D39]">
                Marketplace Users ({users.length})
              </h1>
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#F7F8FA] border-b border-slate-200 text-slate-500">
                      <th className="px-4 py-3 font-semibold">Name</th>
                      <th className="px-4 py-3 font-semibold">Email</th>
                      <th className="px-4 py-3 font-semibold">Role</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3 font-semibold text-[#0B1D39]">{u.name}</td>
                        <td className="px-4 py-3 text-slate-600">{u.email}</td>
                        <td className="px-4 py-3 capitalize font-medium">{u.role}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`font-semibold ${
                              u.is_active ? 'text-emerald-700' : 'text-red-600'
                            }`}
                          >
                            {u.is_active ? 'Active' : 'Suspended'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {u.id !== user.id && (
                            <button
                              type="button"
                              onClick={() => handleToggleUser(u.id)}
                              className="px-3 py-1.5 border border-slate-200 hover:border-[#0B1D39] rounded-lg font-semibold text-[#0B1D39]"
                            >
                              {u.is_active ? 'Suspend' : 'Activate'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'catalog' ? (
            <div className="space-y-8">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#0B1D39]">
                  Manage Categories
                </h2>
                <form onSubmit={handleCreateCategory} className="flex flex-wrap gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Category Name"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    placeholder="Short description"
                    value={newCatDesc}
                    onChange={(e) => setNewCatDesc(e.target.value)}
                    className="flex-1 min-w-[200px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#EA580C] text-white text-xs font-semibold rounded-lg"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Category</span>
                  </button>
                </form>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
                  {categories.map((c) => (
                    <div
                      key={c.id}
                      className="p-3.5 border border-slate-200 rounded-lg flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#0B1D39]">{c.name}</p>
                        <p className="text-slate-500 tabular-nums">{c.product_count} products</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(c.id)}
                        className="text-slate-400 hover:text-red-600"
                        aria-label="Delete category"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200">
                  <h2 className="font-display text-lg font-bold text-[#0B1D39]">
                    All Marketplace Products ({products.length})
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-[#F7F8FA] border-b border-slate-200 text-slate-500">
                        <th className="px-4 py-3 font-semibold">Product</th>
                        <th className="px-4 py-3 font-semibold">Seller</th>
                        <th className="px-4 py-3 font-semibold text-right">Price</th>
                        <th className="px-4 py-3 font-semibold text-right">Stock</th>
                        <th className="px-4 py-3 font-semibold">Featured</th>
                        <th className="px-4 py-3 font-semibold text-right">Visibility</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {products.map((p) => (
                        <tr key={p.id}>
                          <td className="px-4 py-3 font-semibold text-[#0B1D39]">{p.title}</td>
                          <td className="px-4 py-3 text-slate-600">{p.seller_name}</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">
                            ${p.price.toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">{p.stock}</td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleToggleProduct(p.id, 'featured')}
                              className={`font-semibold ${
                                p.featured ? 'text-[#EA580C]' : 'text-slate-400'
                              }`}
                            >
                              {p.featured ? 'Featured' : 'Standard'}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleToggleProduct(p.id, 'toggle')}
                              className={`px-2.5 py-1 rounded border font-semibold ${
                                p.is_active
                                  ? 'border-emerald-200 text-emerald-700'
                                  : 'border-slate-200 text-slate-500'
                              }`}
                            >
                              {p.is_active ? 'Active' : 'Disabled'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : tab === 'orders' ? (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold text-[#0B1D39]">
                Platform Orders Monitor ({orders.length})
              </h1>
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-[#F7F8FA] border-b border-slate-200 text-slate-500">
                        <th className="px-4 py-3 font-semibold">Order #</th>
                        <th className="px-4 py-3 font-semibold">Buyer</th>
                        <th className="px-4 py-3 font-semibold">Seller</th>
                        <th className="px-4 py-3 font-semibold text-right">Total</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {orders.map((o) => (
                        <tr key={o.id}>
                          <td className="px-4 py-3 font-mono font-semibold text-[#0B1D39]">
                            {o.order_number}
                          </td>
                          <td className="px-4 py-3 text-slate-600">{o.customer_name}</td>
                          <td className="px-4 py-3 text-slate-600">{o.seller_name}</td>
                          <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                            ${o.total_amount.toFixed(2)}
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={o.status}
                              onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                              aria-label="Order status"
                              className="px-2.5 py-1 border border-slate-300 rounded-md bg-white text-xs font-semibold capitalize"
                            >
                              <option value="pending">pending</option>
                              <option value="confirmed">confirmed</option>
                              <option value="processing">processing</option>
                              <option value="shipped">shipped</option>
                              <option value="delivered">delivered</option>
                              <option value="cancelled">cancelled</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold text-[#0B1D39]">
                Reviews Moderation ({reviews.length})
              </h1>
              <div className="space-y-3">
                {reviews.map((r) => (
                  <div
                    key={r.id}
                    className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="text-xs text-slate-500">
                        {r.product_title} · Rated {r.rating}/5 by {r.author_name}
                      </p>
                      <p className="text-sm font-semibold text-[#0B1D39]">{r.title}</p>
                      <p className="text-xs text-slate-600">{r.comment}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleReview(r.id)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                          r.is_approved
                            ? 'border-emerald-200 text-emerald-700'
                            : 'border-slate-300 text-slate-500'
                        }`}
                      >
                        {r.is_approved ? 'Visible' : 'Hidden'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteReview(r.id)}
                        aria-label="Delete review"
                        className="p-1.5 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
